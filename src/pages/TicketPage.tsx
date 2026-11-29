import { TicketListView } from "@/components/custom/TicketListView";
import { useAuthStore } from "@/store/auth.store";
import { normalizeRole } from "@/lib/roles";
import type { TicketQueryDTO } from "@/types/ticket.type";

export function TicketPage() {
  const user = useAuthStore((state) => state.user);
  const role = normalizeRole(user?.role);

  // Scope the list to what this role is responsible for.
  let scope: TicketQueryDTO;
  let title: string;
  let subtitle: string;

  if (role === "ADMIN" || role === "SUPERVISOR") {
    scope = {};
    title = "All Tickets";
    subtitle = "Every ticket across all categories and teams.";
  } else if (role === "AGENT") {
    scope = { user_id: user?.id, assignment_role: "responsible" };
    title = "My Tickets";
    subtitle = "Tickets where you are the responsible agent.";
  } else {
    scope = { created_by: user?.id };
    title = "My Tickets";
    subtitle = "Tickets you have raised and their current progress.";
  }

  return (
    <TicketListView
      key={role}
      title={title}
      subtitle={subtitle}
      scope={scope}
      showCreateButton={role !== "SUPERVISOR"}
      emptyMessage={
        role === "AGENT"
          ? "No tickets assigned to you yet. Check the Ticket Center to claim new ones."
          : "No tickets found matching your criteria"
      }
    />
  );
}

export default TicketPage;
