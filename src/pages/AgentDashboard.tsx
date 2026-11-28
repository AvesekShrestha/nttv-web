import { useNavigate } from "react-router-dom";
import {
  Ticket,
  Clock,
  CheckCircle2,
  Inbox,
  Layers,
  ArrowRight,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import DashboardCard, { type StatTone } from "@/components/custom/DashboardCard";
import { Button } from "@/components/ui/button";
import { useTicketsQuery } from "@/api/ticket.api";
import { useAuthStore } from "@/store/auth.store";

// ---------- helpers ----------

function useCount(filters: Parameters<typeof useTicketsQuery>[0]) {
  const { data, isLoading } = useTicketsQuery({ ...filters, page: 1, limit: 1 });
  return { total: data?.total ?? 0, isLoading };
}

function fmtDate(iso: string | null | undefined) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

const PRIORITY_STYLES: Record<string, string> = {
  CRITICAL:
    "bg-rose-50 text-rose-700 border-rose-200",
  HIGH:
    "bg-amber-50 text-amber-700 border-amber-200",
  MEDIUM:
    "bg-ntc-50 text-ntc-700 border-ntc-200",
  LOW:
    "bg-slate-50 text-slate-600 border-slate-200",
};

const STATUS_STYLES: Record<string, string> = {
  NEW: "bg-ntc-50 text-ntc-700 border-ntc-200",
  ASSIGNED:
    "bg-ntc-50 text-ntc-700 border-ntc-200",
  INPROCESS:
    "bg-amber-50 text-amber-700 border-amber-200",
  FORWARDED:
    "bg-ntc-50 text-ntc-700 border-ntc-200",
  ESCALATED:
    "bg-rose-50 text-rose-700 border-rose-200",
  RESOLVED:
    "bg-emerald-50 text-emerald-700 border-emerald-200",
  COMPLETED:
    "bg-emerald-50 text-emerald-700 border-emerald-200",
  CLOSED:
    "bg-slate-100 text-slate-600 border-slate-200",
};

// ---------- subcomponents ----------

const TINT_TONE: Record<string, StatTone> = {
  indigo: "blue", blue: "blue", purple: "blue", cyan: "blue",
  amber: "amber", rose: "red", emerald: "green",
};

interface KpiCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  loading: boolean;
  tint: string;
  onClick?: () => void;
}

function KpiCard({ title, value, icon, loading, tint, onClick }: KpiCardProps) {
  return (
    <DashboardCard
      title={title}
      value={value.toLocaleString()}
      icon={icon as LucideIcon}
      loading={loading}
      tone={TINT_TONE[tint] ?? "blue"}
      onClick={onClick}
    />
  );
}


interface TicketListProps {
  title: string;
  subtitle: string;
  tickets: { id: string; title: string; priority: string; status: string; created_at: string | null }[];
  isLoading: boolean;
  emptyMessage: string;
  onViewAll: () => void;
  onOpen: (id: string) => void;
}

