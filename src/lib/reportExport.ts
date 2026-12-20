import type { QueryClient } from "@tanstack/react-query";

import {
  analyticsKeys,
  fetchLeaderboard,
  fetchAllAgentScores,
  fetchAgentScoreHistory,
  fetchPerformanceMetrics,
  fetchTicketSummary,
  fetchTicketDistribution,
  fetchTicketAnalytics,
  fetchTicketDuration,
  fetchAgentTicketDuration,
  fetchTicketActivities,
} from "@/api/analytics.api";
import { fetchTeamById } from "@/api/team.api";
import {
  formatDate,
  formatDateTime,
  formatDurationSeconds,
  toLocalDateInput,
} from "@/lib/date.formater";

import type {
  AgentScoreHistoryDTO,
  LeaderboardDTO,
  PerformanceDimensionType,
  PerformanceMetricDTO,
  TicketActivityDTO,
  TicketAnalyticsDTO,
  TicketDistributionDTO,
  TicketDistributionGroupBy,
  TicketDurationDTO,
  TicketSummaryResponseDTO,
} from "@/types/analytics.type";
import type { TeamDetailResponseDTO } from "@/types/team.type";

/* ==================================================
   Types
================================================== */

export interface DateRange {
  start_date?: string;
  end_date?: string;
}

export type ExportScope = "view" | "full";
export type CsvDataset =
  | "tickets"
  | "leaderboard"
  | "distributions"
  | "performance"
  | "activity_log";

export interface NameMaps {
  users: Map<string, string>;
  teams: Map<string, string>;
  categories: Map<string, string>;
}

export interface ViewState {
  performanceDimension: PerformanceDimensionType;
  performanceId: string;
  selectedAgentId?: string | null;
  selectedTicketId?: string | null;
  selectedTicketAgentId?: string;
}

export class ExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExportError";
  }
}

export interface ReportData {
  scope: ExportScope;
  range: DateRange;
  view: ViewState;
  names: NameMaps;
  generatedAt: Date;
  ticketSummary: TicketSummaryResponseDTO | null;
  distributions: Partial<
    Record<TicketDistributionGroupBy, TicketDistributionDTO[]>
  >;
  leaderboard: LeaderboardDTO[];
  agentScores: AgentScoreHistoryDTO[];
  performance: PerformanceMetricDTO | null;
  team: TeamDetailResponseDTO | null;
  selectedAgentHistory: AgentScoreHistoryDTO | null;
  tickets: TicketAnalyticsDTO[];
  selectedTicketDetail: {
    ticketId: string;
    duration: TicketDurationDTO | null;
    agentId?: string;
    agentDuration: TicketDurationDTO | null;
    activities: TicketActivityDTO[];
  } | null;
}

type Cell = string | number;

interface ReportTable {
  sheet: string;
  title: string;
  head: string[];
  body: Cell[][];
  excelOnly?: boolean;
}

/* ==================================================
   Helpers
================================================== */

const EMPTY_NAMES: NameMaps = {
  users: new Map(),
  teams: new Map(),
  categories: new Map(),
};

const resolveName = (map: Map<string, string>, id?: string | null): string =>
  id ? (map.get(id) ?? id) : "N/A";

const slaPct = (eligible: number, breached: number) =>
  eligible > 0
    ? `${(((eligible - breached) / eligible) * 100).toFixed(1)}%`
    : "N/A";

const ratePct = (num: number, den: number) =>
  den > 0 ? `${((num / den) * 100).toFixed(1)}%` : "N/A";

const scoreSources = (d: ReportData): AgentScoreHistoryDTO[] =>
  d.selectedAgentHistory ? [d.selectedAgentHistory] : d.agentScores;

