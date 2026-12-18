import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  ShieldAlert,
  Tag,
} from "lucide-react";
import { toast } from "sonner";

import { useTicketDetailQuery } from "@/api/ticket.api";
import { useCategoryDetailQuery } from "@/api/category.api";
import {
  useAssignmentDetailQuery,
  useClaimEligibilityQuery,
} from "@/api/assignment.api";
import { useTeamDetailQuery } from "@/api/team.api";
import { useAuthStore } from "@/store/auth.store";

import { TicketActivityTimeline } from "@/components/custom/TicketActivity";
import { TicketDescription } from "@/components/custom/TicketDescription";
import { TicketAssignment } from "@/components/custom/TicketAssignment";
import { TicketActions } from "@/components/custom/TicketAction";
import { TicketComments } from "@/components/custom/TicketComment";
import { TicketLocationMap } from "@/components/custom/TicketLocation";

import { Button } from "@/components/ui/button";
import { getPriorityStyle, getStatusStyle } from "@/lib/ticket.style";
import type { TicketStatus } from "@/types/ticket.type";

const TERMINAL_STATUSES: TicketStatus[] = [
  "RESOLVED",
  "COMPLETED",
  "CLOSED",
];

const TicketDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const currentUser = useAuthStore((state) => state.user);

  const [copiedId, setCopiedId] = useState(false);

  const isAgent = currentUser?.role?.toUpperCase() === "AGENT";

  const {
    data: ticket,
    isLoading,
    isError,
  } = useTicketDetailQuery(id ?? "");

  const { data: category, isLoading: isCategoryLoading } =
    useCategoryDetailQuery(ticket?.category_id ?? "");

  const assignmentId = ticket?.current_assignment_id ?? undefined;

  const {
    data: assignment,
    isLoading: isAssignmentLoading,
    isError: isAssignmentError,
  } = useAssignmentDetailQuery(assignmentId);

  const { data: eligibility, isLoading: isEligibilityLoading } =
    useClaimEligibilityQuery(isAgent ? assignmentId : undefined);

  const responsibleTeamId = assignment?.responsible_team_id ?? "";

  const { data: responsibleTeam } = useTeamDetailQuery(responsibleTeamId);

  const handleCopyTicketId = async (ticketId: string) => {
    await navigator.clipboard.writeText(ticketId);

    setCopiedId(true);
    toast.success("Ticket ID copied");

    setTimeout(() => setCopiedId(false), 1500);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50/80 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 flex items-center justify-center text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2 text-[13px] font-mono">
          <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Loading ticket...
        </div>
      </div>
    );
  }

  if (!ticket || isError) {
    return (
      <div className="min-h-screen bg-slate-50/80 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 flex flex-col items-center justify-center space-y-3 text-center">
        <AlertCircle className="w-8 h-8 text-rose-500 dark:text-rose-400" />

        <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
          Unable to load ticket details.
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

  const categoryLabel = category?.name
    ? category.name
    : isCategoryLoading
      ? "Loading category..."
      : ticket.category_id;

  const normalizedStatus = String(ticket.status ?? "")
    .trim()
    .toUpperCase() as TicketStatus;

  const isCompleted = TERMINAL_STATUSES.includes(normalizedStatus);

  const canClaim = Boolean(eligibility?.can_claim);
  const isAcknowledged = Boolean(assignment?.acknowledged_at);

  const isResponsibleAgent = Boolean(
    currentUser?.id &&
    assignment?.responsible_agent_id &&
    currentUser.id === assignment.responsible_agent_id,
  );

  const canComment =
    !isCompleted && isAcknowledged && isResponsibleAgent;

  const isAtMaxTeamLevel =
    String(responsibleTeam?.level || "").trim().toUpperCase() === "L3";

  const currentTeamIds = responsibleTeamId ? [responsibleTeamId] : [];

  const showAgentActionCard =
    isAgent &&
    !isCompleted &&
    !isEligibilityLoading &&
    (canClaim || isAcknowledged);

  // Validate ticket location.
  const hasValidLocation =
    ticket.location != null &&
    Number.isFinite(ticket.location.latitude) &&
    Number.isFinite(ticket.location.longitude) &&
    ticket.location.latitude >= -90 &&
    ticket.location.latitude <= 90 &&
    ticket.location.longitude >= -180 &&
    ticket.location.longitude <= 180;

  return (
    <div className="min-h-screen bg-slate-50/80 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header */}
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
              <h1 className="text-base sm:text-lg font-semibold tracking-tight wrap-break-word">
                {ticket.title}
              </h1>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full ring-1 capitalize shrink-0 ${getStatusStyle(
                  ticket.status,
                )}`}
              >
                <Activity className="w-3 h-3" />
                {ticket.status?.replace(/_/g, " ")}
              </span>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-medium rounded-full ring-1 capitalize shrink-0 ${getPriorityStyle(
                  ticket.priority,
                )}`}
              >
                <ShieldAlert className="w-3 h-3" />
                {ticket.priority}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              {ticket.category_id && (
                <>
                  <span className="inline-flex items-center gap-1">
                    <Tag className="w-3 h-3 text-indigo-500 shrink-0" />
                    <span className="truncate">{categoryLabel}</span>
                  </span>

                  <span className="hidden sm:inline">•</span>
                </>
              )}

              <button
                type="button"
                onClick={() => handleCopyTicketId(ticket.id)}
                className="inline-flex items-center gap-1 font-mono text-[11px] hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer transition-colors max-w-full"
                title="Copy Ticket ID"
              >
                <span className="truncate">#{ticket.id}</span>

                {copiedId ? (
                  <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                ) : (
                  <Copy className="w-3 h-3 opacity-60 shrink-0" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-start">
        {/* Left Content */}
        <div className="lg:col-span-2 min-w-0 space-y-5 sm:space-y-6">
          <TicketDescription ticket={ticket} />

          {/* Ticket Location */}
          {hasValidLocation && (
            <TicketLocationMap
              latitude={ticket.location.latitude}
              longitude={ticket.location.longitude}
            />
          )}

          <TicketComments
            ticketId={ticket.id}
            responsibleUserId={assignment?.responsible_agent_id}
            canComment={canComment}
          />

          <TicketActivityTimeline activities={ticket.activities ?? []} />
        </div>

        {/* Right Sidebar */}
        <aside className="min-w-0 space-y-5 sm:space-y-6 lg:sticky lg:top-6">
          <TicketAssignment
            assignment={assignment}
            assignmentId={ticket.current_assignment_id}
            isLoading={isAssignmentLoading}
            isError={isAssignmentError}
          />

          {showAgentActionCard && (
            <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs p-4 sm:p-5">
              <TicketActions
                ticketId={ticket.id}
                categoryId={ticket.category_id}
                currentTeamIds={currentTeamIds}
                canClaim={canClaim}
                isAcknowledged={isAcknowledged}
                isCompleted={isCompleted}
                isAtMaxTeamLevel={isAtMaxTeamLevel}
              />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};

export default TicketDetail;

