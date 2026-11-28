import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Power, Save, Trash2 } from "lucide-react";
import { useDeleteTeamMutation, useUpdateTeamMutation } from "@/api/team.api";
import { useCategoriesQuery } from "@/api/category.api";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import type { TeamDetailResponseDTO, TeamLevel, TeamUpdateDTO } from "@/types/team.type";
import { Field, Panel, StatusPill, SuccessNote } from "./AdminPanel";
import { buttonClass, fieldClass, textareaClass } from "./styles";

const LEVELS: TeamLevel[] = ["L1", "L2", "L3"];

/** Admin-only team management: details, status and deletion. */
export function TeamManager({ team }: { team: TeamDetailResponseDTO }) {
  const navigate = useNavigate();
  const updateMutation = useUpdateTeamMutation();
  const statusMutation = useUpdateTeamMutation();
  const deleteMutation = useDeleteTeamMutation();
  const { data: categoriesData } = useCategoriesQuery({ page: 1, limit: 100 });
  const categories = categoriesData?.items ?? [];

  const [name, setName] = useState(team.name);
  const [description, setDescription] = useState(team.description);
  const [categoryId, setCategoryId] = useState(team.category_id);
  const [level, setLevel] = useState<TeamLevel>(team.level);
  const [saved, setSaved] = useState(false);

  const changed =
    name.trim() !== team.name ||
    description.trim() !== team.description ||
    categoryId !== team.category_id ||
    level !== team.level;

  const touch = () => setSaved(false);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const payload: TeamUpdateDTO = {};
    if (name.trim() !== team.name) payload.name = name.trim();
    if (description.trim() !== team.description) payload.description = description.trim();
    if (categoryId !== team.category_id) payload.category_id = categoryId;
    if (level !== team.level) payload.level = level;
    updateMutation.mutate({ id: team.id, payload }, { onSuccess: () => setSaved(true) });
  };

  const toggleStatus = () => {
    const activate = !team.is_active;
    if (!activate && !window.confirm(`Deactivate team "${team.name}"? Inactive teams cannot receive forwarded or escalated tickets.`)) return;
    statusMutation.mutate({ id: team.id, payload: { is_active: activate } });
  };

  const deleteTeam = () => {
    if (!window.confirm(`Permanently delete team "${team.name}" and its ${team.members.length} membership(s)? This cannot be undone.`)) return;
    deleteMutation.mutate(team.id, { onSuccess: () => navigate("/dashboard/teams", { replace: true }) });
  };

  return (
    <div className="space-y-5">
      <Panel title="Team Details" description="Edit the team's name, description, category and support tier.">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Team name">
              <input className={fieldClass} value={name} onChange={(e) => { setName(e.target.value); touch(); }} required />
            </Field>
            <Field label="Category">
              <select className={fieldClass} value={categoryId} onChange={(e) => { setCategoryId(e.target.value); touch(); }}>
                {!categories.some((c) => c.id === categoryId) && <option value={categoryId}>{categoryId}</option>}
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}{c.is_active ? "" : " (inactive)"}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Level">
              <select className={fieldClass} value={level} onChange={(e) => { setLevel(e.target.value as TeamLevel); touch(); }}>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    Level {l.slice(1)} ({l})
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Description">
            <textarea className={textareaClass} rows={3} value={description} onChange={(e) => { setDescription(e.target.value); touch(); }} />
          </Field>

          <ErrorAlert error={updateMutation.error} fallback="Failed to update the team." />
          {saved && <SuccessNote>Team details updated.</SuccessNote>}

          <div className="flex justify-end">
            <button type="submit" className={buttonClass.primary} disabled={!changed || updateMutation.isPending}>
              <Save className="w-4 h-4" />
              {updateMutation.isPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel title="Team Status" description="Inactive teams cannot receive forwarded or escalated tickets.">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-slate-600">Current status</span>
              <StatusPill active={team.is_active} />
            </div>
            <ErrorAlert error={statusMutation.error} fallback="Failed to change the team status." />
            <button
              type="button"
              onClick={toggleStatus}
              disabled={statusMutation.isPending}
              className={team.is_active ? buttonClass.dangerOutline : buttonClass.success}
            >
              <Power className="w-4 h-4" />
              {statusMutation.isPending ? "Updating..." : team.is_active ? "Deactivate team" : "Activate team"}
            </button>
          </div>
        </Panel>

        <Panel title="Delete Team" tone="danger" description="Permanently remove this team and its memberships.">
          <div className="space-y-3">
            <p className="text-xs text-slate-600">Prefer deactivating the team if it may be needed again.</p>
            <ErrorAlert error={deleteMutation.error} fallback="Failed to delete the team." />
            <button type="button" onClick={deleteTeam} disabled={deleteMutation.isPending} className={buttonClass.danger}>
              <Trash2 className="w-4 h-4" />
              {deleteMutation.isPending ? "Deleting..." : "Delete team"}
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

export default TeamManager;
