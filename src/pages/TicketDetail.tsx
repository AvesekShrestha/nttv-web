import { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  useTicketDetailQuery,
  useAcknowledgeTicketMutation,
  useForwardTicketMutation,
  useEscalateTicketMutation,
  useCompleteTicketMutation
} from "@/api/ticket.api";
import {
  useAssignmentDetailQuery,
  useClaimEligibilityQuery
} from "@/api/assignment.api";
import { useCategoriesQuery } from "@/api/category.api";
import { useUsersQuery } from "@/api/user.api";
import { useAuthStore } from "@/store/auth.store";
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
  Paperclip,
  ExternalLink,
} from "lucide-react";
import DashboardCard from "@/components/custom/DashboardCard";
import { Button } from "@/components/ui/button";
import { ReassignmentModal } from "@/components/custom/ReassignmentModal";
import type { SelectedTeamAssignment } from "@/components/custom/ReassignmentModal";

const GATEWAY_BASE_URL =
  import.meta.env.VITE_API_GATEWAY_URL || "http://localhost:8080";

function resolveAttachmentUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) {
    return url;
  }
  const base = GATEWAY_BASE_URL.replace(/\/+$/, "");
  const path = url.startsWith("/") ? url : `/${url}`;
  return `${base}${path}`;
}

function getAttachmentLabel(url: string): string {
  try {
    const pathname = new URL(url, GATEWAY_BASE_URL).pathname;
    const rawName = pathname.split("/").filter(Boolean).pop();
    return rawName ? decodeURIComponent(rawName) : "View Attachment";
  } catch {
    return "View Attachment";
  }
}

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);

  const [actionModal, setActionModal] = useState<"forward" | "escalate" | null>(null);
  const [selectedTeams, setSelectedTeams] = useState<SelectedTeamAssignment[]>([]);

  const {
    data: ticket,
    isLoading: isTicketLoading,
    isError: isTicketError
  } = useTicketDetailQuery(id || "");

  const { data: categoriesResponse } = useCategoriesQuery({ page: 1, limit: 100 });
  const { data: usersResponse } = useUsersQuery({ page: 1, limit: 100 });

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categoriesResponse?.items ?? []) {
      map.set(category.id, category.name);
    }
    return map;
  }, [categoriesResponse]);

  const userNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const user of usersResponse?.items ?? []) {
      map.set(user.id, user.username);
    }
    return map;
  }, [usersResponse]);

  const assignmentId = ticket?.current_assignment_id ?? undefined;

  const {
    data: assignment,
    isLoading: isAssignmentLoading
  } = useAssignmentDetailQuery(assignmentId);

  const {
    data: eligibility,
    isLoading: isEligibilityLoading
  } = useClaimEligibilityQuery(assignmentId);

  const acknowledgeMutation = useAcknowledgeTicketMutation();
  const forwardMutation = useForwardTicketMutation();
  const escalateMutation = useEscalateTicketMutation();
  const completeMutation = useCompleteTicketMutation();

  const isInitialLoading = isTicketLoading || (!!assignmentId && isAssignmentLoading);

  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 flex items-center justify-center text-slate-500 dark:text-slate-400 transition-colors">
        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Loading ticket workspace...
        </div>
      </div>
    );
  }

  if (isTicketError || !ticket) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 flex flex-col items-center justify-center space-y-4 text-center transition-colors">
        <AlertCircle className="w-8 h-8 text-rose-500 dark:text-rose-400" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Ticket Not Found</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">The requested ticket workspace could not be loaded or was removed.</p>
        <Button
          onClick={() => navigate(-1)}
          className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium text-xs h-8 px-3.5 rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
        >
          Go Back
        </Button>
      </div>
    );
  }

  const activities = ticket.activities ?? [];
  const categoryName = categoryNameMap.get(ticket.category_id) ?? ticket.category_id;
  const createdByName = userNameMap.get(ticket.created_by) ?? ticket.created_by;
  const attachmentHref = ticket.attachment_url
    ? resolveAttachmentUrl(ticket.attachment_url)
    : null;
  const attachmentLabel = attachmentHref ? getAttachmentLabel(attachmentHref) : null;

  const canClaim = eligibility?.can_claim ?? false;
  const isResponsibleAgent = assignment?.responsible_agent_id === currentUser?.id;
  const currentTeamIds = assignment?.team_recipients?.map((tr) => tr.team_id) ?? [];

  const isCompleted =
    ticket.status?.toLowerCase() === "completed" ||
    ticket.status?.toLowerCase() === "resolved" ||
    ticket.status?.toLowerCase() === "closed";

  const handleAcknowledge = () => {
    if (!ticket.id) return;
    acknowledgeMutation.mutate(ticket.id, {
      onSuccess: () => {
        navigate(-1);
      }
    });
  };

  const handleComplete = () => {
    if (!ticket.id) return;
    completeMutation.mutate(ticket.id, {
      onSuccess: () => {
        navigate(-1);
      }
    });
  };

  const handleModalSubmit = (selections: SelectedTeamAssignment[]) => {
    if (!ticket.id || !actionModal) return;

    const formattedPayload = {
      teams: selections.map((t) => ({
        team_id: t.team_id,
        agent_ids: t.agent_ids,
      })),
    };

    if (actionModal === "forward") {
      forwardMutation.mutate(
        { id: ticket.id, payload: formattedPayload },
        {
          onSuccess: () => {
            setActionModal(null);
            setSelectedTeams([]);
          },
        }
      );
    } else {
      escalateMutation.mutate(
        { id: ticket.id, payload: formattedPayload },
        {
          onSuccess: () => {
            setActionModal(null);
            setSelectedTeams([]);
          },
        }
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Clean Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-8 w-8 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-800 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">{ticket.title}</h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">ID: #{ticket.id}</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Status Metrics Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <DashboardCard title="Status" value={ticket.status} icon={Activity} />
          <DashboardCard title="Priority" value={ticket.priority} icon={ShieldAlert} />
          <DashboardCard title="Category" value={categoryName} icon={Tag} />
        </section>

        {/* Dedicated Action Center Block */}
        {!isCompleted && (
          <>
            {/* Rule 1: Show Acknowledge block when can_claim is true */}
            {!isEligibilityLoading && canClaim && (
              <div className="bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 rounded-xl p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors">
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Action Required: Claim Ticket
                  </h3>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    This ticket is currently unassigned or available in your queue. Acknowledge it to take ownership.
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

            {/* Rule 2: Show Forward, Escalate, and Complete only when claimed by responsible agent */}
            {!canClaim && isResponsibleAgent && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Ticket Management Actions</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">You are currently assigned as the responsible agent for this ticket.</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20 w-fit">
                    <Activity className="w-3 h-3" /> Active Assignment
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedTeams([]);
                      setActionModal("forward");
                    }}
                    className="gap-2 text-xs h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-sm cursor-pointer transition-colors"
                  >
                    <Share2 className="w-4 h-4 text-indigo-500" />
                    Forward
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedTeams([]);
                      setActionModal("escalate");
                    }}
                    className="gap-2 text-xs h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 shadow-sm cursor-pointer transition-colors"
                  >
                    <TrendingUp className="w-4 h-4" />
                    Escalate
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleComplete}
                    disabled={completeMutation.isPending}
                    className="gap-2 text-xs h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-sm cursor-pointer transition-colors ml-auto"
                  >
                    <CheckCheck className="w-4 h-4" />
                    {completeMutation.isPending ? "Completing..." : "Complete"}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Rule 3: Completed State Banner */}
        {isCompleted && (
          <div className="bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between transition-colors">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>This ticket has been marked as <strong>completed</strong> and is closed for further actions.</span>
            </div>
          </div>
        )}

        {/* Ticket Description Section */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm dark:shadow-2xl space-y-4 transition-colors">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-500" />
            <h2 className="text-sm font-semibold">Ticket Description</h2>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
            {ticket.description || "No description provided for this ticket."}
          </p>

          {attachmentHref && (
            <div className="pt-2">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
                Attachment
              </p>
              <a
                href={attachmentHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors"
              >
                <Paperclip className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span className="truncate max-w-xs sm:max-w-md">{attachmentLabel}</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </a>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <div>Created By: <span className="text-slate-800 dark:text-slate-200">{createdByName}</span></div>
            <div>Assignment ID: <span className="text-slate-800 dark:text-slate-200">{ticket.current_assignment_id || "Unassigned"}</span></div>
            <div>Assignment Type: <span className="text-slate-800 dark:text-slate-200">{assignment?.assignment_type || "N/A"}</span></div>
          </div>
        </section>

        {/* Activity Timeline Section */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm dark:shadow-2xl space-y-4 transition-colors">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-500" />
            <h2 className="text-sm font-semibold">Activity Timeline ({activities.length})</h2>
          </div>

          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
            {activities.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No recorded activities for this ticket yet.
              </div>
            ) : (
              activities.map((activity, index) => {
                const actorName = activity.actor_id
                  ? userNameMap.get(activity.actor_id) ?? activity.actor_id
                  : null;

                return (
                  <div key={activity.id || index} className="relative flex flex-col gap-1.5">
                    <span className="absolute -left-6 top-1.5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 bg-indigo-500" />

                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono">
                        {activity.activity_type || "ACTIVITY"}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                        {activity.created_at ? new Date(activity.created_at).toLocaleString() : "N/A"}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {activity.description || "Action performed by actor:"}
                      {actorName && (
                        <span className="font-mono text-slate-800 dark:text-slate-200 ml-1">{actorName}</span>
                      )}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Reassignment Modal */}
      <ReassignmentModal
        isOpen={actionModal !== null}
        action={actionModal || "forward"}
        categoryId={ticket.category_id}
        currentTeamIds={currentTeamIds}
        initialSelections={selectedTeams}
        onClose={() => setActionModal(null)}
        onSubmit={handleModalSubmit}
        title={actionModal === "forward" ? "Forward: Select Teams & Staff" : "Escalate: Select Teams & Staff"}
        isLoading={forwardMutation.isPending || escalateMutation.isPending}
      />
    </div>
  );
}
