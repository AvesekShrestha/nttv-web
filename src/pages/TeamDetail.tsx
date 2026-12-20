import { useEffect, useMemo, useRef, useState, type SubmitEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  FolderTree,
  Pencil,
  Search,
  Shield,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { useCategoriesQuery, useCategoryDetailQuery } from "@/api/category.api";
import {
  useAddTeamMemberMutation,
  useDeleteTeamMutation,
  useRemoveTeamMemberMutation,
  useTeamDetailQuery,
  useUpdateTeamMutation,
} from "@/api/team.api";
import { useUsersQuery } from "@/api/user.api";
import type { BreadcrumbItem } from "@/components/custom/Breadcrumbs";
import { PageHeader } from "@/components/custom/PageHeader";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/date.formater";
import { copyTextToClipboard } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import type { TeamDetailResponseDTO } from "@/types/team.type";

const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 disabled:opacity-60";

const normId = (value?: string | null) => String(value ?? "").trim().toLowerCase();

const StatusBadge = ({ active, small }: { active: boolean; small?: boolean }) => (
  <span
    className={`inline-flex shrink-0 items-center rounded-full font-medium ring-1 ${
      small ? "gap-1 px-2 py-0.5 text-[10px]" : "gap-1.5 px-2.5 py-0.5 text-[11px]"
    } ${
      active
        ? "bg-success/10 text-success ring-success/20"
        : "bg-muted text-muted-foreground ring-border"
    }`}
  >
    <span
      aria-hidden="true"
      className={`h-1.5 w-1.5 rounded-full ${active ? "bg-success" : "bg-muted-foreground/60"}`}
    />
    {active ? "Active" : "Inactive"}
  </span>
);

export function TeamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const isAdmin = useAuthStore((s) => s.user?.role?.toUpperCase() === "ADMIN");
  const backTo = isAdmin ? "/dashboard/teams" : "/dashboard";

  const [searchQuery, setSearchQuery] = useState("");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const copyTimerRef = useRef<number | undefined>(undefined);
  const [editForm, setEditForm] = useState<{
    name: string;
    description: string;
    category_id: string;
  }>({ name: "", description: "", category_id: "" });

  useEffect(() => {
    setCopiedId(false);
    return () => window.clearTimeout(copyTimerRef.current);
  }, [id]);

  const {
    data: team,
    isLoading: isTeamLoading,
    isError: isTeamError,
  } = useTeamDetailQuery(id || "") as {
    data: TeamDetailResponseDTO | undefined;
    isLoading: boolean;
    isError: boolean;
  };

  const { data: category } = useCategoryDetailQuery(team?.category_id || "");
  const { data: categoriesData, isLoading: isCategoriesLoading } = useCategoriesQuery({
    page: 1,
    limit: 100,
  });
  const { data: assignedUsersData } = useUsersQuery({ page: 1, limit: 100 });
  const { data: availableUsersData, isLoading: isUsersLoading } = useUsersQuery({
    page: 1,
    limit: 5,
    level: team?.level,
    search: searchQuery || undefined,
    is_active: true,
  });

  const updateTeamMutation = useUpdateTeamMutation();
  const deleteTeamMutation = useDeleteTeamMutation();
  const addMemberMutation = useAddTeamMemberMutation();
  const removeMemberMutation = useRemoveTeamMemberMutation();

  const assignedMembers = team?.members ?? [];
  const categories = categoriesData?.items ?? [];

  const usersById = useMemo(
    () => new Map((assignedUsersData?.items ?? []).map((u) => [normId(u.id), u])),
    [assignedUsersData],
  );
  const assignedIds = useMemo(
    () => new Set(assignedMembers.map((m) => normId(m.user_id))),
    [assignedMembers],
  );
  const availableUsers = (availableUsersData?.items ?? []).filter(
    (u) =>
      !assignedIds.has(normId(u.id)) &&
      u.role?.toUpperCase() === "AGENT" &&
      u.level === team?.level,
  );

  const categoryOptions = categories.filter(
    (c) => c.is_active || c.id === editForm.category_id,
  );
  const hasCurrentCategoryOption =
    !editForm.category_id || categoryOptions.some((c) => c.id === editForm.category_id);

  const crumbLabel = team?.name ?? (isTeamLoading ? "Loading..." : "Not Found");
  const breadcrumbs: BreadcrumbItem[] = isAdmin
    ? [
        { label: "Dashboard", to: "/dashboard" },
        { label: "Teams", to: "/dashboard/teams" },
        { label: crumbLabel },
      ]
    : [{ label: "Dashboard", to: "/dashboard" }, { label: crumbLabel }];

  const handleCopyId = async (teamId: string) => {
    if (!(await copyTextToClipboard(teamId))) return;
    setCopiedId(true);
    window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(false), 1500);
  };

  const openEditModal = () => {
    if (!team) return;
    setEditForm({
      name: team.name,
      description: team.description || "",
      category_id: team.category_id ?? "",
    });
    setIsEditOpen(true);
  };

  const handleUpdateTeam = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAdmin || !id || !editForm.name.trim() || !editForm.category_id) return;
    try {
      await updateTeamMutation.mutateAsync({
        id,
        payload: {
          name: editForm.name.trim(),
          description: editForm.description.trim(),
          category_id: editForm.category_id,
        },
      });
      setIsEditOpen(false);
    } catch {
      // Toast notifications are handled by the API layer.
    }
  };

  const handleDeleteTeam = async () => {
    if (!isAdmin || !id) return;
    try {
      await deleteTeamMutation.mutateAsync(id);
      setIsDeleteOpen(false);
      navigate(backTo, { replace: true });
    } catch {
      // Toast notifications are handled by the API layer.
    }
  };

  const handleMemberChange = async (action: "add" | "remove", memberId: string) => {
    if (!isAdmin || !id) return;
    try {
      const mutation = action === "add" ? addMemberMutation : removeMemberMutation;
      await mutation.mutateAsync({ teamId: id, memberId });
    } catch {
      // Toast notifications are handled by the API layer.
    }
  };

  if (isTeamLoading || isTeamError || !team) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
        <PageHeader
          title={isTeamLoading ? "Team Details" : "Team Not Found"}
          breadcrumbs={breadcrumbs}
          showBack
          backTo={backTo}
          isLoading={isTeamLoading}
        />
        {isTeamLoading ? (
          <div role="status" className="flex flex-1 items-center justify-center p-6 font-mono text-xs text-muted-foreground">
            <span aria-hidden="true" className="mr-2 h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            Loading team profile...
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <h2 className="text-lg font-semibold">Team Not Found</h2>
            <p className="text-xs text-muted-foreground">The requested team profile could not be loaded.</p>
            <Button type="button" variant="secondary" onClick={() => navigate(backTo)} className="h-8 rounded-lg border border-border px-3.5 text-xs font-medium">
              {isAdmin ? "Back to Teams" : "Back to Dashboard"}
            </Button>
          </div>
        )}
      </div>
    );
  }

  const activeCount = assignedMembers.filter((m) => m.is_active).length;

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
      <PageHeader
        title={team.name}
        breadcrumbs={breadcrumbs}
        showBack
        backTo={backTo}
        badge={<StatusBadge active={team.is_active} />}
      />

      <div className="w-full min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-4xl space-y-5 sm:space-y-6">
          {/* Summary Box */}
          <div className="rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20 sm:h-14 sm:w-14">
                  <Users className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div>
                    <h2 className="wrap-break-word text-base font-semibold sm:text-lg">{team.name}</h2>
                    <div className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-md border border-border/80 bg-muted/50 px-2 py-0.5">
                      <code className="truncate font-mono text-[11px] text-muted-foreground">{team.id}</code>
                      <button
                        type="button"
                        onClick={() => void handleCopyId(team.id)}
                        aria-label={copiedId ? "Team ID copied" : "Copy team ID"}
                        title="Copy Team ID"
                        className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {copiedId ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                      </button>
                    </div>
                  </div>
                  <p className="wrap-break-word text-xs text-muted-foreground">
                    {team.description || "No description provided."}
                  </p>
                </div>
              </div>

              {isAdmin && (
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={openEditModal} className="h-8 gap-1.5 rounded-lg border-border bg-card px-3 text-xs hover:bg-muted">
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsDeleteOpen(true)}
                    className="h-8 gap-1.5 rounded-lg border-destructive/20 bg-destructive/10 px-3 text-xs text-destructive hover:bg-destructive/15 hover:text-destructive dark:hover:bg-destructive/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border/70 pt-3.5 font-mono text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3 w-3 shrink-0 text-muted-foreground/70" />
                Created: {formatDateTime(team.created_at)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3 w-3 shrink-0 text-muted-foreground/70" />
                Updated: {formatDateTime(team.updated_at)}
              </span>
            </div>
          </div>

          {/* Metadata */}
          <div className="space-y-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:space-y-6 sm:p-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Team Metadata
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              <div className="min-w-0 space-y-1.5 rounded-lg border border-border bg-muted/50 p-3.5 sm:p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Shield className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>Level</span>
                </div>
                <p className="text-xs font-medium">{team.level}</p>
              </div>

              <div className="min-w-0 space-y-1.5 rounded-lg border border-border bg-muted/50 p-3.5 sm:p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <FolderTree className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>Category</span>
                </div>
                <p className="truncate text-xs font-semibold">{category?.name || "N/A"}</p>
              </div>

              <div className="min-w-0 space-y-1.5 rounded-lg border border-border bg-muted/50 p-3.5 sm:p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Users className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>Total Members</span>
                </div>
                <p className="text-xs font-medium">
                  {activeCount === assignedMembers.length
                    ? `${activeCount} Active`
                    : `${activeCount} Active / ${assignedMembers.length} Total`}
                </p>
              </div>
            </div>
          </div>

          {/* Assigned Members */}
          <div className="space-y-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Assigned Members
              </h3>
              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                {assignedMembers.length} items
              </span>
            </div>

            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-muted/30">
              {assignedMembers.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  No members assigned to this team yet.
                </div>
              ) : (
                assignedMembers.map((member) => {
                  const matchedUser = usersById.get(normId(member.user_id));
                  const displayName = matchedUser?.username || member.user_id;

                  return (
                    <div
                      key={member.id}
                      className="flex flex-col justify-between gap-3 p-3.5 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:p-4"
                    >
                      <div className="flex min-w-0 items-start gap-3 sm:items-center">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-bold">
                          {displayName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="truncate text-xs font-semibold">{displayName}</span>
                            <span className="break-all font-mono text-[10px] text-muted-foreground">
                              ({member.user_id})
                            </span>
                          </div>
                          <p className="wrap-break-word font-mono text-[11px] text-muted-foreground">
                            Joined: {formatDateTime(member.joined_at)}
                            {matchedUser && ` • ${matchedUser.role}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-3 pl-11 sm:justify-end sm:pl-0">
                        <StatusBadge active={member.is_active} small />
                        {isAdmin && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={removeMemberMutation.isPending}
                            onClick={() => void handleMemberChange("remove", member.user_id)}
                            className="h-7 rounded-lg border border-destructive/20 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            <UserMinus className="mr-1 h-3 w-3" />
                            Remove
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Available Agents */}
          {isAdmin && (
            <div className="space-y-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-6">
              <div className="flex flex-col justify-between gap-3 border-b border-border pb-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Available {team.level} Agents
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Eligible unassigned agents matching level {team.level}.
                  </p>
                </div>

                <div className="relative w-full shrink-0 sm:w-64">
                  <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search by username..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-lg border border-input bg-background py-1.5 pl-9 pr-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>
              </div>

              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-muted/30">
                {isUsersLoading ? (
                  <div className="p-8 text-center font-mono text-xs text-muted-foreground">
                    Querying available agents...
                  </div>
                ) : availableUsers.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 p-8 text-center text-xs text-muted-foreground">
                    <Users className="h-8 w-8 text-muted-foreground/40" />
                    No available agents found matching the criteria.
                  </div>
                ) : (
                  availableUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex flex-col justify-between gap-3 p-3.5 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:p-4"
                    >
                      <div className="flex min-w-0 items-start gap-3 sm:items-center">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-bold">
                          {user.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="truncate text-xs font-semibold">{user.username}</span>
                            <span className="break-all font-mono text-[10px] text-muted-foreground">
                              ({user.id})
                            </span>
                          </div>
                          <p className="text-[11px] capitalize text-muted-foreground">
                            {user.role} • Level {user.level}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 justify-end pl-11 sm:pl-0">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={addMemberMutation.isPending}
                          onClick={() => void handleMemberChange("add", user.id)}
                          className="h-7 gap-1.5 rounded-lg border-border bg-muted px-3 text-xs hover:border-primary hover:bg-primary hover:text-primary-foreground"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Add
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {isAdmin && isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-team-title"
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl border border-border bg-card text-card-foreground shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-4 sm:px-5">
              <h3 id="edit-team-title" className="text-sm font-semibold">
                Edit Team
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsEditOpen(false)}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateTeam} className="space-y-4 p-4 sm:p-5">
              <div className="space-y-1.5">
                <label htmlFor="team-name" className="text-xs font-medium text-muted-foreground">
                  Team Name
                </label>
                <input
                  id="team-name"
                  type="text"
                  required
                  maxLength={50}
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="team-desc" className="text-xs font-medium text-muted-foreground">
                  Description
                </label>
                <textarea
                  id="team-desc"
                  rows={3}
                  maxLength={400}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="team-level" className="text-xs font-medium text-muted-foreground">
                    Level
                  </label>
                  <input
                    id="team-level"
                    type="text"
                    value={team.level}
                    disabled
                    readOnly
                    className={`${inputClass} cursor-not-allowed`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="team-category" className="text-xs font-medium text-muted-foreground">
                    Category
                  </label>
                  <select
                    id="team-category"
                    required
                    value={editForm.category_id}
                    disabled={isCategoriesLoading}
                    onChange={(e) => setEditForm({ ...editForm, category_id: e.target.value })}
                    className={inputClass}
                  >
                    {!editForm.category_id && (
                      <option value="" disabled>
                        {isCategoriesLoading ? "Loading categories..." : "Select a category"}
                      </option>
                    )}
                    {!hasCurrentCategoryOption && (
                      <option value={editForm.category_id}>
                        {category?.name || editForm.category_id}
                      </option>
                    )}
                    {categoryOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {!c.is_active ? " (Inactive)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditOpen(false)}
                  className="h-8 rounded-lg px-3 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={updateTeamMutation.isPending}
                  className="h-8 rounded-lg bg-primary px-3.5 text-xs text-primary-foreground shadow-xs hover:bg-primary/90"
                >
                  {updateTeamMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {isAdmin && isDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-team-title"
            className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-2xl sm:p-5"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive ring-1 ring-destructive/20">
                <Trash2 className="h-4 w-4" />
              </div>
              <div className="min-w-0 space-y-1">
                <h3 id="delete-team-title" className="text-sm font-semibold">
                  Delete Team
                </h3>
                <p className="wrap-break-word text-xs text-muted-foreground">
                  Are you sure you want to delete{" "}
                  <span className="font-semibold text-foreground">{team.name}</span>? This action
                  cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsDeleteOpen(false)}
                className="h-8 rounded-lg px-3 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={deleteTeamMutation.isPending}
                onClick={() => void handleDeleteTeam()}
                className="h-8 rounded-lg bg-destructive px-3.5 text-xs text-primary-foreground hover:bg-destructive/90 dark:text-background"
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
