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

      <p className="text-xs text-slate-600 dark:text-slate-400 wrap-break-word leading-relaxed">
        {activity.description || "Status update recorded"}

        {user && (
          <span className="font-medium text-slate-800 dark:text-slate-200 ml-1">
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
    <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Clock className="w-4 h-4 text-indigo-500 shrink-0" />

          <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
            Activity Timeline
          </h2>
        </div>

        <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
          {activities.length} {activities.length === 1 ? "event" : "events"}
        </span>
      </div>

      <div className="p-4 sm:p-6">
        {activities.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            No recorded activities for this ticket yet.
          </p>
        ) : (
          <div className="relative pl-5 sm:pl-6 space-y-5 before:absolute before:left-1.25 before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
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
