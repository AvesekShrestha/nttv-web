"use client";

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
  const [selectedTeams, setSelectedTeams] = useState<SelectedTeamAssignment[]>(
    [],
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
          setSelectedTeams([]);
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
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            You are eligible to claim this ticket. Acknowledge it to take
            ownership.
          </p>
          <Button
            onClick={() =>
              acknowledgeMutation.mutate(ticketId, {
                onSuccess: handleAfterSuccess,
              })
            }
            disabled={acknowledgeMutation.isPending}
            className="w-full gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs h-9 rounded-lg shadow-xs cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {acknowledgeMutation.isPending
              ? "Acknowledging..."
              : "Claim & Acknowledge"}
          </Button>
        </div>
      ) : isAcknowledged ? (
        <div className="space-y-2.5">
          <Button
            onClick={() =>
              completeMutation.mutate(ticketId, {
                onSuccess: handleAfterSuccess,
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
      ) : null}

      <ReassignmentModal
        isOpen={Boolean(actionModal)}
        onClose={() => {
          if (!isActionPending) {
            setActionModal(null);
            setSelectedTeams([]);
          }
        }}
        onSubmit={handleModalSubmit}
        title={actionModal === "escalate" ? "Escalate Ticket" : "Forward Ticket"}
        action={actionModal ?? "forward"}
        categoryId={categoryId}
        currentTeamIds={currentTeamIds}
        initialSelections={selectedTeams}
        isLoading={isActionPending}
      />
    </>
  );
}

