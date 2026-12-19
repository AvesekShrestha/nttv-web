import { Clock } from "lucide-react";

import type { TicketActivityResponseDTO } from "@/types/ticket.type";
import { useUserDetailQuery } from "@/api/user.api";

interface TicketActivityTimelineProps {
  activities: TicketActivityResponseDTO[];
}

interface ActivityItemProps {
  activity: TicketActivityResponseDTO;
}

function ActivityItem({ activity }: ActivityItemProps) {
  const { data: user } = useUserDetailQuery(activity.actor_id ?? "");

  return (
    <div className="relative flex flex-col gap-1">
      <span className="absolute -left-5 sm:-left-6 top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-card bg-primary" />

      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-muted text-foreground font-mono">
          {activity.activity_type || "ACTIVITY"}
        </span>

        <span className="text-[11px] font-mono text-muted-foreground">
          {activity.created_at
            ? new Date(activity.created_at).toLocaleString()
            : "N/A"}
        </span>
      </div>

      <p className="text-xs text-muted-foreground wrap-break-word leading-relaxed">
        {activity.description || "Status update recorded"}

        {user && (
          <span className="font-medium text-foreground ml-1">
            ({user.username})
          </span>
        )}
      </p>
    </div>
  );
}

export function TicketActivityTimeline({
  activities,
}: TicketActivityTimelineProps) {
  return (
    <section className="bg-card text-card-foreground border border-border rounded-xl shadow-xs divide-y divide-border">
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Clock className="w-4 h-4 text-primary shrink-0" />

          <h2 className="text-[13px] font-semibold text-foreground">
            Activity Timeline
          </h2>
        </div>

        <span className="text-xs font-mono text-muted-foreground">
          {activities.length} {activities.length === 1 ? "event" : "events"}
        </span>
      </div>

      <div className="p-4 sm:p-6">
        {activities.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            No recorded activities for this ticket yet.
          </p>
        ) : (
          <div className="relative pl-5 sm:pl-6 space-y-5 before:absolute before:left-1.25 before:top-2 before:bottom-2 before:w-px before:bg-border">
            {activities.map((activity, index) => (
              <ActivityItem
                key={activity.id || index}
                activity={activity}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
