import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  useTicketDetailQuery,
  useAcknowledgeTicketMutation,
  useForwardTicketMutation,
  useEscalateTicketMutation,
  useCompleteTicketMutation,
} from "@/api/ticket.api";
import {
  useAssignmentDetailQuery,
  useClaimEligibilityQuery,
} from "@/api/assignment.api";
import { useCategoriesQuery } from "@/api/category.api";
import { useUsersQuery, useUserDetailQuery } from "@/api/user.api";
import { useTeamsBulkQuery } from "@/api/team.api";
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
  UserCheck,
  Users,
  User,
  Copy,
  Check,
  Headphones,
  Sparkles,
  Timer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReassignmentModal } from "@/components/custom/ReassignmentModal";
import type { SelectedTeamAssignment } from "@/components/custom/ReassignmentModal";

function getGatewayBaseUrl(): string {
  if (import.meta.env.VITE_API_GATEWAY_URL) {
    return import.meta.env.VITE_API_GATEWAY_URL.replace(/\/+$/, "");
  }
  const host =
    typeof window !== "undefined" ? window.location.hostname : "localhost";
  return `http://${host}:8080`;
}

function resolveAttachmentUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  let cleanPath = trimmed.replace(/^file:\/+/i, "/");
  const staticIdx = cleanPath.toLowerCase().indexOf("/static/");
  const uploadsIdx = cleanPath.toLowerCase().indexOf("/uploads/");

  if (staticIdx !== -1) {
    cleanPath = cleanPath.slice(staticIdx);
  } else if (uploadsIdx !== -1) {
    cleanPath = `/static${cleanPath.slice(uploadsIdx)}`;
  } else if (!cleanPath.startsWith("/")) {
    cleanPath = `/${cleanPath}`;
  }

  return `${getGatewayBaseUrl()}${cleanPath}`;
}

function getAttachmentLabel(url: string): string {
  try {
    const pathname = new URL(url, getGatewayBaseUrl()).pathname;
    const rawName = pathname.split("/").filter(Boolean).pop();
    return rawName ? decodeURIComponent(rawName) : "View Attachment";
  } catch {
    return "View Attachment";
  }
}

function getPriorityStyle(priority?: string): string {
  switch (priority?.toLowerCase()) {
    case "critical":
    case "urgent":
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20";
    case "high":
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20";
    case "medium":
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20";
    default:
      return "bg-slate-500/10 text-slate-600 dark:text-slate-400 ring-slate-500/20";
  }
}

