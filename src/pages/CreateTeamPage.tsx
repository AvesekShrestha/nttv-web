import { useMemo, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  FileText,
  FolderGit2,
  Layers,
  LoaderCircle,
  PlusCircle,
  RefreshCw,
  Tag,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { fetchCategories } from "@/api/category.api";
import { useCreateTeamMutation } from "@/api/team.api";
import type { TeamCreateDTO, TeamLevel } from "@/types/team.type";

type FieldErrors = Partial<Record<"name" | "description" | "category_id", string>>;

const TEAM_LEVEL_OPTIONS: readonly {
  value: TeamLevel;
  label: string;
}[] = [
  { value: "L1", label: "Level 1 (L1)" },
  { value: "L2", label: "Level 2 (L2)" },
  { value: "L3", label: "Level 3 (L3)" },
];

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
      return (
        data.detail
          .map((item: { msg?: string }) => item.msg)
          .filter(Boolean)
          .join(". ") || "Please check the form values."
      );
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

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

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

  const pages = categoriesQuery.data?.pages ?? [];
  const totalCategories =
    pages.length > 0 ? pages[pages.length - 1].total : 0;

  const categories = useMemo(
    () => [
      ...new Map(
        (categoriesQuery.data?.pages ?? [])
          .flatMap((page) => page.items)
          .map((category) => [category.id, category] as const),
      ).values(),
    ],
    [categoriesQuery.data?.pages],
  );

  const selectedCategory = categories.find(
    (category) => category.id === formData.category_id,
  );
  const selectedLevel = formData.level ?? "L1";
  const selectedLevelLabel =
    TEAM_LEVEL_OPTIONS.find((option) => option.value === selectedLevel)
      ?.label ?? selectedLevel;

  const trimmedName = formData.name.trim();
  const trimmedDescription = formData.description.trim();
  const busy = createTeam.isPending;

  function updateField<K extends keyof TeamCreateDTO>(
    field: K,
    value: TeamCreateDTO[K],
  ) {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setFieldErrors((previous) => {
      if (!(field in previous)) return previous;
      const next = { ...previous };
      delete next[field as keyof FieldErrors];
      return next;
    });

    createTeam.reset();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    const nextErrors: FieldErrors = {};

    if (!trimmedName) {
      nextErrors.name = "Enter a team name.";
    }

    if (!trimmedDescription) {
      nextErrors.description = "Enter a team description.";
    }

    if (!selectedCategory || !selectedCategory.is_active) {
      nextErrors.category_id = "Select an active category.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});

    createTeam.mutate(
      {
        ...formData,
        name: trimmedName,
        description: trimmedDescription,
      },
      {
        onSuccess: (team) => {
          navigate(`/dashboard/teams/${encodeURIComponent(team.id)}`);
        },
      },
    );
  }

  const labelClass =
    "flex items-center gap-2 text-xs font-medium text-muted-foreground";

  const inputClass =
    "w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm font-medium text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:focus:ring-destructive/20";

  const serverError = createTeam.isError
    ? getErrorMessage(createTeam.error)
    : "";

  return (
    <div className="min-h-screen space-y-6 bg-background p-6 text-foreground transition-colors lg:p-8">
      {/* Top Bar */}
      <header className="flex items-center gap-3.5 border-b border-border pb-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Back to teams"
          disabled={busy}
          onClick={() => navigate("/dashboard/teams")}
          className="h-8 w-8 rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
        </Button>

        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Create New Team
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Choose the support category and team level.
          </p>
        </div>
      </header>

      {/* Main 2/3 + 1/3 Workspace */}
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Left: Unified Divided Form Card */}
        <form
          noValidate
          onSubmit={handleSubmit}
          className="lg:col-span-2 overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs divide-y divide-border"
        >
          {/* Card Header */}
          <div className="flex items-center gap-3 px-6 py-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
              <FolderGit2 className="size-4" />
            </div>
            <div>
              <h2 className="text-[13px] font-semibold text-foreground">
                Team Details
              </h2>
              <p className="text-xs text-muted-foreground">
                Identity, category routing, and support tier
              </p>
            </div>
          </div>

          {/* Section 1: Team Identity */}
          <div className="space-y-5 p-6">
            <div className="space-y-1.5">
              <label htmlFor="team-name" className={labelClass}>
                Team Name
              </label>
              <input
                id="team-name"
                type="text"
                required
                disabled={busy}
                aria-invalid={Boolean(fieldErrors.name)}
                placeholder="e.g. Network Support L1"
                value={formData.name}
                onChange={(event) =>
                  updateField("name", event.target.value)
                }
                className={inputClass}
              />
              {fieldErrors.name && (
                <p role="alert" className="text-xs text-destructive">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="team-description" className={labelClass}>
                <FileText className="size-3.5" />
                Description
              </label>
              <textarea
                id="team-description"
                required
                rows={4}
                disabled={busy}
                aria-invalid={Boolean(fieldErrors.description)}
                placeholder="Describe the team's responsibilities"
                value={formData.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                className={`${inputClass} resize-y leading-relaxed`}
              />
              {fieldErrors.description && (
                <p role="alert" className="text-xs text-destructive">
                  {fieldErrors.description}
                </p>
              )}
            </div>
          </div>

          {/* Section 2: Routing & Tier */}
          <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">
            {/* Category */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="team-category" className={labelClass}>
                  <Tag className="size-3.5" />
                  Category
                </label>
                {categories.length > 0 && totalCategories > 0 && (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {categories.length}/{totalCategories}
                  </span>
                )}
              </div>

              {categoriesQuery.isPending && (
                <p role="status" className="text-xs text-muted-foreground">
                  Loading categories…
                </p>
              )}

              {categoriesQuery.isError && (
                <div
                  role="alert"
                  className="space-y-1.5 text-xs text-destructive"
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

              <div className="relative">
                <select
                  id="team-category"
                  required
                  aria-invalid={Boolean(fieldErrors.category_id)}
                  disabled={
                    busy ||
                    categoriesQuery.isPending ||
                    categories.length === 0
                  }
                  value={formData.category_id}
                  onChange={(event) =>
                    updateField("category_id", event.target.value)
                  }
                  className={`${inputClass} appearance-none pr-9`}
                >
                  <option
                    value=""
                    disabled
                    className="bg-popover text-popover-foreground"
                  >
                    Select a category
                  </option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                      disabled={!category.is_active}
                      className="bg-popover text-popover-foreground"
                    >
                      {category.name}
                      {!category.is_active ? " (inactive)" : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              </div>

              {fieldErrors.category_id && (
                <p role="alert" className="text-xs text-destructive">
                  {fieldErrors.category_id}
                </p>
              )}

              {categoriesQuery.isSuccess && categories.length === 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
                  <span>No categories found.</span>
                  <button
                    type="button"
                    onClick={() => navigate("/dashboard/categories/new")}
                    className="inline-flex items-center gap-1 font-medium underline"
                  >
                    <PlusCircle className="size-3" />
                    Create category
                  </button>
                </div>
              )}

              {categoriesQuery.hasNextPage && (
                <button
                  type="button"
                  disabled={categoriesQuery.isFetching || busy}
                  onClick={() => {
                    void categoriesQuery.fetchNextPage();
                  }}
                  className="text-xs font-medium text-primary underline disabled:opacity-50"
                >
                  {categoriesQuery.isFetchingNextPage
                    ? "Loading…"
                    : "Load more categories"}
                </button>
              )}
            </div>

            {/* Team Level Dropdown */}
            <div className="space-y-2">
              <label htmlFor="team-level" className={labelClass}>
                <Layers className="size-3.5" />
                Team Level
              </label>

              <div className="relative">
                <select
                  id="team-level"
                  disabled={busy}
                  value={selectedLevel}
                  onChange={(event) =>
                    updateField("level", event.target.value as TeamLevel)
                  }
                  className={`${inputClass} appearance-none pr-9`}
                >
                  {TEAM_LEVEL_OPTIONS.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                      className="bg-popover text-popover-foreground"
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              </div>
            </div>
          </div>

          {/* Server Error Banner */}
          {serverError && (
            <div className="px-6 py-4">
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            </div>
          )}

          {/* Footer Action Bar */}
          <div className="flex items-center justify-end gap-3 bg-muted/30 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => navigate("/dashboard/teams")}
              className="h-9 px-4 text-xs font-medium"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={
                busy ||
                categoriesQuery.isPending ||
                (categoriesQuery.isSuccess && categories.length === 0)
              }
              className="h-9 gap-2 bg-primary px-5 text-xs font-medium text-primary-foreground shadow-xs hover:bg-primary/90"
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

        {/* Right: Live Team Summary Aside */}
        <aside className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs divide-y divide-border">
          <div className="px-5 py-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Team Summary
            </h3>
          </div>

          <div className="space-y-4 p-5">
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Name</span>
              <p
                className={`text-sm font-semibold truncate ${
                  trimmedName ? "text-foreground" : "text-muted-foreground/70"
                }`}
              >
                {trimmedName || "Untitled team"}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Category</span>
              {selectedCategory ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground truncate">
                    {selectedCategory.name}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      selectedCategory.is_active
                        ? "bg-success/10 text-success ring-1 ring-success/20"
                        : "bg-muted text-muted-foreground ring-1 ring-border"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        selectedCategory.is_active
                          ? "bg-success"
                          : "bg-muted-foreground/60"
                      }`}
                    />
                    {selectedCategory.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground/70">Not selected</p>
              )}
            </div>

            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Tier</span>
              <div>
                <span className="inline-flex items-center rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-medium text-secondary-foreground">
                  {selectedLevelLabel}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default CreateTeamPage;
