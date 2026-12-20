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
import type { BreadcrumbItem } from "@/components/custom/Breadcrumbs";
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

const formatStatusLabel = (status?: string) => {
  if (!status) return "";
  const normalized = status.trim().toLowerCase();
  if (normalized === "inprocess") return "In Process";
  return normalized.replace(/_/g, " ");
};

const TicketDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const currentUser = useAuthStore((state) => state.user);

  const [copiedId, setCopiedId] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCopiedId(false);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
  }, [id]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const normalizedRole = currentUser?.role?.toUpperCase() ?? "";
  const isAgent = normalizedRole === "AGENT";
  const isAdmin = normalizedRole === "ADMIN";
  const ticketsLabel = isAdmin ? "Tickets" : "My Tickets";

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

  const ticketBreadcrumbs: BreadcrumbItem[] = [
    { label: "Dashboard", to: "/dashboard" },
    { label: ticketsLabel, to: "/dashboard/tickets" },
    {
      label: ticket
        ? `#${ticket.id}`
        : isLoading && id
          ? `#${id}`
          : "Not Found",
    },
  ];

  const handleCopyTicketId = async (ticketId: string) => {
    const ok = await copyTextToClipboard(ticketId);
    if (!ok) return;

    setCopiedId(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(false), 1500);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
        <PageHeader
          title="Ticket Details"
          breadcrumbs={ticketBreadcrumbs}
          showBack
          backTo="/dashboard/tickets"
          isLoading
        />
        <div
          role="status"
          className="flex flex-1 items-center justify-center p-4 text-muted-foreground sm:p-6 lg:p-8"
        >
          <div className="flex items-center gap-2 font-mono text-[13px]">
            <div
              aria-hidden="true"
              className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent"
            />
            Loading ticket...
          </div>
        </div>
      </div>
    );
  }

  if (!ticket || isError) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
        <PageHeader
          title="Ticket Not Found"
          breadcrumbs={ticketBreadcrumbs}
          showBack
          backTo="/dashboard/tickets"
        />
        <div className="flex flex-1 flex-col items-center justify-center space-y-3 p-4 text-center sm:p-6 lg:p-8">
          <AlertCircle className="h-8 w-8 text-destructive" />

          <p className="text-sm font-medium text-destructive">
            Unable to load ticket details.
          </p>

          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate("/dashboard/tickets")}
            className="h-8 rounded-lg border border-border px-3.5 text-xs font-medium transition-colors"
          >
            Back to {ticketsLabel}
          </Button>
        </div>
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
    (canClaim || (isAcknowledged && isResponsibleAgent));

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
    <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
      <PageHeader
        title={ticket.title}
        breadcrumbs={ticketBreadcrumbs}
        showBack
        backTo="/dashboard/tickets"
      />

      {/* Main Content */}
      <div className="w-full min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-5 sm:gap-6 lg:grid-cols-3 lg:grid-rows-[auto_auto_auto_1fr]">
          <div className="order-1 min-w-0 lg:order-none lg:col-span-2 lg:col-start-1">
            <TicketDescription ticket={ticket} />
          </div>

          {/* Ticket Location */}
          {validLocation && (
            <div className="order-3 min-w-0 lg:order-none lg:col-span-2 lg:col-start-1">
              <TicketLocationMap
                latitude={validLocation.latitude}
                longitude={validLocation.longitude}
              />
            </div>
          )}

          <div className="order-5 min-w-0 lg:order-none lg:col-span-2 lg:col-start-1">
            <TicketComments
              ticketId={ticket.id}
              responsibleUserId={assignment?.responsible_agent_id}
              canComment={canComment}
            />
          </div>

          <div className="order-4 min-w-0 lg:order-none lg:col-span-2 lg:col-start-1">
            <TicketActivityTimeline activities={ticket.activities ?? []} />
          </div>

          {/* Right Sidebar (sticky on desktop) */}
          <aside className="order-2 flex min-w-0 flex-col gap-5 sm:gap-6 lg:order-none lg:sticky lg:top-24 lg:col-start-3 lg:row-span-4 lg:row-start-1">
            {/* Ticket Details / Properties */}
            <section className="order-1 divide-y divide-border rounded-xl border border-border bg-card text-card-foreground shadow-xs lg:order-1">
              <div className="px-4 py-3.5 sm:px-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Ticket Details
                </h2>
              </div>

              <div className="space-y-3.5 p-4 sm:p-5">
                <div className="space-y-1.5">
                  <span className="block text-xs text-muted-foreground">
                    Ticket ID
                  </span>
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 px-3 py-1.5">
                    <code
                      title={ticket.id}
                      className="min-w-0 truncate font-mono text-xs text-foreground"
                    >
                      #{ticket.id}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopyTicketId(ticket.id)}
                      aria-label={copiedId ? "Ticket ID copied" : "Copy ticket ID"}
                      title="Copy Ticket ID"
                      className="shrink-0 rounded-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {copiedId ? (
                        <Check className="h-3.5 w-3.5 text-success" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <dl className="divide-y divide-border/70 border-t border-border/70">
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="shrink-0 text-xs text-muted-foreground">
                      Status
                    </dt>
                    <dd className="min-w-0">
                      <span
                        className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ring-1 ${getStatusStyle(
                          ticket.status,
                        )}`}
                      >
                        <Activity className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {formatStatusLabel(ticket.status) || "N/A"}
                        </span>
                      </span>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="shrink-0 text-xs text-muted-foreground">
                      Priority
                    </dt>
                    <dd className="min-w-0">
                      <span
                        className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ring-1 ${getPriorityStyle(
                          ticket.priority,
                        )}`}
                      >
                        <ShieldAlert className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {ticket.priority
                            ? ticket.priority.toLowerCase()
                            : "N/A"}
                        </span>
                      </span>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2.5">
                    <dt className="shrink-0 text-xs text-muted-foreground">
                      Category
                    </dt>
                    <dd className="flex min-w-0 items-center justify-end gap-1.5 text-xs font-medium text-foreground">
                      <Tag className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span
                        className="truncate"
                        title={
                          ticket.category_id ? categoryLabel : "Uncategorized"
                        }
                      >
                        {ticket.category_id ? categoryLabel : "Uncategorized"}
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            <div className="order-3 min-w-0 lg:order-2">
              <TicketAssignment
                assignment={assignment}
                assignmentId={ticket.current_assignment_id}
                isLoading={isAssignmentLoading}
                isError={isAssignmentError}
              />
            </div>

            {showAgentActionCard && (
              <section className="order-2 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-5 lg:order-3">
                <TicketActions
                  ticketId={ticket.id}
                  categoryId={ticket.category_id}
                  currentTeamIds={currentTeamIds}
                  canClaim={canClaim}
                  isAcknowledged={isAcknowledged}
                  isCompleted={isCompleted}
                  isAtMaxTeamLevel={isAtMaxTeamLevel}
                  onSuccessNavigateBack={false}
                />
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};

export default TicketDetail;
