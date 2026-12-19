import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FolderTree,
  Clock,
  AlertCircle,
  Edit3,
  Save,
  X,
  Copy,
  Check,
  ShieldCheck,
} from "lucide-react";
import {
  useCategoryDetailQuery,
  useUpdateCategoryMutation,
} from "@/api/category.api";
import { PageHeader } from "@/components/custom/PageHeader";
import type { BreadcrumbItem } from "@/components/custom/Breadcrumbs";
import { useAuthStore } from "@/store/auth.store";
import { formatDateTime } from "@/lib/date.formater";
import { copyTextToClipboard } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
        active
          ? "bg-success/10 text-success ring-1 ring-success/20"
          : "bg-muted text-muted-foreground ring-1 ring-border"
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-success" : "bg-muted-foreground/60"
        }`}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

export function CategoryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const currentUser = useAuthStore((state) => state.user);
  const isAdmin = currentUser?.role?.toUpperCase() === "ADMIN";
  const backTo = isAdmin ? "/dashboard/categories" : "/dashboard";

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [copiedId, setCopiedId] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setIsEditing(false);
    setName("");
    setDescription("");
    setIsActive(true);
    setCopiedId(false);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
  }, [id]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const {
    data: category,
    isLoading,
    isError,
  } = useCategoryDetailQuery(id ?? "");

  const updateCategoryMutation = useUpdateCategoryMutation();

  const categoryBreadcrumbs: BreadcrumbItem[] = isAdmin
    ? [
        { label: "Dashboard", to: "/dashboard" },
        { label: "Categories", to: "/dashboard/categories" },
        {
          label: category?.name ?? (isLoading ? "Loading..." : "Not Found"),
        },
      ]
    : [
        { label: "Dashboard", to: "/dashboard" },
        {
          label: category?.name ?? (isLoading ? "Loading..." : "Not Found"),
        },
      ];

  const hasChanges = category
    ? name.trim() !== category.name ||
      (description.trim() || null) !== (category.description || null) ||
      isActive !== category.is_active
    : false;

  const handleStartEditing = () => {
    if (!category) return;
    setName(category.name);
    setDescription(category.description || "");
    setIsActive(category.is_active);
    setIsEditing(true);
  };

  const handleCopyId = async () => {
    if (!category?.id) return;
    const ok = await copyTextToClipboard(category.id);
    if (!ok) return;

    setCopiedId(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(false), 1500);
  };

  const handleSave = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!id || !name.trim() || !hasChanges) return;

    updateCategoryMutation.mutate(
      {
        id,
        payload: {
          name: name.trim(),
          description: description.trim() || null,
          status: isActive,
        },
      },
      {
        onSuccess: () => {
          setIsEditing(false);
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
        <PageHeader
          title="Category Details"
          breadcrumbs={categoryBreadcrumbs}
          showBack
          backTo={backTo}
          isLoading
        />
        <div
          role="status"
          className="flex flex-1 items-center justify-center p-4 text-muted-foreground sm:p-6 lg:p-8"
        >
          <div className="flex items-center gap-2 font-mono text-[13px]">
            <div
              aria-hidden="true"
              className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent"
            />
            Loading category...
          </div>
        </div>
      </div>
    );
  }

  if (isError || !category) {
    return (
      <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
        <PageHeader
          title="Category Not Found"
          breadcrumbs={categoryBreadcrumbs}
          showBack
          backTo={backTo}
        />
        <div className="flex flex-1 flex-col items-center justify-center space-y-3 p-4 text-center sm:p-6 lg:p-8">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <h2 className="text-base font-semibold text-foreground">
            Category Not Found
          </h2>
          <p className="text-[13px] text-muted-foreground">
            The requested category profile could not be loaded.
          </p>
          <Button
            type="button"
            onClick={() => navigate(backTo)}
            variant="secondary"
            className="h-8 rounded-lg border border-border px-3.5 text-[13px] font-medium"
          >
            {isAdmin ? "Back to Categories" : "Back to Dashboard"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
      <PageHeader
        title={category.name}
        breadcrumbs={categoryBreadcrumbs}
        showBack
        backTo={backTo}
        badge={<StatusBadge active={category.is_active} />}
      />

      {/* Main Content */}
      <div className="w-full min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-6 lg:grid-cols-3">
          {/* Left 2/3: Primary Details & Edit Form */}
          <form
            onSubmit={handleSave}
            className="divide-y divide-border rounded-xl border border-border bg-card text-card-foreground shadow-xs lg:col-span-2"
          >
            {/* Card Header with Edit Action */}
            <div className="flex items-center justify-between gap-4 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                  <FolderTree className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-[13px] font-semibold text-foreground">
                    Category Details
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Name, description, and active status
                  </p>
                </div>
              </div>

              {isAdmin && (
                <div className="flex shrink-0 items-center gap-2">
                  {!isEditing ? (
                    <Button
                      type="button"
                      onClick={handleStartEditing}
                      className="h-8 gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Category
                    </Button>
                  ) : (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setIsEditing(false)}
                        disabled={updateCategoryMutation.isPending}
                        className="h-8 rounded-lg px-2.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <X className="mr-1 h-3.5 w-3.5" />
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={
                          updateCategoryMutation.isPending ||
                          !name.trim() ||
                          !hasChanges
                        }
                        className="h-8 rounded-lg bg-primary px-3 text-xs text-primary-foreground shadow-xs hover:bg-primary/90"
                      >
                        <Save className="mr-1 h-3.5 w-3.5" />
                        {updateCategoryMutation.isPending ? "Saving..." : "Save"}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Form Fields */}
            <div className="space-y-5 p-6">
              {/* Name */}
              <div className="space-y-1.5">
                <label
                  htmlFor="category-name"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Category Name
                </label>
                {isEditing ? (
                  <Input
                    id="category-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-9 bg-background font-medium md:text-[13px]"
                    required
                  />
                ) : (
                  <p className="text-[14px] font-medium text-foreground">
                    {category.name}
                  </p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label
                  htmlFor="category-description"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Description
                </label>
                {isEditing ? (
                  <textarea
                    id="category-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    placeholder="Describe what tickets belong under this category..."
                    className="w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-[13px] leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                ) : (
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    {category.description || "No description provided."}
                  </p>
                )}
              </div>

              {/* Active / Inactive Selector */}
              <div className="flex flex-col justify-between gap-3 border-t border-border pt-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[13px] font-medium text-foreground">
                    Category Status
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {(isEditing ? isActive : category.is_active)
                      ? "Users can select this category when creating tickets"
                      : "Hidden from new ticket creation forms"}
                  </p>
                </div>

                {isEditing ? (
                  <div
                    role="group"
                    aria-label="Category status"
                    className="inline-flex w-fit shrink-0 rounded-lg border border-border bg-muted p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setIsActive(true)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                        isActive
                          ? "bg-card text-success shadow-xs ring-1 ring-border"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          isActive ? "bg-success" : "bg-muted-foreground/60"
                        }`}
                      />
                      Active
                    </button>
                    <button
                      type="button"
                      aria-pressed={!isActive}
                      onClick={() => setIsActive(false)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                        !isActive
                          ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          !isActive ? "bg-foreground" : "bg-muted-foreground/60"
                        }`}
                      />
                      Inactive
                    </button>
                  </div>
                ) : (
                  <StatusBadge active={category.is_active} />
                )}
              </div>
            </div>
          </form>

          {/* Right 1/3: Informative Metadata Card */}
          <aside className="divide-y divide-border rounded-xl border border-border bg-card text-card-foreground shadow-xs">
            <div className="px-5 py-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Record Information
              </h3>
            </div>

            <div className="space-y-4 p-5">
              {/* Category ID */}
              <div className="space-y-1.5">
                <span className="text-xs text-muted-foreground">
                  Category ID
                </span>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2">
                  <code className="truncate font-mono text-xs text-foreground">
                    {category.id}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    title="Copy ID"
                    aria-label={copiedId ? "Category ID copied" : "Copy category ID"}
                    className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {copiedId ? (
                      <Check className="h-3.5 w-3.5 text-success" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* State Summary */}
              <div className="flex items-start gap-2.5 pt-1">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Current Status
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {category.is_active
                      ? "Active — visible for new tickets"
                      : "Inactive — hidden from new tickets"}
                  </p>
                </div>
              </div>

              {/* Created */}
              <div className="flex items-start gap-2.5 pt-1">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Created At
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                    {formatDateTime(category.created_at)}
                  </p>
                </div>
              </div>

              {/* Updated */}
              <div className="flex items-start gap-2.5 pt-1">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Last Modified
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                    {formatDateTime(category.updated_at)}
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default CategoryDetailPage;
