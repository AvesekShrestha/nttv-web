import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Calendar,
  ChevronDown,
  Loader2,
  RotateCcw,
  Search,
  UserCheck,
} from "lucide-react";

import Searchbar, { type FilterConfig } from "@/components/custom/Searchbar";

import {
  usePerformanceMetricsQuery,
  useTicketActivitiesQuery,
  useTicketAnalyticsQuery,
} from "@/api/analytics.api";
import { useUsersQuery } from "@/api/user.api";
import { useCategoriesQuery } from "@/api/category.api";

import type { UserResponseDTO } from "@/types/user.type";
import type { TicketAnalyticsDTO } from "@/types/analytics.type";

const ACTIVITY_LABELS: Record<string, string> = {
  ASSIGNED: "Assigned to Agent",
  ACKNOWLEDGED: "Ticket Acknowledged",
  INPROCESS: "Marked In Process",
  FORWARDED: "Ticket Forwarded",
  ESCALATED: "Ticket Escalated",
  COMPLETED: "Ticket Completed",
  RESOLVED: "Ticket Resolved",
};

const PRIORITY_DOTS: Record<string, string> = {
  CRITICAL: "bg-rose-500",
  HIGH: "bg-amber-500",
  MEDIUM: "bg-blue-500",
  LOW: "bg-slate-400",
};

