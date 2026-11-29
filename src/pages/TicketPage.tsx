import { useState } from "react";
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
import { usePerformanceQuery } from "@/api/analytics.api";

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

  // Categories API
  const {
    data: categoriesResponse,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
  } = useCategoriesQuery({ limit: 5 });

  const categories = categoriesResponse?.items ?? [];

  // Agent performance API
  // This query is enabled only for agents.
  const {
    data: performance,
    isLoading: isPerformanceLoading,
    isError: isPerformanceError,
  } = usePerformanceQuery(
    isAgent && user?.id
      ? {
        dimension_type: "AGENT",
        dimension_id: user.id,
      }
      : undefined
  );

  // Tickets API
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
    user_id: !isAdmin ? user?.id : undefined,
    assignment_role: "responsible",
    search: searchQuery || undefined,
  });

  // Wait until every required API request finishes.
  const isLoading =
    isCategoriesLoading ||
    isTicketsLoading ||
    (isAgent && isPerformanceLoading);

  const hasError =
    isCategoriesError ||
    isTicketsError ||
    (isAgent && isPerformanceError);

  // Loading screen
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

  // Error screen
  if (hasError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950">
        <AlertCircle className="w-8 h-8 text-red-500" />
        <p className="text-sm text-red-500">
          Failed to load dashboard data. Please try again.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const tickets = response?.items ?? [];
  const totalCount = response?.total ?? 0;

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

  const paginationData = {
    page,
    limit,
    total: totalCount,
  };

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
      header: "Category ID",
      accessorKey: "category_id",
      className:
        "text-slate-600 dark:text-slate-400 font-mono text-xs",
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

  // Agent analytics
  // Admin currently uses ticket-list totals until its system-wide
  // dashboard endpoint is connected.
  const totalReceived = isAgent
    ? performance?.total_tickets_received ?? 0
    : totalCount;

  const totalAcknowledged = isAgent
    ? performance?.total_tickets_acknowledged ?? 0
    : 0;

  const totalEscalated = isAgent
    ? performance?.total_tickets_escalated ?? 0
    : 0;

  const totalResolved = isAgent
    ? performance?.total_tickets_resolved ?? 0
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">

      {/* Dashboard cards */}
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
          title="Tickets Escalated"
          value={totalEscalated}
        />

        <DashboardCard
          icon={CheckCircle2}
          title="Tickets Resolved"
          value={totalResolved}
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
        isLoading={isTicketsLoading}
        emptyMessage="No tickets found matching your criteria"
      />
    </div>
  );
}

export default TicketPage;

