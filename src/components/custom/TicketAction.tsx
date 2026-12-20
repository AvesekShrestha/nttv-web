import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  CheckCheck,
  Share2,
  TrendingUp,
} from "lucide-react";

import {
  useAcknowledgeTicketMutation,
  useForwardTicketMutation,
  useEscalateTicketMutation,
  useCompleteTicketMutation,
} from "@/api/ticket.api";
import { Button } from "@/components/ui/button";
import { ReassignmentModal } from "@/components/custom/ReassignmentModal";
import type { SelectedTeamAssignment } from "@/components/custom/ReassignmentModal";

const EMPTY_SELECTIONS: SelectedTeamAssignment[] = [];

interface TicketActionsProps {
  ticketId: string;
  categoryId: string;
  currentTeamIds?: string[];
  canClaim: boolean;
  isAcknowledged: boolean;
  isCompleted: boolean;
  isAtMaxTeamLevel?: boolean;
  onSuccessNavigateBack?: boolean;
}

export function TicketActions({
  ticketId,
  categoryId,
  currentTeamIds = [],
  canClaim,
  isAcknowledged,
  isCompleted,
  isAtMaxTeamLevel = false,
  onSuccessNavigateBack = true,
}: TicketActionsProps) {
  const navigate = useNavigate();

  const [actionModal, setActionModal] = useState<"forward" | "escalate" | null>(
    null,
  );

  const acknowledgeMutation = useAcknowledgeTicketMutation();
  const forwardMutation = useForwardTicketMutation();
  const escalateMutation = useEscalateTicketMutation();
  const completeMutation = useCompleteTicketMutation();

  const isActionPending =
    forwardMutation.isPending || escalateMutation.isPending;

  const handleAfterSuccess = () => {
    if (onSuccessNavigateBack) {
      navigate(-1);
    }
  };

  const handleModalSubmit = (selections: SelectedTeamAssignment[]) => {
    if (!ticketId || !actionModal) return;

    const payload = {
      teams: selections.map((t) => ({
        team_id: t.team_id,
        agent_ids: t.agent_ids,
      })),
    };

    const mutation =
      actionModal === "forward" ? forwardMutation : escalateMutation;

    mutation.mutate(
      { id: ticketId, payload },
      {
        onSuccess: () => {
          setActionModal(null);
          handleAfterSuccess();
        },
      },
    );
  };

  if (isCompleted) {
    return null;
  }

  return (
    <>
      {canClaim ? (
        <div className="space-y-2.5">
          <p className="text-xs leading-relaxed text-muted-foreground">
            You are eligible to claim this ticket. Acknowledge it to take
            ownership.
          </p>
          <Button
            type="button"
            onClick={() =>
              acknowledgeMutation.mutate(ticketId, {
                onSuccess: handleAfterSuccess,
              })
            }
            disabled={acknowledgeMutation.isPending}
            className="h-9 w-full gap-1.5 rounded-lg bg-success text-xs font-medium text-primary-foreground shadow-xs hover:bg-success/90 dark:text-background"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {acknowledgeMutation.isPending
              ? "Acknowledging..."
              : "Acknowledge Ticket"}
          </Button>
        </div>
      ) : isAcknowledged ? (
        <div className="space-y-2.5">
          <Button
            type="button"
            onClick={() =>
              completeMutation.mutate(ticketId, {
                onSuccess: handleAfterSuccess,
              })
            }
            disabled={completeMutation.isPending}
            className="h-9 w-full gap-1.5 rounded-lg bg-success text-xs font-medium text-primary-foreground shadow-xs hover:bg-success/90 dark:text-background"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            {completeMutation.isPending
              ? "Completing..."
              : "Mark as Completed"}
          </Button>

          <div
            className={`grid gap-2 pt-0.5 ${
              isAtMaxTeamLevel ? "grid-cols-1" : "grid-cols-2"
            }`}
          >
            <Button
              type="button"
              variant="outline"
              disabled={completeMutation.isPending}
              onClick={() => setActionModal("forward")}
              className="h-8 gap-1.5 rounded-lg border-border bg-card text-xs text-foreground hover:bg-muted"
            >
              <Share2 className="h-3.5 w-3.5 text-primary" />
              Forward
            </Button>

            {!isAtMaxTeamLevel && (
              <Button
                type="button"
                variant="outline"
                disabled={completeMutation.isPending}
                onClick={() => setActionModal("escalate")}
                className="h-8 gap-1.5 rounded-lg border-border bg-card text-xs text-foreground hover:border-warning/40 hover:bg-warning/10 hover:text-foreground dark:hover:bg-warning/15"
              >
                <TrendingUp className="h-3.5 w-3.5 text-warning" />
                Escalate
              </Button>
            )}
          </div>
        </div>
      ) : null}

      <ReassignmentModal
        isOpen={Boolean(actionModal)}
        onClose={() => {
          if (!isActionPending) {
            setActionModal(null);
          }
        }}
        onSubmit={handleModalSubmit}
        title={actionModal === "escalate" ? "Escalate Ticket" : "Forward Ticket"}
        action={actionModal ?? "forward"}
        categoryId={categoryId}
        currentTeamIds={currentTeamIds}
        initialSelections={EMPTY_SELECTIONS}
        isLoading={isActionPending}
      />
    </>
  );
}