const formatDateTime = (iso?: string | null) => {
  if (!iso) return "N/A";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const formatActivityType = (type: string) =>
  ACTIVITY_LABELS[type] ??
  type
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

function TicketTimelineCard({
  ticket,
  agentId,
  categoryName,
  isExpanded,
  onToggle,
}: {
  ticket: TicketAnalyticsDTO;
  agentId: string;
  categoryName: string;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const navigate = useNavigate();
  const { data: activities, isLoading, isError } = useTicketActivitiesQuery(
    ticket.ticket_id,
    agentId,
    isExpanded
  );

  return (
    <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden transition-colors">
      <div
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={(e) => e.key === "Enter" && onToggle()}
        aria-expanded={isExpanded}
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
              isExpanded ? "rotate-0" : "-rotate-90"
            }`}
          />

          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
            {ticket.ticket_id}
          </span>

          <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            {categoryName}
          </span>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                PRIORITY_DOTS[ticket.priority] ?? "bg-slate-400"
              }`}
            />
            {ticket.priority}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-slate-400">
            {formatDateTime(ticket.resolved_at)}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/dashboard/tickets/${ticket.ticket_id}`);
            }}
            className="inline-flex items-center gap-0.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            Open
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40 px-5 py-3.5">
          {isLoading ? (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
              Loading timeline...
            </div>
          ) : isError ? (
            <p className="text-xs text-rose-500">
              Failed to load activity timeline.
            </p>
          ) : !activities?.length ? (
            <p className="text-xs text-slate-400">
              No recorded events for this agent.
            </p>
          ) : (
            <ol className="relative border-l border-slate-200 dark:border-slate-800 ml-1.5 space-y-3">
              {activities.map((act) => (
                <li key={act.id} className="pl-4 relative">
                  <span className="absolute -left-[4.5px] top-1.5 w-2 h-2 rounded-full bg-indigo-500 ring-4 ring-white dark:ring-slate-950" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {formatActivityType(act.activity_type)}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {formatDateTime(act.occurred_at)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}

function AgentDetailPanel({
  agent,
  categoryNameMap,
}: {
  agent: UserResponseDTO;
  categoryNameMap: Map<string, string>;
}) {
  const [ticketSearch, setTicketSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);

  const hasBothDates = Boolean(startDate && endDate);
  const invalidRange = hasBothDates && startDate > endDate;
  const dateRangeParams =
    hasBothDates && !invalidRange
      ? { start_date: startDate, end_date: endDate }
      : {};

  const { data: performance, isLoading: perfLoading } =
    usePerformanceMetricsQuery({
      dimension_type: "AGENT",
      dimension_id: agent.id,
      ...dateRangeParams,
    });

  const {
    data: ticketsData,
    isLoading: ticketsLoading,
    isError,
  } = useTicketAnalyticsQuery(dateRangeParams);

  const { completedTickets, filteredTickets } = useMemo(() => {
    if (invalidRange) {
      return { completedTickets: [], filteredTickets: [] };
    }

    const resolved = (ticketsData ?? []).filter((t) => {
      const isResolved =
        t.current_status?.toUpperCase() === "COMPLETED" ||
        t.current_status?.toUpperCase() === "RESOLVED" ||
        Boolean(t.resolved_at);
      return isResolved && t.resolved_by === agent.id;
    });

    const q = ticketSearch.trim().toLowerCase();
    const visible = q
      ? resolved.filter((t) => {
          const catName = (
            categoryNameMap.get(t.category_id) ?? t.category_id
          ).toLowerCase();
          return (
            t.ticket_id.toLowerCase().includes(q) ||
            catName.includes(q) ||
            t.priority.toLowerCase().includes(q)
          );
        })
      : resolved;

    return {
      completedTickets: resolved,
      filteredTickets: visible,
    };
  }, [ticketsData, invalidRange, agent.id, ticketSearch, categoryNameMap]);

  const assignedCount = performance?.tickets_received ?? 0;
  const resolvedCount =
    performance?.tickets_resolved ?? completedTickets.length;

  const initials = (agent.full_name || agent.username || "A")
    .slice(0, 2)
    .toUpperCase();

  const hasActiveFilters = Boolean(ticketSearch || startDate || endDate);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 backdrop-blur-md shadow-sm overflow-hidden flex flex-col">
      {/* Agent Profile & Assigned / Resolved Stat Strip */}
      <div className="px-6 py-5 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-sm font-semibold shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold truncate">
                {agent.full_name || agent.username}
              </h2>
              {agent.level && (
                <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-mono font-medium text-slate-600 dark:text-slate-300">
                  {agent.level}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                  agent.is_active
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-400"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    agent.is_active ? "bg-emerald-500" : "bg-slate-400"
                  }`}
                />
                {agent.is_active ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {agent.email}
            </p>
          </div>
        </div>

        {/* Assigned & Resolved Strip */}
        <div className="flex items-center divide-x divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-xs">
          <div className="px-4 py-2">
            <span className="text-slate-400 block text-[10px] uppercase tracking-wider">
              Assigned
            </span>
            <span className="font-mono font-semibold text-sm text-slate-900 dark:text-white">
              {perfLoading ? "…" : assignedCount}
            </span>
          </div>
          <div className="px-4 py-2">
            <span className="text-slate-400 block text-[10px] uppercase tracking-wider">
              Resolved
            </span>
            <span className="font-mono font-semibold text-sm text-emerald-600 dark:text-emerald-400">
              {perfLoading ? "…" : resolvedCount}
            </span>
          </div>
        </div>
      </div>

      {/* Ticket Search & Date Range Toolbar */}
      <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-950/30 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={ticketSearch}
            onChange={(e) => setTicketSearch(e.target.value)}
            placeholder="Filter by ticket ID or category..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Calendar className="w-3.5 h-3.5" />
          <input
            type="date"
            aria-label="From date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 scheme-light dark:scheme-dark"
          />
          <span>–</span>
          <input
            type="date"
            aria-label="To date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 scheme-light dark:scheme-dark"
          />

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setTicketSearch("");
                setStartDate("");
                setEndDate("");
                setExpandedTicketId(null);
              }}
              className="inline-flex items-center gap-1 ml-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Tickets & Timelines */}
      <div className="p-6 space-y-2.5">
        {Boolean(startDate) !== Boolean(endDate) && (
          <p className="text-xs text-slate-500">
            Select both start and end dates to apply the date filter.
          </p>
        )}

        {invalidRange && (
          <p className="text-xs text-rose-500">
            Start date must be on or before the end date.
          </p>
        )}

        {ticketsLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
            Loading completed tickets...
          </div>
        ) : isError ? (
          <p className="py-12 text-center text-xs text-rose-500">
            Failed to load tickets for {agent.username}.
          </p>
        ) : !filteredTickets.length ? (
          <p className="py-12 text-center text-xs text-slate-400">
            No completed tickets match your filters.
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between text-[11px] text-slate-400 pb-1">
              <span>
                Showing {filteredTickets.length} of {completedTickets.length}{" "}
                resolved tickets
              </span>
              <span>Click any row to inspect timeline</span>
            </div>

            {filteredTickets.map((ticket) => (
              <TicketTimelineCard
                key={ticket.ticket_id}
                ticket={ticket}
                agentId={agent.id}
                categoryName={
                  categoryNameMap.get(ticket.category_id) ?? ticket.category_id
                }
                isExpanded={expandedTicketId === ticket.ticket_id}
                onToggle={() =>
                  setExpandedTicketId((prev) =>
                    prev === ticket.ticket_id ? null : ticket.ticket_id
                  )
                }
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

export default function ActivityPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  const {
    data: usersData,
    isLoading: usersLoading,
    isError: usersError,
  } = useUsersQuery({
    page: 1,
    limit: 100,
    role: "AGENT",
  });

  const { data: categoriesData } = useCategoriesQuery({ limit: 100 });

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categoriesData?.items ?? []) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categoriesData]);

  const filters: FilterConfig[] = useMemo(
    () => [
      {
        key: "status",
        value: statusFilter,
        onChange: (val) => setStatusFilter(val),
        options: [
          { label: "All Agents", value: "all" },
          { label: "Active", value: "active" },
          { label: "Inactive", value: "inactive" },
        ],
      },
    ],
    [statusFilter]
  );

  const filteredAgents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (usersData?.items ?? []).filter((u) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && u.is_active) ||
        (statusFilter === "inactive" && !u.is_active);

      if (!matchesStatus) return false;
      if (!q) return true;

      return (
        u.username.toLowerCase().includes(q) ||
        (u.full_name ?? "").toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.level ?? "").toLowerCase().includes(q)
      );
    });
  }, [usersData, searchTerm, statusFilter]);

  const activeAgent = useMemo(() => {
    if (!filteredAgents.length) return null;
    return (
      filteredAgents.find((a) => a.id === selectedAgentId) ?? filteredAgents[0]
    );
  }, [filteredAgents, selectedAgentId]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Full-Width Top Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Agent Activities
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
            Select an agent to inspect completed tickets and activity logs
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <Searchbar
        searchQuery={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search agent by name, email, or level..."
        filters={filters}
      />

      {/* Master-Detail Split Workspace */}
      {usersLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-2.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-16 animate-pulse rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800"
              />
            ))}
          </div>
          <div className="lg:col-span-8 h-72 animate-pulse rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800" />
        </div>
      ) : usersError ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-14 text-center text-xs text-rose-500">
          Failed to load agents list.
        </div>
      ) : !filteredAgents.length ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-14 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
          <UserCheck className="w-5 h-5" />
          <span>No agents found.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Pane: Agent Directory */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 backdrop-blur-md shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium">Agents</span>
              <span className="font-mono">{filteredAgents.length}</span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[68vh] overflow-y-auto">
              {filteredAgents.map((agent) => {
                const isSelected = activeAgent?.id === agent.id;
                const initials = (agent.full_name || agent.username || "A")
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setSelectedAgentId(agent.id)}
                    className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-indigo-50/70 dark:bg-indigo-950/30"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                          isSelected
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {initials}
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {agent.full_name || agent.username}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {agent.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {agent.level && (
                        <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                          {agent.level}
                        </span>
                      )}
                      <span
                        className={`w-2 h-2 rounded-full ${
                          agent.is_active
                            ? "bg-emerald-500"
                            : "bg-slate-300 dark:bg-slate-600"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Pane: Selected Agent Activity Workspace */}
          <div className="lg:col-span-8">
            {activeAgent && (
              <AgentDetailPanel
                key={activeAgent.id}
                agent={activeAgent}
                categoryNameMap={categoryNameMap}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
