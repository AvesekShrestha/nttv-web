import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FolderTree,
  Clock,
  ArrowLeft,
  AlertCircle,
  Edit3,
  Save,
  X,
  Copy,
  Check,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCategoryDetailQuery,
  useUpdateCategoryMutation,
} from "@/api/category.api";
import { useAuthStore } from "@/store/auth.store";
import { copyTextToClipboard } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full ${
        active
          ? "bg-success/10 text-success ring-1 ring-success/20"
          : "bg-muted text-muted-foreground ring-1 ring-border"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          active ? "bg-success" : "bg-muted-foreground/60"
        }`}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

const formatTimestamp = (value?: string | null) => {
  if (!value) return "N/A";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "N/A" : d.toLocaleString();
};

export function CategoryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const currentUser = useAuthStore((state) => state.user);
  const isAdmin = currentUser?.role === "ADMIN";

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [copiedId, setCopiedId] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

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
    if (!ok) {
      toast.error("Failed to copy Category ID");
      return;
    }

    setCopiedId(true);
    toast.success("Category ID copied");
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(false), 1500);
  };

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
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
      <div className="min-h-screen bg-background p-6 lg:p-8 flex items-center justify-center text-muted-foreground">
        <div className="flex items-center gap-2 text-[13px] font-mono">
          <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          Loading category...
        </div>
      </div>
    );
  }

  if (isError || !category) {
    return (
      <div className="min-h-screen bg-background p-6 lg:p-8 flex flex-col items-center justify-center space-y-3 text-center">
        <AlertCircle className="w-8 h-8 text-destructive" />
        <h2 className="text-base font-semibold text-foreground">
          Category Not Found
        </h2>
        <p className="text-[13px] text-muted-foreground">
          The requested category profile could not be loaded.
        </p>
        <Button
          type="button"
          onClick={() => navigate(-1)}
          variant="secondary"
          className="font-medium text-[13px] h-8 px-3.5 rounded-lg border border-border"
        >
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6 lg:p-8 space-y-6 text-foreground transition-colors">
      {/* Full-Width Top Bar */}
      <div className="w-full flex items-center justify-between pb-4 border-b border-border">
        <div className="flex items-center gap-3.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg border border-border transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>

          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-semibold tracking-tight">
                {category.name}
              </h1>
              <StatusBadge active={category.is_active} />
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Category configuration &amp; ticket routing metadata
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2/3: Primary Details & Edit Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 bg-card text-card-foreground border border-border rounded-xl shadow-xs divide-y divide-border"
        >
          {/* Card Header with Edit Action */}
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 ring-1 ring-primary/20 flex items-center justify-center text-primary">
                <FolderTree className="w-4 h-4" />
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
              <div className="flex items-center gap-2 shrink-0">
                {!isEditing ? (
                  <Button
                    type="button"
                    onClick={handleStartEditing}
                    className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-8 px-3 rounded-lg shadow-xs transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Category
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setIsEditing(false)}
                      disabled={updateCategoryMutation.isPending}
                      className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
                    >
                      <X className="w-3.5 h-3.5 mr-1" />
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={
                        updateCategoryMutation.isPending ||
                        !name.trim() ||
                        !hasChanges
                      }
                      className="h-8 px-3 text-xs bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg shadow-xs"
                    >
                      <Save className="w-3.5 h-3.5 mr-1" />
                      {updateCategoryMutation.isPending ? "Saving..." : "Save"}
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Form Fields */}
          <div className="p-6 space-y-5">
            {/* Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="category-name"
                className="text-xs font-medium text-muted-foreground"
              >
                Category Name
              </label>
              {isEditing ? (
                <input
                  id="category-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-background border border-input rounded-lg px-3 py-2 text-[13px] text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring font-medium"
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
                  className="w-full bg-background border border-input rounded-lg px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring resize-none leading-relaxed"
                />
              ) : (
                <p className="text-[13px] text-muted-foreground leading-relaxed">
                  {category.description || "No description provided."}
                </p>
              )}
            </div>

            {/* Active / Inactive Selector */}
            <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-foreground">
                  Category Status
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {(isEditing ? isActive : category.is_active)
                    ? "Users can select this category when creating tickets"
                    : "Hidden from new ticket creation forms"}
                </p>
              </div>

              {isEditing ? (
                <div
                  role="group"
                  aria-label="Category status"
                  className="inline-flex rounded-lg border border-border bg-muted p-1 w-fit shrink-0"
                >
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setIsActive(true)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                      isActive
                        ? "bg-card text-success shadow-xs ring-1 ring-border"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isActive ? "bg-success" : "bg-muted-foreground/60"
                      }`}
                    />
                    Active
                  </button>
                  <button
                    type="button"
                    aria-pressed={!isActive}
                    onClick={() => setIsActive(false)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                      !isActive
                        ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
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
        <aside className="bg-card text-card-foreground border border-border rounded-xl shadow-xs divide-y divide-border">
          <div className="px-5 py-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Record Information
            </h3>
          </div>

          <div className="p-5 space-y-4">
            {/* Category ID */}
            <div className="space-y-1.5">
              <span className="text-xs text-muted-foreground">
                Category ID
              </span>
              <div className="flex items-center justify-between gap-2 bg-muted/50 border border-border rounded-lg px-3 py-2">
                <code className="text-xs font-mono text-foreground truncate">
                  {category.id}
                </code>
                <button
                  type="button"
                  onClick={handleCopyId}
                  title="Copy ID"
                  aria-label="Copy category ID"
                  className="text-muted-foreground hover:text-foreground shrink-0 transition-colors"
                >
                  {copiedId ? (
                    <Check className="w-3.5 h-3.5 text-success" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* State Summary */}
            <div className="flex items-start gap-2.5 pt-1">
              <ShieldCheck className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-foreground">
                  Current Status
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {category.is_active
                    ? "Active — visible for new tickets"
                    : "Inactive — hidden from new tickets"}
                </p>
              </div>
            </div>

            {/* Created */}
            <div className="flex items-start gap-2.5 pt-1">
              <Clock className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-foreground">
                  Created At
                </p>
                <p className="text-xs font-mono text-muted-foreground mt-0.5">
                  {formatTimestamp(category.created_at)}
                </p>
              </div>
            </div>

            {/* Updated */}
            <div className="flex items-start gap-2.5 pt-1">
              <Clock className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-foreground">
                  Last Modified
                </p>
                <p className="text-xs font-mono text-muted-foreground mt-0.5">
                  {formatTimestamp(category.updated_at)}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default CategoryDetailPage;
