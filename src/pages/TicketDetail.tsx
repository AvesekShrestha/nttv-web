import { useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  useTicketDetailQuery,
  useTicketAssignmentsQuery,
  useAcknowledgeTicketMutation,
  useForwardTicketMutation,
  useEscalateTicketMutation,
  useCompleteTicketMutation,
  useDeleteTicketMutation,
} from "@/api/ticket.api";
import {
  useAssignmentDetailQuery,
  useClaimEligibilityQuery,
} from "@/api/assignment.api";
import { useCategoryDetailQuery } from "@/api/category.api";
import { useAuthStore } from "@/store/auth.store";
import { normalizeRole } from "@/lib/roles";
import {
  ACTIVITY_LABELS,
  STATUS_LABELS,
  PRIORITY_LABELS,
  formatDateTime,
  isPast,
  isTerminalStatus,
} from "@/lib/ticket-ui";
import {
  ArrowLeft,
  Clock,
  Tag,
  ShieldAlert,
  Activity,
  AlertCircle,
  FileText,
  CheckCircle2,
  Share2,
  TrendingUp,
  CheckCheck,
  Users,
  Timer,
  History,
  Trash2,
  UserCheck,
} from "lucide-react";
import DashboardCard from "@/components/custom/DashboardCard";
import { Button } from "@/components/ui/button";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import { UserName, TeamName } from "@/components/custom/EntityName";
import { ReassignmentModal } from "@/components/custom/ReassignmentModal";
import { TicketAttachments } from "@/components/custom/TicketAttachments";
import type { SelectedTeamAssignment } from "@/components/custom/ReassignmentModal";
import type { AssignmentResponseDTO } from "@/types/assignment.type";

const ASSIGNMENT_STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  IN_PROGRESS: "bg-ntc-50 text-ntc-700 border-ntc-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  SUPERSEDED: "bg-slate-100 text-slate-600 border-slate-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
};

function Pill({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <span className={`inline-flex items-center text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md border ${className}`}>
      {children}
    </span>
  );
}

function DeadlineRow({
  label,
  deadline,
  breachedAt,
  doneAt,
}: {
  label: string;
  deadline: string | null;
  breachedAt: string | null;
  doneAt: string | null;
}) {
  let state: { text: string; cls: string };
  if (doneAt) {
    state = { text: `Met · ${formatDateTime(doneAt)}`, cls: "text-emerald-600" };
  } else if (breachedAt || isPast(deadline)) {
    state = { text: "SLA breached", cls: "text-rose-600 font-semibold" };
  } else {
    state = { text: "On track", cls: "text-slate-500" };
  }

  return (
    <div className="flex items-center justify-between gap-3 py-2 text-xs">
      <span className="text-slate-500">{label}</span>
      <span className="text-right">
        <span className="font-mono text-slate-800">{formatDateTime(deadline)}</span>
        <span className={`block text-[11px] ${state.cls}`}>{state.text}</span>
      </span>
    </div>
  );
}