function getStatusStyle(status?: string): string {
  switch (status?.toLowerCase()) {
    case "completed":
    case "resolved":
    case "closed":
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20";
    case "in_progress":
    case "acknowledged":
    case "assigned":
      return "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-indigo-500/20";
    default:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20";
  }
}

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);

  const normalizedRole = currentUser?.role?.toUpperCase() || "CUSTOMER";
  const isAdmin = normalizedRole === "ADMIN";
  const isAgent = normalizedRole === "AGENT";
  const isStaff = isAdmin || isAgent;

  const [actionModal, setActionModal] = useState<"forward" | "escalate" | null>(
    null
  );
  const [selectedTeams, setSelectedTeams] = useState<SelectedTeamAssignment[]>(
    []
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const {
    data: ticket,
    isLoading: isTicketLoading,
    isError: isTicketError,
  } = useTicketDetailQuery(id || "");

  const { data: categoriesResponse } = useCategoriesQuery({
    page: 1,
    limit: 100,
  });
  const { data: usersResponse } = useUsersQuery(
    isStaff ? { page: 1, limit: 100 } : { page: 1, limit: 1 }
  );

  const assignmentId = ticket?.current_assignment_id ?? undefined;
  const { data: assignment, isLoading: isAssignmentLoading } =
    useAssignmentDetailQuery(assignmentId);
  const { data: eligibility, isLoading: isEligibilityLoading } =
    useClaimEligibilityQuery(isStaff ? assignmentId : undefined);

  const users = isStaff ? (usersResponse?.items ?? []) : [];
  const assignedAgentId =
    assignment?.responsible_agent_id || assignment?.primary_agent_id || "";
  const isAssigneeCached = users.some((u) => u.id === assignedAgentId);

  const { data: fetchedAssignee } = useUserDetailQuery(
    isAdmin && assignedAgentId && !isAssigneeCached ? assignedAgentId : ""
  );

  const relevantTeamIds = isStaff
    ? Array.from(
        new Set([
          ...(assignment?.responsible_team_id
            ? [assignment.responsible_team_id]
            : []),
          ...(assignment?.team_recipients
            ?.map((tr) => tr.team_id)
            .filter(Boolean) ?? []),
        ])
      )
    : [];
  const { data: teamsList = [] } = useTeamsBulkQuery(relevantTeamIds);

  const acknowledgeMutation = useAcknowledgeTicketMutation();
  const forwardMutation = useForwardTicketMutation();
  const escalateMutation = useEscalateTicketMutation();
  const completeMutation = useCompleteTicketMutation();

  const handleCopy = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  // --- Early returns strictly after all hooks ---
  if (isTicketLoading || (!!assignmentId && isAssignmentLoading)) {
    return (
      <div className="min-h-screen bg-slate-50/80 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 flex items-center justify-center text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2 text-[13px] font-mono">
          <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Loading ticket...
        </div>
      </div>
    );
  }

  if (isTicketError || !ticket) {
    return (
      <div className="min-h-screen bg-slate-50/80 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 flex flex-col items-center justify-center space-y-3 text-center">
        <AlertCircle className="w-8 h-8 text-rose-500 dark:text-rose-400" />
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Ticket Not Found
        </h2>
        <p className="text-[13px] text-slate-500 dark:text-slate-400">
          The requested ticket could not be loaded or was removed.
        </p>
        <Button
          onClick={() => navigate(-1)}
          className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium text-xs h-8 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
        >
          Go Back
        </Button>
      </div>
    );
  }

  // Plain lookups (no hooks)
  const getUser = (userId: string) => users.find((u) => u.id === userId);
  const getTeamName = (teamId: string) =>
    teamsList.find((t) => t.id === teamId)?.name ?? teamId;

  const categoryName =
    categoriesResponse?.items?.find((c) => c.id === ticket.category_id)?.name ??
    ticket.category_id;
  const createdByName =
    ticket.created_by === currentUser?.id
      ? currentUser.username
      : getUser(ticket.created_by)?.username ?? ticket.created_by;

  const assignedAgent =
    isAdmin && assignedAgentId
      ? getUser(assignedAgentId) ?? fetchedAssignee ?? null
      : null;

  const responsibleTeamName =
    isStaff && assignment?.responsible_team_id
      ? getTeamName(assignment.responsible_team_id)
      : null;

  // L3 is the highest tier — agents at L3 cannot forward or escalate
  const isAtMaxTeamLevel = teamsList.some(
    (t) =>
      relevantTeamIds.includes(t.id) &&
      String(t.level || "").trim().toUpperCase() === "L3"
  );

  const candidateAgents = isAdmin
    ? (assignment?.team_recipients ?? []).flatMap((tr) =>
        (tr.agents ?? []).map((ag) => ({
          id: ag.agent_id,
          username: getUser(ag.agent_id)?.username ?? ag.agent_id,
          teamName: getTeamName(tr.team_id),
        }))
      )
    : [];

  const activities = ticket.activities ?? [];
  const attachmentHref = ticket.attachment_url
    ? resolveAttachmentUrl(ticket.attachment_url)
    : null;
  const attachmentLabel = attachmentHref
    ? getAttachmentLabel(attachmentHref)
    : null;

  const canClaim = isStaff && (eligibility?.can_claim ?? false);
  const isResponsibleAgent =
    isStaff && assignment?.responsible_agent_id === currentUser?.id;
  const currentTeamIds = relevantTeamIds;

  const isCompleted = ["completed", "resolved", "closed"].includes(
    ticket.status?.toLowerCase() ?? ""
  );

  const isTicketAssigned = Boolean(
    assignedAgentId ||
      assignment?.responsible_team_id ||
      (assignment && assignment.status?.toUpperCase() !== "CANCELLED")
  );

  const isAckBreached = Boolean(assignment?.acknowledgment_sla_breached_at);
  const isResolutionBreached = Boolean(assignment?.resolution_sla_breached_at);

  const handleModalSubmit = (selections: SelectedTeamAssignment[]) => {
    if (!ticket.id || !actionModal) return;

    const payload = {
      teams: selections.map((t) => ({
        team_id: t.team_id,
        agent_ids: t.agent_ids,
      })),
    };

    const mutation =
      actionModal === "forward" ? forwardMutation : escalateMutation;
    mutation.mutate(
      { id: ticket.id, payload },
      {
        onSuccess: () => {
          setActionModal(null);
          setSelectedTeams([]);
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-slate-50/80 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Full-Width Responsive Top Bar */}
      <div className="w-full flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-start gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="h-8 w-8 mt-0.5 shrink-0 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-semibold tracking-tight break-words">
                {ticket.title}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full ring-1 capitalize shrink-0 ${getStatusStyle(
                  ticket.status
                )}`}
              >
                <Activity className="w-3 h-3" />
                {ticket.status?.replace(/_/g, " ")}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-medium rounded-full ring-1 capitalize shrink-0 ${getPriorityStyle(
                  ticket.priority
                )}`}
              >
                <ShieldAlert className="w-3 h-3" />
                {ticket.priority}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Tag className="w-3 h-3 text-indigo-500 shrink-0" />
                <span className="truncate">{categoryName}</span>
              </span>
              <span className="hidden sm:inline">•</span>
              <button
                type="button"
                onClick={() => handleCopy("ticketId", ticket.id)}
                className="inline-flex items-center gap-1 font-mono text-[11px] hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer transition-colors max-w-full"
                title="Copy Ticket ID"
              >
                <span className="truncate">#{ticket.id}</span>
                {copiedKey === "ticketId" ? (
                  <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                ) : (
                  <Copy className="w-3 h-3 opacity-60 shrink-0" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-start">
        {/* Left 2/3: Status Callout, Description & Timeline */}
        <div className="lg:col-span-2 min-w-0 space-y-5 sm:space-y-6">
          {/* Completed Banner */}
          {isCompleted && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 sm:px-5 py-3.5 flex items-center gap-2.5 text-xs text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>
                This ticket is <strong>completed</strong> and closed for further
                actions.
              </span>
            </div>
          )}

          {/* Description & Attachment Card */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                  Issue Description
                </h2>
              </div>
              {ticket.created_at && (
                <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                  Opened {new Date(ticket.created_at).toLocaleDateString()}
                </span>
              )}
            </div>

            <div className="p-4 sm:p-6 space-y-5">
              <p className="text-[13px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words leading-relaxed">
                {ticket.description ||
                  "No description provided for this ticket."}
              </p>

              {attachmentHref && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Attachment
                  </span>
                  <div>
                    <a
                      href={attachmentHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-2.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors"
                    >
                      <Paperclip className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span className="truncate">{attachmentLabel}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Activity Timeline Card */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-indigo-500 shrink-0" />
                <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                  Activity Timeline
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
                {activities.length}{" "}
                {activities.length === 1 ? "event" : "events"}
              </span>
            </div>

            <div className="p-4 sm:p-6">
              {activities.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  No recorded activities for this ticket yet.
                </p>
              ) : (
                <div className="relative pl-5 sm:pl-6 space-y-5 before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
                  {activities.map((activity, index) => {
                    const actorName =
                      isStaff && activity.actor_id
                        ? getUser(activity.actor_id)?.username ??
                          activity.actor_id
                        : null;

                    return (
                      <div
                        key={activity.id || index}
                        className="relative flex flex-col gap-1"
                      >
                        <span className="absolute -left-5 sm:-left-6 top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white dark:ring-slate-900 bg-indigo-500" />

                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono">
                            {activity.activity_type || "ACTIVITY"}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                            {activity.created_at
                              ? new Date(activity.created_at).toLocaleString()
                              : "N/A"}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-400 break-words leading-relaxed">
                          {activity.description || "Status update recorded"}
                          {actorName && (
                            <span className="font-medium text-slate-800 dark:text-slate-200 ml-1">
                              ({actorName})
                            </span>
                          )}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right 1/3: Role-Tailored Sticky Sidebar */}
        <aside className="min-w-0 space-y-5 sm:space-y-6 lg:sticky lg:top-6">
          {isAdmin ? (
            /* ADMIN VIEW */
            <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
              <div className="px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-indigo-500 shrink-0" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Assignment
                  </h3>
                </div>
                {assignment?.status && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-500/20">
                    {assignment.status}
                  </span>
                )}
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {!assignment ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Not yet assigned to an agent or team.
                  </p>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Assigned Agent
                      </span>
                      {assignedAgentId ? (
                        <div className="flex items-center gap-2.5 pt-0.5">
                          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {(assignedAgent?.username || assignedAgentId)
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {assignedAgent?.username ?? assignedAgentId}
                              </p>
                              {assignedAgent?.level && (
                                <span className="px-1.5 py-0.5 text-[10px] font-mono font-medium rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                                  {assignedAgent.level}
                                </span>
                              )}
                            </div>
                            {assignedAgent?.email && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {assignedAgent.email}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                            Unassigned — awaiting claim
                          </p>
                          {candidateAgents.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {candidateAgents.map((cand) => (
                                <span
                                  key={`${cand.teamName}-${cand.id}`}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                                >
                                  {cand.username}
                                  <span className="text-slate-400">
                                    ({cand.teamName})
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Team
                      </span>
                      <div className="flex items-center gap-2 text-[13px] font-medium text-slate-800 dark:text-slate-200">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">
                          {responsibleTeamName ||
                            (relevantTeamIds.length > 0
                              ? relevantTeamIds.map(getTeamName).join(", ")
                              : "No team assigned")}
                        </span>
                      </div>
                    </div>

                    {assignment.assignment_type && (
                      <div className="space-y-1">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Dispatched by
                        </span>
                        <p className="text-xs font-mono text-slate-700 dark:text-slate-300">
                          {assignment.assignment_type}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>
          ) : isAgent ? (
            /* AGENT WORKSPACE CARD */
            <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Workspace
                  </h3>
                </div>
                {isResponsibleAgent && !isCompleted ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                    Your Ticket
                  </span>
                ) : !isCompleted && !isEligibilityLoading && canClaim ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Claimable
                  </span>
                ) : assignment?.status ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {assignment.status}
                  </span>
                ) : null}
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {/* SLA Breach Badges (breached_at only) */}
                {(isAckBreached || isResolutionBreached) && (
                  <div className="space-y-2">
                    {isAckBreached && (
                      <div className="rounded-lg px-3.5 py-2.5 border flex items-center justify-between gap-2 bg-rose-500/10 border-rose-500/20 text-rose-700 dark:text-rose-300">
                        <div className="flex items-center gap-2 text-xs font-medium">
                          <Timer className="w-3.5 h-3.5 shrink-0" />
                          <span>Acknowledgment SLA</span>
                        </div>
                        <span className="text-[11px] font-mono font-semibold">
                          Breached
                        </span>
                      </div>
                    )}

                    {isResolutionBreached && (
                      <div className="rounded-lg px-3.5 py-2.5 border flex items-center justify-between gap-2 bg-rose-500/10 border-rose-500/20 text-rose-700 dark:text-rose-300">
                        <div className="flex items-center gap-2 text-xs font-medium">
                          <Timer className="w-3.5 h-3.5 shrink-0" />
                          <span>Resolution SLA</span>
                        </div>
                        <span className="text-[11px] font-mono font-semibold">
                          Breached
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Primary & Secondary Actions */}
                {!isCompleted && !isEligibilityLoading && canClaim && (
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      This ticket is open in your queue. Claim it to take
                      ownership and start resolution.
                    </p>
                    <Button
                      onClick={() =>
                        acknowledgeMutation.mutate(ticket.id, {
                          onSuccess: () => navigate(-1),
                        })
                      }
                      disabled={acknowledgeMutation.isPending}
                      className="w-full gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs h-9 rounded-lg shadow-xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {acknowledgeMutation.isPending
                        ? "Claiming Ticket..."
                        : "Claim & Acknowledge"}
                    </Button>
                  </div>
                )}

                {!isCompleted && !canClaim && isResponsibleAgent && (
                  <div className="space-y-2.5">
                    <Button
                      onClick={() =>
                        completeMutation.mutate(ticket.id, {
                          onSuccess: () => navigate(-1),
                        })
                      }
                      disabled={completeMutation.isPending}
                      className="w-full gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs h-9 rounded-lg shadow-xs cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      {completeMutation.isPending
                        ? "Completing..."
                        : "Mark as Completed"}
                    </Button>

                    {/* Forward & Escalate hidden at L3 */}
                    {!isAtMaxTeamLevel && (
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setSelectedTeams([]);
                            setActionModal("forward");
                          }}
                          className="gap-1.5 text-xs h-8 rounded-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5 text-indigo-500" />
                          Forward
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setSelectedTeams([]);
                            setActionModal("escalate");
                          }}
                          className="gap-1.5 text-xs h-8 rounded-lg border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 cursor-pointer"
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                          Escalate
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {!isCompleted && !canClaim && !isResponsibleAgent && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {assignedAgentId
                      ? "Currently handled by another assigned agent."
                      : "Awaiting assignment to an eligible agent."}
                  </p>
                )}

                {/* Team & Routing Context */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Team
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200 truncate">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {responsibleTeamName ||
                          (relevantTeamIds.length > 0
                            ? relevantTeamIds.map(getTeamName).join(", ")
                            : "Unassigned")}
                      </span>
                    </span>
                  </div>

                  {assignment?.assignment_type && (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        Dispatched by
                      </span>
                      <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                        {assignment.assignment_type}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </section>
          ) : (
            /* CUSTOMER VIEW */
            <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
              <div className="px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Headphones className="w-4 h-4 text-indigo-500 shrink-0" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Support Status
                  </h3>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium ring-1 ${
                    isCompleted
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20"
                      : isTicketAssigned
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-indigo-500/20"
                      : "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20"
                  }`}
                >
                  {isCompleted
                    ? "Resolved"
                    : isTicketAssigned
                    ? "Assigned"
                    : "Pending"}
                </span>
              </div>

              <div className="p-4 sm:p-5">
                {isCompleted ? (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Your ticket has been resolved by our support team.
                  </p>
                ) : isTicketAssigned ? (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Your ticket has been{" "}
                    <strong className="font-semibold text-slate-900 dark:text-slate-100">
                      assigned
                    </strong>{" "}
                    to a support specialist and is being handled.
                  </p>
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Your ticket is in our queue and will be assigned to a support
                    specialist shortly.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* Ticket Details & Timestamps Card */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
            <div className="px-4 sm:px-5 py-3.5 sm:py-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Ticket Details
              </h3>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <div className="flex items-start gap-2.5">
                <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Reported By
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                    {createdByName}
                  </p>
                </div>
              </div>

              {isStaff && ticket.current_assignment_id && (
                <div className="space-y-1.5">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Assignment ID
                  </span>
                  <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded-lg px-3 py-1.5">
                    <code className="text-[11px] font-mono text-slate-800 dark:text-slate-200 truncate">
                      {ticket.current_assignment_id}
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          "assignmentId",
                          ticket.current_assignment_id!
                        )
                      }
                      title="Copy Assignment ID"
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0 cursor-pointer"
                    >
                      {copiedKey === "assignmentId" ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5 text-xs">
                {ticket.created_at && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      Ticket Created
                    </span>
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 text-right">
                      {new Date(ticket.created_at).toLocaleString()}
                    </span>
                  </div>
                )}
                {isStaff && assignment?.assigned_at && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      Assigned to Team
                    </span>
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 text-right">
                      {new Date(assignment.assigned_at).toLocaleString()}
                    </span>
                  </div>
                )}
                {isStaff && assignment?.acknowledged_at && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      Acknowledged On
                    </span>
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 text-right">
                      {new Date(assignment.acknowledged_at).toLocaleString()}
                    </span>
                  </div>
                )}
                {isStaff && assignment?.acknowledgment_sla_breached_at && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-rose-500 dark:text-rose-400 shrink-0">
                      Response Missed
                    </span>
                    <span className="font-mono text-[11px] text-rose-600 dark:text-rose-400 font-medium text-right">
                      {new Date(
                        assignment.acknowledgment_sla_breached_at
                      ).toLocaleString()}
                    </span>
                  </div>
                )}
                {isStaff && assignment?.resolution_sla_breached_at && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-rose-500 dark:text-rose-400 shrink-0">
                      Resolution Missed
                    </span>
                    <span className="font-mono text-[11px] text-rose-600 dark:text-rose-400 font-medium text-right">
                      {new Date(
                        assignment.resolution_sla_breached_at
                      ).toLocaleString()}
                    </span>
                  </div>
                )}
                {ticket.resolved_at && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">
                      Resolved On
                    </span>
                    <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 text-right">
                      {new Date(ticket.resolved_at).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>
        </aside>
      </div>

      {/* Reassignment Modal */}
      {!isAtMaxTeamLevel && (
        <ReassignmentModal
          isOpen={actionModal !== null}
          action={actionModal || "forward"}
          categoryId={ticket.category_id}
          currentTeamIds={currentTeamIds}
          initialSelections={selectedTeams}
          onClose={() => setActionModal(null)}
          onSubmit={handleModalSubmit}
          title={
            actionModal === "forward"
              ? "Forward: Select Teams & Staff"
              : "Escalate: Select Teams & Staff"
          }
          isLoading={forwardMutation.isPending || escalateMutation.isPending}
        />
      )}
    </div>
  );
}
