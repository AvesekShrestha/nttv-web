import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  Loader2,
  RotateCcw,
  Search,
  UserCheck,
} from "lucide-react";

import Searchbar, { type FilterConfig } from "@/components/custom/Searchbar";
import { Button } from "@/components/ui/button";

import {
  usePerformanceMetricsQuery,
  useTicketActivitiesQuery,
  useTicketAnalyticsQuery,
} from "@/api/analytics.api";
import { useUsersQuery } from "@/api/user.api";
import { useCategoriesQuery } from "@/api/category.api";

import type { UserResponseDTO } from "@/types/user.type";
import type { TicketAnalyticsDTO } from "@/types/analytics.type";

// ==================== CONSTANTS & HELPERS ====================

type DatePresetKey = "today" | "7d" | "30d" | "all";

interface DatePreset {
  key: DatePresetKey;
  label: string;
}

const DATE_PRESETS: DatePreset[] = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "all", label: "All time" },
];

const ACTIVITY_LABELS: Record<string, string> = {
  ASSIGNED: "Assigned to Agent",
  ACKNOWLEDGED: "Ticket Acknowledged",
  INPROCESS: "Marked In Process",
  FORWARDED: "Ticket Forwarded",
  ESCALATED: "Ticket Escalated",
  COMPLETED: "Ticket Completed",
  RESOLVED: "Ticket Resolved",
};

const ACTIVITY_DOTS: Record<string, string> = {
  ASSIGNED: "bg-primary",
  ACKNOWLEDGED: "bg-primary",
  INPROCESS: "bg-warning",
  FORWARDED: "bg-warning",
  ESCALATED: "bg-destructive",
  COMPLETED: "bg-success",
  RESOLVED: "bg-success",
};

const PRIORITY_CONFIG: Record<string, { label: string; dot: string }> = {
  CRITICAL: { label: "Critical", dot: "bg-destructive" },
  HIGH: { label: "High", dot: "bg-warning" },
  MEDIUM: { label: "Medium", dot: "bg-primary" },
  LOW: { label: "Low", dot: "bg-muted-foreground" },
};

// Use local calendar parts so UTC+ timezones don't shift back a day overnight.
const toDateInputValue = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getPresetRange = (preset: DatePresetKey) => {
  if (preset === "all") return { startDate: "", endDate: "" };

  const end = new Date();
  const start = new Date(end);

  if (preset === "7d") start.setDate(end.getDate() - 6);
  if (preset === "30d") start.setDate(end.getDate() - 29);

  return {
    startDate: toDateInputValue(start),
    endDate: toDateInputValue(end),
  };
};

const detectActivePreset = (
  startDate: string,
  endDate: string,
): DatePresetKey | null => {
  for (const preset of DATE_PRESETS) {
    const range = getPresetRange(preset.key);
    if (range.startDate === startDate && range.endDate === endDate) {
      return preset.key;
    }
  }
  return null;
};

const getInitials = (name: string) => {
  const parts = name
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean);

  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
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