function TicketList({
  title,
  subtitle,
  tickets,
  isLoading,
  emptyMessage,
  onViewAll,
  onOpen,
}: TicketListProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
        <div>
          <h2 className="text-sm font-bold text-ntc-800">{title}</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <Button
          variant="ghost"
          onClick={onViewAll}
          className="text-xs h-8 px-3 text-ntc-700 hover:bg-ntc-50 cursor-pointer"
        >
          View all <ArrowRight className="w-3 h-3 ml-1" />
        </Button>
      </div>
      <div className="divide-y divide-slate-100 flex-1">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="px-6 py-4 animate-pulse">
              <div className="h-3.5 w-2/3 rounded bg-slate-200 mb-2" />
              <div className="h-3 w-1/3 rounded bg-slate-100" />
            </div>
          ))
        ) : tickets.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <Ticket className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-500">{emptyMessage}</p>
          </div>
        ) : (
          tickets.map((t) => (
            <button
              key={t.id}
              onClick={() => onOpen(t.id)}
              className="w-full text-left px-6 py-4 hover:bg-slate-50 transition-colors cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 truncate group-hover:text-ntc-600 transition-colors">
                    {t.title}
                  </p>
                  <p className="text-[11px] font-mono text-slate-400 mt-1 truncate">
                    #{t.id} · {fmtDate(t.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                      PRIORITY_STYLES[t.priority] ?? PRIORITY_STYLES.LOW
                    }`}
                  >
                    {t.priority}
                  </span>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                      STATUS_STYLES[t.status] ?? STATUS_STYLES.CLOSED
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </section>
  );
}

// ---------- main ----------

export function AgentDashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const userId = user?.id;

  const myTotalQ = useCount({ user_id: userId, assignment_role: "responsible" });
  const myInProcessQ = useCount({
    user_id: userId,
    assignment_role: "responsible",
    status: "INPROCESS",
  });
  const myResolvedQ = useCount({
    user_id: userId,
    assignment_role: "responsible",
    status: "COMPLETED",
  });
  const backupTotalQ = useCount({ user_id: userId, assignment_role: "backup" });

  const myRecent = useTicketsQuery({
    page: 1,
    limit: 5,
    user_id: userId,
    assignment_role: "responsible",
  });
  const backupRecent = useTicketsQuery({
    page: 1,
    limit: 5,
    user_id: userId,
    assignment_role: "backup",
  });

  const myTickets = myRecent.data?.items ?? [];
  const backupTickets = backupRecent.data?.items ?? [];

  return (
    <div className="p-6 lg:p-8 space-y-8 text-slate-900 transition-colors">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b-2 border-ntc-700">
        <div>
          <h1 className="text-xl font-bold text-ntc-800">My Queue</h1>
          <p className="text-xs text-slate-500 mt-1">
            {user?.username ? `Welcome back, ${user.username}. ` : ""}
            Here's what needs your attention today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => navigate("/dashboard/tickets/center")}
            className="h-9 px-4 text-xs border-slate-200 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 mr-1.5" />
            Ticket Center
          </Button>
          <Button
            onClick={() => navigate("/dashboard/tickets/new")}
            className="h-9 px-4 text-xs bg-ntc-700 hover:bg-ntc-800 text-white cursor-pointer shadow-sm"
          >
            <Ticket className="w-3.5 h-3.5 mr-1.5" />
            New Ticket
          </Button>
        </div>
      </header>

      {/* KPI grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="My Tickets"
          value={myTotalQ.total}
          icon={Ticket}
          loading={myTotalQ.isLoading}
          tint="indigo"
          onClick={() => navigate("/dashboard/tickets")}
        />
        <KpiCard
          title="In Process"
          value={myInProcessQ.total}
          icon={Clock}
          loading={myInProcessQ.isLoading}
          tint="amber"
          onClick={() => navigate("/dashboard/tickets?status=INPROCESS")}
        />
        <KpiCard
          title="Completed"
          value={myResolvedQ.total}
          icon={CheckCircle2}
          loading={myResolvedQ.isLoading}
          tint="emerald"
          onClick={() => navigate("/dashboard/tickets?status=COMPLETED")}
        />
        <KpiCard
          title="Backup Pool"
          value={backupTotalQ.total}
          icon={Inbox}
          loading={backupTotalQ.isLoading}
          tint="blue"
          onClick={() => navigate("/dashboard/tickets/center")}
        />
      </section>

      {/* Two-column lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TicketList
          title="My Tickets"
          subtitle="Tickets where you are the responsible agent"
          tickets={myTickets}
          isLoading={myRecent.isLoading}
          emptyMessage="No tickets assigned to you yet"
          onViewAll={() => navigate("/dashboard/tickets")}
          onOpen={(id) => navigate(`/dashboard/tickets/${id}`)}
        />
        <TicketList
          title="Backup Pool"
          subtitle="You're a recipient — acknowledge to claim"
          tickets={backupTickets}
          isLoading={backupRecent.isLoading}
          emptyMessage="No backup tickets in your queue"
          onViewAll={() => navigate("/dashboard/tickets/center")}
          onOpen={(id) => navigate(`/dashboard/tickets/${id}`)}
        />
      </div>
    </div>
  );
}

export default AgentDashboard;