const formatReportPeriod = (d: ReportData): string => {
  const today = toLocalDateInput(d.generatedAt);
  const end = d.range.end_date || today;

  let earliestMs = Infinity;
  const check = (iso?: string | null) => {
    if (!iso) return;
    const ms = new Date(iso).getTime();
    if (Number.isFinite(ms) && ms < earliestMs) earliestMs = ms;
  };

  d.tickets.forEach((t) => {
    check(t.created_at);
    check(t.resolved_at);
  });
  scoreSources(d).forEach((s) => {
    s.activity_breakdown.forEach((a) => check(a.occurred_at));
  });
  d.selectedTicketDetail?.activities.forEach((a) => check(a.occurred_at));

  const start =
    d.range.start_date ||
    (Number.isFinite(earliestMs) ? toLocalDateInput(new Date(earliestMs)) : end);

  return `${start} to ${end}`;
};

export function describeView(
  view: ViewState,
  names: NameMaps = EMPTY_NAMES,
): string {
  if (view.performanceId) {
    const label =
      view.performanceDimension === "TEAM"
        ? resolveName(names.teams, view.performanceId)
        : resolveName(names.users, view.performanceId);
    return `All tickets & leaderboard · ${view.performanceDimension === "TEAM" ? "Team" : "Agent"}: ${label}`;
  }
  return "All tickets & leaderboard";
}

/* ==================================================
   Load data (reuses React Query cache when fresh)
================================================== */

const STALE = 30_000;
const GROUPS: TicketDistributionGroupBy[] = ["status", "priority", "category"];

const cached = <T,>(
  qc: QueryClient,
  queryKey: readonly unknown[],
  queryFn: () => Promise<T>,
) => qc.fetchQuery({ queryKey, queryFn, staleTime: STALE });

export async function loadReportData(
  qc: QueryClient,
  scope: ExportScope,
  range: DateRange,
  view: ViewState,
  names: NameMaps = EMPTY_NAMES,
  options?: { needAllScores?: boolean },
): Promise<ReportData> {
  const effectiveRange: DateRange = scope === "full" ? {} : range;

  const fetchScores =
    scope === "full" ||
    Boolean(options?.needAllScores && !view.selectedAgentId);

  const perfQuery = view.performanceId
    ? {
        dimension_type: view.performanceDimension,
        dimension_id: view.performanceId,
        ...effectiveRange,
      }
    : null;

  const [
    leaderboard,
    agentScores,
    ticketSummary,
    tickets,
    performance,
    team,
    selectedAgentHistory,
    ...dists
  ] = await Promise.all([
    cached(qc, analyticsKeys.leaderboard(effectiveRange), () =>
      fetchLeaderboard(effectiveRange),
    ),
    fetchScores
      ? cached(qc, analyticsKeys.allAgentScores(effectiveRange), () =>
          fetchAllAgentScores(effectiveRange),
        )
      : Promise.resolve([]),
    cached(qc, analyticsKeys.ticketSummary(effectiveRange), () =>
      fetchTicketSummary(effectiveRange),
    ),
    cached(qc, analyticsKeys.tickets(effectiveRange), () =>
      fetchTicketAnalytics(effectiveRange),
    ),
    perfQuery
      ? cached(qc, analyticsKeys.performance(perfQuery), () =>
          fetchPerformanceMetrics(perfQuery),
        ).catch(() => null)
      : Promise.resolve(null),
    perfQuery && perfQuery.dimension_type === "TEAM"
      ? cached(qc, ["teams", "detail", perfQuery.dimension_id], () =>
          fetchTeamById(perfQuery.dimension_id),
        ).catch(() => null)
      : Promise.resolve(null),
    scope === "view" && view.selectedAgentId
      ? cached(
          qc,
          analyticsKeys.agentScoreHistory(view.selectedAgentId, effectiveRange),
          () => fetchAgentScoreHistory(view.selectedAgentId!, effectiveRange),
        ).catch(() => null)
      : Promise.resolve(null),
    ...GROUPS.map((g) => {
      const q = { ...effectiveRange, group_by: g };
      return cached(qc, analyticsKeys.ticketDistribution(q), () =>
        fetchTicketDistribution(q),
      );
    }),
  ]);

  let selectedTicketDetail: ReportData["selectedTicketDetail"] = null;
  if (scope === "view" && view.selectedTicketId) {
    const tId = view.selectedTicketId;
    const aId = view.selectedTicketAgentId?.trim() || "";
    const duration = await cached(qc, analyticsKeys.ticketDuration(tId), () =>
      fetchTicketDuration(tId),
    ).catch(() => null);

    const [agentDuration, activities] = aId
      ? await Promise.all([
          cached(qc, analyticsKeys.agentTicketDuration(tId, aId), () =>
            fetchAgentTicketDuration(tId, aId),
          ).catch(() => null),
          cached(qc, analyticsKeys.ticketAgentActivities(tId, aId), () =>
            fetchTicketActivities(tId, aId),
          ).catch(() => []),
        ])
      : [null, []];

    selectedTicketDetail = {
      ticketId: tId,
      duration,
      agentId: aId || undefined,
      agentDuration,
      activities,
    };
  }

  return {
    scope,
    range: effectiveRange,
    view,
    names,
    generatedAt: new Date(),
    ticketSummary,
    distributions: {
      status: dists[0].items,
      priority: dists[1].items,
      category: dists[2].items,
    },
    leaderboard,
    agentScores,
    performance,
    team,
    selectedAgentHistory,
    tickets,
    selectedTicketDetail,
  };
}

