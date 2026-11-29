import { useNavigate } from "react-router-dom";
import {
  Ticket,
  Clock,
  AlertCircle,
  CheckCircle2,
  Users,
  Tags,
  UsersRound,
  ArrowRight,
  ShieldAlert,
  Inbox,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import DashboardCard, { type StatTone } from "@/components/custom/DashboardCard";
import { Button } from "@/components/ui/button";
import { useTicketsQuery } from "@/api/ticket.api";
import { useUsersQuery } from "@/api/user.api";
import { useCategoriesQuery } from "@/api/category.api";
import { useTeamsQuery } from "@/api/team.api";
import { useAuthStore } from "@/store/auth.store";
import { normalizeRole } from "@/lib/roles";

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
  tint: string; // e.g. "indigo" | "emerald"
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


// ---------- main ----------

export function AdminDashboard() {
  const navigate = useNavigate();
  const role = normalizeRole(useAuthStore((s) => s.user?.role));
  const isAdmin = role === "ADMIN";

  const totalQ = useCount({ assignment_role: "all" });
  const newQ = useCount({ status: "NEW", assignment_role: "all" });
  const inProcessQ = useCount({ status: "INPROCESS", assignment_role: "all" });
  const escalatedQ = useCount({ status: "ESCALATED", assignment_role: "all" });
  const resolvedQ = useCount({ status: "COMPLETED", assignment_role: "all" });
  const criticalQ = useCount({ priority: "CRITICAL", assignment_role: "all" });
  const highQ = useCount({ priority: "HIGH", assignment_role: "all" });
  const mediumQ = useCount({ priority: "MEDIUM", assignment_role: "all" });
  const lowQ = useCount({ priority: "LOW", assignment_role: "all" });

  const recentTickets = useTicketsQuery({ page: 1, limit: 5, assignment_role: "all" });
  const recentUsers = useUsersQuery({ page: 1, limit: 5 });
  const categories = useCategoriesQuery({ page: 1, limit: 1 });
  const teams = useTeamsQuery({ page: 1, limit: 1 });

  const priorityBreakdown = [
    { label: "Critical", value: criticalQ.total, loading: criticalQ.isLoading, style: "bg-rose-500" },
    { label: "High", value: highQ.total, loading: highQ.isLoading, style: "bg-amber-500" },
    { label: "Medium", value: mediumQ.total, loading: mediumQ.isLoading, style: "bg-ntc-500" },
    { label: "Low", value: lowQ.total, loading: lowQ.isLoading, style: "bg-slate-400" },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-8 text-slate-900 transition-colors">
      {/* ── Header ───────────────────────────────────────────── */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b-2 border-ntc-700">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ntc-600">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{isAdmin ? "Admin Workspace" : "Supervisor Workspace"}</span>
          </div>
          <h1 className="text-xl font-bold text-ntc-800 mt-1">
            Overview
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time summary of tickets, staff, and categories across the organisation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => navigate("/dashboard/tickets")}
            className="h-9 px-4 text-xs border-slate-200 cursor-pointer"
          >
            <Inbox className="w-3.5 h-3.5 mr-1.5" />
            All Tickets
          </Button>
          {isAdmin && (
            <Button
              onClick={() => navigate("/dashboard/tickets/new")}
              className="h-9 px-4 text-xs bg-ntc-700 hover:bg-ntc-800 text-white cursor-pointer shadow-sm"
            >
              <Ticket className="w-3.5 h-3.5 mr-1.5" />
              New Ticket
            </Button>
          )}
        </div>
      </header>

      {/* ── KPI grid ─────────────────────────────────────────── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Tickets"
          value={totalQ.total}
          icon={Ticket}
          loading={totalQ.isLoading}
          tint="indigo"
          onClick={() => navigate("/dashboard/tickets")}
        />
        <KpiCard
          title="New"
          value={newQ.total}
          icon={Clock}
          loading={newQ.isLoading}
          tint="blue"
          onClick={() => navigate("/dashboard/tickets?status=NEW")}
        />
        <KpiCard
          title="In Process"
          value={inProcessQ.total}
          icon={AlertCircle}
          loading={inProcessQ.isLoading}
          tint="amber"
          onClick={() => navigate("/dashboard/tickets?status=INPROCESS")}
        />
        <KpiCard
          title="Escalated"
          value={escalatedQ.total}
          icon={TrendingUp}
          loading={escalatedQ.isLoading}
          tint="rose"
          onClick={() => navigate("/dashboard/tickets?status=ESCALATED")}
        />
        <KpiCard
          title="Completed"
          value={resolvedQ.total}
          icon={CheckCircle2}
          loading={resolvedQ.isLoading}
          tint="emerald"
          onClick={() => navigate("/dashboard/tickets?status=COMPLETED")}
        />
        <KpiCard
          title="Categories"
          value={categories.data?.total ?? 0}
          icon={Tags}
          loading={categories.isLoading}
          tint="purple"
          onClick={isAdmin ? () => navigate("/dashboard/categories") : undefined}
        />
        <KpiCard
          title="Teams"
          value={teams.data?.total ?? 0}
          icon={UsersRound}
          loading={teams.isLoading}
          tint="cyan"
          onClick={() => navigate("/dashboard/teams")}
        />
        <KpiCard
          title="Staff"
          value={recentUsers.data?.total ?? 0}
          icon={Users}
          loading={recentUsers.isLoading}
          tint="blue"
          onClick={isAdmin ? () => navigate("/dashboard/users") : undefined}
        />
      </section>

      {/* ── Priority breakdown ───────────────────────────────── */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-sm font-bold text-ntc-800">Priority Overview</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Tickets grouped by current priority
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {priorityBreakdown.map((p) => (
            <div
              key={p.label}
              className="rounded-lg border border-slate-200 px-4 py-3 flex items-center justify-between bg-slate-50"
            >
              <div className="flex items-center gap-2.5">
                <span className={`h-2 w-2 rounded-full ${p.style}`} />
                <span className="text-xs font-medium text-slate-700">
                  {p.label}
                </span>
              </div>
              <span className="text-sm font-bold tabular-nums text-slate-900">
                {p.loading ? "…" : p.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Two-column lists ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent tickets */}
        <section className="lg:col-span-2 rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-ntc-800">Recent Tickets</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Latest tickets across all categories
              </p>
            </div>
            <Button
              variant="ghost"
              onClick={() => navigate("/dashboard/tickets")}
              className="text-xs h-8 px-3 text-ntc-700 hover:bg-ntc-50 cursor-pointer"
            >
              View all <ArrowRight className="w-3 h-3 ml-1" />
            </Button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentTickets.isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="px-6 py-4 animate-pulse">
                  <div className="h-3.5 w-2/3 rounded bg-slate-200 mb-2" />
                  <div className="h-3 w-1/3 rounded bg-slate-100" />
                </div>
              ))
            ) : recentTickets.data?.items.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <Ticket className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-500">No tickets yet</p>
              </div>
            ) : (
              recentTickets.data?.items.map((t) => (
                <button
                  key={t.id}
                  onClick={() => navigate(`/dashboard/tickets/${t.id}`)}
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

        {/* Recent users */}
        <section className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-ntc-800">Recent Staff</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Newest accounts
              </p>
            </div>
            <Button
              variant="ghost"
              disabled={!isAdmin}
              onClick={() => navigate("/dashboard/users")}
              className="text-xs h-8 px-3 text-ntc-700 hover:bg-ntc-50 cursor-pointer"
            >
              View all
            </Button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentUsers.isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="px-6 py-4 animate-pulse">
                  <div className="h-3.5 w-2/3 rounded bg-slate-200 mb-2" />
                  <div className="h-3 w-1/2 rounded bg-slate-100" />
                </div>
              ))
            ) : recentUsers.data?.items.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-500">No users yet</p>
              </div>
            ) : (
              recentUsers.data?.items.map((u) => (
                <div key={u.id} className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                      <span className="text-xs font-semibold text-slate-600">
                        {u.username.slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-900 truncate">
                        {u.username}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {u.email}
                      </p>
                    </div>
                  </div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mt-2">
                    {u.role}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default AdminDashboard;