import { useEffect, useState } from "react";
import {
  UserCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { useTeamDetailQuery } from "@/api/team.api";
import { useUserDetailQuery } from "@/api/user.api";
import { useAuthStore } from "@/store/auth.store";
import type { AssignmentResponseDTO } from "@/types/assignment.type";

import { formatCountdown } from "@/lib/date.formater";
import { getStatusStyle } from "@/lib/ticket.style";

interface TicketAssignmentProps {
  assignment?: AssignmentResponseDTO | null;
  assignmentId?: string | null;
  isLoading?: boolean;
  isError?: boolean;
}

function SlaItem({
  label,
  deadline,
  breachedAt,
  completedAt,
  now,
}: {
  label: string;
  deadline?: string | null;
  breachedAt?: string | null;
  completedAt?: string | null;
  now: number;
}) {
  const countdown = formatCountdown(deadline, now);

  const isCompleted = Boolean(completedAt);
  const isBreached =
    !isCompleted && (Boolean(breachedAt) || Boolean(countdown?.isOverdue));

  const value = isCompleted
    ? "Completed"
    : isBreached
      ? countdown?.label ?? "Breached"
      : countdown?.label ?? "—";

  const valueColor = isCompleted
    ? "text-success"
    : isBreached
      ? "text-destructive"
      : "text-foreground";

  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-mono font-medium shrink-0 ${valueColor}`}>
        {value}
      </span>
    </div>
  );
}

export function TicketAssignment({
  assignment,
  assignmentId,
  isLoading = false,
  isError = false,
}: TicketAssignmentProps) {
  const currentUser = useAuthStore((state) => state.user);
  const isCustomer = currentUser?.role?.toUpperCase() === "CUSTOMER";
  const showSla = !isCustomer;

  const [now, setNow] = useState(() => Date.now());

  const { data: responsibleTeam } = useTeamDetailQuery(
    assignment?.responsible_team_id ?? "",
  );

  const { data: responsibleAgent } = useUserDetailQuery(
    assignment?.responsible_agent_id ?? "",
  );

  useEffect(() => {
    if (!showSla) return;

    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(interval);
  }, [showSla]);

  if (!assignmentId) {
    return (
      <section className="bg-card text-card-foreground border border-border rounded-xl shadow-xs p-4 sm:p-5">
        <p className="text-xs text-muted-foreground">
          No active assignment for this ticket.
        </p>
      </section>
    );
  }

  if (isLoading) {
    return (
      <section className="bg-card text-card-foreground border border-border rounded-xl shadow-xs p-4 sm:p-5 flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
        Loading assignment...
      </section>
    );
  }

  if (isError || !assignment) {
    return (
      <section className="bg-card border border-destructive/20 rounded-xl shadow-xs p-4 sm:p-5 flex items-center gap-2 text-xs text-destructive">
        <AlertCircle className="w-4 h-4 shrink-0" />
        Failed to load assignment.
      </section>
    );
  }

  const agentLabel = assignment.responsible_agent_id
    ? responsibleAgent?.username ?? "Loading..."
    : "Unassigned";

  const teamLabel = assignment.responsible_team_id
    ? responsibleTeam?.name ?? "Loading..."
    : "Unassigned";

  return (
    <section className="bg-card text-card-foreground border border-border rounded-xl shadow-xs divide-y divide-border">
      {/* Header with status on the right */}
      <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <UserCheck className="w-4 h-4 text-primary shrink-0" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Assignment
          </h3>
        </div>

        <span
          className={`px-2 py-0.5 text-[10px] font-mono font-medium rounded-full ring-1 capitalize shrink-0 ${getStatusStyle(
            assignment.status,
          )}`}
        >
          {assignment.status.replace(/_/g, " ")}
        </span>
      </div>

      {/* Agent & Team */}
      <div className="p-4 sm:p-5 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Responsible Agent</span>
          <span className="font-medium text-foreground truncate">
            {agentLabel}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Responsible Team</span>
          <span className="font-medium text-foreground truncate">
            {teamLabel}
          </span>
        </div>
      </div>

      {/* SLA (hidden for customers) */}
      {showSla && (
        <div className="p-4 sm:p-5 space-y-2.5">
          <SlaItem
            label="Acknowledgment SLA"
            deadline={assignment.acknowledgment_deadline_at}
            breachedAt={assignment.acknowledgment_sla_breached_at}
            completedAt={assignment.acknowledged_at}
            now={now}
          />

          <SlaItem
            label="Resolution SLA"
            deadline={assignment.resolution_deadline_at}
            breachedAt={assignment.resolution_sla_breached_at}
            completedAt={assignment.completed_at}
            now={now}
          />
        </div>
      )}
    </section>
  );
}
