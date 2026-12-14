import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Users,
  Shield,
  Clock,
  ArrowLeft,
  AlertCircle,
  FolderTree,
  UserPlus,
  UserMinus,
  Search,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  useTeamsQuery, // <-- Replace with your list hook from @/api/team.api (calls GET /api/v1/team/)
  useTeamDetailQuery,
  useUpdateTeamMutation,
  useDeleteTeamMutation,
  useAddTeamMemberMutation,
  useRemoveTeamMemberMutation,
} from "@/api/team.api";
import { useUsersQuery } from "@/api/user.api";
import { useCategoryDetailQuery } from "@/api/category.api";
import { Button } from "@/components/ui/button";
import type { TeamLevel, TeamUpdateDTO } from "@/types/team.type";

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

  // 1. Fetch team details
  const {
    data: team,
    isLoading: isTeamLoading,
    isError: isTeamError,
  } = useTeamDetailQuery(id || "");

  // 2. Fetch paginated teams list (GET /api/v1/team/?page=1&limit=5&sort_by=created_at&sort_order=desc)
  //    to read assigned members from the matching team entry
  const { data: teamsListData } = useTeamsQuery({
    page: 1,
    limit: 5,
    sort_by: "created_at",
    sort_order: "desc",
  });

  const teamsList = Array.isArray(teamsListData)
    ? teamsListData
    : teamsListData?.items || [];

  const matchedTeamFromList = teamsList.find((t) => t.id === id);
  const assignedMembers =
    matchedTeamFromList?.members ?? team?.members ?? [];

  // 3. Fetch category details directly by ID
  const { data: category } = useCategoryDetailQuery(team?.category_id || "");

  // 4. Fetch users to resolve assigned member usernames
  const assignedMemberIds = assignedMembers.map((m) => m.user_id);
  const { data: assignedUsersData } = useUsersQuery({
    page: 1,
    limit: 100,
  });
  const allAssignedUsers = Array.isArray(assignedUsersData)
    ? assignedUsersData
    : assignedUsersData?.items || [];

  // 5. Fetch available users filtered on the backend by level and search query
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

  const handleUpdateTeam = async (e: React.FormEvent) => {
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
      toast.success("Team updated successfully");
      setIsEditOpen(false);
    } catch (error) {
      console.error("Failed to update team:", error);
      toast.error("Failed to update team");
    }
  };

  const handleDeleteTeam = async () => {
    if (!id) return;
    try {
      await deleteTeamMutation.mutateAsync(id);
      toast.success("Team deleted successfully");
      setIsDeleteOpen(false);
      navigate(-1);
    } catch (error) {
      console.error("Failed to delete team:", error);
      toast.error("Failed to delete team");
    }
  };

  const handleAddMemberDirect = async (userId: string) => {
    if (!id) return;
    try {
      await addMemberMutation.mutateAsync({
        teamId: id,
        memberId: userId,
      });
      toast.success("Member added to team");
    } catch (error) {
      console.error("Failed to add team member:", error);
      toast.error("Failed to add team member");
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!id) return;
    try {
      await removeMemberMutation.mutateAsync({
        teamId: id,
        memberId: memberId,
      });
      toast.success("Member removed from team");
    } catch (error) {
      console.error("Failed to remove team member:", error);
      toast.error("Failed to remove team member");
    }
  };

  if (isTeamLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 flex items-center justify-center text-slate-500 dark:text-slate-400 transition-colors">
        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Loading team profile...
        </div>
      </div>
    );
  }

  if (isTeamError || !team) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 flex flex-col items-center justify-center space-y-4 text-center transition-colors">
        <AlertCircle className="w-8 h-8 text-rose-500 dark:text-rose-400" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Team Not Found
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          The requested team profile could not be loaded.
        </p>
        <Button
          onClick={() => navigate(-1)}
          className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium text-xs h-8 px-3.5 rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
        >
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-8 w-8 shrink-0 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-800 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight truncate">
              {team.name}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5 break-all">
              ID: {team.id}
            </p>
          </div>
        </div>

        {/* Edit & Delete Actions */}
        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={openEditModal}
            className="h-8 px-3 text-xs gap-1.5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsDeleteOpen(true)}
            className="h-8 px-3 text-xs gap-1.5 text-rose-600 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6">
        {/* Summary Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 shadow-sm dark:shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-xl bg-indigo-50 dark:bg-indigo-600/20 border border-indigo-100 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xl">
              <Users className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 break-words">
                {team.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-words">
                {team.description || "No description provided."}
              </p>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full w-fit shrink-0 ${
              team.is_active
                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                team.is_active
                  ? "bg-emerald-500 dark:bg-emerald-400"
                  : "bg-slate-400 dark:bg-slate-500"
              }`}
            />
            {team.is_active ? "Active" : "Inactive"}
          </span>
        </div>

        {/* Team Metadata */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 shadow-sm dark:shadow-2xl space-y-4 sm:space-y-6 transition-colors">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Team Metadata
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800/80 p-3.5 sm:p-4 rounded-lg min-w-0">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
                <Shield className="w-3.5 h-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <span>Level</span>
              </div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                {team.level}
              </p>
            </div>

            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800/80 p-3.5 sm:p-4 rounded-lg min-w-0">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
                <FolderTree className="w-3.5 h-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <span>Category</span>
              </div>
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {category?.name || "N/A"}
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono truncate">
                  ({team.category_id})
                </p>
              </div>
            </div>

            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800/80 p-3.5 sm:p-4 rounded-lg min-w-0">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
                <Users className="w-3.5 h-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <span>Total Members</span>
              </div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                {assignedMembers.length} Active
              </p>
            </div>
          </div>
        </div>

        {/* Assigned Members */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 shadow-sm dark:shadow-2xl space-y-4 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Assigned Members
            </h3>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-mono shrink-0">
              {assignedMembers.length} items
            </span>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-slate-50/50 dark:bg-slate-950/40">
            {assignedMembers.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 dark:text-slate-500">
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

                const displayName =
                  (member as { username?: string }).username ||
                  (member as { user?: { username?: string } }).user?.username ||
                  matchedUser?.username ||
                  member.user_id;

                return (
                  <div
                    key={member.id}
                    className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-100/50 dark:hover:bg-slate-900/50 transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div className="w-8 h-8 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-300">
                        {displayName.charAt(0).toUpperCase()}
                      </div>
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {displayName}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono break-all">
                            ({member.user_id})
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono break-words">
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
                            ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            member.is_active
                              ? "bg-emerald-500 dark:bg-emerald-400"
                              : "bg-slate-400 dark:bg-slate-500"
                          }`}
                        />
                        {member.is_active ? "Active" : "Inactive"}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={removeMemberMutation.isPending}
                        onClick={() => handleRemoveMember(member.user_id)}
                        className="h-7 px-2.5 text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 rounded transition-colors cursor-pointer"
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
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 shadow-sm dark:shadow-2xl space-y-4 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="min-w-0">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Available {team.level} Agents
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Querying server for eligible unassigned agents matching level{" "}
                {team.level}.
              </p>
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Search by username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 transition-all font-mono"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-slate-50/50 dark:bg-slate-950/40">
            {isUsersLoading ? (
              <div className="p-8 text-center text-xs text-slate-500 font-mono">
                Querying available agents...
              </div>
            ) : filteredAvailableUsers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                <Users className="w-8 h-8 text-slate-300 dark:text-slate-700" />
                No available agents found matching the criteria.
              </div>
            ) : (
              filteredAvailableUsers.map((user) => (
                <div
                  key={user.id}
                  className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-100/50 dark:hover:bg-slate-900/50 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="w-8 h-8 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-300">
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {user.username}
                        </span>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono break-all">
                          ({user.id})
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 capitalize">
                        {user.role} • Level {user.level}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end pl-11 sm:pl-0 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={addMemberMutation.isPending}
                      onClick={() => handleAddMemberDirect(user.id)}
                      className="gap-1.5 h-7 px-3 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-600 dark:hover:text-white border-slate-200 dark:border-slate-700 hover:border-indigo-600 dark:hover:border-indigo-600 transition-colors cursor-pointer"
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
        <div className="border-t border-slate-200 dark:border-slate-800 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-500 font-mono">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3 shrink-0 text-slate-400 dark:text-slate-600" />
            <span className="break-words">
              Created:{" "}
              {team.created_at
                ? new Date(team.created_at).toLocaleString()
                : "N/A"}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3 shrink-0 text-slate-400 dark:text-slate-600" />
            <span className="break-words">
              Updated:{" "}
              {team.updated_at
                ? new Date(team.updated_at).toLocaleString()
                : "N/A"}
            </span>
          </div>
        </div>
      </div>

      {/* Edit Team Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl">
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Edit Team
              </h3>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateTeam} className="p-4 sm:p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Team Name
                </label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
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
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="L1">L1</option>
                    <option value="L2">L2</option>
                    <option value="L3">L3</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Category ID
                  </label>
                  <input
                    type="text"
                    value={editForm.category_id}
                    onChange={(e) =>
                      setEditForm({ ...editForm, category_id: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditOpen(false)}
                  className="h-8 px-3 text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={updateTeamMutation.isPending}
                  className="h-8 px-3.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                >
                  {updateTeamMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/50 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div className="space-y-1 min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Delete Team
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                  Are you sure you want to delete{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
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
                className="h-8 px-3 text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={deleteTeamMutation.isPending}
                onClick={handleDeleteTeam}
                className="h-8 px-3.5 text-xs bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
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
