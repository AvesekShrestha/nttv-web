import { useId, useMemo, useRef, useState } from "react";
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

import { PageHeader } from "@/components/custom/PageHeader";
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
  CRITICAL: "bg-destructive",
  HIGH: "bg-warning",
  MEDIUM: "bg-primary",
  LOW: "bg-muted-foreground",
};

const getInitials = (name?: string | null) => {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return "A";
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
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
  const panelId = useId();
  const {
    data: activities,
    isLoading,
    isError,
  } = useTicketActivitiesQuery(ticket.ticket_id, agentId, isExpanded);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-muted/60">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
              isExpanded ? "rotate-0" : "-rotate-90"
            }`}
          />

          <span className="break-all font-mono text-xs font-semibold text-card-foreground">
            {ticket.ticket_id}
          </span>

          <span className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
            {categoryName}
          </span>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                PRIORITY_DOTS[ticket.priority] ?? "bg-muted-foreground"
              }`}
            />
            {ticket.priority}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-3 pl-6 sm:pl-0">
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {formatDateTime(ticket.resolved_at)}
          </span>
          <button
            type="button"
            onClick={() => navigate(`/dashboard/tickets/${ticket.ticket_id}`)}
            className="inline-flex shrink-0 items-center gap-0.5 rounded-md text-xs font-medium text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Open
            <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div
          id={panelId}
          className="border-t border-border bg-muted/40 px-5 py-3.5"
        >
          {isLoading ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              Loading timeline...
            </div>
          ) : isError ? (
            <p className="text-xs text-destructive">
              Failed to load activity timeline.
            </p>
          ) : !activities?.length ? (
            <p className="text-xs text-muted-foreground">
              No recorded events for this agent.
            </p>
          ) : (
            <ol className="relative ml-1.5 space-y-3 border-l border-border">
              {activities.map((act) => (
                <li key={act.id} className="relative pl-4">
                  <span className="absolute -left-[4.5px] top-1.5 h-2 w-2 rounded-full bg-primary ring-4 ring-card" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground">
                      {formatActivityType(act.activity_type)}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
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

  const {
    data: performance,
    isLoading: perfLoading,
    isError: perfError,
  } = usePerformanceMetricsQuery({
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
            (t.priority ?? "").toLowerCase().includes(q)
          );
        })
      : resolved;

    return {
      completedTickets: resolved,
      filteredTickets: visible,
    };
  }, [ticketsData, invalidRange, agent.id, ticketSearch, categoryNameMap]);

  const showMetricPlaceholder = invalidRange || perfError;
  const assignedCount = showMetricPlaceholder
    ? "—"
    : (performance?.tickets_received ?? 0);
  const resolvedCount = showMetricPlaceholder
    ? "—"
    : (performance?.tickets_resolved ?? completedTickets.length);

  const initials = getInitials(agent.full_name || agent.username);
  const hasActiveFilters = Boolean(ticketSearch || startDate || endDate);

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm backdrop-blur-md">
      {/* Agent Profile & Assigned / Resolved Stat Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h2 className="wrap-break-word text-base font-semibold">
                {agent.full_name || agent.username}
              </h2>
              {agent.level && (
                <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-medium text-secondary-foreground">
                  {agent.level}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                  agent.is_active ? "text-success" : "text-muted-foreground"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    agent.is_active ? "bg-success" : "bg-muted-foreground/50"
                  }`}
                />
                {agent.is_active ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {agent.email}
            </p>
          </div>
        </div>

        {/* Assigned & Resolved Strip */}
        <div
          title={perfError ? "Failed to load performance metrics" : undefined}
          className="grid w-full grid-cols-2 divide-x divide-border rounded-xl border border-border bg-muted/50 text-xs sm:flex sm:w-auto"
        >
          <div className="px-4 py-2">
            <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
              Assigned
            </span>
            <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
              {invalidRange ? "—" : perfLoading ? "…" : assignedCount}
            </span>
          </div>
          <div className="px-4 py-2">
            <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
              Resolved
            </span>
            <span className="font-mono text-sm font-semibold text-success tabular-nums">
              {invalidRange ? "—" : perfLoading ? "…" : resolvedCount}
            </span>
          </div>
        </div>
      </div>

      {/* Ticket Search & Date Range Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/30 px-4 py-3 sm:px-6">
        <div className="relative min-w-0 w-full flex-1 sm:min-w-[200px] sm:max-w-xs">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="text"
            value={ticketSearch}
            onChange={(e) => setTicketSearch(e.target.value)}
            placeholder="Filter by ticket ID, category, or priority..."
            className="w-full rounded-lg border border-input bg-background py-1.5 pl-8 pr-3 text-base text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring sm:text-xs"
          />
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 text-xs text-muted-foreground sm:w-auto">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-none">
            <Calendar aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <input
              type="date"
              aria-label="From date"
              max={endDate || undefined}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-input bg-background px-2.5 py-1 text-base text-foreground outline-none scheme-light focus:ring-2 focus:ring-ring sm:flex-none sm:text-xs dark:scheme-dark"
            />
            <span aria-hidden="true">–</span>
            <input
              type="date"
              aria-label="To date"
              min={startDate || undefined}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-input bg-background px-2.5 py-1 text-base text-foreground outline-none scheme-light focus:ring-2 focus:ring-ring sm:flex-none sm:text-xs dark:scheme-dark"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setTicketSearch("");
                setStartDate("");
                setEndDate("");
                setExpandedTicketId(null);
              }}
              className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw aria-hidden="true" className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Tickets & Timelines */}
      <div className="space-y-2.5 p-4 sm:p-6">
        {perfError && !invalidRange && (
          <p className="text-xs text-destructive">
            Failed to load assigned/resolved performance metrics.
          </p>
        )}

        {Boolean(startDate) !== Boolean(endDate) && (
          <p className="text-xs text-muted-foreground">
            Select both start and end dates to apply the date filter.
          </p>
        )}

        {invalidRange && (
          <p className="text-xs text-destructive">
            Start date must be on or before the end date.
          </p>
        )}

        {ticketsLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            Loading completed tickets...
          </div>
        ) : isError ? (
          <p className="py-12 text-center text-xs text-destructive">
            Failed to load tickets for {agent.username}.
          </p>
        ) : !filteredTickets.length ? (
          <p className="py-12 text-center text-xs text-muted-foreground">
            {invalidRange
              ? "Fix the date range to view resolved tickets."
              : "No completed tickets match your filters."}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1 text-[11px] text-muted-foreground">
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
                    prev === ticket.ticket_id ? null : ticket.ticket_id,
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
  const detailPanelRef = useRef<HTMLDivElement>(null);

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
    [statusFilter],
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

  const handleSelectAgent = (agentId: string) => {
    setSelectedAgentId(agentId);
    if (window.innerWidth < 1024) {
      requestAnimationFrame(() => {
        detailPanelRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
      <PageHeader
        title="Agent Activities"
        subtitle="Select an agent to inspect completed tickets and activity logs"
        badge={
          !usersLoading && !usersError ? (
            <span className="shrink-0 whitespace-nowrap rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
              {filteredAgents.length}{" "}
              {filteredAgents.length === 1 ? "agent" : "agents"}
            </span>
          ) : undefined
        }
        className="px-4 sm:px-6 lg:px-8"
      />

      <div className="min-w-0 flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
        {/* Search & Filter */}
        <Searchbar
          searchQuery={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="Search agent by name, email, or level..."
          filters={filters}
        />

        {/* Master-Detail Split Workspace */}
        {usersLoading ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="min-w-0 space-y-2.5 lg:col-span-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-16 animate-pulse rounded-xl border border-border bg-card"
                />
              ))}
            </div>
            <div className="h-72 min-w-0 animate-pulse rounded-2xl border border-border bg-card lg:col-span-8" />
          </div>
        ) : usersError ? (
          <div className="rounded-2xl border border-border bg-card py-14 text-center text-xs text-destructive">
            Failed to load agents list.
          </div>
        ) : !filteredAgents.length ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card py-14 text-center text-xs text-muted-foreground">
            <UserCheck className="h-5 w-5" />
            <span>No agents found.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Left Pane: Agent Directory */}
            <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm backdrop-blur-md lg:col-span-4">
              <div className="flex items-center justify-between border-b border-border px-4 py-3 text-xs text-muted-foreground">
                <span className="font-medium">Agents</span>
                <span className="font-mono tabular-nums">
                  {filteredAgents.length}
                </span>
              </div>

              <div className="max-h-[68vh] divide-y divide-border overflow-y-auto">
                {filteredAgents.map((agent) => {
                  const isSelected = activeAgent?.id === agent.id;
                  const initials = getInitials(
                    agent.full_name || agent.username,
                  );

                  return (
                    <button
                      key={agent.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectAgent(agent.id)}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors ${
                        isSelected ? "bg-primary/10" : "hover:bg-muted/60"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                            isSelected
                              ? "bg-primary text-primary-foreground"
                              : "bg-secondary text-secondary-foreground"
                          }`}
                        >
                          {initials}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {agent.full_name || agent.username}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {agent.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {agent.level && (
                          <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-secondary-foreground">
                            {agent.level}
                          </span>
                        )}
                        <span
                          aria-label={agent.is_active ? "Active" : "Inactive"}
                          className={`h-2 w-2 rounded-full ${
                            agent.is_active
                              ? "bg-success"
                              : "bg-muted-foreground/40"
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Pane: Selected Agent Activity Workspace */}
            <div
              ref={detailPanelRef}
              className="min-w-0 scroll-mt-36 lg:col-span-8 lg:scroll-mt-6"
            >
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
    </div>
  );
}
