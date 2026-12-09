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

import type {
  AgentScoreHistoryDTO,
  LeaderboardDTO,
  PerformanceMetricDTO,
  TicketActivityDTO,
  TicketAnalyticsDTO,
  TicketDistributionDTO,
  TicketDistributionGroupBy,
  TicketDurationDTO,
  TicketSummaryResponseDTO,
} from "@/types/analytics.type";

/* ==================================================
   Types
================================================== */

export interface DateRange {
  start_date?: string;
  end_date?: string;
}

export type ExportScope = "view" | "full";
export type ReportTabKey = "agents" | "tickets" | "teams";

export interface ViewState {
  tab: ReportTabKey;
  selectedAgentId: string | null;
  ticketUserId: string;
  ticketGroupBy: TicketDistributionGroupBy;
  selectedTicketId: string | null;
  selectedTicketAgentId: string;
  teamId: string;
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
  generatedAt: Date;
  leaderboard: LeaderboardDTO[];
  agentScores: AgentScoreHistoryDTO[];
  agentPerformance: Record<string, PerformanceMetricDTO | null>;
  selectedAgentDetail?: {
    agentId: string;
    history: AgentScoreHistoryDTO | null;
    performance: PerformanceMetricDTO | null;
  };
  ticketSummary: TicketSummaryResponseDTO | null;
  distributions: Partial<
    Record<TicketDistributionGroupBy, TicketDistributionDTO[]>
  >;
  tickets: TicketAnalyticsDTO[];
  selectedTicketDetail?: {
    ticketId: string;
    duration: TicketDurationDTO | null;
    agentId?: string;
    agentDuration?: TicketDurationDTO | null;
    activities?: TicketActivityDTO[];
  };
  team: { id: string; performance: PerformanceMetricDTO } | null;
}

type Cell = string | number;

interface ReportTable {
  sheet: string; // Excel sheet name (max 31 chars)
  title: string; // PDF section heading
  head: string[];
  body: Cell[][];
  excelOnly?: boolean;
}

/* ==================================================
   View description helper
================================================== */

export function describeView(view: ViewState): string {
  if (view.tab === "agents") {
    return view.selectedAgentId
      ? `Agent Report (${view.selectedAgentId})`
      : "Agent Leaderboard & Performance";
  }
  if (view.tab === "tickets") {
    const parts = [
      view.ticketUserId ? `User ${view.ticketUserId}` : "All Tickets",
      `grouped by ${view.ticketGroupBy}`,
    ];
    if (view.selectedTicketId) {
      parts.push(`Ticket ${view.selectedTicketId}`);
    }
    return parts.join(" · ");
  }
  return view.teamId ? `Team Report (${view.teamId})` : "Team Report";
}

/* ==================================================
   Load data (reuses React Query cache when fresh)
================================================== */