/* ==================================================
   Build tables (shared by PDF + Excel)
================================================== */

const DISTRIBUTION_META: Record<
  TicketDistributionGroupBy,
  { sheet: string; title: string; colLabel: string }
> = {
  status: {
    sheet: "Distribution - Status",
    title: "Ticket Distribution by Status",
    colLabel: "Status",
  },
  priority: {
    sheet: "Distribution - Priority",
    title: "Ticket Distribution by Priority",
    colLabel: "Priority",
  },
  category: {
    sheet: "Distribution - Category",
    title: "Ticket Distribution by Category",
    colLabel: "Category",
  },
};

const performanceRows = (p: PerformanceMetricDTO): Cell[][] => [
  ["Tickets received", p.tickets_received],
  ["Tickets acknowledged", p.tickets_acknowledged],
  ["Tickets resolved", p.tickets_resolved],
  ["Tickets forwarded", p.tickets_forwarded],
  ["Tickets escalated", p.tickets_escalated],
  ["Ack SLA eligible", p.acknowledgment_sla_eligible],
  ["Ack SLA breached", p.acknowledgment_sla_breached],
  [
    "Ack SLA compliance",
    slaPct(p.acknowledgment_sla_eligible, p.acknowledgment_sla_breached),
  ],
  ["Resolution SLA eligible", p.resolution_sla_eligible],
  ["Resolution SLA breached", p.resolution_sla_breached],
  [
    "Resolution SLA compliance",
    slaPct(p.resolution_sla_eligible, p.resolution_sla_breached),
  ],
];

