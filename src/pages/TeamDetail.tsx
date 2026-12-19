import { useState, type SubmitEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Users,
  Shield,
  Clock,
  AlertCircle,
  FolderTree,
  UserPlus,
  UserMinus,
  Search,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import {
  useTeamDetailQuery,
  useUpdateTeamMutation,
  useDeleteTeamMutation,
  useAddTeamMemberMutation,
  useRemoveTeamMemberMutation,
} from "@/api/team.api";
import { useUsersQuery } from "@/api/user.api";
import { useCategoryDetailQuery } from "@/api/category.api";
import { PageHeader } from "@/components/custom/PageHeader";
import { Button } from "@/components/ui/button";
import type {
  TeamDetailResponseDTO,
  TeamLevel,
  TeamMemberResponseDTO,
  TeamResponseDTO,
  TeamUpdateDTO,
} from "@/types/team.type";

type TeamListEntry = TeamResponseDTO & {
  members?: TeamMemberResponseDTO[];
};

export function TeamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [editForm, setEditForm] = useState<{
    name: string;
    description: string;
    level: TeamLevel;
    category_id: string;
  }>({
    name: "",
    description: "",
    level: "L1",
    category_id: "",
  });

  // 1. Fetch team details (includes assigned members)
  const {
    data: team,
    isLoading: isTeamLoading,
    isError: isTeamError,
  } = useTeamDetailQuery(id || "") as {
    data: TeamDetailResponseDTO | undefined;
    isLoading: boolean;
    isError: boolean;
  };

  const assignedMembers = team?.members ?? [];

  // 2. Fetch category details directly by ID
  const { data: category } = useCategoryDetailQuery(team?.category_id || "");

  // 3. Fetch users to resolve assigned member usernames
  const assignedMemberIds = assignedMembers.map((m) => m.user_id);
  const { data: assignedUsersData } = useUsersQuery({
    page: 1,
    limit: 100,
  });
  const allAssignedUsers = assignedUsersData?.items ?? [];

  // 4. Fetch available users filtered on the backend by level and search query
  const { data: availableUsersData, isLoading: isUsersLoading } = useUsersQuery(
    {
      page: 1,
      limit: 5,
      level: team?.level,
      search: searchQuery || undefined,
      is_active: true,
    }
  );

  const updateTeamMutation = useUpdateTeamMutation();
  const deleteTeamMutation = useDeleteTeamMutation();
  const addMemberMutation = useAddTeamMemberMutation();
  const removeMemberMutation = useRemoveTeamMemberMutation();

  const allAvailableUsers = availableUsersData?.items || [];
  const filteredAvailableUsers = allAvailableUsers.filter(
    (user) => !assignedMemberIds.includes(user.id)
  );

  const openEditModal = () => {
    if (!team) return;
    setEditForm({
      name: team.name,
      description: team.description || "",
      level: team.level,
      category_id: team.category_id,
    });
    setIsEditOpen(true);
  };

  const handleUpdateTeam = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!id || !editForm.name.trim()) return;

    const payload: TeamUpdateDTO = {
      name: editForm.name.trim(),
      description: editForm.description.trim(),
      level: editForm.level,
      category_id: editForm.category_id.trim() || null,
    };

    try {
      await updateTeamMutation.mutateAsync({ id, payload });
      setIsEditOpen(false);
    } catch {
      // Toast notifications are handled by the API layer.
    }
  };

  const handleDeleteTeam = async () => {
    if (!id) return;
    try {
      await deleteTeamMutation.mutateAsync(id);
      setIsDeleteOpen(false);
      navigate(-1);
    } catch {
      // Toast notifications are handled by the API layer.
    }
  };

  const handleAddMemberDirect = async (userId: string) => {
    if (!id) return;
    try {
      await addMemberMutation.mutateAsync({
        teamId: id,
        memberId: userId,
      });
    } catch {
      // Toast notifications are handled by the API layer.
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!id) return;
    try {
      await removeMemberMutation.mutateAsync({
        teamId: id,
        memberId,
      });
    } catch {
      // Toast notifications are handled by the API layer.
    }
  };

  if (isTeamLoading) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 flex items-center justify-center text-muted-foreground transition-colors">
        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          Loading team profile...
        </div>
      </div>
    );
  }

  if (isTeamError || !team) {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 flex flex-col items-center justify-center space-y-4 text-center transition-colors">
        <AlertCircle className="w-8 h-8 text-destructive" />
        <h2 className="text-lg font-semibold text-foreground">
          Team Not Found
        </h2>
        <p className="text-xs text-muted-foreground">
          The requested team profile could not be loaded.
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

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 text-foreground transition-colors">
      <PageHeader
        title={team.name}
        subtitle={<span className="font-mono">ID: {team.id}</span>}
        showBack
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openEditModal}
              className="h-8 px-3 text-xs gap-1.5 rounded-lg bg-card border-border text-foreground hover:bg-muted"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsDeleteOpen(true)}
              className="h-8 px-3 text-xs gap-1.5 rounded-lg text-destructive bg-destructive/10 border-destructive/20 hover:bg-destructive/15 hover:text-destructive dark:hover:bg-destructive/20"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </Button>
          </>
        }
      />

      <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6">
        {/* Summary Card */}
        <div className="bg-card text-card-foreground border border-border rounded-xl p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-xl bg-primary/10 ring-1 ring-primary/20 flex items-center justify-center text-primary font-bold text-xl">
              <Users className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-lg font-semibold text-foreground break-words">
                {team.name}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5 break-words">
                {team.description || "No description provided."}
              </p>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full w-fit shrink-0 ${
              team.is_active
                ? "bg-success/10 text-success ring-1 ring-success/20"
                : "bg-muted text-muted-foreground ring-1 ring-border"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                team.is_active ? "bg-success" : "bg-muted-foreground/60"
              }`}
            />
            {team.is_active ? "Active" : "Inactive"}
          </span>
        </div>

        {/* Team Metadata */}
        <div className="bg-card text-card-foreground border border-border rounded-xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-6 transition-colors">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Team Metadata
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="space-y-1.5 bg-muted/50 border border-border p-3.5 sm:p-4 rounded-lg min-w-0">
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <Shield className="w-3.5 h-3.5 shrink-0 text-primary" />
                <span>Level</span>
              </div>
              <p className="text-xs font-medium text-foreground">
                {team.level}
              </p>
            </div>

            <div className="space-y-1.5 bg-muted/50 border border-border p-3.5 sm:p-4 rounded-lg min-w-0">
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <FolderTree className="w-3.5 h-3.5 shrink-0 text-primary" />
                <span>Category</span>
              </div>
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">
                  {category?.name || "N/A"}
                </p>
                <p className="text-[10px] text-muted-foreground font-mono truncate">
                  ({team.category_id})
                </p>
              </div>
            </div>

            <div className="space-y-1.5 bg-muted/50 border border-border p-3.5 sm:p-4 rounded-lg min-w-0">
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <Users className="w-3.5 h-3.5 shrink-0 text-primary" />
                <span>Total Members</span>
              </div>
              <p className="text-xs font-medium text-foreground">
                {assignedMembers.length} Active
              </p>
            </div>
          </div>
        </div>

        {/* Assigned Members */}
        <div className="bg-card text-card-foreground border border-border rounded-xl p-4 sm:p-6 shadow-xs space-y-4 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Assigned Members
            </h3>
            <span className="text-xs text-muted-foreground font-mono shrink-0">
              {assignedMembers.length} items
            </span>
          </div>

          <div className="divide-y divide-border border border-border rounded-lg overflow-hidden bg-muted/30">
            {assignedMembers.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No members assigned to this team yet.
              </div>
            ) : (
              assignedMembers.map((member) => {
                const normalizedMemberUserId = String(member.user_id ?? "")
                  .trim()
                  .toLowerCase();

                const matchedUser = allAssignedUsers.find(
                  (u) =>
                    String(u.id ?? "")
                      .trim()
                      .toLowerCase() === normalizedMemberUserId
                );

                const displayName = matchedUser?.username || member.user_id;

                return (
                  <div
                    key={member.id}
                    className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div className="w-8 h-8 shrink-0 rounded-full bg-muted border border-border flex items-center justify-center font-bold text-xs text-foreground">
                        {displayName.charAt(0).toUpperCase()}
                      </div>
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-xs font-semibold text-foreground truncate">
                            {displayName}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono break-all">
                            ({member.user_id})
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground font-mono break-words">
                          Joined:{" "}
                          {member.joined_at
                            ? new Date(member.joined_at).toLocaleString()
                            : "N/A"}
                          {matchedUser && ` • ${matchedUser.role}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pl-11 sm:pl-0 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-full ${
                          member.is_active
                            ? "bg-success/10 text-success ring-1 ring-success/20"
                            : "bg-muted text-muted-foreground ring-1 ring-border"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            member.is_active
                              ? "bg-success"
                              : "bg-muted-foreground/60"
                          }`}
                        />
                        {member.is_active ? "Active" : "Inactive"}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={removeMemberMutation.isPending}
                        onClick={() => handleRemoveMember(member.user_id)}
                        className="h-7 px-2.5 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 border border-destructive/20 rounded-lg transition-colors"
                      >
                        <UserMinus className="w-3 h-3 mr-1" />
                        Remove
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Available Agents */}
        <div className="bg-card text-card-foreground border border-border rounded-xl p-4 sm:p-6 shadow-xs space-y-4 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
            <div className="min-w-0">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Available {team.level} Agents
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Querying server for eligible unassigned agents matching level{" "}
                {team.level}.
              </p>
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-background border border-input rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all font-mono"
              />
            </div>
          </div>

          <div className="divide-y divide-border border border-border rounded-lg overflow-hidden bg-muted/30">
            {isUsersLoading ? (
              <div className="p-8 text-center text-xs text-muted-foreground font-mono">
                Querying available agents...
              </div>
            ) : filteredAvailableUsers.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
                <Users className="w-8 h-8 text-muted-foreground/40" />
                No available agents found matching the criteria.
              </div>
            ) : (
              filteredAvailableUsers.map((user) => (
                <div
                  key={user.id}
                  className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="w-8 h-8 shrink-0 rounded-full bg-muted border border-border flex items-center justify-center font-bold text-xs text-foreground">
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-xs font-semibold text-foreground truncate">
                          {user.username}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono break-all">
                          ({user.id})
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground capitalize">
                        {user.role} • Level {user.level}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end pl-11 sm:pl-0 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={addMemberMutation.isPending}
                      onClick={() => handleAddMemberDirect(user.id)}
                      className="gap-1.5 h-7 px-3 text-xs rounded-lg bg-muted text-foreground border-border hover:bg-primary hover:text-primary-foreground hover:border-primary dark:hover:bg-primary dark:hover:text-primary-foreground dark:hover:border-primary transition-colors"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Add
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Timestamps */}
        <div className="border-t border-border pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-muted-foreground font-mono">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3 shrink-0 text-muted-foreground/70" />
            <span className="break-words">
              Created:{" "}
              {team.created_at
                ? new Date(team.created_at).toLocaleString()
                : "N/A"}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3 shrink-0 text-muted-foreground/70" />
            <span className="break-words">
              Updated:{" "}
              {team.updated_at
                ? new Date(team.updated_at).toLocaleString()
                : "N/A"}
            </span>
          </div>
        </div>
      </div>

      {isEditOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-card text-card-foreground border border-border rounded-xl shadow-2xl">
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground">
                Edit Team
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsEditOpen(false)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateTeam} className="p-4 sm:p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Team Name
                </label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-background border border-input rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-background border border-input rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Level
                  </label>
                  <select
                    value={editForm.level}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        level: e.target.value as TeamLevel,
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-background border border-input rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring"
                  >
                    <option value="L1">L1</option>
                    <option value="L2">L2</option>
                    <option value="L3">L3</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Category ID
                  </label>
                  <input
                    type="text"
                    value={editForm.category_id}
                    onChange={(e) =>
                      setEditForm({ ...editForm, category_id: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs font-mono bg-background border border-input rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditOpen(false)}
                  className="h-8 px-3 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={updateTeamMutation.isPending}
                  className="h-8 px-3.5 text-xs rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
                >
                  {updateTeamMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isDeleteOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-card text-card-foreground border border-border rounded-xl shadow-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-destructive/10 ring-1 ring-destructive/20 flex items-center justify-center text-destructive shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div className="space-y-1 min-w-0">
                <h3 className="text-sm font-semibold text-foreground">
                  Delete Team
                </h3>
                <p className="text-xs text-muted-foreground break-words">
                  Are you sure you want to delete{" "}
                  <span className="font-semibold text-foreground">
                    {team.name}
                  </span>
                  ? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsDeleteOpen(false)}
                className="h-8 px-3 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={deleteTeamMutation.isPending}
                onClick={handleDeleteTeam}
                className="h-8 px-3.5 text-xs rounded-lg bg-destructive hover:bg-destructive/90 text-primary-foreground dark:text-background"
              >
                {deleteTeamMutation.isPending ? "Deleting..." : "Delete Team"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeamDetailPage;