const STALE = 30_000;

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
): Promise<ReportData> {
  const effectiveRange: DateRange = scope === "full" ? {} : range;

  // ------------------------------------------------
  // FULL REPORT (all agents, all tickets, all 3 distributions, optional team)
  // ------------------------------------------------
  if (scope === "full") {
    const groups: TicketDistributionGroupBy[] = [
      "status",
      "priority",
      "category",
    ];

    const [leaderboard, agentScores, ticketSummary, tickets, ...dists] =
      await Promise.all([
        cached(qc, analyticsKeys.leaderboard(effectiveRange), () =>
          fetchLeaderboard(effectiveRange),
        ),
        cached(qc, analyticsKeys.allAgentScores(effectiveRange), () =>
          fetchAllAgentScores(effectiveRange),
        ),
        cached(qc, analyticsKeys.ticketSummary(effectiveRange), () =>
          fetchTicketSummary(effectiveRange),
        ),
        cached(qc, analyticsKeys.tickets(effectiveRange), () =>
          fetchTicketAnalytics(effectiveRange),
        ),
        ...groups.map((g) => {
          const q = { ...effectiveRange, group_by: g };
          return cached(qc, analyticsKeys.ticketDistribution(q), () =>
            fetchTicketDistribution(q),
          );
        }),
      ]);

    const perfEntries = await Promise.all(
      leaderboard.map(async (a) => {
        const q = {
          dimension_type: "AGENT" as const,
          dimension_id: a.agent_id,
          ...effectiveRange,
        };
        try {
          const p = await cached(qc, analyticsKeys.performance(q), () =>
            fetchPerformanceMetrics(q),
          );
          return [a.agent_id, p] as const;
        } catch {
          return [a.agent_id, null] as const;
        }
      }),
    );

    let team: ReportData["team"] = null;
    if (view.teamId) {
      const q = {
        dimension_type: "TEAM" as const,
        dimension_id: view.teamId,
        ...effectiveRange,
      };
      try {
        const performance = await cached(qc, analyticsKeys.performance(q), () =>
          fetchPerformanceMetrics(q),
        );
        team = { id: view.teamId, performance };
      } catch {
        team = null;
      }
    }

    return {
      scope,
      range: effectiveRange,
      view,
      generatedAt: new Date(),
      leaderboard,
      agentScores,
      agentPerformance: Object.fromEntries(perfEntries),
      ticketSummary,
      distributions: {
        status: dists[0].items,
        priority: dists[1].items,
        category: dists[2].items,
      },
      tickets,
      team,
    };
  }

  // ------------------------------------------------
  // CURRENT VIEW: AGENTS TAB
  // ------------------------------------------------
  if (view.tab === "agents") {
    const [leaderboard, agentScores] = await Promise.all([
      cached(qc, analyticsKeys.leaderboard(effectiveRange), () =>
        fetchLeaderboard(effectiveRange),
      ),
      cached(qc, analyticsKeys.allAgentScores(effectiveRange), () =>
        fetchAllAgentScores(effectiveRange),
      ),
    ]);

    const perfEntries = await Promise.all(
      leaderboard.map(async (a) => {
        const q = {
          dimension_type: "AGENT" as const,
          dimension_id: a.agent_id,
          ...effectiveRange,
        };
        try {
          const p = await cached(qc, analyticsKeys.performance(q), () =>
            fetchPerformanceMetrics(q),
          );
          return [a.agent_id, p] as const;
        } catch {
          return [a.agent_id, null] as const;
        }
      }),
    );

    let selectedAgentDetail: ReportData["selectedAgentDetail"];
    if (view.selectedAgentId) {
      const agentId = view.selectedAgentId;
      const perfQuery = {
        dimension_type: "AGENT" as const,
        dimension_id: agentId,
        ...effectiveRange,
      };
      const [history, performance] = await Promise.all([
        cached(qc, analyticsKeys.agentScoreHistory(agentId, effectiveRange), () =>
          fetchAgentScoreHistory(agentId, effectiveRange),
        ).catch(() => null),
        cached(qc, analyticsKeys.performance(perfQuery), () =>
          fetchPerformanceMetrics(perfQuery),
        ).catch(() => null),
      ]);
      selectedAgentDetail = { agentId, history, performance };
    }

    return {
      scope,
      range: effectiveRange,
      view,
      generatedAt: new Date(),
      leaderboard,
      agentScores,
      agentPerformance: Object.fromEntries(perfEntries),
      selectedAgentDetail,
      ticketSummary: null,
      distributions: {},
      tickets: [],
      team: null,
    };
  }

  // ------------------------------------------------
  // CURRENT VIEW: TICKETS TAB
  // ------------------------------------------------
  if (view.tab === "tickets") {
    const ticketQuery = {
      ...effectiveRange,
      ...(view.ticketUserId ? { user_id: view.ticketUserId } : {}),
    };
    const distQuery = {
      ...ticketQuery,
      group_by: view.ticketGroupBy,
    };

    const [ticketSummary, distRes, tickets] = await Promise.all([
      cached(qc, analyticsKeys.ticketSummary(ticketQuery), () =>
        fetchTicketSummary(ticketQuery),
      ),
      cached(qc, analyticsKeys.ticketDistribution(distQuery), () =>
        fetchTicketDistribution(distQuery),
      ),
      cached(qc, analyticsKeys.tickets(ticketQuery), () =>
        fetchTicketAnalytics(ticketQuery),
      ),
    ]);

    let selectedTicketDetail: ReportData["selectedTicketDetail"];
    if (view.selectedTicketId) {
      const tId = view.selectedTicketId;
      const aId = view.selectedTicketAgentId.trim();

      const duration = await cached(
        qc,
        analyticsKeys.ticketDuration(tId),
        () => fetchTicketDuration(tId),
      ).catch(() => null);

      let agentDuration: TicketDurationDTO | null = null;
      let activities: TicketActivityDTO[] = [];

      if (aId) {
        [agentDuration, activities] = await Promise.all([
          cached(qc, analyticsKeys.agentTicketDuration(tId, aId), () =>
            fetchAgentTicketDuration(tId, aId),
          ).catch(() => null),
          cached(qc, analyticsKeys.ticketAgentActivities(tId, aId), () =>
            fetchTicketActivities(tId, aId),
          ).catch(() => []),
        ]);
      }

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
      generatedAt: new Date(),
      leaderboard: [],
      agentScores: [],
      agentPerformance: {},
      ticketSummary,
      distributions: {
        [view.ticketGroupBy]: distRes.items,
      },
      tickets,
      selectedTicketDetail,
      team: null,
    };
  }

  // ------------------------------------------------
  // CURRENT VIEW: TEAMS TAB
  // ------------------------------------------------
  if (!view.teamId) {
    throw new ExportError(
      "Enter a Team ID first, or switch to 'Full report' to export everything.",
    );
  }

  const teamQuery = {
    dimension_type: "TEAM" as const,
    dimension_id: view.teamId,
    ...effectiveRange,
  };
  const performance = await cached(
    qc,
    analyticsKeys.performance(teamQuery),
    () => fetchPerformanceMetrics(teamQuery),
  );

  return {
    scope,
    range: effectiveRange,
    view,
    generatedAt: new Date(),
    leaderboard: [],
    agentScores: [],
    agentPerformance: {},
    ticketSummary: null,
    distributions: {},
    tickets: [],
    team: { id: view.teamId, performance },
  };
}

