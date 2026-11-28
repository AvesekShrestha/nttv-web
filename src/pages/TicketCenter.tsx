import { TicketListView } from "@/components/custom/TicketListView";
import { useAuthStore } from "@/store/auth.store";

/**
 * Agent "Ticket Center": tickets dispatched to the agent's team(s) where the
 * agent is a recipient but has not (yet) claimed responsibility.
 * Opening a ticket lets the agent acknowledge it to claim ownership.
 */
export function TicketCenter() {
  const user = useAuthStore((state) => state.user);

  return (
    <TicketListView
      title="Ticket Center"
      subtitle="Tickets routed to your team. Open one and acknowledge it to take ownership."
      scope={{ user_id: user?.id, assignment_role: "backup" }}
      emptyMessage="No tickets waiting in your team queue"
    />
  );
}

export default TicketCenter;
