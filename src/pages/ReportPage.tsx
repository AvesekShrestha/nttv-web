import { useEffect, useMemo, useState, type ReactNode } from "react";

import {
  useLeaderboardQuery,
  useAllAgentScoresQuery,
  useAgentScoreHistoryQuery,
  usePerformanceMetricsQuery,
  useTicketAnalyticsQuery,
  useTicketSummaryQuery,
  useTicketDistributionQuery,
  useTicketDurationQuery,
  useAgentTicketDurationQuery,
  useTicketActivitiesQuery,
} from "@/api/analytics.api";

import type {
  PerformanceMetricDTO,
  TicketAnalyticsDTO,
  TicketDistributionGroupBy,
} from "@/types/analytics.type";
import ReportExportHeader from "@/components/custom/ReportExportHeader"; // Import the new component
import type { ReportTabKey } from "@/lib/reportExport";
import {
  loadReportData,
  ReportData,
  DateRange,
  ViewState,
  ExportError,
  exportExcel,
  exportPdf,
} from "@/lib/reportExport"; // Import export functions

/* ==================================================
   Small helpers / UI primitives
================================================== */

const formatDuration = (seconds: number | null | undefined) => {
  if (seconds == null) return "—";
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

const formatDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString() : "—";

const pct = (num: number, den: number) =>
  den > 0 ? `${((num / den) * 100).toFixed(1)}%` : "—";

const shortId = (id: string | null | undefined) =>
  id ? (id.length > 10 ? `${id.slice(0, 8)}…` : id) : "—";

const Card = ({
  title,
  children,
  right,
}: {
  title?: string;
  children: ReactNode;
  right?: ReactNode;
}) => (
  <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 shadow-sm dark:shadow-xl">
    {(title || right) && (
      <div className="mb-3 flex items-center justify-between gap-2">
        {title && (
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {title}
          </h3>
        )}
        {right}
      </div >
    )}
    {children}
  </section>
);

const Stat = ({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) => (
  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 shadow-sm dark:shadow-xl">
    <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
      {label}
    </div>
    <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">
      {value}
    </div>
    {hint && (
      <div className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
        {hint}
      </div>
    )}
  </div>
);

const State = ({
  isLoading,
  error,
  empty,
  children,
}: {
  isLoading: boolean;
  error: unknown;
  empty?: boolean;
  children: ReactNode;
}) => {
  if (isLoading)
    return (
      <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading…
      </div>
    );
  if (error)
    return (
      <div className="py-6 text-center text-sm text-red-600 dark:text-red-400">
        Failed to load data.
      </div>
    );
  if (empty)
    return (
      <div className="py-6 text-center text-sm text-slate-400 dark:text-slate-500">
        No data.
      </div>
    );
  return <>{children}</>;
};

const BarList = ({
  items,
  format = (n: number) => String(n),
}: {
  items: { label: string; value: number }[];
  format?: (n: number) => string;
}) => {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="truncate pr-2">{i.label}</span>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {format(i.value)}
            </span>
          </div>
          <div className="mt-1 h-2 rounded bg-slate-100 dark:bg-slate-800">
            <div
              className="h-2 rounded bg-blue-600 dark:bg-blue-500"
              style={{ width: `${(Math.abs(i.value) / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
};

const PaginationControls = ({
  page,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
      <span>
        Showing {start}–{end} of {totalItems}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Previous
        </button>
        <span className="px-2 font-medium text-slate-700 dark:text-slate-300">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Next
        </button>
      </div>
    </div>
  );
};

const Th = ({ children }: { children: ReactNode }) => (
  <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
    {children}
  </th>
);

const Td = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <td
    className={`px-3 py-2 text-sm text-slate-700 dark:text-slate-300 ${className}`}
  >
    {children}
  </td>
);

const inputCls =
  "rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:outline-none";

/* ==================================================
   Shared: performance metrics (used by agent + team)
================================================== */

const PerformanceView = ({ data }: { data: PerformanceMetricDTO }) => {
  const ackCompliance =
    data.acknowledgment_sla_eligible > 0
      ? 1 - data.acknowledgment_sla_breached / data.acknowledgment_sla_eligible
      : null;
  const resCompliance =
    data.resolution_sla_eligible > 0
      ? 1 - data.resolution_sla_breached / data.resolution_sla_eligible
      : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Received" value={data.tickets_received} />
        <Stat
          label="Acknowledged"
          value={data.tickets_acknowledged}
          hint={pct(data.tickets_acknowledged, data.tickets_received)}
        />
        <Stat
          label="Resolved"
          value={data.tickets_resolved}
          hint={pct(data.tickets_resolved, data.tickets_received)}
        />
        <Stat label="Forwarded" value={data.tickets_forwarded} />
        <Stat label="Escalated" value={data.tickets_escalated} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Ticket funnel">
          <BarList
            items={[
              { label: "Received", value: data.tickets_received },
              { label: "Acknowledged", value: data.tickets_acknowledged },
              { label: "Resolved", value: data.tickets_resolved },
              { label: "Forwarded", value: data.tickets_forwarded },
              { label: "Escalated", value: data.tickets_escalated },
            ]}
          />
        </Card>

        <Card title="SLA compliance">
          <div className="space-y-4">
            {[
              {
                name: "Acknowledgment SLA",
                eligible: data.acknowledgment_sla_eligible,
                breached: data.acknowledgment_sla_breached,
                compliance: ackCompliance,
              },
              {
                name: "Resolution SLA",
                eligible: data.resolution_sla_eligible,
                breached: data.resolution_sla_breached,
                compliance: resCompliance,
              },
            ].map((s) => (
              <div key={s.name}>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-700 dark:text-slate-300">
                    {s.name}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {s.compliance == null
                      ? "—"
                      : `${(s.compliance * 100).toFixed(1)}%`}
                  </span>
                </div>
                <div className="mt-1 h-2 rounded bg-red-100 dark:bg-red-950/60">
                  <div
                    className="h-2 rounded bg-emerald-500"
                    style={{ width: `${(s.compliance ?? 0) * 100}%` }}
                  />
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {s.eligible} eligible · {s.breached} breached
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

/* ==================================================
   Agents tab
================================================== */

const AgentDetail = ({
  agentId,
  range,
}: {
  agentId: string;
  range: { start_date?: string; end_date?: string };
}) => {
  const [logPage, setLogPage] = useState(1);
  const logPageSize = 10;

  useEffect(() => {
    setLogPage(1);
  }, [agentId, range.start_date, range.end_date]);

  const history = useAgentScoreHistoryQuery(agentId, range);
  const perf = usePerformanceMetricsQuery({
    dimension_type: "AGENT",
    dimension_id: agentId,
    ...range,
  });

  const byType = useMemo(() => {
    const map = new Map<string, { points: number; count: number }>();
    history.data?.activity_breakdown.forEach((a) => {
      const cur = map.get(a.activity_type) ?? { points: 0, count: 0 };
      map.set(a.activity_type, {
        points: cur.points + a.total_points,
        count: cur.count + 1,
      });
    });
    return [...map.entries()]
      .map(([label, v]) => ({ label, ...v }))
      .sort((a, b) => b.points - a.points);
  }, [history.data]);

  const byDay = useMemo(() => {
    const map = new Map<string, number>();
    history.data?.activity_breakdown.forEach((a) => {
      const day = a.occurred_at.slice(0, 10);
      map.set(day, (map.get(day) ?? 0) + a.total_points);
    });
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, value]) => ({ label, value }));
  }, [history.data]);

  const sortedLog = useMemo(
    () =>
      [...(history.data?.activity_breakdown ?? [])].sort((a, b) =>
        b.occurred_at.localeCompare(a.occurred_at),
      ),
    [history.data],
  );

  const paginatedLog = useMemo(() => {
    const start = (logPage - 1) * logPageSize;
    return sortedLog.slice(start, start + logPageSize);
  }, [sortedLog, logPage]);

  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        Agent report ·{" "}
        <span className="font-mono text-sm text-slate-700 dark:text-slate-300">
          {agentId}
        </span>
      </h3>

      <Card title="Performance">
        <State isLoading={perf.isLoading} error={perf.error} empty={!perf.data}>
          {perf.data && <PerformanceView data={perf.data} />}
        </State>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Points by activity type">
          <State
            isLoading={history.isLoading}
            error={history.error}
            empty={byType.length === 0}
          >
            <div className="mb-3 text-sm text-slate-600 dark:text-slate-400">
              Total points:{" "}
              <span className="font-semibold text-slate-900 dark:text-white">
                {history.data?.total_points}
              </span>
            </div>
            <BarList
              items={byType.map((t) => ({
                label: `${t.label} (${t.count}×)`,
                value: t.points,
              }))}
            />
          </State>
        </Card>

        <Card title="Points per day">
          <State
            isLoading={history.isLoading}
            error={history.error}
            empty={byDay.length === 0}
          >
            <BarList items={byDay} />
          </State>
        </Card>
      </div>

      <Card title="Score history (activity log)">
        <State
          isLoading={history.isLoading}
          error={history.error}
          empty={!sortedLog.length}
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/90">
                <tr >
                  <Th>When</Th>
                  <Th>Activity</Th>
                  <Th>Points</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginatedLog.map((a, i) => (
                  <tr key={`${a.occurred_at}-${i}`}>
                    <Td>{formatDateTime(a.occurred_at)}</Td>
                    <Td>{a.activity_type}</Td>
                    <Td className="font-medium text-slate-900 dark:text-white">
                      {a.total_points}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationControls
            page={logPage}
            totalItems={sortedLog.length}
            pageSize={logPageSize}
            onPageChange={setLogPage}
          />
        </State>
      </Card>
    </div>
  );
};

/* ==================================================
   Agents tab
================================================== */

const AgentsTab = ({
  range,
  selectedAgentId,
  onSelectAgentId,
}: {
  range: { start_date?: string; end_date?: string };
  selectedAgentId: string | null;
  onSelectAgentId: (id: string | null) => void;
}) => {
  const [agentSearch, setAgentSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const leaderboard = useLeaderboardQuery(range);
  const scores = useAllAgentScoresQuery(range);

  const activityCount = useMemo(() => {
    const m = new Map<string, number>();
    scores.data?.forEach((s) => m.set(s.agent_id, s.activity_breakdown.length));
    return m;
  }, [scores.data]);

  const filteredLeaderboard = useMemo(() => {
    const q = agentSearch.trim().toLowerCase();
    const list = leaderboard.data ?? [];
    if (!q) return list;
    return list.filter(
      (a) =>
        a.agent_id.toLowerCase().includes(q) ||
        String(a.rank).includes(q),
    );
  }, [leaderboard.data, agentSearch]);

  const paginatedLeaderboard = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredLeaderboard.slice(start, start + pageSize);
  }, [filteredLeaderboard, page]);

  return (
    <div className="space-y-4">
      <Searchbar
        searchQuery={agentSearch}
        onSearchChange={(val) => {
          setAgentSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search agents by ID or rank..."
      />

      <Card title="Agent leaderboard">
        <State
          isLoading={leaderboard.isLoading}
          error={leaderboard.error}
          empty={!filteredLeaderboard.length}
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/80">
                <tr >
                  <Th>Rank</Th>
                  <Th>Agent</Th>
                  <Th>Points</Th>
                  <Th>Activities</Th>
                  <Th ></Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginatedLeaderboard.map((a) => (
                  <tr
                    key={a.agent_id}
                    className={`cursor-pointer transition-colors hover:bg-blue-50/70 dark:hover:bg-slate-800/70 ${selectedAgentId === a.agent_id
                      ? "bg-blue-50 dark:bg-blue-950/40"
                      : ""
                    }`}
                    onClick={() => onSelectAgentId(a.agent_id)}
                  >
                    <Td className="font-semibold text-slate-900 dark:text-white">
                      #{a.rank}
                    </Td>
                    <Td className="font-mono">{a.agent_id}</Td>
                    <Td>{a.total_points}</Td>
                    <Td>{activityCount.get(a.agent_id) ?? "—"}</Td>
                    <Td className="text-blue-600 dark:text-blue-400">
                      View report →
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationControls
            page={page}
            totalItems={filteredLeaderboard.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </State>
      </Card>

      {selectedAgentId && <AgentDetail agentId={selectedAgentId} range={range} />}
    </div>
  );
};

/* ==================================================
   Tickets tab
================================================== */

const TicketDetail = ({
  ticket,
  agentId,
  onAgentIdChange,
}: {
  ticket: TicketAnalyticsDTO;
  agentId: string;
  onAgentIdChange: (id: string) => void;
}) => {
  const duration = useTicketDurationQuery(ticket.ticket_id);
  const trimmedAgentId = agentId.trim();

  const agentDuration = useAgentTicketDurationQuery(
    ticket.ticket_id,
    trimmedAgentId,
    trimmedAgentId.length > 0,
  );
  const activities = useTicketActivitiesQuery(
    ticket.ticket_id,
    trimmedAgentId,
    trimmedAgentId.length > 0,
  );

  return (
    <Card title={`Ticket report · ${ticket.ticket_id}`}>
      <State
        isLoading={duration.isLoading}
        error={duration.error}
        empty={!duration.data}
      >
        <div className="grid grid-cols-2 gap-3">
          <Stat
            label="Total acknowledgment time"
            value={formatDuration(
              duration.data?.total_acknowledgment_time_seconds,
            )}
          />
          <Stat
            label="Total hold time"
            value={formatDuration(duration.data?.total_hold_time_seconds)}
          />
        </div>
      </State>

      <div className="mt-5 border-t border-slate-200 dark:border-slate-800 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm text-slate-600 dark:text-slate-400">
            Agent ID (for per-agent duration & activities):{" "}
            <input
              className={`${inputCls} ml-2 w-80 font-mono`}
              placeholder="paste an agent id"
              value={agentId}
              onChange={(e) => onAgentIdChange(e.target.value.trim())}
            />
          </label>
          {ticket.resolved_by && agentId !== ticket.resolved_by && (
            <button
              type="button"
              onClick={() => onAgentIdChange(ticket.resolved_by!)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              Use resolver ({shortId(ticket.resolved_by)})
            </button>
          )}
        </div>

        {trimmedAgentId && (
          <div className="mt-4 space-y-4">
            <State
              isLoading={agentDuration.isLoading}
              error={agentDuration.error}
              empty={!agentDuration.data}
            >
              <div className="grid grid-cols-2 gap-3">
                <Stat
                  label="Agent acknowledgment time"
                  value={formatDuration(
                    agentDuration.data?.total_acknowledgment_time_seconds,
                  )}
                />
                <Stat
                  label="Agent hold time"
                  value={formatDuration(
                    agentDuration.data?.total_hold_time_seconds,
                  )}
                />
              </div>
            </State>

            <div>
              <h4 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                Activity timeline
              </h4>
              <State
                isLoading={activities.isLoading}
                error={activities.error}
                empty={!activities.data?.length}
              >
                <ol className="space-y-2 border-l-2 border-blue-200 dark:border-blue-800 pl-4">
                  {[...(activities.data ?? [])]
                    .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at))
                    .map((a) => (
                      <li key={a.id} className="relative">
                        <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                        <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {a.activity_type}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDateTime(a.occurred_at)}
                          {a.team_id && ` · team ${shortId(a.team_id)}`}
                          {a.actor_id && ` · actor ${shortId(a.actor_id)}`}
                        </div>
                      </li>
                    ))}
                </ol>
              </State>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

/* ==================================================
   Tickets tab
================================================== */

const TicketsTab = ({
  range,
  userId,
  onUserIdChange,
  groupBy,
  onGroupByChange,
  selectedTicketId,
  onSelectTicketId,
  selectedTicketAgentId,
  onSelectedTicketAgentIdChange,
}: {
  range: { start_date?: string; end_date?: string };
  userId: string;
  onUserIdChange: (id: string) => void;
  groupBy: TicketDistributionGroupBy;
  onGroupByChange: (group: TicketDistributionGroupBy) => void;
  selectedTicketId: string | null;
  onSelectTicketId: (id: string | null) => void;
  selectedTicketAgentId: string;
  onSelectedTicketAgentIdChange: (id: string) => void;
}) => {
  const [ticketSearch, setTicketSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const query = { ...range, ...(userId ? { user_id: userId } : {}) };

  const summary = useTicketSummaryQuery(query);
  const distribution = useTicketDistributionQuery({
    ...query,
    group_by: groupBy,
  });
  const tickets = useTicketAnalyticsQuery(query);

  const resolutionRate = summary.data
    ? pct(summary.data.resolved_tickets, summary.data.total_tickets)
    : "—";

  const filteredTickets = useMemo(() => {
    const q = ticketSearch.trim().toLowerCase();
    const list = tickets.data ?? [];
    if (!q) return list;
    return list.filter(
      (t) =>
        t.ticket_id.toLowerCase().includes(q) ||
        t.priority.toLowerCase().includes(q) ||
        t.current_status.toLowerCase().includes(q) ||
        t.category_id.toLowerCase().includes(q) ||
        (t.resolved_by ?? "").toLowerCase().includes(q),
    );
  }, [tickets.data, ticketSearch]);

  const paginatedTickets = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredTickets.slice(start, start + pageSize);
  }, [filteredTickets, page]);

  const selectedTicket = useMemo(
    () =>
      (tickets.data ?? []).find((t) => t.ticket_id === selectedTicketId) ??
      null,
    [tickets.data, selectedTicketId],
  );

  // Sync the agent ID automatically when userId filter or selected ticket changes
  useEffect(() => {
    if (!selectedTicket) return;
    if (userId) {
      onSelectedTicketAgentIdChange(userId);
    } else if (selectedTicket.resolved_by) {
      onSelectedTicketAgentIdChange(selectedTicket.resolved_by);
    }
  }, [selectedTicket, userId, onSelectedTicketAgentIdChange]);

  const handleSelectTicket = (t: TicketAnalyticsDTO) => {
    onSelectTicketId(t.ticket_id);
    if (userId) {
      onSelectedTicketAgentIdChange(userId);
    } else if (t.resolved_by) {
      onSelectedTicketAgentIdChange(t.resolved_by);
    } else {
      onSelectedTicketAgentIdChange("");
    }
  };

  return (
    <div className="space-y-4">
      <Searchbar
        searchQuery={ticketSearch}
        onSearchChange={(val) => {
          setTicketSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search tickets by ID, status, priority, category..."
        filters={[
          {
            key: "groupBy",
            value: groupBy,
            onChange: (val) =>
              onGroupByChange(val as TicketDistributionGroupBy),
            options: [
              { label: "Distribution: Status", value: "status" },
              { label: "Distribution: Priority", value: "priority" },
              { label: "Distribution: Category", value: "category" },
            ],
          },
        ]}
      >
        <input
          className={`${inputCls} w-full sm:w-64 font-mono`}
          placeholder="Filter by User / Agent ID..."
          value={userId}
          onChange={(e) => {
            onUserIdChange(e.target.value.trim());
            setPage(1);
          }}
        />
      </Searchbar>

      <State
        isLoading={summary.isLoading}
        error={summary.error}
        empty={!summary.data}
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Total tickets" value={summary.data?.total_tickets} />
          <Stat label="Resolved" value={summary.data?.resolved_tickets} />
          <Stat label="Unresolved" value={summary.data?.unresolved_tickets} />
          <Stat label="Resolution rate" value={resolutionRate} />
        </div>
      </State>

      <State
        isLoading={distribution.isLoading}
        error={distribution.error}
        empty={false}
      >
        <AnalyticsPieChart
          data={distribution.data?.items ?? []}
          title={`Ticket distribution by ${groupBy}`}
          description={
            userId
              ? `Showing ticket breakdown for user ${userId}`
              : "Overall ticket breakdown across selected period"
          }
        />
      </State>

      <Card title="Tickets">
        <State
          isLoading={tickets.isLoading}
          error={tickets.error}
          empty={!filteredTickets.length}
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/90">
                <tr >
                  <Th>Ticket</Th>
                  <Th>Priority</Th>
                  <Th>Status</Th>
                  <Th>Created</Th>
                  <Th>Resolved</Th>
                  <Th>Resolved by</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginatedTickets.map((t) => (
                  <tr
                    key={t.ticket_id}
                    className={`cursor-pointer transition-colors hover:bg-blue-50/70 dark:hover:bg-slate-800/70 ${selectedTicketId === t.ticket_id
                      ? "bg-blue-50 dark:bg-blue-950/40"
                      : ""
                    }`}
                    onClick={() => handleSelectTicket(t)}
                  >
                    <Td className="font-mono">{shortId(t.ticket_id)}</Td>
                    <Td>{t.priority}</Td>
                    <Td>
                      <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs text-slate-700 dark:text-slate-300">
                        {t.current_status}
                      </span>
                    </Td>
                    <Td>{formatDateTime(t.created_at)}</Td>
                    <Td>{formatDateTime(t.resolved_at)}</Td>
                    <Td className="font-mono">{shortId(t.resolved_by)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationControls
            page={page}
            totalItems={filteredTickets.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </State>
      </Card>

      {selectedTicket && (
        <TicketDetail
          ticket={selectedTicket}
          agentId={selectedTicketAgentId}
          onAgentIdChange={onSelectedTicketAgentIdChange}
        />
      )}
    </div>
  );
};

/* ==================================================
   Teams tab
================================================== */

const TeamsTab = ({
  range,
  teamId,
  onTeamIdChange,
}: {
  range: { start_date?: string; end_date?: string };
  teamId: string;
  onTeamIdChange: (id: string) => void;
}) => {
  const perf = usePerformanceMetricsQuery(
    { dimension_type: "TEAM", dimension_id: teamId, ...range },
    teamId.length > 0,
  );

  return (
    <div className="space-y-4">
      <Searchbar
        searchQuery={teamId}
        onSearchChange={(val) => onTeamIdChange(val.trim())}
        searchPlaceholder="Enter Team ID to view team performance..."
      />

      {teamId && (
        <Card title={`Team report · ${teamId}`}>
          <State isLoading={perf.isLoading} error={perf.error} empty={!perf.data}>
            {perf.data && <PerformanceView data={perf.data} />}
          </State>
        </Card>
      )}
    </div>
  );
};

/* ==================================================
   Page
================================================== */

const TABS: { key: ReportTabKey; label: string }[] = [
  { key: "agents", label: "Agent Reports" },
  { key: "tickets", label: "Ticket Reports" },
  { key: "teams", label: "Team Reports" },
];

export default function ReportsPage() {
  const [tab, setTab] = useState<ReportTabKey>("agents");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [ticketUserId, setTicketUserId] = useState("");
  const [ticketGroupBy, setTicketGroupBy] =
    useState<TicketDistributionGroupBy>("status");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [selectedTicketAgentId, setSelectedTicketAgentId] = useState("");
  const [teamId, setTeamId] = useState("");

  const range: DateRange = useMemo(
    () => ({
      ...(startDate ? { start_date: startDate } : {}),
      ...(endDate ? { end_date: endDate } : {}),
    }),
    [startDate, endDate],
  );

  const viewState: ViewState = useMemo(
    () => ({
      tab,
      selectedAgentId,
      ticketUserId,
      ticketGroupBy,
      selectedTicketId,
      selectedTicketAgentId,
      teamId,
    }),
    [
      tab,
      selectedAgentId,
      ticketUserId,
      ticketGroupBy,
      selectedTicketId,
      selectedTicketAgentId,
      teamId,
    ],
  );

  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loadingReport, setLoadingReport] = useState(true);
  const [reportError, setReportError] = useState<unknown>(null);

  // Fetch report data whenever range or view changes
  useEffect(() => {
    setLoadingReport(true);
    setReportError(null);
    setReportData(null);

    const fetchData = async () => {
      try {
        // Mocking QueryClient usage since it's not available here, but this shows intent
        // In a real app, a QueryClient instance would be available via context
        const mockQueryClient = {};
        const data = await loadReportData(mockQueryClient, "view", range, viewState);
        setReportData(data);
      } catch (e) {
        setReportError(e instanceof ExportError ? e : new Error("Failed to load report data."));
      } finally {
        setLoadingReport(false);
      }
    };

    fetchData();
  }, [range, viewState]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="mx-auto max-w-6xl space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div >
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Reports
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Agent, ticket and team analytics
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3 text-sm text-slate-600 dark:text-slate-400">
            <label className="flex flex-col">
              From
              <input
                type="date"
                className={inputCls}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </label>
            <label className="flex flex-col">
              To
              <input
                type="date"
                className={inputCls}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </label>
            {(startDate || endDate) && (
              <button
                type="button"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                }}
              >
                Clear
              </button>
            )}
          </div>
        </header>

        {reportData && (
          <ReportExportHeader range={range} view={viewState} reportData={reportData} onExportExcel={() => exportExcel(reportData)} onExportPdf={() => exportPdf(reportData)} />
        )}
        {loadingReport && (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            Fetching report data...
          </div>
        )}
        {reportError && (
          <div className="py-12 text-center text-sm text-red-600 dark:text-red-400">
            Error loading report: {reportError instanceof Error ? reportError.message : "Unknown error"}
          </div>
        )}

        <nav className="flex gap-1 border-b border-slate-200 dark:border-slate-800">
          {TABS.map((t) => (
            <button
              type="button"
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors ${tab === t.key
                ? "border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {tab === "agents" && (
          <AgentsTab
            range={range}
            selectedAgentId={selectedAgentId}
            onSelectAgentId={setSelectedAgentId}
          />
        )}
        {tab === "tickets" && (
          <TicketsTab
            range={range}
            userId={ticketUserId}
            onUserIdChange={setTicketUserId}
            groupBy={ticketGroupBy}
            onGroupByChange={setTicketGroupBy}
            selectedTicketId={selectedTicketId}
            onSelectTicketId={setSelectedTicketId}
            selectedTicketAgentId={selectedTicketAgentId}
            onSelectedTicketAgentIdChange={setSelectedTicketAgentId}
          />
        )}
        {tab === "teams" && (
          <TeamsTab
            range={range}
            teamId={teamId}
            onTeamIdChange={setTeamId}
          />
        )}
      </div>
    </div>
  );
}