/* ==================================================
   Build tables (shared by PDF + Excel)
================================================== */

const dt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString() : "-");

const dur = (seconds?: number | null) => {
  if (seconds == null) return "-";
  const s = Math.round(seconds);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${sec}s`;
  return `${sec}s`;
};

const slaPct = (eligible: number, breached: number) =>
  eligible > 0 ? `${((1 - breached / eligible) * 100).toFixed(1)}%` : "-";

const ratePct = (num: number, den: number) =>
  den > 0 ? `${((num / den) * 100).toFixed(1)}%` : "-";

const perfRows = (p: PerformanceMetricDTO): Cell[][] => [
  ["Tickets received", p.tickets_received],
  ["Tickets acknowledged", p.tickets_acknowledged],
  ["Tickets resolved", p.tickets_resolved],
  ["Tickets forwarded", p.tickets_forwarded],
  ["Tickets escalated", p.tickets_escalated],
  ["Acknowledgment SLA eligible", p.acknowledgment_sla_eligible],
  ["Acknowledgment SLA breached", p.acknowledgment_sla_breached],
  [
    "Acknowledgment SLA compliance",
    slaPct(p.acknowledgment_sla_eligible, p.acknowledgment_sla_breached),
  ],
  ["Resolution SLA eligible", p.resolution_sla_eligible],
  ["Resolution SLA breached", p.resolution_sla_breached],
  [
    "Resolution SLA compliance",
    slaPct(p.resolution_sla_eligible, p.resolution_sla_breached),
  ],
];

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

export function buildTables(d: ReportData): ReportTable[] {
  const { range, ticketSummary: s, scope, view } = d;
  const tables: ReportTable[] = [];

  // 1. Overview Table
  const overviewBody: Cell[][] = [
    ["Report Scope", scope === "full" ? "Full Summary Report" : `Current View (${describeView(view)})`],
    ["Period", `${range.start_date || "Beginning"} to ${range.end_date || "Today"}`],
    ["Generated", d.generatedAt.toLocaleString()],
  ];

  if (scope === "view" && view.tab === "tickets" && view.ticketUserId) {
    overviewBody.push(["Filtered User ID", view.ticketUserId]);
  }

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

  // 2. Agents Tables
  if (d.leaderboard.length > 0 || d.agentScores.length > 0) {
    const activityCount = new Map(
      d.agentScores.map((a) => [a.agent_id, a.activity_breakdown.length]),
    );

    tables.push({
      sheet: "Agent Leaderboard",
      title: "Agent Leaderboard & SLA Performance",
      head: [
        "Rank",
        "Agent ID",
        "Points",
        "Activities",
        "Received",
        "Ack.",
        "Resolved",
        "Forwarded",
        "Escalated",
        "Ack SLA",
        "Res SLA",
      ],
      body: d.leaderboard.map((a) => {
        const p = d.agentPerformance[a.agent_id];
        return [
          a.rank,
          a.agent_id,
          a.total_points,
          activityCount.get(a.agent_id) ?? 0,
          p?.tickets_received ?? "-",
          p?.tickets_acknowledged ?? "-",
          p?.tickets_resolved ?? "-",
          p?.tickets_forwarded ?? "-",
          p?.tickets_escalated ?? "-",
          p
            ? slaPct(p.acknowledgment_sla_eligible, p.acknowledgment_sla_breached)
            : "-",
          p ? slaPct(p.resolution_sla_eligible, p.resolution_sla_breached) : "-",
        ];
      }),
    });

    const scoresToSummarize = d.selectedAgentDetail?.history
      ? [d.selectedAgentDetail.history]
      : d.agentScores;

    const byType: Cell[][] = [];
    scoresToSummarize.forEach((a) => {
      const map = new Map<string, { points: number; count: number }>();
      a.activity_breakdown.forEach((x) => {
        const cur = map.get(x.activity_type) ?? { points: 0, count: 0 };
        map.set(x.activity_type, {
          points: cur.points + x.total_points,
          count: cur.count + 1,
        });
      });
      [...map.entries()]
        .sort((x, y) => y[1].points - x[1].points)
        .forEach(([type, v]) =>
          byType.push([a.agent_id, type, v.count, v.points]),
        );
    });

    if (byType.length > 0) {
      tables.push({
        sheet: "Agent Points by Activity",
        title: d.selectedAgentDetail
          ? `Points by Activity Type (${d.selectedAgentDetail.agentId})`
          : "Agent Points by Activity Type",
        head: ["Agent ID", "Activity Type", "Count", "Total Points"],
        body: byType,
      });
    }

    const log: Cell[][] = [];
    scoresToSummarize.forEach((a) =>
      [...a.activity_breakdown]
        .sort((x, y) => y.occurred_at.localeCompare(x.occurred_at))
        .forEach((x) =>
          log.push([
            a.agent_id,
            dt(x.occurred_at),
            x.activity_type,
            x.total_points,
          ]),
        ),
    );

    if (log.length > 0) {
      tables.push({
        sheet: "Agent Activity Log",
        title: d.selectedAgentDetail
          ? `Activity Log (${d.selectedAgentDetail.agentId})`
          : "Agent Activity Log",
        head: ["Agent ID", "Occurred At", "Activity Type", "Points"],
        body: log,
        excelOnly: !d.selectedAgentDetail, // include in PDF when viewing a specific agent
      });
    }
  }

  // 3. Separate Ticket Distribution Tables (one per grouping)
  (["status", "priority", "category"] as const).forEach((g) => {
    const items = d.distributions[g];
    if (!items || items.length === 0) return;

    const total = items.reduce((sum, item) => sum + item.total, 0);
    const meta = DISTRIBUTION_META[g];

    tables.push({
      sheet: meta.sheet,
      title: meta.title,
      head: [meta.colLabel, "Tickets", "Share (%)"],
      body: items.map((item) => [
        item.name,
        item.total,
        ratePct(item.total, total),
      ]),
    });
  });

  // 4. Tickets Table
  if (d.tickets.length > 0 || (scope === "view" && view.tab === "tickets")) {
    tables.push({
      sheet: "Tickets",
      title: view.ticketUserId
        ? `Tickets (Filtered by User: ${view.ticketUserId})`
        : "Tickets",
      head: [
        "Ticket ID",
        "Category",
        "Priority",
        "Status",
        "Created By",
        "Created At",
        "Resolved At",
        "Resolved By",
      ],
      body: d.tickets.map((t) => [
        t.ticket_id,
        t.category_id,
        t.priority,
        t.current_status,
        t.created_by,
        dt(t.created_at),
        dt(t.resolved_at),
        t.resolved_by ?? "-",
      ]),
    });
  }

  // 5. Selected Ticket SLA & Agent Activity Timeline
  if (d.selectedTicketDetail) {
    const td = d.selectedTicketDetail;
    const slaBody: Cell[][] = [
      ["Ticket ID", td.ticketId],
      [
        "Total Acknowledgment Time",
        dur(td.duration?.total_acknowledgment_time_seconds),
      ],
      ["Total Hold Time", dur(td.duration?.total_hold_time_seconds)],
    ];

    if (td.agentId) {
      slaBody.push(
        ["Agent ID", td.agentId],
        [
          "Agent Acknowledgment Time",
          dur(td.agentDuration?.total_acknowledgment_time_seconds),
        ],
        [
          "Agent Hold Time",
          dur(td.agentDuration?.total_hold_time_seconds),
        ],
      );
    }

    tables.push({
      sheet: "Selected Ticket SLA",
      title: `Ticket SLA Summary (${td.ticketId})`,
      head: ["Metric", "Value"],
      body: slaBody,
    });

    if (td.activities && td.activities.length > 0) {
      tables.push({
        sheet: "Ticket Activity Timeline",
        title: `Ticket Activity Timeline (${td.ticketId})`,
        head: ["Occurred At", "Activity Type", "Agent ID", "Team ID", "Actor ID"],
        body: [...td.activities]
          .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at))
          .map((a) => [
            dt(a.occurred_at),
            a.activity_type,
            a.agent_id ?? "-",
            a.team_id ?? "-",
            a.actor_id ?? "-",
          ]),
      });
    }
  }

  // 6. Team Report Table
  if (d.team) {
    tables.push({
      sheet: "Team Report",
      title: `Team Performance Report (${d.team.id})`,
      head: ["Metric", "Value"],
      body: perfRows(d.team.performance),
    });
  }

  return tables;
}

/* ==================================================
   Helpers
================================================== */

const fileBase = (d: ReportData) => {
  const prefix = d.scope === "full" ? "full_report" : `${d.view.tab}_report`;
  return `${prefix}_${d.range.start_date || "all"}_to_${d.range.end_date || "now"}`;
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

  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text(
    d.scope === "full"
      ? "Support Analytics — Full Report"
      : `Support Analytics — ${describeView(d.view)}`,
    margin,
    50,
  );
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Period: ${d.range.start_date || "Beginning"} to ${d.range.end_date || "Today"}   |   Generated: ${d.generatedAt.toLocaleString()}`,
    margin,
    68,
  );

  let y = 92;
  const tables = buildTables(d).filter((t) => !t.excelOnly);

  tables.forEach((t) => {
    const pageH = doc.internal.pageSize.getHeight();
    if (y > pageH - 120) {
      doc.addPage();
      y = 50;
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
        ?.finalY ?? y + 40) + 28;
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