import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Power, Save, Trash2 } from "lucide-react";
import { useDeleteCategoryMutation, useUpdateCategoryMutation } from "@/api/category.api";
import { useTeamsQuery } from "@/api/team.api";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import type { CategoryResponseDTO, CategoryUpdateDTO } from "@/types/category.type";
import { Field, Panel, StatusPill, SuccessNote } from "./AdminPanel";
import { buttonClass, fieldClass, textareaClass } from "./styles";

/** Admin-only category management: details, status and deletion. */
export function CategoryManager({ category }: { category: CategoryResponseDTO }) {
  const navigate = useNavigate();
  const updateMutation = useUpdateCategoryMutation();
  const statusMutation = useUpdateCategoryMutation();
  const deleteMutation = useDeleteCategoryMutation();
  const { data: teamsData } = useTeamsQuery({ page: 1, limit: 1, category_id: category.id });
  const teamCount = teamsData?.total ?? 0;

  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description ?? "");
  const [saved, setSaved] = useState(false);

  const changed = name.trim() !== category.name || description.trim() !== (category.description ?? "");

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const payload: CategoryUpdateDTO = {};
    if (name.trim() !== category.name) payload.name = name.trim();
    if (description.trim() !== (category.description ?? "")) payload.description = description.trim();
    updateMutation.mutate({ id: category.id, payload }, { onSuccess: () => setSaved(true) });
  };

  const toggleStatus = () => {
    const activate = !category.is_active;
    if (!activate && !window.confirm(`Deactivate category "${category.name}"? Users will no longer be able to raise tickets in it.`)) return;
    statusMutation.mutate({ id: category.id, payload: { is_active: activate } });
  };

  const deleteCategory = () => {
    const teamsWarning =
      teamCount > 0 ? `\n\nWARNING: ${teamCount} team(s) in this category will also be deleted.` : "";
    if (!window.confirm(`Permanently delete category "${category.name}"? This cannot be undone.${teamsWarning}`)) return;
    deleteMutation.mutate(category.id, { onSuccess: () => navigate("/dashboard/categories", { replace: true }) });
  };

  return (
    <div className="space-y-5">
      <Panel title="Category Details" description="Edit the category name and description.">
        <form onSubmit={save} className="space-y-4">
          <Field label="Category name">
            <input className={fieldClass} value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} required />
          </Field>
          <Field label="Description">
            <textarea className={textareaClass} rows={3} value={description} onChange={(e) => { setDescription(e.target.value); setSaved(false); }} />
          </Field>
          <ErrorAlert error={updateMutation.error} fallback="Failed to update the category." />
          {saved && <SuccessNote>Category details updated.</SuccessNote>}
          <div className="flex justify-end">
            <button type="submit" className={buttonClass.primary} disabled={!changed || updateMutation.isPending}>
              <Save className="w-4 h-4" />
              {updateMutation.isPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel title="Category Status" description="Inactive categories are not offered when raising new tickets.">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-slate-600">Current status</span>
              <StatusPill active={category.is_active} />
            </div>
            <ErrorAlert error={statusMutation.error} fallback="Failed to change the category status." />
            <button
              type="button"
              onClick={toggleStatus}
              disabled={statusMutation.isPending}
              className={category.is_active ? buttonClass.dangerOutline : buttonClass.success}
            >
              <Power className="w-4 h-4" />
              {statusMutation.isPending ? "Updating..." : category.is_active ? "Deactivate category" : "Activate category"}
            </button>
          </div>
        </Panel>

        <Panel title="Delete Category" tone="danger" description="Permanently remove this category.">
          <div className="space-y-3">
            <p className="text-xs text-slate-600">
              {teamCount > 0
                ? `${teamCount} team(s) belong to this category and will be deleted with it. Consider deactivating instead.`
                : "Prefer deactivating the category if it may be needed again."}
            </p>
            <ErrorAlert error={deleteMutation.error} fallback="Failed to delete the category." />
            <button type="button" onClick={deleteCategory} disabled={deleteMutation.isPending} className={buttonClass.danger}>
              <Trash2 className="w-4 h-4" />
              {deleteMutation.isPending ? "Deleting..." : "Delete category"}
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

export default CategoryManager;
