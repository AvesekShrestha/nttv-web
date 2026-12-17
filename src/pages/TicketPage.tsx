import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { FilterConfig } from "@/components/custom/Searchbar";

import Searchbar from "@/components/custom/Searchbar";
import DashboardCard from "@/components/custom/DashboardCard";
import DataTable from "@/components/custom/DataTable";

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

const formatNumber = (value: number) =>
  new Intl.NumberFormat().format(value);

export function TicketPage() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);

  // --------------------------------------------------
  // User Roles
  // --------------------------------------------------

  const isAgent = user?.role === "AGENT";
  const isCustomer = user?.role === "CUSTOMER";
  const useSummaryCards = !isAgent;

  // --------------------------------------------------
  // Filters and Pagination
  // --------------------------------------------------

  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const limit = 10;

  // --------------------------------------------------
  // Categories
  // --------------------------------------------------

  const {
    data: categoriesResponse,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
  } = useCategoriesQuery({ limit: 100 });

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

  // --------------------------------------------------
  // Agent Performance Metrics
  // GET /analytics/performance/
  // Only enabled for AGENT
  // --------------------------------------------------

  const {
    data: performance,
    isLoading: isPerformanceLoading,
    isError: isPerformanceError,
  } = usePerformanceMetricsQuery(
    {
      dimension_type: "AGENT",
      dimension_id: user?.id ?? "",
    },
    isAgent && Boolean(user?.id),
  );

  // --------------------------------------------------
  // Ticket Summary
  // GET /analytics/tickets/summary
  //
  // CUSTOMER -> filtered by user_id
  // ADMIN    -> no user_id (all tickets)
  // AGENT    -> disabled
  // --------------------------------------------------

  const {
    data: ticketSummary,
    isLoading: isSummaryLoading,
    isError: isSummaryError,
  } = useTicketSummaryQuery(
    isCustomer && user?.id
      ? { user_id: user.id }
      : {},
    useSummaryCards,
  );

  // --------------------------------------------------
  // Tickets
  // --------------------------------------------------

  const {
    data: response,
    isLoading: isTicketsLoading,
    isError: isTicketsError,
  } = useTicketsQuery({
    page,
    limit,
    status: status !== "all" ? status : undefined,
    priority: priority !== "all" ? priority : undefined,
    category_id: categoryId,
    user_id: isAgent ? user?.id : undefined,
    assignment_role: isAgent ? "responsible" : undefined,
    created_by: isCustomer ? user?.id : undefined,
    search: searchQuery || undefined,
  });

  // --------------------------------------------------
  // Loading and Error States
  // --------------------------------------------------

  const isLoading =
    isCategoriesLoading ||
    isTicketsLoading ||
    (isAgent ? isPerformanceLoading : isSummaryLoading);

  const hasError =
    isCategoriesError ||
    isTicketsError ||
    (isAgent ? isPerformanceError : isSummaryError);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />

        <p className="text-sm text-slate-500 dark:text-slate-400">
          Loading dashboard...
        </p>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950">
        <AlertCircle className="w-8 h-8 text-red-500" />

        <p className="text-sm text-red-500">
          Failed to load dashboard data. Please try again.
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  // --------------------------------------------------
  // Ticket Data
  // --------------------------------------------------

  const tickets = response?.items ?? [];
  const totalCount = response?.total ?? 0;

  // --------------------------------------------------
  // Search Filters
  // --------------------------------------------------

  const filters: FilterConfig[] = [
    {
      key: "category",
      value: categoryId ?? "",
      onChange: (val) => {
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
    {
      key: "status",
      value: status,
      onChange: (val) => {
        setStatus(val);
        setPage(1);
      },
      options: [
        { label: "All Status", value: "all" },
        { label: "New", value: "NEW" },
        { label: "In Process", value: "INPROCESS" },
        { label: "Assigned", value: "ASSIGNED" },
        { label: "Resolved", value: "RESOLVED" },
        { label: "Completed", value: "COMPLETED" },
        { label: "Closed", value: "CLOSED" },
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

  // --------------------------------------------------
  // Pagination
  // --------------------------------------------------

  const paginationData = {
    page,
    limit,
    total: totalCount,
  };

  // --------------------------------------------------
  // Table Columns
  // --------------------------------------------------

  const columns: Column<TicketResponseDTO>[] = [
    {
      header: "Ticket ID",
      accessorKey: "id",
      className: "font-mono font-medium text-slate-900 dark:text-white",
    },
    {
      header: "Title",
      accessorKey: "title",
      className:
        "font-medium max-w-xs truncate text-slate-800 dark:text-slate-200",
    },
    {
      header: "Category",
      cell: (ticket) => (
        <span className="text-slate-600 dark:text-slate-400 text-xs font-medium">
          {categoryNameMap.get(ticket.category_id) ?? ticket.category_id}
        </span>
      ),
    },
    {
      header: "Priority",
      cell: (ticket) => {
        const priorityConfig: Record<
          string,
          { dot: string; text: string }
        > = {
          CRITICAL: {
            dot: "bg-red-500",
            text: "text-red-600 dark:text-red-400 font-medium",
          },
          HIGH: {
            dot: "bg-amber-500",
            text: "text-amber-600 dark:text-amber-400 font-medium",
          },
          MEDIUM: {
            dot: "bg-blue-500",
            text: "text-blue-600 dark:text-blue-400 font-medium",
          },
          LOW: {
            dot: "bg-slate-400",
            text: "text-slate-600 dark:text-slate-400",
          },
        };

        const cfg = priorityConfig[ticket.priority] || {
          dot: "bg-slate-400",
          text: "text-slate-600",
        };

        return (
          <span className={`inline-flex items-center gap-2 text-xs ${cfg.text}`}>
            <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
            {ticket.priority}
          </span>
        );
      },
    },
    {
      header: "Status",
      cell: (ticket) => {
        const statusConfig: Record<
          string,
          { dot: string; text: string }
        > = {
          NEW: {
            dot: "bg-yellow-500",
            text: "text-yellow-600 dark:text-yellow-400 font-medium",
          },
          INPROCESS: {
            dot: "bg-amber-500",
            text: "text-amber-600 dark:text-amber-400 font-medium",
          },
          ASSIGNED: {
            dot: "bg-blue-500",
            text: "text-blue-600 dark:text-blue-400 font-medium",
          },
          RESOLVED: {
            dot: "bg-emerald-500",
            text: "text-emerald-600 dark:text-emerald-400 font-medium",
          },
          COMPLETED: {
            dot: "bg-emerald-500",
            text: "text-emerald-600 dark:text-emerald-400 font-medium",
          },
          CLOSED: {
            dot: "bg-slate-400",
            text: "text-slate-500 dark:text-slate-400",
          },
        };

        const cfg = statusConfig[ticket.status] || {
          dot: "bg-slate-400",
          text: "text-slate-500",
        };

        return (
          <span className={`inline-flex items-center gap-2 text-xs ${cfg.text}`}>
            <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
            {ticket.status}
          </span>
        );
      },
    },
    {
      header: "Created Date",
      cell: (ticket) => (
        <span className="text-slate-500 dark:text-slate-400 text-xs font-mono">
          {ticket.created_at
            ? new Date(ticket.created_at).toLocaleDateString()
            : "N/A"}
        </span>
      ),
    },
  ];

  // --------------------------------------------------
  // Dashboard Metrics
  // --------------------------------------------------

  const totalReceived = performance?.tickets_received ?? 0;
  const totalResolved = performance?.tickets_resolved ?? 0;

  // For agents, this is an approximation because the
  // performance API does not provide a direct in-progress count.
  const totalInProgress = Math.max(totalReceived - totalResolved, 0);

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">

      {/* Dashboard Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <DashboardCard
          icon={Ticket}
          title="Tickets Created"
          value={formatNumber(
            isAgent
              ? totalReceived
              : ticketSummary?.total_tickets ?? 0,
          )}
        />

        <DashboardCard
          icon={Clock}
          title="In Progress"
          value={formatNumber(
            isAgent
              ? totalInProgress
              : ticketSummary?.unresolved_tickets ?? 0,
          )}
        />

        <DashboardCard
          icon={CheckCircle2}
          title="Resolved"
          value={formatNumber(
            isAgent
              ? totalResolved
              : ticketSummary?.resolved_tickets ?? 0,
          )}
        />
      </div>

      {/* Search and Filters */}

      <div className="bg-white dark:bg-slate-900/60 backdrop-blur-md p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-xl">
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
        pagination={paginationData}
        onPageChange={(newPage) => setPage(newPage)}
        onRowClick={(ticket) =>
          navigate(`/dashboard/tickets/${ticket.id}`)
        }
        getRowId={(ticket) => ticket.id}
        isLoading={isTicketsLoading}
        emptyMessage="No tickets found matching your criteria"
      />
    </div>
  );
}

export default TicketPage;
