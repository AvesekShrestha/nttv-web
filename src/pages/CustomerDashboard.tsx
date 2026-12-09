import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardCard from "@/components/custom/DashboardCard";
import DataTable from "@/components/custom/DataTable";
import { Ticket, Clock, CheckCircle2 } from "lucide-react";
import type { Column } from "@/types/table.type";
import type { TicketResponseDTO } from "@/types/ticket.type";
import { useTicketsQuery } from "@/api/ticket.api";
import { useTicketSummaryQuery } from "@/api/analytics.api";
import { useAuthStore } from "@/store/auth.store";

const RESOLVED_STATUSES = new Set(["RESOLVED", "CLOSED"]);

function isResolvedTicket(ticket: TicketResponseDTO): boolean {
  const status = (ticket.status ?? "").toUpperCase();
  return RESOLVED_STATUSES.has(status) || Boolean(ticket.resolved_at);
}

export function CustomerDashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const currentUserId = user?.id;

  const [statusFilter, setStatusFilter] = useState<
    "all" | "in_progress" | "resolved"
  >("all");
  const [page, setPage] = useState(1);
  const limit = 8;

  const { data: ticketSummary, isLoading: isSummaryLoading } =
    useTicketSummaryQuery({
      user_id: currentUserId,
    });

  const { data: allCustomerTicketsRes, isLoading: isTicketsLoading } =
    useTicketsQuery({
      page: 1,
      limit: 100,
      user_id: currentUserId,
      assignment_role: "all",
    });

  const rawItems = useMemo(
    () => allCustomerTicketsRes?.items ?? [],
    [allCustomerTicketsRes?.items]
  );

  const customerTickets = useMemo(() => {
    if (!currentUserId) return rawItems;
    const owned = rawItems.filter((t) => t.created_by === currentUserId);
    return owned.length > 0 ? owned : rawItems;
  }, [rawItems, currentUserId]);

  const { totalCreated, inProgressCount, resolvedCount } = useMemo(() => {
    if (ticketSummary) {
      return {
        totalCreated: ticketSummary.total_tickets,
        inProgressCount: ticketSummary.unresolved_tickets,
        resolvedCount: ticketSummary.resolved_tickets,
      };
    }

    let resolved = 0;
    let inProgress = 0;

    for (const ticket of customerTickets) {
      if (isResolvedTicket(ticket)) {
        resolved += 1;
      } else {
        inProgress += 1;
      }
    }

    return {
      totalCreated:
        customerTickets.length > 0
          ? customerTickets.length
          : (allCustomerTicketsRes?.total ?? 0),
      inProgressCount: inProgress,
      resolvedCount: resolved,
    };
  }, [ticketSummary, customerTickets, allCustomerTicketsRes?.total]);

  const filteredTickets = useMemo(() => {
    if (statusFilter === "in_progress") {
      return customerTickets.filter((t) => !isResolvedTicket(t));
    }
    if (statusFilter === "resolved") {
      return customerTickets.filter((t) => isResolvedTicket(t));
    }
    return customerTickets;
  }, [customerTickets, statusFilter]);

  const paginatedTickets = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredTickets.slice(start, start + limit);
  }, [filteredTickets, page, limit]);

  const columns: Column<TicketResponseDTO>[] = [
    {
      header: "Ticket ID",
      accessorKey: "id",
      className: "font-mono text-xs font-medium text-slate-900 dark:text-white",
    },
    {
      header: "Title",
      accessorKey: "title",
      className:
        "font-medium max-w-xs truncate text-slate-800 dark:text-slate-200",
    },
    {
      header: "Priority",
      cell: (ticket) => (
        <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
          {ticket.priority}
        </span>
      ),
    },
    {
      header: "Status",
      cell: (ticket) => {
        const done = isResolvedTicket(ticket);
        return (
          <span
            className={`inline-flex items-center gap-2 text-xs font-medium ${done
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-amber-600 dark:text-amber-400"
              }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${done ? "bg-emerald-500" : "bg-amber-500"
                }`}
            />
            {ticket.status}
          </span>
        );
      },
    },
    {
      header: "Created",
      cell: (ticket) => (
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          {ticket.created_at
            ? new Date(ticket.created_at).toLocaleDateString()
            : "—"}
        </span>
      ),
    },
  ];


  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-10 space-y-8 text-slate-900 dark:text-slate-100">

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <DashboardCard
          icon={Ticket}
          title="Tickets Created"
          value={isSummaryLoading ? "—" : totalCreated}
        />
        <DashboardCard
          icon={Clock}
          title="In Progress"
          value={isSummaryLoading ? "—" : inProgressCount}
        />
        <DashboardCard
          icon={CheckCircle2}
          title="Resolved"
          value={isSummaryLoading ? "—" : resolvedCount}
        />
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Your Submitted Tickets</h2>

          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5 text-xs">
            {(
              [
                ["all", "All"],
                ["in_progress", "In Progress"],
                ["resolved", "Resolved"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setStatusFilter(key);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${statusFilter === key
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <DataTable<TicketResponseDTO>
          columns={columns}
          data={paginatedTickets}
          pagination={{
            page,
            limit,
            total: filteredTickets.length,
          }}
          onPageChange={(nextPage) => setPage(nextPage)}
          onRowClick={(ticket) => navigate(`/dashboard/tickets/${ticket.id}`)}
          getRowId={(ticket) => ticket.id}
          isLoading={isTicketsLoading}
          emptyMessage="No tickets found."
        />
      </div>
    </div>
  );
}

export default CustomerDashboard;