export function buildTables(d: ReportData): ReportTable[] {
  const { ticketSummary: s, scope, view, names } = d;
  const tables: ReportTable[] = [];

  const overviewBody: Cell[][] = [
    [
      "Report Scope",
      scope === "full"
        ? "Full Report (no filters)"
        : `Filtered View (${describeView(view, names)})`,
    ],
    ["Period", formatReportPeriod(d)],
    ["Generated", d.generatedAt.toLocaleString()],
  ];

  if (s) {
    overviewBody.push(
      ["Total tickets", s.total_tickets],
      ["Resolved tickets", s.resolved_tickets],
      ["Unresolved tickets", s.unresolved_tickets],
      ["Resolution rate", ratePct(s.resolved_tickets, s.total_tickets)],
    );
  }

  tables.push({
    sheet: "Overview",
    title: "Report Overview",
    head: ["Metric", "Value"],
    body: overviewBody,
  });

  if (d.performance) {
    const entityName =
      d.performance.dimension_type === "TEAM"
        ? (names.teams.get(d.performance.dimension_id) ??
          d.team?.name ??
          d.performance.dimension_id)
        : resolveName(names.users, d.performance.dimension_id);

    tables.push({
      sheet: "Performance",
      title: `${d.performance.dimension_type === "TEAM" ? "Team" : "Agent"} Performance — ${entityName}`,
      head: ["Metric", "Value"],
      body: performanceRows(d.performance),
    });
  }

  if (d.team) {
    const teamName = d.team.name || resolveName(names.teams, d.team.id);
    tables.push({
      sheet: "Team Members",
      title: `Team Members — ${teamName} (${d.team.members.length})`,
      head: ["Member", "Joined At", "Status"],
      body: d.team.members.map((m) => [
        resolveName(names.users, m.user_id),
        formatDate(m.joined_at),
        m.is_active ? "Active" : "Inactive",
      ]),
    });
  }

  if (d.leaderboard.length > 0) {
    const activityCounts = new Map(
      d.agentScores.map((a) => [a.agent_id, a.activity_breakdown.length]),
    );
    const showCounts = d.agentScores.length > 0;

    tables.push({
      sheet: "Agent Leaderboard",
      title: "Agent Leaderboard",
      head: showCounts
        ? ["Rank", "Agent", "Points", "Activities"]
        : ["Rank", "Agent", "Points"],
      body: d.leaderboard.map((a) => {
        const base: Cell[] = [
          a.rank,
          resolveName(names.users, a.agent_id),
          a.total_points,
        ];
        return showCounts ? [...base, activityCounts.get(a.agent_id) ?? 0] : base;
      }),
    });
  }

  const logRows: Cell[][] = [];
  scoreSources(d).forEach((a) => {
    [...a.activity_breakdown]
      .sort((x, y) => y.occurred_at.localeCompare(x.occurred_at))
      .forEach((x) =>
        logRows.push([
          resolveName(names.users, a.agent_id),
          x.ticket_id,
          formatDateTime(x.occurred_at),
          x.activity_type,
          x.total_points,
        ]),
      );
  });

  if (logRows.length > 0) {
    tables.push({
      sheet: "Agent Activity Log",
      title: d.selectedAgentHistory
        ? `Activity Log — ${resolveName(names.users, d.selectedAgentHistory.agent_id)}`
        : "Agent Activity Log",
      head: ["Agent", "Ticket ID", "Occurred At", "Activity Type", "Points"],
      body: logRows,
      excelOnly: !d.selectedAgentHistory,
    });
  }

  GROUPS.forEach((g) => {
    const items = d.distributions[g];
    if (!items || items.length === 0) return;
    const total = items.reduce((sum, item) => sum + item.total, 0);
    const meta = DISTRIBUTION_META[g];

    tables.push({
      sheet: meta.sheet,
      title: meta.title,
      head: [meta.colLabel, "Tickets", "Share (%)"],
      body: items.map((item) => [
        g === "category" ? resolveName(names.categories, item.name) : item.name,
        item.total,
        ratePct(item.total, total),
      ]),
    });
  });

  if (d.tickets.length > 0) {
    tables.push({
      sheet: "Tickets",
      title: "Tickets",
      head: [
        "Ticket ID",
        "Category",
        "Priority",
        "Status",
        "Created By",
        "Resolved By",
        "Created At",
        "Resolved At",
        "Resolution Time",
      ],
      body: d.tickets.map((t) => {
        const resSeconds =
          t.resolved_at && t.created_at
            ? (new Date(t.resolved_at).getTime() -
                new Date(t.created_at).getTime()) /
              1000
            : null;
        return [
          t.ticket_id,
          resolveName(names.categories, t.category_id),
          t.priority,
          t.current_status,
          resolveName(names.users, t.created_by),
          t.resolved_by ? resolveName(names.users, t.resolved_by) : "N/A",
          formatDateTime(t.created_at),
          formatDateTime(t.resolved_at),
          formatDurationSeconds(resSeconds),
        ];
      }),
    });
  }

  if (d.selectedTicketDetail) {
    const td = d.selectedTicketDetail;
    const slaBody: Cell[][] = [
      ["Ticket ID", td.ticketId],
      [
        "Total Acknowledgment Time",
        formatDurationSeconds(td.duration?.total_acknowledgment_time_seconds),
      ],
      [
        "Total Hold Time",
        formatDurationSeconds(td.duration?.total_hold_time_seconds),
      ],
    ];

    if (td.agentId) {
      slaBody.push(
        ["Resolved By", resolveName(names.users, td.agentId)],
        [
          "Agent Acknowledgment Time",
          formatDurationSeconds(
            td.agentDuration?.total_acknowledgment_time_seconds,
          ),
        ],
        [
          "Agent Hold Time",
          formatDurationSeconds(td.agentDuration?.total_hold_time_seconds),
        ],
      );
    }

    tables.push({
      sheet: "Selected Ticket SLA",
      title: `Ticket SLA — ${td.ticketId}`,
      head: ["Metric", "Value"],
      body: slaBody,
    });

    if (td.activities.length > 0) {
      tables.push({
        sheet: "Ticket Activities",
        title: `Ticket Activities — ${td.ticketId}`,
        head: ["Occurred At", "Activity Type", "Agent", "Team", "Actor"],
        body: [...td.activities]
          .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at))
          .map((a) => [
            formatDateTime(a.occurred_at),
            a.activity_type,
            resolveName(names.users, a.agent_id),
            resolveName(names.teams, a.team_id),
            resolveName(names.users, a.actor_id),
          ]),
      });
    }
  }

  return tables;
}

