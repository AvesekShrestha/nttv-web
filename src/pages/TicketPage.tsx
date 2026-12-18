import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { FilterConfig } from "@/components/custom/Searchbar";

import Searchbar from "@/components/custom/Searchbar";
import DashboardCard from "@/components/custom/DashboardCard";
import DataTable from "@/components/custom/DataTable";
import { Button } from "@/components/ui/button";

import {
  Ticket,
  Clock,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import type { Column } from "@/types/table.type";
import type { TicketResponseDTO } from "@/types/ticket.type";

import { useTicketsQuery } from "@/api/ticket.api";
import { useCategoriesQuery } from "@/api/category.api";
import { useAuthStore } from "@/store/auth.store";

import {
  usePerformanceMetricsQuery,
  useTicketSummaryQuery,
} from "@/api/analytics.api";

// ==================== BADGE CONFIGS ====================

interface BadgeConfig {
  label: string;
  dot: string;
  text: string;
}

const FALLBACK_BADGE = {
  dot: "bg-muted-foreground",
  text: "text-muted-foreground",
};

const PRIORITY_CONFIG: Record<string, BadgeConfig> = {
  CRITICAL: {
    label: "Critical",
    dot: "bg-destructive",
    text: "font-medium text-destructive",
  },
  HIGH: {
    label: "High",
    dot: "bg-warning",
    text: "font-medium text-warning",
  },
  MEDIUM: {
    label: "Medium",
    dot: "bg-primary",
    text: "font-medium text-primary",
  },
  LOW: {
    label: "Low",
    dot: "bg-muted-foreground",
    text: "text-muted-foreground",
  },
};

const STATUS_CONFIG: Record<string, BadgeConfig> = {
  NEW: {
    label: "New",
    dot: "bg-primary",
    text: "font-medium text-primary",
  },
  ASSIGNED: {
    label: "Assigned",
    dot: "bg-primary",
    text: "font-medium text-primary",
  },
  INPROCESS: {
    label: "In Process",
    dot: "bg-warning",
    text: "font-medium text-warning",
  },
  FORWARDED: {
    label: "Forwarded",
    dot: "bg-warning",
    text: "font-medium text-warning",
  },
  ESCALATED: {
    label: "Escalated",
    dot: "bg-destructive",
    text: "font-medium text-destructive",
  },
  RESOLVED: {
    label: "Resolved",
    dot: "bg-success",
    text: "font-medium text-success",
  },
  COMPLETED: {
    label: "Completed",
    dot: "bg-success",
    text: "font-medium text-success",
  },
  CLOSED: {
    label: "Closed",
    dot: "bg-muted-foreground",
    text: "text-muted-foreground",
  },
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat().format(value);

// ==================== COMPONENT ====================

export function TicketPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const limit = 10;

  const isAgent = user?.role === "AGENT";
  const isAdmin = user?.role === "ADMIN";
  const isCustomer = user?.role === "CUSTOMER";
  const hasUser = Boolean(user?.id);
  const agentEnabled = isAgent && hasUser;
  const customerEnabled = isCustomer && hasUser;

  const { data: categoriesResponse } = useCategoriesQuery({ limit: 100 });

  const categories = useMemo(
    () => categoriesResponse?.items ?? [],
    [categoriesResponse?.items],
  );

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categories) {
      map.set(category.id, category.name);
    }
    return map;
  }, [categories]);

  // Agent Performance Metrics from Analytics API
  const {
    data: performance,
    isLoading: isPerformanceLoading,
    isError: isPerformanceError,
    refetch: refetchPerformance,
  } = usePerformanceMetricsQuery(
    { dimension_type: "AGENT", dimension_id: user?.id ?? "" },
    agentEnabled,
  );

  // Admin & Customer Summary Counts
  const {
    data: ticketSummary,
    isLoading: isSummaryLoading,
    isError: isSummaryError,
    refetch: refetchSummary,
  } = useTicketSummaryQuery(
    customerEnabled && user?.id ? { user_id: user.id } : {},
    isAdmin || customerEnabled,
  );

  const { data: customerTotalData } = useTicketsQuery(
    { page: 1, limit: 1, created_by: user?.id },
    customerEnabled,
  );

  const { data: customerCompletedData } = useTicketsQuery(
    { page: 1, limit: 1, created_by: user?.id, status: "COMPLETED" },
    customerEnabled,
  );

  // Paginated Tickets Table
  const {
    data: response,
    isLoading: isTicketsLoading,
    isError: isTicketsError,
    refetch: refetchTickets,
  } = useTicketsQuery(
    {
      page,
      limit,
      status: status !== "all" ? status : undefined,
      priority: priority !== "all" ? priority : undefined,
      category_id: categoryId,
      created_by: isCustomer ? user?.id : undefined,
      user_id: isAgent ? user?.id : undefined,
      assignment_role: isAgent ? "responsible" : undefined,
      search: searchQuery || undefined,
    },
    hasUser,
  );

  // Keep search bar & table mounted during filter/search/page fetches so focus isn't lost.
  const isInitialLoading =
    !hasUser ||
    (isAgent && isPerformanceLoading && !performance) ||
    (isAdmin && isSummaryLoading && !ticketSummary);

  const hasError =
    isTicketsError ||
    (isAgent && isPerformanceError) ||
    (isAdmin && isSummaryError);

  const handleRetry = () => {
    if (isTicketsError) void refetchTickets();
    if (isAgent && isPerformanceError) void refetchPerformance();
    if (isAdmin && isSummaryError) void refetchSummary();
  };

  if (isInitialLoading) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-3 bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading tickets...</p>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-3 bg-background">
        <AlertCircle className="h-8 w-8 text-destructive" />
        <p className="text-sm text-destructive">
          Failed to load tickets. Please try again.
        </p>
        <Button type="button" onClick={handleRetry} className="h-9 px-4">
          Retry
        </Button>
      </div>
    );
  }

  const tickets = response?.items ?? [];
  const totalCount = response?.total ?? 0;

  // Agent Metrics from Analytics API
  const agentPerf =
    performance?.dimension_type === "AGENT" ? performance : undefined;

  const totalReceived = agentPerf?.tickets_received ?? 0;
  const totalAcknowledged = agentPerf?.tickets_acknowledged ?? 0;
  const totalEscalatedOrForwarded =
    (agentPerf?.tickets_escalated ?? 0) + (agentPerf?.tickets_forwarded ?? 0);
  const totalResolved = agentPerf?.tickets_resolved ?? 0;

  // Admin / Customer Metrics
  const summaryTotal = isCustomer
    ? (customerTotalData?.total ?? ticketSummary?.total_tickets ?? 0)
    : (ticketSummary?.total_tickets ?? 0);

  const summaryResolved = isCustomer
    ? (customerCompletedData?.total ?? ticketSummary?.resolved_tickets ?? 0)
    : (ticketSummary?.resolved_tickets ?? 0);

  const summaryUnresolved = isCustomer
    ? Math.max(0, summaryTotal - summaryResolved)
    : (ticketSummary?.unresolved_tickets ?? 0);

  const filters: FilterConfig[] = [
    ...(categories.length > 0
      ? [
          {
            key: "category",
            value: categoryId ?? "",
            onChange: (val: string) => {
              setCategoryId(val === "" ? null : val);
              setPage(1);
            },
            options: [
              { label: "All Categories", value: "" },
              ...categories.map((cat) => ({
                label: cat.name,
                value: cat.id,
              })),
            ],
          },
        ]
      : []),
    {
      key: "status",
      value: status,
      onChange: (val) => {
        setStatus(val);
        setPage(1);
      },
      options: [
        { label: "All Status", value: "all" },
        { label: "In Process", value: "INPROCESS" },
        { label: "Assigned", value: "ASSIGNED" },
        { label: "Completed", value: "COMPLETED" },
      ],
    },
    {
      key: "priority",
      value: priority,
      onChange: (val) => {
        setPriority(val);
        setPage(1);
      },
      options: [
        { label: "All Priorities", value: "all" },
        { label: "Low", value: "LOW" },
        { label: "Medium", value: "MEDIUM" },
        { label: "High", value: "HIGH" },
        { label: "Critical", value: "CRITICAL" },
      ],
    },
  ];

  const columns: Column<TicketResponseDTO>[] = [
    {
      header: "Ticket ID",
      accessorKey: "id",
      className: "font-mono font-medium text-foreground",
    },
    {
      header: "Title",
      accessorKey: "title",
      className: "max-w-xs truncate font-medium text-foreground",
    },
    {
      header: "Category",
      cell: (ticket) => (
        <span className="text-xs font-medium text-muted-foreground">
          {categoryNameMap.get(ticket.category_id) ?? ticket.category_id}
        </span>
      ),
    },
    {
      header: "Priority",
      cell: (ticket) => {
        const cfg = PRIORITY_CONFIG[ticket.priority];

        return (
          <span
            className={`inline-flex items-center gap-2 text-xs ${cfg?.text ?? FALLBACK_BADGE.text}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${cfg?.dot ?? FALLBACK_BADGE.dot}`}
            />
            {cfg?.label ?? ticket.priority}
          </span>
        );
      },
    },
    {
      header: "Status",
      cell: (ticket) => {
        const cfg = STATUS_CONFIG[ticket.status];

        return (
          <span
            className={`inline-flex items-center gap-2 text-xs ${cfg?.text ?? FALLBACK_BADGE.text}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${cfg?.dot ?? FALLBACK_BADGE.dot}`}
            />
            {cfg?.label ?? ticket.status}
          </span>
        );
      },
    },
    {
      header: "Created Date",
      cell: (ticket) => (
        <span className="font-mono text-xs text-muted-foreground">
          {ticket.created_at
            ? new Date(ticket.created_at).toLocaleDateString()
            : "N/A"}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-full space-y-6 bg-background p-6 text-foreground transition-colors lg:p-8">
      {/* Dashboard Cards */}
      {isAgent ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DashboardCard
            icon={Ticket}
            title="Total Tickets Received"
            value={formatNumber(totalReceived)}
          />
          <DashboardCard
            icon={Clock}
            title="Tickets Acknowledged"
            value={formatNumber(totalAcknowledged)}
          />
          <DashboardCard
            icon={AlertCircle}
            title="Forwarded / Escalated"
            value={formatNumber(totalEscalatedOrForwarded)}
          />
          <DashboardCard
            icon={CheckCircle2}
            title="Tickets Resolved"
            value={formatNumber(totalResolved)}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DashboardCard
            icon={Ticket}
            title="Total Tickets"
            value={formatNumber(summaryTotal)}
          />
          <DashboardCard
            icon={CheckCircle2}
            title="Resolved Tickets"
            value={formatNumber(summaryResolved)}
          />
          <DashboardCard
            icon={Clock}
            title="Unresolved Tickets"
            value={formatNumber(summaryUnresolved)}
          />
        </div>
      )}

      {/* Search and Filters */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        <Searchbar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setPage(1);
          }}
          searchPlaceholder="Search tickets by title, ID, or category..."
          filters={filters}
        />
      </div>

      {/* Tickets Table */}
      <DataTable<TicketResponseDTO>
        columns={columns}
        data={tickets}
        pagination={{ page, limit, total: totalCount }}
        onPageChange={(newPage) => setPage(newPage)}
        onRowClick={(ticket) => navigate(`/dashboard/tickets/${ticket.id}`)}
        getRowId={(ticket) => ticket.id}
        isLoading={isTicketsLoading}
        emptyMessage="No tickets found matching your criteria"
      />
    </div>
  );
}

export default TicketPage;
