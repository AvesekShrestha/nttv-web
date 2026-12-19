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
import { getPriorityStyle, getStatusStyle } from "@/lib/ticket.style";

const ASSIGNMENT_ROLE = "backup";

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
  // User Role
  // ----------------------------------------
  const normalizedRole = user?.role?.toUpperCase() || "";

  const isAgent = normalizedRole === "AGENT";
  const isAdmin = normalizedRole === "ADMIN";

  const hasUser = Boolean(user?.id);

  const scopedUserId = !isAdmin ? user?.id : undefined;

  // ----------------------------------------
  // Categories
  // ----------------------------------------
  const { data: categoriesResponse } = useCategoriesQuery({
    page: 1,
    limit: 100,
  });

  const categories = useMemo(
    () => categoriesResponse?.items ?? [],
    [categoriesResponse?.items],
  );

  const categoryNameMap = useMemo(() => {
    const map: Record<string, string> = {};

    categories.forEach((category) => {
      map[category.id] = category.name;
    });

    return map;
  }, [categories]);

  // ----------------------------------------
  // Analytics
  // ----------------------------------------

  // Agent Performance Metrics
  const {
    data: performance,
    isLoading: isPerformanceLoading,
  } = usePerformanceMetricsQuery(
    {
      dimension_type: "AGENT",
      dimension_id: user?.id ?? "",
    },
    isAgent && hasUser,
  );

  // Admin Ticket Summary
  const {
    data: adminSummary,
    isLoading: isAdminSummaryLoading,
  } = useTicketSummaryQuery(
    {},
    isAdmin,
  );

  // ----------------------------------------
  // Live Accurate Ticket Counts (Backup Role)
  // ----------------------------------------
  const {
    data: allTicketsMeta,
    isLoading: isAllMetaLoading,
  } = useTicketsQuery(
    {
      page: 1,
      limit: 1,
      assignment_role: ASSIGNMENT_ROLE,
      user_id: scopedUserId,
    },
    hasUser,
  );

  const {
    data: inProcessMeta,
    isLoading: isInProcessMetaLoading,
  } = useTicketsQuery(
    {
      page: 1,
      limit: 1,
      status: "INPROCESS",
      assignment_role: ASSIGNMENT_ROLE,
      user_id: scopedUserId,
    },
    hasUser,
  );

  const {
    data: completedMeta,
    isLoading: isCompletedMetaLoading,
  } = useTicketsQuery(
    {
      page: 1,
      limit: 1,
      status: "COMPLETED",
      assignment_role: ASSIGNMENT_ROLE,
      user_id: scopedUserId,
    },
    hasUser,
  );

  const {
    data: resolvedMeta,
    isLoading: isResolvedMetaLoading,
  } = useTicketsQuery(
    {
      page: 1,
      limit: 1,
      status: "RESOLVED",
      assignment_role: ASSIGNMENT_ROLE,
      user_id: scopedUserId,
    },
    hasUser,
  );

  // ----------------------------------------
  // Paginated Table Tickets (Backup Role)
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
      assignment_role: ASSIGNMENT_ROLE,
      user_id: scopedUserId,
      search: searchQuery || undefined,
    },
    hasUser,
  );

  const tickets = response?.items ?? [];
  const totalCount = response?.total ?? 0;

  // ----------------------------------------
  // Dashboard KPI Values
  // ----------------------------------------

  // Agent Performance Metrics
  const agentPerf =
    performance?.dimension_type === "AGENT"
      ? performance
      : undefined;

  const totalReceived = agentPerf?.tickets_received ?? 0;

  const totalAcknowledged =
    agentPerf?.tickets_acknowledged ?? 0;

  const totalEscalatedOrForwarded =
    (agentPerf?.tickets_escalated ?? 0) +
    (agentPerf?.tickets_forwarded ?? 0);

  const totalResolved = agentPerf?.tickets_resolved ?? 0;

  // Admin Analytics Metrics
  const totalTickets = adminSummary?.total_tickets ?? 0;

  const resolvedCount = adminSummary?.resolved_tickets ?? 0;

  const unresolvedCount = adminSummary?.unresolved_tickets ?? 0;

  // Backup Role Live Metrics
  const liveTotal = allTicketsMeta?.total ?? 0;

  const liveInProcess = inProcessMeta?.total ?? 0;

  const liveCompleted =
    (completedMeta?.total ?? 0) +
    (resolvedMeta?.total ?? 0);

  const liveAcknowledged = liveInProcess + liveCompleted;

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
        ...categories.map((category) => ({
          label: category.name,
          value: category.id,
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
        { label: "Assigned", value: "ASSIGNED" },
        { label: "In Process", value: "INPROCESS" },
        { label: "Forwarded", value: "FORWARDED" },
        { label: "Escalated", value: "ESCALATED" },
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
  // Table Columns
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
      cell: (ticket) => (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-medium rounded-full ring-1 capitalize ${getPriorityStyle(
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
          className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-medium rounded-full ring-1 capitalize ${getStatusStyle(
            ticket.status,
          )}`}
        >
          {ticket.status?.replace(/_/g, " ").toLowerCase()}
        </span>
      ),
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
  // Loading State
  // ----------------------------------------
  const isLoading =
    !hasUser ||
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

      {/* Dashboard Cards */}
      {isAgent ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <DashboardCard
            icon={Ticket}
            title="Total Tickets Received"
            value={totalReceived}
          />

          <DashboardCard
            icon={Clock}
            title="Tickets Acknowledged"
            value={totalAcknowledged}
          />

          <DashboardCard
            icon={AlertCircle}
            title="Forwarded / Escalated"
            value={totalEscalatedOrForwarded}
          />

          <DashboardCard
            icon={CheckCircle2}
            title="Tickets Resolved"
            value={totalResolved}
          />
        </div>
      ) : isAdmin ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <DashboardCard
            icon={Ticket}
            title="Total Tickets"
            value={totalTickets}
          />

          <DashboardCard
            icon={CheckCircle2}
            title="Resolved Tickets"
            value={resolvedCount}
          />

          <DashboardCard
            icon={Clock}
            title="Unresolved Tickets"
            value={unresolvedCount}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <DashboardCard
            icon={Ticket}
            title="Total Tickets"
            value={liveTotal}
          />

          <DashboardCard
            icon={Clock}
            title="Acknowledged"
            value={liveAcknowledged}
          />

          <DashboardCard
            icon={CheckCircle2}
            title="Resolved"
            value={liveCompleted}
          />
        </div>
      )}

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
        isLoading={isLoading}
        emptyMessage="No tickets found matching your criteria"
      />
    </div>
  );
}

export default TicketCenter;