/* ==================================================
   Download helpers
================================================== */

const fileBase = (d: ReportData, suffix?: string) => {
  const prefix = d.scope === "full" ? "full_report" : "filtered_report";
  const period = `${d.range.start_date || "all"}_to_${d.range.end_date || "now"}`;
  return suffix ? `${prefix}_${suffix}_${period}` : `${prefix}_${period}`;
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

const csvCell = (value: Cell): string => {
  if (typeof value === "number") return String(value);
  const str = value ?? "";
  const safe = /^[=+@\t\r]|^-(?!$)/.test(str) ? `'${str}` : str;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/* ==================================================
   CSV
================================================== */

export function exportCsv(d: ReportData, dataset: CsvDataset) {
  let head: string[] = [];
  let body: Cell[][] = [];

  if (dataset === "tickets") {
    const t = buildTables(d).find((x) => x.sheet === "Tickets");
    head = t?.head ?? [
      "Ticket ID",
      "Category",
      "Priority",
      "Status",
      "Created By",
      "Resolved By",
      "Created At",
      "Resolved At",
      "Resolution Time",
    ];
    body = t?.body ?? [];
  } else if (dataset === "leaderboard") {
    const t = buildTables(d).find((x) => x.sheet === "Agent Leaderboard");
    head = t?.head ?? ["Rank", "Agent", "Points"];
    body = t?.body ?? [];
  } else if (dataset === "performance") {
    if (!d.performance) {
      throw new ExportError(
        "Select an agent or team first to export performance metrics.",
      );
    }
    const entityName =
      d.performance.dimension_type === "TEAM"
        ? (names.teams.get(d.performance.dimension_id) ??
          d.team?.name ??
          d.performance.dimension_id)
        : resolveName(d.names.users, d.performance.dimension_id);
    head = ["Type", "Entity", "Metric", "Value"];
    body = performanceRows(d.performance).map(([metric, val]) => [
      d.performance!.dimension_type,
      entityName,
      metric,
      val,
    ]);
  } else if (dataset === "distributions") {
    head = ["Group", "Name", "Tickets", "Share (%)"];
    GROUPS.forEach((g) => {
      const items = d.distributions[g] ?? [];
      const total = items.reduce((sum, item) => sum + item.total, 0);
      items.forEach((item) => {
        body.push([
          g,
          g === "category"
            ? resolveName(d.names.categories, item.name)
            : item.name,
          item.total,
          ratePct(item.total, total),
        ]);
      });
    });
  } else if (dataset === "activity_log") {
    const t = buildTables(d).find((x) => x.sheet === "Agent Activity Log");
    head = t?.head ?? [
      "Agent",
      "Ticket ID",
      "Occurred At",
      "Activity Type",
      "Points",
    ];
    body = t?.body ?? [];
  }

  if (body.length === 0) {
    throw new ExportError(`No ${dataset.replace("_", " ")} data to export.`);
  }

  const lines = [head, ...body].map((row) => row.map(csvCell).join(","));
  downloadBlob(
    new Blob(["\uFEFF" + lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    }),
    `${fileBase(d, dataset)}.csv`,
  );
}

/* ==================================================
   Excel (exceljs)
================================================== */

export async function exportExcel(d: ReportData) {
  const mod = await import("exceljs");
  const ExcelJS = (mod as { default?: typeof import("exceljs") }).default ?? mod;
  const wb = new ExcelJS.Workbook();
  wb.created = d.generatedAt;

  buildTables(d).forEach((t) => {
    const ws = wb.addWorksheet(t.sheet.slice(0, 31));
    const header = ws.addRow(t.head);
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.eachCell((c) => {
      c.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF2563EB" },
      };
    });
    t.body.forEach((r) => ws.addRow(r));

    ws.columns.forEach((col) => {
      let max = 12;
      col.eachCell?.({ includeEmpty: false }, (c) => {
        max = Math.min(60, Math.max(max, String(c.value ?? "").length + 3));
      });
      col.width = max;
    });

    ws.views = [{ state: "frozen", ySplit: 1 }];
    if (t.body.length > 0) {
      ws.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: t.head.length },
      };
    }
  });

  const buffer = await wb.xlsx.writeBuffer();
  downloadBlob(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `${fileBase(d)}.xlsx`,
  );
}

