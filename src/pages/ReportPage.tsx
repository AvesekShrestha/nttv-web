import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Ticket,
  TrendingUp,
  Trophy,
  Users,
  X,
} from "lucide-react";

import {
  useAgentScoreHistoryQuery,
  useAgentTicketDurationQuery,
  useLeaderboardQuery,
  usePerformanceMetricsQuery,
  useTicketActivitiesQuery,
  useTicketAnalyticsQuery,
  useTicketDistributionQuery,
  useTicketDurationQuery,
  useTicketsLocation,
  useTicketSummaryQuery,
} from "@/api/analytics.api";
import { useCategoriesQuery } from "@/api/category.api";
import { useTeamsQuery } from "@/api/team.api";
import { useUsersByIdsQuery, useUsersQuery } from "@/api/user.api";
import DashboardCard from "@/components/custom/DashboardCard";
import DataTable from "@/components/custom/DataTable";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import TicketHeatmap from "@/components/custom/Heatmap";
import PageHeader from "@/components/custom/PageHeader";
import AnalyticsPieChart from "@/components/custom/PieChart";
import ReportExportHeader from "@/components/custom/ReportExportHeader";
import {
  formatDate,
  formatDateTime,
  formatDurationBetween,
  formatDurationSeconds,
  toLocalDateInput,
} from "@/lib/date.formater";
import type { NameMaps } from "@/lib/reportExport";
import { getPriorityStyle, getStatusStyle } from "@/lib/ticket.style";
import type {
  LeaderboardDTO,
  PerformanceDimensionType,
  TicketAnalyticsDTO,
  TicketDistributionDTO,
} from "@/types/analytics.type";
import type { Column } from "@/types/table.type";

type DatePreset = "all" | "7d" | "30d" | "custom";

const TICKET_PAGE_SIZE = 10;
const LEADERBOARD_PAGE_SIZE = 10;

const STATUS_COLORS: Record<string, string> = {
  RESOLVED: "var(--success)",
  COMPLETED: "var(--success)",
  CLOSED: "var(--success)",
  INPROCESS: "var(--chart-1)",
  IN_PROGRESS: "var(--chart-1)",
  ACKNOWLEDGED: "var(--chart-1)",
  ASSIGNED: "var(--chart-1)",
  FORWARDED: "var(--warning)",
  ESCALATED: "var(--warning)",
  NEW: "var(--muted-foreground)",
};

const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: "var(--destructive)",
  URGENT: "var(--destructive)",
  HIGH: "var(--warning)",
  MEDIUM: "var(--chart-1)",
  LOW: "var(--muted-foreground)",
};

const shortId = (id: string) => (id.length > 10 ? `${id.slice(0, 8)}...` : id);

const groupTopItems = (
  items: TicketDistributionDTO[],
  limit = 5,
): TicketDistributionDTO[] => {
  const sorted = [...items].sort((a, b) => b.total - a.total);
  if (sorted.length <= limit) return sorted;
  const head = sorted.slice(0, limit - 1);
  const otherTotal = sorted
    .slice(limit - 1)
    .reduce((sum, item) => sum + item.total, 0);
  return otherTotal > 0 ? [...head, { name: "Other", total: otherTotal }] : head;
};

function SideDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border bg-card shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border p-5">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-foreground">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}

function SlaCard({
  label,
  eligible,
  breached,
}: {
  label: string;
  eligible: number;
  breached: number;
}) {
  const compliance =
    eligible > 0 ? ((eligible - breached) / eligible) * 100 : null;
  const barColor =
    compliance == null
      ? "bg-muted-foreground/30"
      : compliance >= 90
        ? "bg-success"
        : compliance >= 75
          ? "bg-warning"
          : "bg-destructive";

  return (
    <div className="rounded-xl border border-border bg-background/60 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <span
          className={`text-lg font-bold tabular-nums ${
            compliance == null
              ? "text-muted-foreground"
              : breached > 0
                ? "text-destructive"
                : "text-success"
          }`}
        >
          {compliance == null ? "N/A" : `${compliance.toFixed(1)}%`}
        </span>
      </div>
      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${compliance ?? 0}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground tabular-nums">
        {eligible === 0
          ? "No eligible tickets in this period"
          : `${breached} breached of ${eligible} eligible`}
      </p>
    </div>
  );
}