function AssignmentRecipients({ assignment }: { assignment: AssignmentResponseDTO }) {
  if (assignment.team_recipients.length === 0) {
    return <p className="text-xs text-slate-400">No team recipients.</p>;
  }

  return (
    <div className="space-y-3">
      {assignment.team_recipients.map((team) => (
        <div key={team.id} className="rounded-lg border border-slate-200 overflow-hidden">
          <div className="px-3 py-2 bg-slate-50 text-xs font-semibold flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-ntc-500" />
            <TeamName id={team.team_id} />
          </div>
          <ul className="divide-y divide-slate-100">
            {team.agents.map((agent) => {
              const isResponsible = agent.agent_id === assignment.responsible_agent_id;
              return (
                <li key={agent.id} className="px-3 py-2 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2">
                    <UserName id={agent.agent_id} className="font-medium text-slate-800" />
                    {agent.agent_id === assignment.primary_agent_id && (
                      <span className="text-[10px] text-slate-400">(primary)</span>
                    )}
                  </span>
                  {isResponsible ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-ntc-600 font-medium">
                      <UserCheck className="w-3 h-3" /> Responsible
                    </span>
                  ) : agent.acknowledged_at ? (
                    <span className="text-[11px] text-emerald-600">Acknowledged</span>
                  ) : (
                    <span className="text-[11px] text-slate-400">Notified</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);
  const role = normalizeRole(currentUser?.role);
  const location = useLocation();
  const attachmentError = (location.state as { attachmentError?: string } | null)?.attachmentError;

  const [actionModal, setActionModal] = useState<"forward" | "escalate" | null>(null);

  const {
    data: ticket,
    isLoading: isTicketLoading,
    error: ticketError,
  } = useTicketDetailQuery(id || "");

  const assignmentId = ticket?.current_assignment_id ?? undefined;

  const { data: assignment, isLoading: isAssignmentLoading } = useAssignmentDetailQuery(assignmentId);
  const { data: eligibility, isLoading: isEligibilityLoading } = useClaimEligibilityQuery(
    role === "AGENT" ? assignmentId : undefined
  );
  const { data: assignmentHistory } = useTicketAssignmentsQuery(id || "");
  const { data: category } = useCategoryDetailQuery(ticket?.category_id || "");

  const acknowledgeMutation = useAcknowledgeTicketMutation();
  const forwardMutation = useForwardTicketMutation();
  const escalateMutation = useEscalateTicketMutation();
  const completeMutation = useCompleteTicketMutation();
  const deleteMutation = useDeleteTicketMutation();

  const isInitialLoading = isTicketLoading || (!!assignmentId && isAssignmentLoading);

  if (isInitialLoading) {
    return (
      <div className="p-6 lg:p-8 flex items-center justify-center text-slate-500 transition-colors">
        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="w-3.5 h-3.5 border-2 border-ntc-500 border-t-transparent rounded-full animate-spin" />
          Loading ticket workspace...
        </div>
      </div>
    );
  }

  if (ticketError || !ticket) {
    return (
      <div className="p-6 lg:p-8 flex flex-col items-center justify-center space-y-4 text-center transition-colors">
        <AlertCircle className="w-8 h-8 text-rose-500" />
        <h2 className="text-lg font-semibold text-slate-900">Ticket Not Found</h2>
        <p className="text-xs text-slate-500">The requested ticket could not be loaded or was removed.</p>
        <Button
          onClick={() => navigate("/dashboard/tickets")}
          className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-xs h-8 px-3.5 rounded-md border border-slate-200 cursor-pointer transition-colors"
        >
          Back to Tickets
        </Button>
      </div>
    );
  }

  const activities = [...(ticket.activities ?? [])].sort(
    (a, b) => new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime()
  );

  const isAgent = role === "AGENT";
  const isAdmin = role === "ADMIN";
  const canClaim = isAgent && (eligibility?.can_claim ?? false);
  const isResponsibleAgent =
    isAgent && !!assignment && assignment.responsible_agent_id === currentUser?.id;
  const canManage = isResponsibleAgent && assignment?.status === "IN_PROGRESS";
  const currentTeamIds = assignment?.team_recipients?.map((tr) => tr.team_id) ?? [];
  const isCompleted = isTerminalStatus(ticket.status);

  const previousAssignments = (assignmentHistory ?? [])
    .filter((a) => a.id !== assignment?.id)
    .sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime());

  const actionError =
    acknowledgeMutation.error || completeMutation.error || deleteMutation.error;
  const reassignError = forwardMutation.error || escalateMutation.error;

  const handleAcknowledge = () => {
    completeMutation.reset();
    acknowledgeMutation.mutate(ticket.id);
  };

  const handleComplete = () => {
    if (!window.confirm("Mark this ticket as completed? This cannot be undone.")) return;
    acknowledgeMutation.reset();
    completeMutation.mutate(ticket.id);
  };

  const handleDelete = () => {
    if (!window.confirm(`Delete ticket #${ticket.id}? This cannot be undone.`)) return;
    deleteMutation.mutate(ticket.id, {
      onSuccess: () => navigate("/dashboard/tickets", { replace: true }),
    });
  };

  const openModal = (type: "forward" | "escalate") => {
    forwardMutation.reset();
    escalateMutation.reset();
    setActionModal(type);
  };

  const handleModalSubmit = (selections: SelectedTeamAssignment[]) => {
    if (!actionModal) return;

    const payload = {
      teams: selections.map((t) => ({
        team_id: t.team_id,
        agent_ids: t.agent_ids,
      })),
    };

    const mutation = actionModal === "forward" ? forwardMutation : escalateMutation;
    mutation.mutate(
      { id: ticket.id, payload },
      { onSuccess: () => setActionModal(null) }
    );
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 text-slate-900 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b-2 border-ntc-700">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-8 w-8 shrink-0 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md border border-slate-200 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-ntc-800 truncate">{ticket.title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">ID: #{ticket.id}</p>
          </div>
        </div>
        {isAdmin && (
          <Button
            variant="outline"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="gap-2 text-xs h-8 px-3 border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {deleteMutation.isPending ? "Deleting..." : "Delete"}
          </Button>
        )}
      </div>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Status Metrics Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <DashboardCard title="Status" value={STATUS_LABELS[ticket.status] ?? ticket.status} icon={Activity} />
          <DashboardCard title="Priority" value={PRIORITY_LABELS[ticket.priority] ?? ticket.priority} icon={ShieldAlert} />
          <DashboardCard title="Category" value={category?.name ?? ticket.category_id} icon={Tag} />
        </section>

        {attachmentError && (
          <ErrorAlert error={new Error(`Ticket created, but ${attachmentError.charAt(0).toLowerCase()}${attachmentError.slice(1)} You can try again in the Attachments section below.`)} />
        )}
        <ErrorAlert error={actionError} />

        {/* Action Center */}
        {!isCompleted && (
          <>
            {isAgent && !isEligibilityLoading && canClaim && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors">
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Action Required: Claim Ticket
                  </h3>
                  <p className="text-xs text-emerald-700">
                    This ticket was routed to your team. Acknowledge it to take ownership.
                  </p>
                </div>
                <Button
                  onClick={handleAcknowledge}
                  disabled={acknowledgeMutation.isPending}
                  className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs h-9 px-4 rounded-lg shadow-sm transition-colors cursor-pointer shrink-0"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {acknowledgeMutation.isPending ? "Acknowledging..." : "Acknowledge Ticket"}
                </Button>
              </div>
            )}

            {canManage && (
              <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Ticket Management Actions</h3>
                    <p className="text-xs text-slate-500 mt-0.5">You are the responsible agent for this ticket.</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-ntc-50 text-ntc-600 border border-ntc-200 w-fit">
                    <Activity className="w-3 h-3" /> Active Assignment
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    variant="outline"
                    onClick={() => openModal("forward")}
                    className="gap-2 text-xs h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 shadow-sm cursor-pointer transition-colors"
                  >
                    <Share2 className="w-4 h-4 text-ntc-500" />
                    Forward
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => openModal("escalate")}
                    className="gap-2 text-xs h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-rose-600 shadow-sm cursor-pointer transition-colors"
                  >
                    <TrendingUp className="w-4 h-4" />
                    Escalate
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleComplete}
                    disabled={completeMutation.isPending}
                    className="gap-2 text-xs h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 text-emerald-600 shadow-sm cursor-pointer transition-colors ml-auto"
                  >
                    <CheckCheck className="w-4 h-4" />
                    {completeMutation.isPending ? "Completing..." : "Complete"}
                  </Button>
                </div>
              </div>
            )}

            {!canClaim && !canManage && (
              <div className="bg-ntc-50/60 border border-ntc-200 rounded-lg p-4 text-xs text-ntc-800 flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0" />
                {!assignment ? (
                  <span>This ticket is waiting to be dispatched to a support team.</span>
                ) : assignment.responsible_agent_id ? (
                  <span>
                    Being handled by{" "}
                    <UserName id={assignment.responsible_agent_id} className="font-semibold" />.
                  </span>
                ) : (
                  <span>Dispatched to the support team and awaiting acknowledgement by an agent.</span>
                )}
              </div>
            )}
          </>
        )}

        {isCompleted && (
          <div className="bg-slate-100 border border-slate-200 rounded-lg p-4 flex items-center justify-between transition-colors">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>
                This ticket has been marked as <strong>completed</strong>
                {ticket.resolved_at ? ` on ${formatDateTime(ticket.resolved_at)}` : ""} and is closed for further actions.
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-4 transition-colors">
              <div className="pb-3 border-b border-slate-100 flex items-center gap-2">
                <FileText className="w-4 h-4 text-ntc-500" />
                <h2 className="text-sm font-semibold">Ticket Description</h2>
              </div>
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {ticket.description || "No description provided for this ticket."}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-[11px] text-slate-500">
                <div>
                  Raised by{" "}
                  <UserName id={ticket.created_by} className="font-medium text-slate-800" />
                </div>
                <div>
                  Created <span className="font-mono text-slate-800">{formatDateTime(ticket.created_at)}</span>
                </div>
                <div>
                  Updated <span className="font-mono text-slate-800">{formatDateTime(ticket.updated_at)}</span>
                </div>
              </div>
            </section>

            <TicketAttachments
              ticketId={ticket.id}
              canUpload={ticket.created_by === currentUser?.id || ["ADMIN", "SUPERVISOR", "AGENT"].includes(role)}
            />

            {/* Activity Timeline */}
            <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-4 transition-colors">
              <div className="pb-3 border-b border-slate-100 flex items-center gap-2">
                <Clock className="w-4 h-4 text-ntc-500" />
                <h2 className="text-sm font-semibold">Activity Timeline ({activities.length})</h2>
              </div>

              <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {activities.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    No recorded activities for this ticket yet.
                  </div>
                ) : (
                  activities.map((activity, index) => {
                    const type = (activity.activity_type ?? "").trim();
                    return (
                      <div key={activity.id || index} className="relative flex flex-col gap-1.5">
                        <span className="absolute -left-6 top-1.5 w-3 h-3 rounded-full border-2 border-white bg-ntc-500" />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">
                            {type || "ACTIVITY"}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {formatDateTime(activity.created_at)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          {ACTIVITY_LABELS[type] ?? "Action performed"}
                          {activity.actor_id && (
                            <>
                              {" by "}
                              <UserName id={activity.actor_id} className="font-medium text-slate-800" />
                            </>
                          )}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>

          {/* Assignment sidebar */}
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4 transition-colors">
              <div className="pb-3 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4 text-ntc-500" />
                  <h2 className="text-sm font-semibold">Current Assignment</h2>
                </div>
                {assignment && (
                  <Pill className={ASSIGNMENT_STATUS_STYLES[assignment.status] ?? ASSIGNMENT_STATUS_STYLES.SUPERSEDED}>
                    {assignment.status.replace("_", " ")}
                  </Pill>
                )}
              </div>

              {!assignment ? (
                <p className="text-xs text-slate-400">Not dispatched yet.</p>
              ) : (
                <>
                  <div className="divide-y divide-slate-100">
                    <div className="flex items-center justify-between py-2 text-xs">
                      <span className="text-slate-500">Type</span>
                      <span className="font-medium">{assignment.assignment_type}</span>
                    </div>
                    <div className="flex items-center justify-between py-2 text-xs">
                      <span className="text-slate-500">Assigned</span>
                      <span className="font-mono">{formatDateTime(assignment.assigned_at)}</span>
                    </div>
                    {assignment.assigned_by && (
                      <div className="flex items-center justify-between py-2 text-xs">
                        <span className="text-slate-500">Assigned by</span>
                        <UserName id={assignment.assigned_by} className="font-medium" />
                      </div>
                    )}
                    <div className="flex items-center justify-between py-2 text-xs">
                      <span className="text-slate-500">Responsible</span>
                      <UserName id={assignment.responsible_agent_id} fallback="Unclaimed" className="font-medium" />
                    </div>
                    <DeadlineRow
                      label="Acknowledge by"
                      deadline={assignment.acknowledgment_deadline_at}
                      breachedAt={assignment.acknowledgment_sla_breached_at}
                      doneAt={assignment.acknowledged_at}
                    />
                    <DeadlineRow
                      label="Resolve by"
                      deadline={assignment.resolution_deadline_at}
                      breachedAt={assignment.resolution_sla_breached_at}
                      doneAt={assignment.completed_at}
                    />
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Recipients
                    </h3>
                    <AssignmentRecipients assignment={assignment} />
                  </div>
                </>
              )}
            </section>

            {previousAssignments.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3 transition-colors">
                <div className="pb-3 border-b border-slate-100 flex items-center gap-2">
                  <History className="w-4 h-4 text-ntc-500" />
                  <h2 className="text-sm font-semibold">Assignment History</h2>
                </div>
                <ul className="space-y-2">
                  {previousAssignments.map((a) => (
                    <li key={a.id} className="text-xs flex items-center justify-between gap-2 py-1.5">
                      <span>
                        <span className="font-medium">{a.assignment_type}</span>
                        <span className="block text-[11px] text-slate-400 font-mono">{formatDateTime(a.assigned_at)}</span>
                      </span>
                      <span className="text-right">
                        <Pill className={ASSIGNMENT_STATUS_STYLES[a.status] ?? ASSIGNMENT_STATUS_STYLES.SUPERSEDED}>
                          {a.status.replace("_", " ")}
                        </Pill>
                        {a.responsible_agent_id && (
                          <UserName id={a.responsible_agent_id} className="block text-[11px] text-slate-500 mt-1" />
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>

      <ReassignmentModal
        isOpen={actionModal !== null}
        action={actionModal || "forward"}
        categoryId={ticket.category_id}
        currentTeamIds={currentTeamIds}
        excludeUserIds={currentUser?.id ? [currentUser.id] : []}
        onClose={() => setActionModal(null)}
        onSubmit={handleModalSubmit}
        title={actionModal === "forward" ? "Forward: Select Teams & Agents" : "Escalate: Select Teams & Agents"}
        isLoading={forwardMutation.isPending || escalateMutation.isPending}
        error={reassignError}
      />
    </div>
  );
}