/* ==================================================
   PDF (jspdf + jspdf-autotable)
================================================== */

export async function exportPdf(d: ReportData) {
  const { jsPDF } = await import("jspdf");
  const autoTableMod = await import("jspdf-autotable");
  const autoTable =
    (autoTableMod as { default?: typeof import("jspdf-autotable").default })
      .default ?? autoTableMod;

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const margin = 40;
  const pageW = doc.internal.pageSize.getWidth();

  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(
    d.scope === "full"
      ? "Support Analytics — Full Report"
      : `Support Analytics — ${describeView(d.view, d.names)}`,
    margin,
    48,
  );
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Period: ${formatReportPeriod(d)}   |   Generated: ${d.generatedAt.toLocaleString()}`,
    margin,
    66,
  );

  let y = 90;
  const tables = buildTables(d).filter((t) => !t.excelOnly);

  tables.forEach((t) => {
    const pageH = doc.internal.pageSize.getHeight();
    if (y > pageH - 120) {
      doc.addPage();
      y = 48;
    }

    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(t.title, margin, y);

    (autoTable as (...args: unknown[]) => void)(doc, {
      startY: y + 8,
      head: [t.head],
      body: t.body.length ? t.body : [["No data"]],
      margin: { left: margin, right: margin },
      styles: { fontSize: t.head.length > 8 ? 7 : 9, cellPadding: 4 },
      headStyles: { fillColor: [37, 99, 235], textColor: 255 },
      alternateRowStyles: { fillColor: [241, 245, 249] },
    });

    y =
      ((doc as { lastAutoTable?: { finalY?: number } }).lastAutoTable
        ?.finalY ?? y + 40) + 26;
  });

  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${i} of ${total}`,
      pageW - margin,
      doc.internal.pageSize.getHeight() - 20,
      { align: "right" },
    );
  }

  doc.save(`${fileBase(d)}.pdf`);
}
