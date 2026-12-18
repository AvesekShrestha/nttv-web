import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  Check,
  Copy,
  ShieldAlert,
  Tag,
} from "lucide-react";

import { useTicketDetailQuery } from "@/api/ticket.api";
import { useCategoryDetailQuery } from "@/api/category.api";
import {
  useAssignmentDetailQuery,
  useClaimEligibilityQuery,
} from "@/api/assignment.api";
import { useTeamDetailQuery } from "@/api/team.api";
import { useAuthStore } from "@/store/auth.store";

import { PageHeader } from "@/components/custom/PageHeader";
import { TicketActivityTimeline } from "@/components/custom/TicketActivity";
import { TicketDescription } from "@/components/custom/TicketDescription";
import { TicketAssignment } from "@/components/custom/TicketAssignment";
import { TicketActions } from "@/components/custom/TicketAction";
import { TicketComments } from "@/components/custom/TicketComment";
import { TicketLocationMap } from "@/components/custom/TicketLocation";

import { Button } from "@/components/ui/button";
import { getPriorityStyle, getStatusStyle } from "@/lib/ticket.style";
import { copyTextToClipboard } from "@/lib/utils";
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
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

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
    const ok = await copyTextToClipboard(ticketId);
    if (!ok) return;

    setCopiedId(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(false), 1500);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 flex items-center justify-center text-muted-foreground transition-colors">
        <div className="flex items-center gap-2 text-[13px] font-mono">
          <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          Loading ticket...
        </div>
      </div>
    );
  }

  if (!ticket || isError) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 flex flex-col items-center justify-center space-y-3 text-center transition-colors">
        <AlertCircle className="w-8 h-8 text-destructive" />

        <p className="text-sm font-medium text-destructive">
          Unable to load ticket details.
        </p>

        <Button
          type="button"
          variant="secondary"
          onClick={() => navigate(-1)}
          className="font-medium text-xs h-8 px-3.5 rounded-lg border border-border transition-colors"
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

  const canComment = !isCompleted && isAcknowledged && isResponsibleAgent;

  const isAtMaxTeamLevel =
    String(responsibleTeam?.level || "").trim().toUpperCase() === "L3";

  const currentTeamIds = responsibleTeamId ? [responsibleTeamId] : [];

  const showAgentActionCard =
    isAgent &&
    !isCompleted &&
    !isEligibilityLoading &&
    (canClaim || isAcknowledged);

  // Validate ticket location.
  const validLocation =
    ticket.location != null &&
    Number.isFinite(ticket.location.latitude) &&
    Number.isFinite(ticket.location.longitude) &&
    ticket.location.latitude >= -90 &&
    ticket.location.latitude <= 90 &&
    ticket.location.longitude >= -180 &&
    ticket.location.longitude <= 180
      ? ticket.location
      : null;

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 text-foreground transition-colors">
      <PageHeader
        title={ticket.title}
        showBack
        badge={
          <>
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
          </>
        }
        subtitle={
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {ticket.category_id && (
              <>
                <span className="inline-flex min-w-0 items-center gap-1">
                  <Tag className="w-3 h-3 text-primary shrink-0" />
                  <span className="truncate">{categoryLabel}</span>
                </span>

                <span className="hidden sm:inline" aria-hidden="true">
                  •
                </span>
              </>
            )}

            <button
              type="button"
              onClick={() => handleCopyTicketId(ticket.id)}
              className="inline-flex items-center gap-1 font-mono text-[11px] hover:text-foreground transition-colors max-w-full"
              title="Copy Ticket ID"
            >
              <span className="truncate">#{ticket.id}</span>

              {copiedId ? (
                <Check className="w-3 h-3 text-success shrink-0" />
              ) : (
                <Copy className="w-3 h-3 opacity-60 shrink-0" />
              )}
            </button>
          </div>
        }
      />

      {/* Main Content */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-[auto_auto_auto_1fr] gap-5 sm:gap-6 items-start">
        <div className="order-1 lg:order-none lg:col-span-2 lg:col-start-1 min-w-0">
          <TicketDescription ticket={ticket} />
        </div>

        {/* Ticket Location */}
        {validLocation && (
          <div className="order-3 lg:order-none lg:col-span-2 lg:col-start-1 min-w-0">
            <TicketLocationMap
              latitude={validLocation.latitude}
              longitude={validLocation.longitude}
            />
          </div>
        )}

        <div className="order-5 lg:order-none lg:col-span-2 lg:col-start-1 min-w-0">
          <TicketComments
            ticketId={ticket.id}
            responsibleUserId={assignment?.responsible_agent_id}
            canComment={canComment}
          />
        </div>

        <div className="order-4 lg:order-none lg:col-span-2 lg:col-start-1 min-w-0">
          <TicketActivityTimeline activities={ticket.activities ?? []} />
        </div>

        {/* Right Sidebar (below Description on mobile, sticky right column on desktop) */}
        <aside className="order-2 lg:order-none lg:col-start-3 lg:row-start-1 lg:row-span-4 min-w-0 flex flex-col gap-5 sm:gap-6 lg:sticky lg:top-6">
          <div className="order-2 lg:order-1 min-w-0">
            <TicketAssignment
              assignment={assignment}
              assignmentId={ticket.current_assignment_id}
              isLoading={isAssignmentLoading}
              isError={isAssignmentError}
            />
          </div>

          {showAgentActionCard && (
            <section className="order-1 lg:order-2 bg-card text-card-foreground border border-border rounded-xl shadow-xs p-4 sm:p-5">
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
