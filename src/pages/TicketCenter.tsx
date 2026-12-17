import { useState, useMemo } from "react";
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
} from "lucide-react";

import type { Column } from "@/types/table.type";
import type { TicketResponseDTO } from "@/types/ticket.type";

import { useTicketsQuery } from "@/api/ticket.api";
import { useCategoriesQuery } from "@/api/category.api";
import {
  usePerformanceMetricsQuery,
  useTicketSummaryQuery,
} from "@/api/analytics.api";
import { useAuthStore } from "@/store/auth.store";

export function TicketCenter() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  // ----------------------------------------
  // State
  // ----------------------------------------
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const limit = 10;

  // ----------------------------------------
  // User role
  // ----------------------------------------
  const normalizedRole = user?.role?.toUpperCase() || "";
  const isAgent = normalizedRole === "AGENT";
  const isAdmin = normalizedRole === "ADMIN";
  const scopedUserId = !isAdmin ? user?.id : undefined;

  // ----------------------------------------
  // Categories
  // ----------------------------------------
  const { data: categoriesResponse } = useCategoriesQuery({
    page: 1,
    limit: 100,
  });

  const categories = categoriesResponse?.items ?? [];
  const categoryNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [categories]);

  // ----------------------------------------
  // Analytics (Escalation & Admin Summary)
  // ----------------------------------------
  const {
    data: performance,
    isLoading: isPerformanceLoading,
  } = usePerformanceMetricsQuery(
    {
      dimension_type: "AGENT",
      dimension_id: user?.id ?? "",
    },
    isAgent && Boolean(user?.id)
  );

  const {
    data: adminSummary,
    isLoading: isAdminSummaryLoading,
  } = useTicketSummaryQuery({}, isAdmin);

  // ----------------------------------------
  // Live Accurate Ticket Counts (via `total` from /api/v1/ticket/)
  // ----------------------------------------
  const { data: allTicketsMeta, isLoading: isAllMetaLoading } = useTicketsQuery(
    {
      page: 1,
      limit: 1,
      user_id: scopedUserId,
    },
    Boolean(user?.id)
  );

  const { data: inProcessMeta, isLoading: isInProcessMetaLoading } =
    useTicketsQuery(
      {
        page: 1,
        limit: 1,
        status: "INPROCESS",
        user_id: scopedUserId,
      },
      Boolean(user?.id)
    );

  const { data: completedMeta, isLoading: isCompletedMetaLoading } =
    useTicketsQuery(
      {
        page: 1,
        limit: 1,
        status: "COMPLETED",
        user_id: scopedUserId,
      },
      Boolean(user?.id)
    );

  const { data: resolvedMeta, isLoading: isResolvedMetaLoading } =
    useTicketsQuery(
      {
        page: 1,
        limit: 1,
        status: "RESOLVED",
        user_id: scopedUserId,
      },
      Boolean(user?.id)
    );

  // ----------------------------------------
  // Paginated Table Tickets (no hardcoded assignment_role="backup")
  // ----------------------------------------
  const {
    data: response,
    isLoading: isTicketsLoading,
  } = useTicketsQuery(
    {
      page,
      limit,
      status: status !== "all" ? status : undefined,
      priority: priority !== "all" ? priority : undefined,
      category_id: categoryId,
      user_id: scopedUserId,
      search: searchQuery || undefined,
    },
    Boolean(user?.id)
  );

  const tickets = response?.items ?? [];
  const totalCount = response?.total ?? 0;

  // ----------------------------------------
  // Accurate KPI Values
  // ----------------------------------------
  const liveTotal = allTicketsMeta?.total ?? 0;
  const liveInProcess = inProcessMeta?.total ?? 0;
  const liveCompleted =
    (completedMeta?.total ?? 0) + (resolvedMeta?.total ?? 0);
  const liveAcknowledged = liveInProcess + liveCompleted;

  const totalTickets = isAdmin
    ? Math.max(adminSummary?.total_tickets ?? 0, liveTotal)
    : liveTotal;

  const acknowledgedCount = liveAcknowledged;

  const escalatedCount = isAgent
    ? performance?.tickets_escalated ?? 0
    : 0;

  const resolvedCount = isAdmin
    ? Math.max(adminSummary?.resolved_tickets ?? 0, liveCompleted)
    : liveCompleted;

  // ----------------------------------------
  // Filters
  // ----------------------------------------
  const filters: FilterConfig[] = [
    {
      key: "category",
      value: categoryId ?? "",
      onChange: (val) => {
        setCategoryId(val === "" ? null : val);
        setPage(1);
      },
      options: [
        {
          label: "All Categories",
          value: "",
        },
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
        { label: "Assigned", value: "ASSIGNED" },
        { label: "In Process", value: "INPROCESS" },
        { label: "Completed", value: "COMPLETED" },
        { label: "Resolved", value: "RESOLVED" },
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

  // ----------------------------------------
  // Pagination
  // ----------------------------------------
  const paginationData = {
    page,
    limit,
    total: totalCount,
  };

  // ----------------------------------------
  // Table columns
  // ----------------------------------------
  const columns: Column<TicketResponseDTO>[] = [
    {
      header: "Ticket ID",
      accessorKey: "id",
      className:
        "font-mono font-medium text-slate-900 dark:text-white",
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
        <span className="text-slate-600 dark:text-slate-400 text-xs">
          {categoryNameMap[ticket.category_id] ?? ticket.category_id}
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

        const cfg = priorityConfig[ticket.priority] ?? {
          dot: "bg-slate-400",
          text: "text-slate-600",
        };

        return (
          <span
            className={`inline-flex items-center gap-2 text-xs ${cfg.text}`}
          >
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
          INPROCESS: {
            dot: "bg-amber-500",
            text: "text-amber-600 dark:text-amber-400 font-medium",
          },
          ASSIGNED: {
            dot: "bg-blue-500",
            text: "text-blue-600 dark:text-blue-400 font-medium",
          },
          COMPLETED: {
            dot: "bg-emerald-500",
            text: "text-emerald-600 dark:text-emerald-400 font-medium",
          },
          RESOLVED: {
            dot: "bg-emerald-500",
            text: "text-emerald-600 dark:text-emerald-400 font-medium",
          },
          CLOSED: {
            dot: "bg-slate-400",
            text: "text-slate-500 dark:text-slate-400",
          },
        };

        const cfg = statusConfig[ticket.status] ?? {
          dot: "bg-slate-400",
          text: "text-slate-500",
        };

        return (
          <span
            className={`inline-flex items-center gap-2 text-xs ${cfg.text}`}
          >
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

  // ----------------------------------------
  // Loading state
  // ----------------------------------------
  const isLoading =
    isTicketsLoading ||
    isAllMetaLoading ||
    isInProcessMetaLoading ||
    isCompletedMetaLoading ||
    isResolvedMetaLoading ||
    (isAgent && isPerformanceLoading) ||
    (isAdmin && isAdminSummaryLoading);

  // ----------------------------------------
  // Render
  // ----------------------------------------
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Dashboard cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard
          icon={Ticket}
          title="Total Tickets"
          value={totalTickets}
        />

        <DashboardCard
          icon={Clock}
          title="Acknowledged"
          value={acknowledgedCount}
        />

        <DashboardCard
          icon={AlertCircle}
          title="Escalated"
          value={escalatedCount}
        />

        <DashboardCard
          icon={CheckCircle2}
          title="Resolved"
          value={resolvedCount}
        />
      </div>

      {/* Search and filters */}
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

      {/* Tickets table */}
      <DataTable<TicketResponseDTO>
        columns={columns}
        data={tickets}
        pagination={paginationData}
        onPageChange={(newPage) => setPage(newPage)}
        onRowClick={(ticket) =>
          navigate(`/dashboard/tickets/${ticket.id}`)
        }
        getRowId={(ticket) => ticket.id}
        isLoading={isLoading}
        emptyMessage="No tickets found matching your criteria"
      />
    </div>
  );
}

export default TicketCenter;
