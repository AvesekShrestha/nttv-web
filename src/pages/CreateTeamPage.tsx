import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  FileText,
  FolderGit2,
  Layers,
  LoaderCircle,
  PlusCircle,
  RefreshCw,
  Tag,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { fetchCategories } from "@/api/category.api";
import { useCreateTeamMutation } from "@/api/team.api";
import type {
  TeamCreateDTO,
  TeamLevel,
} from "@/types/team.type";

function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data?.message === "string") {
      return data.message;
    }

    if (typeof data?.detail === "string") {
      return data.detail;
    }

    if (Array.isArray(data?.detail)) {
      return data.detail
        .map((item: { msg?: string }) => item.msg)
        .filter(Boolean)
        .join(". ") || "Please check the form values.";
    }

    if (!error.response) {
      return "Cannot reach the server. Please try again.";
    }
  }

  return "The request failed. Please try again.";
}

export function CreateTeamPage() {
  const navigate = useNavigate();
  const createTeam = useCreateTeamMutation();

  const [formData, setFormData] = useState<TeamCreateDTO>({
    name: "",
    description: "",
    category_id: "",
    level: "L1",
  });

  const [formError, setFormError] = useState("");

  const categoriesQuery = useInfiniteQuery({
    queryKey: ["categories", "team-create-options"],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchCategories({
        page: pageParam,
        limit: 5,
      }),
    getNextPageParam: (lastPage) => {
      if (
        lastPage.items.length === 0 ||
        lastPage.page * lastPage.limit >= lastPage.total
      ) {
        return undefined;
      }

      return lastPage.page + 1;
    },
    retry: false,
  });

  const categories = [
    ...new Map(
      (categoriesQuery.data?.pages ?? [])
        .flatMap((page) => page.items)
        .map((category) => [category.id, category] as const),
    ).values(),
  ];

  const selectedCategory = categories.find(
    (category) => category.id === formData.category_id,
  );

  const busy = createTeam.isPending;

  function updateField<K extends keyof TeamCreateDTO>(
    field: K,
    value: TeamCreateDTO[K],
  ) {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setFormError("");
    createTeam.reset();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setFormError("");

    if (!formData.name.trim()) {
      const message = "Enter a team name.";
      setFormError(message);
      toast.error(message);
      return;
    }

    if (!formData.description.trim()) {
      const message = "Enter a team description.";
      setFormError(message);
      toast.error(message);
      return;
    }

    if (!selectedCategory || !selectedCategory.is_active) {
      const message = "Select an active category.";
      setFormError(message);
      toast.error(message);
      return;
    }

    createTeam.mutate(
      {
        ...formData,
        name: formData.name.trim(),
        description: formData.description.trim(),
      },
      {
        onSuccess: (team) => {
          const responseWithMessage = team as typeof team & {
            message?: string;
          };

          toast.success(
            typeof responseWithMessage.message === "string" &&
              responseWithMessage.message.trim()
              ? responseWithMessage.message
              : "Team created successfully.",
          );

          // Open the new team so members can be added immediately.
          navigate(`/dashboard/teams/${encodeURIComponent(team.id)}`);
        },
        onError: (err) => {
          toast.error(getErrorMessage(err));
        },
      },
    );
  }

  const panelClass =
    "space-y-2 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";

  const labelClass =
    "flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400";

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm font-medium outline-none transition-all focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950/50";

  const error = formError ||
    (createTeam.isError
      ? getErrorMessage(createTeam.error)
      : "");

  return (
    <div className="min-h-screen space-y-6 bg-slate-50 p-6 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 lg:p-8">
      <header className="flex items-center gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Go back"
          disabled={busy}
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="size-4" />
        </Button>

        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Create New Team
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Choose the support category and team level.
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-2xl space-y-6"
      >
        <div className={panelClass}>
          <label htmlFor="team-name" className={labelClass}>
            <FolderGit2 className="size-4 text-indigo-500" />
            Team Name
          </label>

          <input
            id="team-name"
            type="text"
            required
            disabled={busy}
            placeholder="e.g. Network Support L1"
            value={formData.name}
            onChange={(event) =>
              updateField("name", event.target.value)
            }
            className={inputClass}
          />
        </div>

        <div className={panelClass}>
          <label htmlFor="team-description" className={labelClass}>
            <FileText className="size-4 text-indigo-500" />
            Description
          </label>

          <textarea
            id="team-description"
            required
            rows={4}
            disabled={busy}
            placeholder="Describe the team's responsibilities"
            value={formData.description}
            onChange={(event) =>
              updateField("description", event.target.value)
            }
            className={`${inputClass} resize-y`}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className={panelClass}>
            <label htmlFor="team-category" className={labelClass}>
              <Tag className="size-4 text-indigo-500" />
              Category
            </label>

            {categoriesQuery.isPending && (
              <p role="status" className="text-xs text-slate-500">
                Loading categories…
              </p>
            )}

            {categoriesQuery.isError && (
              <div
                role="alert"
                className="space-y-2 text-xs text-rose-600 dark:text-rose-400"
              >
                <p>{getErrorMessage(categoriesQuery.error)}</p>

                <button
                  type="button"
                  disabled={categoriesQuery.isFetching}
                  onClick={() => {
                    if (categoriesQuery.isFetchNextPageError) {
                      void categoriesQuery.fetchNextPage();
                    } else {
                      void categoriesQuery.refetch();
                    }
                  }}
                  className="inline-flex items-center gap-1 underline disabled:opacity-50"
                >
                  <RefreshCw className="size-3" />
                  Retry
                </button>
              </div>
            )}

            <select
              id="team-category"
              required
              disabled={
                busy ||
                categoriesQuery.isPending ||
                categories.length === 0
              }
              value={formData.category_id}
              onChange={(event) =>
                updateField("category_id", event.target.value)
              }
              className={inputClass}
            >
              <option value="" disabled>
                Select a category
              </option>

              {categories.map((category) => (
                <option
                  key={category.id}
                  value={category.id}
                  disabled={!category.is_active}
                >
                  {category.name}
                  {!category.is_active ? " (inactive)" : ""}
                </option>
              ))}
            </select>

            {categoriesQuery.isSuccess &&
              categories.length === 0 && (
                <p className="text-xs text-amber-600">
                  No categories found. Create a category first.
                </p>
              )}

            {categoriesQuery.hasNextPage && (
              <button
                type="button"
                disabled={categoriesQuery.isFetching || busy}
                onClick={() => {
                  void categoriesQuery.fetchNextPage();
                }}
                className="text-xs font-medium text-indigo-600 underline disabled:opacity-50 dark:text-indigo-400"
              >
                {categoriesQuery.isFetchingNextPage
                  ? "Loading…"
                  : "Load more categories"}
              </button>
            )}
          </div>

          <div className={panelClass}>
            <label htmlFor="team-level" className={labelClass}>
              <Layers className="size-4 text-indigo-500" />
              Team Level
            </label>

            <select
              id="team-level"
              disabled={busy}
              value={formData.level ?? "L1"}
              onChange={(event) =>
                updateField("level", event.target.value as TeamLevel)
              }
              className={inputClass}
            >
              <option value="L1">Level 1 (L1)</option>
              <option value="L2">Level 2 (L2)</option>
              <option value="L3">Level 3 (L3)</option>
            </select>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => navigate("/dashboard/teams")}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={
              busy ||
              categoriesQuery.isPending ||
              !selectedCategory?.is_active
            }
            className="gap-2 bg-indigo-600 text-white hover:bg-indigo-700"
          >
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <PlusCircle className="size-4" />
            )}
            {busy ? "Creating Team…" : "Create Team"}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default CreateTeamPage;
