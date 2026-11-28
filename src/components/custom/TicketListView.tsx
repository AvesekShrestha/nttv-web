import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Ticket, Clock, TrendingUp, CheckCircle2, PlusCircle } from "lucide-react";
import type { FilterConfig } from "@/components/custom/Searchbar";
import Searchbar from "@/components/custom/Searchbar";
import DashboardCard from "@/components/custom/DashboardCard";
import DataTable from "@/components/custom/DataTable";
import { StatusBadge, PriorityBadge } from "@/components/custom/TicketBadges";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import { Button } from "@/components/ui/button";
import type { Column } from "@/types/table.type";
import type { TicketQueryDTO, TicketResponseDTO } from "@/types/ticket.type";
import { useTicketCount, useTicketsQuery } from "@/api/ticket.api";
import { useCategoriesQuery } from "@/api/category.api";
import {
  PRIORITY_FILTER_OPTIONS,
  STATUS_FILTER_OPTIONS,
  formatDateTime,
} from "@/lib/ticket-ui";

interface TicketListViewProps {
  title: string;
  subtitle: string;
  /** Base filter that scopes the list (e.g. created_by / user_id + role). */
  scope: TicketQueryDTO;
  emptyMessage?: string;
  showCreateButton?: boolean;
}

export function TicketListView({
  title,
  subtitle,
  scope,
  emptyMessage = "No tickets found matching your criteria",
  showCreateButton = false,
}: TicketListViewProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const status = searchParams.get("status") ?? "all";
  const priority = searchParams.get("priority") ?? "all";
  const categoryId = searchParams.get("category") ?? "";

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
    setPage(1);
  };

  const { data: categoriesResponse } = useCategoriesQuery({ page: 1, limit: 100 });
  const categories = categoriesResponse?.items || [];
  const categoryNames = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  const {
    data: response,
    isLoading,
    error,
  } = useTicketsQuery({
    ...scope,
    page,
    limit,
    status,
    priority,
    category_id: categoryId || undefined,
    search: searchQuery || undefined,
  });

  const totalQ = useTicketCount(scope);
  const inProcessQ = useTicketCount({ ...scope, status: "INPROCESS" });
  const escalatedQ = useTicketCount({ ...scope, status: "ESCALATED" });
  const completedQ = useTicketCount({ ...scope, status: "COMPLETED" });

  const tickets = response?.items || [];
  const totalCount = response?.total || 0;

  const filters: FilterConfig[] = [
    {
      key: "category",
      value: categoryId,
      onChange: (val) => updateParam("category", val),
      options: [
        { label: "All Categories", value: "" },
        ...categories.map((cat) => ({ label: cat.name, value: cat.id })),
      ],
    },
    {
      key: "status",
      value: status,
      onChange: (val) => updateParam("status", val),
      options: STATUS_FILTER_OPTIONS,
    },
    {
      key: "priority",
      value: priority,
      onChange: (val) => updateParam("priority", val),
      options: PRIORITY_FILTER_OPTIONS,
    },
  ];

  const columns: Column<TicketResponseDTO>[] = [
    {
      header: "Ticket ID",
      accessorKey: "id",
      className: "font-mono font-medium text-slate-900",
    },
    {
      header: "Title",
      accessorKey: "title",
      className: "font-medium max-w-xs truncate text-slate-800",
    },
    {
      header: "Category",
      cell: (ticket) => (
        <span className="text-slate-600 text-xs">
          {categoryNames[ticket.category_id] ?? ticket.category_id}
        </span>
      ),
    },
    {
      header: "Priority",
      cell: (ticket) => <PriorityBadge priority={ticket.priority} />,
    },
    {
      header: "Status",
      cell: (ticket) => <StatusBadge status={ticket.status} />,
    },
    {
      header: "Created",
      cell: (ticket) => (
        <span className="text-slate-500 text-xs font-mono">
          {formatDateTime(ticket.created_at)}
        </span>
      ),
    },
  ];

  const count = (q: { total: number; isLoading: boolean }) => (q.isLoading ? "…" : q.total);

  return (
    <div className="p-6 lg:p-8 space-y-6 text-slate-900 transition-colors">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ntc-800">{title}</h1>
          <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
        </div>
        {showCreateButton && (
          <Button
            onClick={() => navigate("/dashboard/tickets/new")}
            className="h-9 px-4 text-xs bg-ntc-700 hover:bg-ntc-800 text-white cursor-pointer shadow-sm"
          >
            <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
            New Ticket
          </Button>
        )}
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard icon={Ticket} title="Total Tickets" value={count(totalQ)} />
        <DashboardCard icon={Clock} title="In Process" value={count(inProcessQ)} />
        <DashboardCard icon={TrendingUp} title="Escalated" value={count(escalatedQ)} />
        <DashboardCard icon={CheckCircle2} title="Completed" value={count(completedQ)} />
      </div>

      <Searchbar
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(1);
        }}
        searchPlaceholder="Search tickets by title or description..."
        filters={filters}
      />

      <ErrorAlert error={error} fallback="Failed to load tickets." />

      <DataTable<TicketResponseDTO>
        columns={columns}
        data={tickets}
        pagination={{ page, limit, total: totalCount }}
        onPageChange={(newPage) => setPage(newPage)}
        onRowClick={(ticket) => navigate(`/dashboard/tickets/${ticket.id}`)}
        getRowId={(ticket) => ticket.id}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
      />
    </div>
  );
}

export default TicketListView;