// ==================== SUB-COMPONENTS ====================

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
  const {
    data: activities,
    isLoading,
    isError,
    refetch,
  } = useTicketActivitiesQuery(ticket.ticket_id, agentId, isExpanded);

  const priority = PRIORITY_CONFIG[ticket.priority];

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card transition-colors">
      <div className="flex items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-accent/60">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-left"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                isExpanded ? "rotate-0" : "-rotate-90"
              }`}
            />

            <span className="font-mono text-xs font-semibold text-foreground">
              {ticket.ticket_id}
            </span>

            <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {categoryName}
            </span>

            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  priority?.dot ?? "bg-muted-foreground"
                }`}
              />
              {priority?.label ?? ticket.priority}
            </span>
          </div>

          <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
            {formatDateTime(ticket.resolved_at)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate(`/dashboard/tickets/${ticket.ticket_id}`)}
          className="inline-flex shrink-0 items-center gap-0.5 rounded-md px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          Open
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-border bg-background px-5 py-3.5">
          {isLoading ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              Loading timeline...
            </div>
          ) : isError ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-destructive">
              <span className="inline-flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Failed to load activity timeline.
              </span>
              <button
                type="button"
                onClick={() => void refetch()}
                className="font-medium underline underline-offset-2 hover:opacity-80"
              >
                Retry
              </button>
            </div>
          ) : !activities?.length ? (
            <p className="text-xs text-muted-foreground">
              No recorded events for this agent.
            </p>
          ) : (
            <ol className="relative ml-1.5 space-y-3 border-l border-border">
              {activities.map((act) => (
                <li key={act.id} className="relative pl-4">
                  <span
                    className={`absolute -left-[4.5px] top-1.5 h-2 w-2 rounded-full ring-4 ring-background ${
                      ACTIVITY_DOTS[act.activity_type] ?? "bg-primary"
                    }`}
                  />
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
  dateRangeParams,
  invalidRange,
  ticketsData,
  ticketsLoading,
  ticketsError,
  onRetryTickets,
}: {
  agent: UserResponseDTO;
  categoryNameMap: Map<string, string>;
  dateRangeParams: { start_date?: string; end_date?: string };
  invalidRange: boolean;
  ticketsData?: TicketAnalyticsDTO[];
  ticketsLoading: boolean;
  ticketsError: boolean;
  onRetryTickets: () => void;
}) {
  const [ticketSearch, setTicketSearch] = useState("");
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);

  const { data: performance, isLoading: perfLoading } =
    usePerformanceMetricsQuery(
      {
        dimension_type: "AGENT",
        dimension_id: agent.id,
        ...dateRangeParams,
      },
      !invalidRange,
    );

  const { completedTickets, filteredTickets } = useMemo(() => {
    if (invalidRange) {
      return { completedTickets: [], filteredTickets: [] };
    }

    const resolved = (ticketsData ?? []).filter((t) => {
      const status = t.current_status?.toUpperCase();
      const isResolved =
        status === "COMPLETED" ||
        status === "RESOLVED" ||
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

  const resolutionRate =
    assignedCount > 0
      ? Math.round((resolvedCount / assignedCount) * 100)
      : null;

  const resolutionRateClass =
    resolutionRate === null
      ? "text-muted-foreground"
      : resolutionRate >= 80
        ? "text-success"
        : resolutionRate >= 50
          ? "text-warning"
          : "text-destructive";

  const displayName = agent.full_name || agent.username;
  const initials = getInitials(displayName || "A");

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      {/* Agent Profile & Assigned / Resolved / Rate Stat Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground ring-1 ring-primary/20">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-semibold text-foreground">
                {displayName}
              </h2>
              {agent.level && (
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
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
                    agent.is_active ? "bg-success" : "bg-muted-foreground/60"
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

        {/* Assigned, Resolved & Resolution Rate Strip */}
        <div className="flex items-center divide-x divide-border rounded-xl border border-border bg-background text-xs">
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
          <div
            className="px-4 py-2"
            title={
              resolutionRate !== null && resolutionRate > 100
                ? "Includes tickets assigned before the selected date range"
                : "Percentage of assigned tickets resolved"
            }
          >
            <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
              Rate
            </span>
            <span
              className={`font-mono text-sm font-semibold tabular-nums ${
                invalidRange || perfLoading
                  ? "text-foreground"
                  : resolutionRateClass
              }`}
            >
              {invalidRange
                ? "—"
                : perfLoading
                  ? "…"
                  : resolutionRate === null
                    ? "—"
                    : `${resolutionRate}%`}
            </span>
          </div>
        </div>
      </div>

      {/* Ticket Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/35 px-6 py-3">
        <div className="relative min-w-[200px] max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={ticketSearch}
            onChange={(e) => setTicketSearch(e.target.value)}
            placeholder="Filter by ticket ID, priority, or category..."
            className="h-8 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/25"
          />
        </div>

        {ticketSearch && (
          <button
            type="button"
            onClick={() => {
              setTicketSearch("");
              setExpandedTicketId(null);
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" />
            Clear search
          </button>
        )}
      </div>

      {/* Tickets & Timelines */}
      <div className="space-y-2.5 p-6">
        {invalidRange ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Start date must be on or before the end date.</span>
          </div>
        ) : ticketsLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            Loading completed tickets...
          </div>
        ) : ticketsError ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center text-xs text-destructive">
            <p>Failed to load tickets for {agent.username}.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetryTickets}
            >
              Retry
            </Button>
          </div>
        ) : !filteredTickets.length ? (
          <p className="py-12 text-center text-xs text-muted-foreground">
            No completed tickets match your filters.
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between pb-1 text-[11px] text-muted-foreground">
              <span className="tabular-nums">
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

// ==================== PAGE ====================

export default function ActivityPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  // Lifted date window — persists across agent switches for easy comparison.
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const hasBothDates = Boolean(startDate && endDate);
  const incompleteRange = Boolean(startDate) !== Boolean(endDate);
  const invalidRange = hasBothDates && startDate > endDate;
  const activePreset = detectActivePreset(startDate, endDate);

  const dateRangeParams = useMemo(
    () =>
      hasBothDates && !invalidRange
        ? { start_date: startDate, end_date: endDate }
        : {},
    [hasBothDates, invalidRange, startDate, endDate],
  );

  const applyPreset = (preset: DatePresetKey) => {
    const range = getPresetRange(preset);
    setStartDate(range.startDate);
    setEndDate(range.endDate);
  };

  const {
    data: usersData,
    isLoading: usersLoading,
    isError: usersError,
    refetch: refetchUsers,
  } = useUsersQuery({
    page: 1,
    limit: 100,
    role: "AGENT",
  });

  const { data: categoriesData } = useCategoriesQuery({ limit: 100 });

  const {
    data: ticketsData,
    isLoading: ticketsLoading,
    isError: ticketsError,
    refetch: refetchTickets,
  } = useTicketAnalyticsQuery(dateRangeParams);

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

  return (
    <div className="min-h-full space-y-6 bg-background p-6 text-foreground transition-colors lg:p-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Agent Activities
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Select an agent to inspect completed tickets and activity logs
          </p>
        </div>
      </div>

      {/* Agent Search, Status Filter & Shared Date Window */}
      <div className="space-y-3">
        <Searchbar
          searchQuery={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="Search agent by name, email, or level..."
          filters={filters}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 shadow-xs">
          {/* Quick Date Presets */}
          <div
            role="group"
            aria-label="Date range presets"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-muted p-1"
          >
            {DATE_PRESETS.map((preset) => {
              const isActive = activePreset === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => applyPreset(preset.key)}
                  className={`rounded-md px-3 py-1 text-xs transition-all ${
                    isActive
                      ? "bg-card font-medium text-foreground shadow-xs ring-1 ring-border dark:ring-input"
                      : "text-muted-foreground hover:bg-card/50 hover:text-foreground"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Custom Date Inputs */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <input
              type="date"
              aria-label="From date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/25 scheme-light dark:scheme-dark"
            />
            <span>–</span>
            <input
              type="date"
              aria-label="To date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/25 scheme-light dark:scheme-dark"
            />
          </div>
        </div>

        {incompleteRange && (
          <p className="px-1 text-xs text-warning">
            Select both start and end dates to apply a custom date range.
          </p>
        )}
      </div>

      {/* Master-Detail Split Workspace */}
      {usersLoading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-16 animate-pulse rounded-xl border border-border bg-card"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-card lg:col-span-8" />
        </div>
      ) : usersError ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card py-14 text-center text-xs text-destructive">
          <AlertCircle className="h-5 w-5" />
          <p>Failed to load agents list.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetchUsers()}
          >
            Retry
          </Button>
        </div>
      ) : !filteredAgents.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card py-14 text-center text-xs text-muted-foreground">
          <UserCheck className="h-5 w-5" />
          <span>No agents found.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Pane: Agent Directory */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs lg:col-span-4">
            <div className="flex items-center justify-between border-b border-border px-4 py-3 text-xs text-muted-foreground">
              <span className="font-medium">Agents</span>
              <span className="font-mono tabular-nums">
                {filteredAgents.length}
              </span>
            </div>

            <div className="max-h-64 divide-y divide-border overflow-y-auto lg:max-h-[68vh]">
              {filteredAgents.map((agent) => {
                const isSelected = activeAgent?.id === agent.id;
                const displayName = agent.full_name || agent.username;
                const initials = getInitials(displayName || "A");

                return (
                  <button
                    key={agent.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedAgentId(agent.id)}
                    className={`relative flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors ${
                      isSelected
                        ? "bg-sidebar-accent before:absolute before:bottom-2 before:left-0 before:top-2 before:w-1 before:rounded-r-full before:bg-primary"
                        : "hover:bg-accent/60"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {initials}
                      </div>

                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-medium ${
                            isSelected
                              ? "text-sidebar-accent-foreground"
                              : "text-foreground"
                          }`}
                        >
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {agent.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {agent.level && (
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          {agent.level}
                        </span>
                      )}
                      <span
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
          <div className="lg:col-span-8">
            {activeAgent && (
              <AgentDetailPanel
                key={activeAgent.id}
                agent={activeAgent}
                categoryNameMap={categoryNameMap}
                dateRangeParams={dateRangeParams}
                invalidRange={invalidRange}
                ticketsData={ticketsData}
                ticketsLoading={ticketsLoading}
                ticketsError={ticketsError}
                onRetryTickets={() => void refetchTickets()}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
