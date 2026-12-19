import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Ticket,
  Clock,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import Searchbar, { type FilterConfig } from "@/components/custom/Searchbar";
import DashboardCard from "@/components/custom/DashboardCard";
import DataTable from "@/components/custom/DataTable";
import { Button } from "@/components/ui/button";

import type { Column } from "@/types/table.type";
import type { TicketResponseDTO } from "@/types/ticket.type";

import { useTicketsQuery } from "@/api/ticket.api";
import { useCategoriesQuery } from "@/api/category.api";
import {
  usePerformanceMetricsQuery,
  useTicketSummaryQuery,
} from "@/api/analytics.api";
import { useAuthStore } from "@/store/auth.store";

import { formatDate } from "@/lib/date.formater";
import { getPriorityStyle, getStatusStyle } from "@/lib/ticket.style";

const formatNumber = (value: number) =>
  new Intl.NumberFormat().format(value);

const formatStatusLabel = (status?: string) => {
  if (!status) return "N/A";
  const normalized = status.trim().toLowerCase();
  if (normalized === "inprocess") return "In Process";
  return normalized.replace(/_/g, " ");
};

export function TicketPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const limit = 10;

  const normalizedRole = user?.role?.toUpperCase() ?? "";
  const isAgent = normalizedRole === "AGENT";
  const isAdmin = normalizedRole === "ADMIN";
  const isCustomer = normalizedRole === "CUSTOMER";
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

  const {
    data: customerTotalData,
    isLoading: isCustomerTotalLoading,
    isError: isCustomerTotalError,
    refetch: refetchCustomerTotal,
  } = useTicketsQuery(
    { page: 1, limit: 1, created_by: user?.id },
    customerEnabled,
  );

  const {
    data: customerCompletedData,
    isLoading: isCustomerCompletedLoading,
    isError: isCustomerCompletedError,
    refetch: refetchCustomerCompleted,
  } = useTicketsQuery(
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

  const handleRetryTickets = () => {
    void refetchTickets();
    if (isAgent) {
      void refetchPerformance();
    } else if (isAdmin) {
      void refetchSummary();
    } else if (customerEnabled) {
      void refetchSummary();
      void refetchCustomerTotal();
      void refetchCustomerCompleted();
    }
  };

  if (!hasUser) {
    return (
      <div
        role="status"
        className="flex min-h-full w-full flex-col items-center justify-center gap-3 bg-background p-4 text-foreground sm:p-6 lg:p-8"
      >
        <Loader2
          aria-hidden="true"
          className="h-8 w-8 animate-spin text-primary"
        />
        <p className="text-sm text-muted-foreground">Loading tickets...</p>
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

  const isTotalLoading = isCustomer
    ? isCustomerTotalLoading || (isCustomerTotalError && isSummaryLoading)
    : isSummaryLoading;
  const isTotalError = isCustomer
    ? isCustomerTotalError &&
      (isSummaryError || ticketSummary?.total_tickets === undefined)
    : isSummaryError;

  const isResolvedLoading = isCustomer
    ? isCustomerCompletedLoading ||
      (isCustomerCompletedError && isSummaryLoading)
    : isSummaryLoading;
  const isResolvedError = isCustomer
    ? isCustomerCompletedError &&
      (isSummaryError || ticketSummary?.resolved_tickets === undefined)
    : isSummaryError;

  const isUnresolvedLoading = isCustomer
    ? isTotalLoading || isResolvedLoading
    : isSummaryLoading;
  const isUnresolvedError = isCustomer
    ? isTotalError || isResolvedError
    : isSummaryError;

  const renderMetricValue = (
    value: number,
    loading: boolean,
    error: boolean,
  ) => (loading ? "..." : error ? "Error" : formatNumber(value));

  const filters: FilterConfig[] = [
    ...(categories.length > 0
      ? [
          {
            key: "category",
            label: "Category",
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
      label: "Status",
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
      label: "Priority",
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
      cell: (ticket) => (
        <span
          className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ring-1 ${getPriorityStyle(
            ticket.priority,
          )}`}
        >
          {ticket.priority?.toLowerCase()}
        </span>
      ),
    },
    {
      header: "Status",
      cell: (ticket) => (
        <span
          className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ring-1 ${getStatusStyle(
            ticket.status,
          )}`}
        >
          {formatStatusLabel(ticket.status)}
        </span>
      ),
    },
    {
      header: "Created Date",
      cell: (ticket) => (
        <span className="whitespace-nowrap font-mono text-xs text-muted-foreground">
          {formatDate(ticket.created_at)}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-full w-full min-w-0 space-y-6 bg-background p-4 text-foreground transition-colors sm:p-6 lg:p-8">
      {/* Dashboard Cards */}
      {isAgent ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DashboardCard
            icon={Ticket}
            title="Total Tickets Received"
            value={renderMetricValue(
              totalReceived,
              isPerformanceLoading,
              isPerformanceError,
            )}
          />
          <DashboardCard
            icon={Clock}
            title="Tickets Acknowledged"
            value={renderMetricValue(
              totalAcknowledged,
              isPerformanceLoading,
              isPerformanceError,
            )}
          />
          <DashboardCard
            icon={AlertCircle}
            title="Forwarded / Escalated"
            value={renderMetricValue(
              totalEscalatedOrForwarded,
              isPerformanceLoading,
              isPerformanceError,
            )}
          />
          <DashboardCard
            icon={CheckCircle2}
            title="Tickets Resolved"
            value={renderMetricValue(
              totalResolved,
              isPerformanceLoading,
              isPerformanceError,
            )}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DashboardCard
            icon={Ticket}
            title="Total Tickets"
            value={renderMetricValue(
              summaryTotal,
              isTotalLoading,
              isTotalError,
            )}
          />
          <DashboardCard
            icon={CheckCircle2}
            title="Resolved Tickets"
            value={renderMetricValue(
              summaryResolved,
              isResolvedLoading,
              isResolvedError,
            )}
          />
          <DashboardCard
            icon={Clock}
            title="Unresolved Tickets"
            value={renderMetricValue(
              summaryUnresolved,
              isUnresolvedLoading,
              isUnresolvedError,
            )}
          />
        </div>
      )}

      {/* Search and Filters */}
      <Searchbar
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(1);
        }}
        searchPlaceholder="Search tickets by title, ID, or category..."
        filters={filters}
      />

      {/* Tickets Table */}
      {isTicketsError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card px-4 py-12 text-center shadow-xs"
        >
          <AlertCircle className="h-8 w-8 text-destructive" />
          <p className="text-sm text-destructive">
            Failed to load tickets. Please try again.
          </p>
          <Button
            type="button"
            onClick={handleRetryTickets}
            className="h-8 rounded-lg px-4 text-xs font-medium"
          >
            Retry
          </Button>
        </div>
      ) : (
        <DataTable<TicketResponseDTO>
          columns={columns}
          data={tickets}
          pagination={{ page, limit, total: totalCount }}
          onPageChange={(newPage) => setPage(newPage)}
          onRowClick={(ticket) =>
            navigate(`/dashboard/tickets/${encodeURIComponent(ticket.id)}`)
          }
          getRowId={(ticket) => ticket.id}
          isLoading={isTicketsLoading}
          emptyMessage="No tickets found matching your criteria"
        />
      )}
    </div>
  );
}

export default TicketPage;