export default function ReportPage() {
  const [preset, setPreset] = useState<DatePreset>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [perfDimension, setPerfDimension] =
    useState<PerformanceDimensionType>("AGENT");
  const [manualPerfId, setManualPerfId] = useState("");

  const [leaderboardPage, setLeaderboardPage] = useState(1);
  const [ticketPage, setTicketPage] = useState(1);

  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] =
    useState<TicketAnalyticsDTO | null>(null);

  const rangeValid = !startDate || !endDate || startDate <= endDate;

  const dateRange = useMemo(
    () => ({
      start_date: startDate || undefined,
      end_date: endDate || undefined,
    }),
    [startDate, endDate],
  );

  const applyPreset = (next: Exclude<DatePreset, "custom">) => {
    setPreset(next);
    setTicketPage(1);
    setLeaderboardPage(1);
    if (next === "all") {
      setStartDate("");
      setEndDate("");
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - (next === "7d" ? 6 : 29));
    setStartDate(toLocalDateInput(start));
    setEndDate(toLocalDateInput(end));
  };

  // Lookup lists for dropdowns & name resolution
  const usersQuery = useUsersQuery({ page: 1, limit: 100 });
  const teamsQuery = useTeamsQuery({ page: 1, limit: 100 });
  const categoriesQuery = useCategoriesQuery({ page: 1, limit: 100 });

  // Core analytics queries
  const summaryQuery = useTicketSummaryQuery(dateRange, rangeValid);
  const statusDistQuery = useTicketDistributionQuery(
    { ...dateRange, group_by: "status" },
    rangeValid,
  );
  const priorityDistQuery = useTicketDistributionQuery(
    { ...dateRange, group_by: "priority" },
    rangeValid,
  );
  const categoryDistQuery = useTicketDistributionQuery(
    { ...dateRange, group_by: "category" },
    rangeValid,
  );
  const leaderboardQuery = useLeaderboardQuery(dateRange, rangeValid);
  const ticketsQuery = useTicketAnalyticsQuery(dateRange, rangeValid);
  const locationsQuery = useTicketsLocation();

  const users = useMemo(
    () => usersQuery.data?.items ?? [],
    [usersQuery.data],
  );
  const teams = useMemo(
    () => teamsQuery.data?.items ?? [],
    [teamsQuery.data],
  );
  const categories = useMemo(
    () => categoriesQuery.data?.items ?? [],
    [categoriesQuery.data],
  );
  const leaderboard = useMemo(
    () => leaderboardQuery.data ?? [],
    [leaderboardQuery.data],
  );
  const tickets = useMemo(
    () => ticketsQuery.data ?? [],
    [ticketsQuery.data],
  );

  // Auto-select top leaderboard agent (or first team) when none explicitly picked
  const activePerfId = useMemo(() => {
    if (manualPerfId) return manualPerfId;
    if (perfDimension === "AGENT") return leaderboard[0]?.agent_id ?? "";
    return teams[0]?.id ?? "";
  }, [manualPerfId, perfDimension, leaderboard, teams]);

  const selectedTeam = useMemo(
    () =>
      perfDimension === "TEAM"
        ? (teams.find((t) => t.id === activePerfId) ?? null)
        : null,
    [perfDimension, teams, activePerfId],
  );

  const performanceQuery = usePerformanceMetricsQuery(
    {
      dimension_type: perfDimension,
      dimension_id: activePerfId,
      ...dateRange,
    },
    rangeValid && Boolean(activePerfId),
  );

  // Drill-down queries (lazy)
  const resolvedAgentId = selectedTicket?.resolved_by ?? "";

  const agentHistoryQuery = useAgentScoreHistoryQuery(
    selectedAgentId ?? "",
    dateRange,
    rangeValid && Boolean(selectedAgentId),
  );
  const ticketDurationQuery = useTicketDurationQuery(
    selectedTicket?.ticket_id ?? "",
    Boolean(selectedTicket),
  );
  const agentTicketDurationQuery = useAgentTicketDurationQuery(
    selectedTicket?.ticket_id ?? "",
    resolvedAgentId,
    Boolean(selectedTicket && resolvedAgentId),
  );
  const ticketActivitiesQuery = useTicketActivitiesQuery(
    selectedTicket?.ticket_id ?? "",
    resolvedAgentId,
    Boolean(selectedTicket && resolvedAgentId),
  );

  // Name maps (resolve any IDs outside first 100 users via useUsersByIdsQuery)
  const baseUserMap = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => map.set(u.id, u.username));
    return map;
  }, [users]);

  const missingUserIds = useMemo(() => {
    const ids = new Set<string>();
    leaderboard.forEach((a) => {
      if (a.agent_id && !baseUserMap.has(a.agent_id)) ids.add(a.agent_id);
    });
    tickets.forEach((t) => {
      if (t.created_by && !baseUserMap.has(t.created_by)) ids.add(t.created_by);
      if (t.resolved_by && !baseUserMap.has(t.resolved_by)) {
        ids.add(t.resolved_by);
      }
    });
    selectedTeam?.members.forEach((m) => {
      if (m.user_id && !baseUserMap.has(m.user_id)) ids.add(m.user_id);
    });
    return Array.from(ids);
  }, [leaderboard, tickets, selectedTeam, baseUserMap]);

  const { userNameMap: fetchedUserMap } = useUsersByIdsQuery(missingUserIds);

  const nameMaps = useMemo<NameMaps>(() => {
    const userMap = new Map(baseUserMap);
    fetchedUserMap.forEach((name, id) => userMap.set(id, name));

    const teamMap = new Map<string, string>();
    teams.forEach((t) => teamMap.set(t.id, t.name));

    const categoryMap = new Map<string, string>();
    categories.forEach((c) => categoryMap.set(c.id, c.name));

    return { users: userMap, teams: teamMap, categories: categoryMap };
  }, [baseUserMap, fetchedUserMap, teams, categories]);

  const userName = (id?: string | null) =>
    id ? (nameMaps.users.get(id) ?? shortId(id)) : "—";

  const categoryChartData = useMemo(() => {
    const mapped = (categoryDistQuery.data?.items ?? []).map((item) => ({
      name: nameMaps.categories.get(item.name) ?? item.name,
      total: item.total,
    }));
    return groupTopItems(mapped, 5);
  }, [categoryDistQuery.data, nameMaps.categories]);

  const summary = summaryQuery.data;
  const resolutionRate =
    summary && summary.total_tickets > 0
      ? `${((summary.resolved_tickets / summary.total_tickets) * 100).toFixed(1)}%`
      : "—";

  const agentOptions = useMemo(() => {
    const list = users.filter((u) => u.role.toLowerCase() === "agent");
    return list.length > 0 ? list : users;
  }, [users]);

  const paginatedLeaderboard = useMemo(() => {
    const start = (leaderboardPage - 1) * LEADERBOARD_PAGE_SIZE;
    return leaderboard.slice(start, start + LEADERBOARD_PAGE_SIZE);
  }, [leaderboard, leaderboardPage]);

  const paginatedTickets = useMemo(() => {
    const start = (ticketPage - 1) * TICKET_PAGE_SIZE;
    return tickets.slice(start, start + TICKET_PAGE_SIZE);
  }, [tickets, ticketPage]);

  const leaderboardColumns = useMemo<Column<LeaderboardDTO>[]>(
    () => [
      {
        header: "Rank",
        cell: (row) => (
          <span className="font-semibold tabular-nums">#{row.rank}</span>
        ),
      },
      {
        header: "Agent",
        cell: (row) => (
          <span className="font-medium">
            {nameMaps.users.get(row.agent_id) ?? shortId(row.agent_id)}
          </span>
        ),
      },
      {
        header: "Total Points",
        className: "text-right",
        cell: (row) => (
          <span className="font-semibold text-primary tabular-nums">
            {row.total_points}
          </span>
        ),
      },
    ],
    [nameMaps.users],
  );

  const ticketColumns = useMemo<Column<TicketAnalyticsDTO>[]>(
    () => [
      {
        header: "Ticket",
        cell: (row) => (
          <span
            title={row.ticket_id}
            className="font-mono text-xs text-muted-foreground"
          >
            {shortId(row.ticket_id)}
          </span>
        ),
      },
      {
        header: "Category",
        cell: (row) =>
          nameMaps.categories.get(row.category_id) ?? row.category_id,
      },
      {
        header: "Priority",
        cell: (row) => (
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${getPriorityStyle(row.priority)}`}
          >
            {row.priority}
          </span>
        ),
      },
      {
        header: "Status",
        cell: (row) => (
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${getStatusStyle(row.current_status)}`}
          >
            {row.current_status}
          </span>
        ),
      },
      {
        header: "Created By",
        cell: (row) =>
          nameMaps.users.get(row.created_by) ?? shortId(row.created_by),
      },
      {
        header: "Resolved By",
        cell: (row) =>
          row.resolved_by
            ? (nameMaps.users.get(row.resolved_by) ?? shortId(row.resolved_by))
            : "—",
      },
      {
        header: "Created At",
        cell: (row) => formatDateTime(row.created_at, "—"),
      },
      {
        header: "Resolved At",
        cell: (row) => formatDateTime(row.resolved_at, "—"),
      },
      {
        header: "Resolution Time",
        cell: (row) =>
          row.resolved_at
            ? formatDurationBetween(row.created_at, row.resolved_at, "—")
            : "—",
      },
    ],
    [nameMaps.users, nameMaps.categories],
  );

  const exportViewState = useMemo(
    () => ({
      performanceDimension: perfDimension,
      performanceId: activePerfId,
      selectedAgentId,
      selectedTicketId: selectedTicket?.ticket_id ?? null,
      selectedTicketAgentId: resolvedAgentId,
    }),
    [
      perfDimension,
      activePerfId,
      selectedAgentId,
      selectedTicket,
      resolvedAgentId,
    ],
  );

  const perf = performanceQuery.data;

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="Report"
        subtitle="Ticket volume, SLA compliance, agent leaderboard, and exports"
      />

      <main className="w-full space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Date filter */}
        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Date range
              </span>
              <div className="inline-flex rounded-lg border border-border bg-muted p-0.5">
                {(
                  [
                    ["all", "All time"],
                    ["7d", "Last 7 days"],
                    ["30d", "Last 30 days"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      preset === key
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Start date
              </span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setStartDate(val);
                  setPreset(!val && !endDate ? "all" : "custom");
                  setTicketPage(1);
                  setLeaderboardPage(1);
                }}
                className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                End date
              </span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setEndDate(val);
                  setPreset(!startDate && !val ? "all" : "custom");
                  setTicketPage(1);
                  setLeaderboardPage(1);
                }}
                className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
          </div>

          {!rangeValid && (
            <ErrorAlert className="mt-3">
              Start date cannot be after end date.
            </ErrorAlert>
          )}
        </section>

        {/* Export bar */}
        <ReportExportHeader
          range={dateRange}
          view={exportViewState}
          names={nameMaps}
          disabled={!rangeValid}
        />

        {/* Summary KPIs */}
        <section className="space-y-3">
          {summaryQuery.isError && (
            <ErrorAlert>Failed to load ticket summary metrics.</ErrorAlert>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <DashboardCard
              title="Total Tickets"
              value={summaryQuery.isLoading ? "..." : (summary?.total_tickets ?? 0)}
              icon={Ticket}
            />
            <DashboardCard
              title="Resolved"
              value={summaryQuery.isLoading ? "..." : (summary?.resolved_tickets ?? 0)}
              icon={CheckCircle2}
            />
            <DashboardCard
              title="Unresolved"
              value={summaryQuery.isLoading ? "..." : (summary?.unresolved_tickets ?? 0)}
              icon={Clock}
            />
            <DashboardCard
              title="Resolution Rate"
              value={summaryQuery.isLoading ? "..." : resolutionRate}
              icon={TrendingUp}
            />
          </div>
        </section>

        {/* Distributions */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <AnalyticsPieChart
            title="By Status"
            data={statusDistQuery.data?.items ?? []}
            colorMap={STATUS_COLORS}
          />
          <AnalyticsPieChart
            title="By Priority"
            data={priorityDistQuery.data?.items ?? []}
            colorMap={PRIORITY_COLORS}
          />
          <AnalyticsPieChart
            title="By Category"
            description="Top categories (rest grouped as Other)"
            data={categoryChartData}
          />
        </section>

        {/* Agent / Team Performance */}
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Performance & SLA
              </h2>
              <p className="text-xs text-muted-foreground">
                {perfDimension === "AGENT"
                  ? "Auto-selects the top leaderboard agent by default."
                  : "Shows metrics and members for the selected team."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-border bg-muted p-0.5">
                {(["AGENT", "TEAM"] as const).map((dim) => (
                  <button
                    key={dim}
                    type="button"
                    onClick={() => {
                      setPerfDimension(dim);
                      setManualPerfId("");
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      perfDimension === dim
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {dim === "AGENT" ? "Agent" : "Team"}
                  </button>
                ))}
              </div>

              <select
                aria-label={`Select ${perfDimension.toLowerCase()}`}
                value={activePerfId}
                onChange={(e) => setManualPerfId(e.target.value)}
                className="min-w-[190px] rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                {perfDimension === "AGENT" ? (
                  <>
                    {!agentOptions.length && (
                      <option value="">No agents available</option>
                    )}
                    {leaderboard
                      .filter(
                        (a) => !agentOptions.some((u) => u.id === a.agent_id),
                      )
                      .map((a) => (
                        <option key={a.agent_id} value={a.agent_id}>
                          {userName(a.agent_id)} (#{a.rank})
                        </option>
                      ))}
                    {agentOptions.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.username}
                      </option>
                    ))}
                  </>
                ) : (
                  <>
                    {!teams.length && (
                      <option value="">No teams available</option>
                    )}
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.level})
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {!activePerfId ? (
              <p className="text-sm text-muted-foreground">
                Select an agent or team to view performance metrics.
              </p>
            ) : performanceQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">
                Loading performance metrics...
              </p>
            ) : performanceQuery.isError || !perf ? (
              <ErrorAlert>
                No performance metrics found for this selection.
              </ErrorAlert>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {(
                    [
                      ["Received", perf.tickets_received],
                      ["Acknowledged", perf.tickets_acknowledged],
                      ["Resolved", perf.tickets_resolved],
                      ["Forwarded", perf.tickets_forwarded],
                      ["Escalated", perf.tickets_escalated],
                    ] as const
                  ).map(([label, val]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-border bg-background/60 p-3"
                    >
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        {label}
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
                        {val}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <SlaCard
                    label="Acknowledgment SLA"
                    eligible={perf.acknowledgment_sla_eligible}
                    breached={perf.acknowledgment_sla_breached}
                  />
                  <SlaCard
                    label="Resolution SLA"
                    eligible={perf.resolution_sla_eligible}
                    breached={perf.resolution_sla_breached}
                  />
                </div>
              </>
            )}

            {perfDimension === "TEAM" && selectedTeam && (
              <div className="rounded-xl border border-border bg-background/60 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-foreground">
                      Team Members
                    </h3>
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {selectedTeam.members.length} total
                  </span>
                </div>

                {selectedTeam.members.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No members assigned to this team.
                  </p>
                ) : (
                  <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {selectedTeam.members.map((member) => (
                      <li
                        key={member.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {userName(member.user_id)}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            Joined {formatDate(member.joined_at, "—")}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
                            member.is_active
                              ? "bg-success/10 text-success ring-success/20"
                              : "bg-muted text-muted-foreground ring-border"
                          }`}
                        >
                          {member.is_active ? "Active" : "Inactive"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Leaderboard */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-warning" aria-hidden="true" />
              <h2 className="text-base font-semibold text-foreground">
                Agent Leaderboard
              </h2>
            </div>
            <span className="text-xs text-muted-foreground">
              Click a row for score history
            </span>
          </div>

          {leaderboardQuery.isError && (
            <ErrorAlert>Failed to load agent leaderboard.</ErrorAlert>
          )}

          <DataTable
            columns={leaderboardColumns}
            data={paginatedLeaderboard}
            pagination={{
              page: leaderboardPage,
              limit: LEADERBOARD_PAGE_SIZE,
              total: leaderboard.length,
            }}
            onPageChange={setLeaderboardPage}
            onRowClick={(row) => setSelectedAgentId(row.agent_id)}
            isLoading={leaderboardQuery.isLoading}
            emptyMessage="No leaderboard scores for this period"
            getRowId={(row) => row.agent_id}
          />
        </section>

        {/* Heatmap */}
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">
              Ticket Locations Heatmap
            </h2>
            <p className="text-xs text-muted-foreground">
              All-time locations (date filter does not apply)
            </p>
          </div>
          {locationsQuery.isError ? (
            <ErrorAlert>Failed to load ticket locations.</ErrorAlert>
          ) : (
            <TicketHeatmap data={locationsQuery.data} height="380px" />
          )}
        </section>

        {/* Tickets Table */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">Tickets</h2>
            <span className="text-xs text-muted-foreground">
              Click a row for SLA duration &amp; activity timeline
            </span>
          </div>

          {ticketsQuery.isError && (
            <ErrorAlert>Failed to load ticket analytics.</ErrorAlert>
          )}

          <DataTable
            columns={ticketColumns}
            data={paginatedTickets}
            pagination={{
              page: ticketPage,
              limit: TICKET_PAGE_SIZE,
              total: tickets.length,
            }}
            onPageChange={setTicketPage}
            onRowClick={(row) => setSelectedTicket(row)}
            isLoading={ticketsQuery.isLoading}
            emptyMessage="No tickets found for this period"
            getRowId={(row) => row.ticket_id}
          />
        </section>
      </main>

      {/* Agent Score History Drawer */}
      <SideDrawer
        open={Boolean(selectedAgentId)}
        title={`Score History — ${userName(selectedAgentId)}`}
        subtitle={
          startDate || endDate
            ? `${startDate || "Earliest"} to ${endDate || toLocalDateInput(new Date())}`
            : "All time"
        }
        onClose={() => setSelectedAgentId(null)}
      >
        {agentHistoryQuery.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading history...</p>
        ) : agentHistoryQuery.isError || !agentHistoryQuery.data ? (
          <ErrorAlert>Failed to load agent score history.</ErrorAlert>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-background/60 p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Total Points
              </p>
              <p className="mt-1 text-2xl font-bold text-primary tabular-nums">
                {agentHistoryQuery.data.total_points}
              </p>
            </div>

            {agentHistoryQuery.data.activity_breakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No scored activities in this period.
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {[...agentHistoryQuery.data.activity_breakdown]
                  .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
                  .map((item, i) => (
                    <li
                      key={`${item.ticket_id}-${item.occurred_at}-${i}`}
                      className="flex items-center justify-between gap-3 p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">
                          {item.activity_type}
                        </p>
                        <p className="mt-0.5 truncate text-muted-foreground">
                          Ticket {shortId(item.ticket_id)} ·{" "}
                          {formatDateTime(item.occurred_at)}
                        </p>
                      </div>
                      <span className="shrink-0 font-semibold text-primary tabular-nums">
                        +{item.total_points}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        )}
      </SideDrawer>

      {/* Ticket Duration & Activities Drawer */}
      <SideDrawer
        open={Boolean(selectedTicket)}
        title={`Ticket ${selectedTicket ? shortId(selectedTicket.ticket_id) : ""}`}
        subtitle={selectedTicket?.ticket_id}
        onClose={() => setSelectedTicket(null)}
      >
        {selectedTicket && (
          <div className="space-y-5">
            <Link
              to={`/dashboard/tickets/${encodeURIComponent(selectedTicket.ticket_id)}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              Open full ticket detail
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-background/60 p-3">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Total Ack Time
                </p>
                <p className="mt-1 text-base font-bold tabular-nums text-foreground">
                  {ticketDurationQuery.isLoading
                    ? "..."
                    : formatDurationSeconds(
                        ticketDurationQuery.data
                          ?.total_acknowledgment_time_seconds,
                      )}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-3">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Total Hold Time
                </p>
                <p className="mt-1 text-base font-bold tabular-nums text-foreground">
                  {ticketDurationQuery.isLoading
                    ? "..."
                    : formatDurationSeconds(
                        ticketDurationQuery.data?.total_hold_time_seconds,
                      )}
                </p>
              </div>
            </div>

            {ticketDurationQuery.isError && (
              <ErrorAlert>Could not load ticket duration metrics.</ErrorAlert>
            )}

            <div className="space-y-3 border-t border-border pt-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Resolved By
                </p>
                <p className="mt-0.5 text-sm font-medium text-foreground">
                  {resolvedAgentId ? userName(resolvedAgentId) : "Not resolved yet"}
                </p>
              </div>

              {resolvedAgentId && (
                <>
                  {agentTicketDurationQuery.isError ? (
                    <ErrorAlert>
                      Could not load agent duration metrics.
                    </ErrorAlert>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-border bg-background/60 p-3">
                        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                          Agent Ack Time
                        </p>
                        <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                          {agentTicketDurationQuery.isLoading
                            ? "..."
                            : formatDurationSeconds(
                                agentTicketDurationQuery.data
                                  ?.total_acknowledgment_time_seconds,
                              )}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-background/60 p-3">
                        <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                          Agent Hold Time
                        </p>
                        <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                          {agentTicketDurationQuery.isLoading
                            ? "..."
                            : formatDurationSeconds(
                                agentTicketDurationQuery.data
                                  ?.total_hold_time_seconds,
                              )}
                        </p>
                      </div>
                    </div>
                  )}

                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Activity Timeline
                    </h4>
                    {ticketActivitiesQuery.isLoading ? (
                      <p className="text-xs text-muted-foreground">
                        Loading activities...
                      </p>
                    ) : ticketActivitiesQuery.isError ? (
                      <ErrorAlert>Failed to load ticket activities.</ErrorAlert>
                    ) : (ticketActivitiesQuery.data ?? []).length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No recorded activities for this agent on this ticket.
                      </p>
                    ) : (
                      <ul className="divide-y divide-border rounded-xl border border-border">
                        {[...(ticketActivitiesQuery.data ?? [])]
                          .sort((a, b) =>
                            a.occurred_at.localeCompare(b.occurred_at),
                          )
                          .map((act) => (
                            <li key={act.id} className="p-3 text-xs">
                              <p className="font-medium text-foreground">
                                {act.activity_type}
                              </p>
                              <p className="mt-0.5 text-muted-foreground">
                                {formatDateTime(act.occurred_at)}
                              </p>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
