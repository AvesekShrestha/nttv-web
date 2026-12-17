import { useState } from "react";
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
import { Button } from "@/components/ui/button";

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

  const { data: category, isLoading, isError } = useCategoryDetailQuery(id || "");
  const updateCategoryMutation = useUpdateCategoryMutation();

  const handleStartEditing = () => {
    if (!category) return;
    setName(category.name);
    setDescription(category.description || "");
    setIsActive(category.is_active);
    setIsEditing(true);
  };

  const handleCopyId = async () => {
    if (!category?.id) return;
    await navigator.clipboard.writeText(category.id);
    setCopiedId(true);
    toast.success("Category ID copied");
    setTimeout(() => setCopiedId(false), 1500);
  };

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!id || !name.trim()) return;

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
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 flex items-center justify-center text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2 text-[13px] font-mono">
          <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Loading category...
        </div>
      </div>
    );
  }

  if (isError || !category) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 flex flex-col items-center justify-center space-y-3 text-center">
        <AlertCircle className="w-8 h-8 text-rose-500 dark:text-rose-400" />
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Category Not Found
        </h2>
        <p className="text-[13px] text-slate-500 dark:text-slate-400">
          The requested category profile could not be loaded.
        </p>
        <Button
          type="button"
          onClick={() => navigate(-1)}
          className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium text-[13px] h-8 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
        >
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/80 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Full-Width Top Bar */}
      <div className="w-full flex items-center justify-between pb-4 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="h-8 w-8 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-semibold tracking-tight">
                {category.name}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full ${
                  category.is_active
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20"
                    : "bg-slate-500/10 text-slate-600 dark:text-slate-400 ring-1 ring-slate-500/20"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    category.is_active ? "bg-emerald-500" : "bg-slate-400"
                  }`}
                />
                {category.is_active ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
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
          className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80"
        >
          {/* Card Header with Edit Action */}
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 ring-1 ring-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <FolderTree className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                  Category Details
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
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
                    className="gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs h-8 px-3 rounded-lg shadow-xs transition-colors cursor-pointer"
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
                      className="h-8 px-2.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5 mr-1" />
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={updateCategoryMutation.isPending}
                      className="h-8 px-3 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-xs cursor-pointer"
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
              <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Category Name
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                  required
                />
              ) : (
                <p className="text-[14px] font-medium text-slate-900 dark:text-slate-100">
                  {category.name}
                </p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Description
              </label>
              {isEditing ? (
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  placeholder="Describe what tickets belong under this category..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none leading-relaxed"
                />
              ) : (
                <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {category.description || "No description provided."}
                </p>
              )}
            </div>

            {/* Active / Inactive Selector */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-slate-800 dark:text-slate-200">
                  Category Status
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {(isEditing ? isActive : category.is_active)
                    ? "Users can select this category when creating tickets"
                    : "Hidden from new ticket creation forms"}
                </p>
              </div>

              {isEditing ? (
                <div
                  role="group"
                  aria-label="Category status"
                  className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-950 p-1 w-fit shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setIsActive(true)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                      isActive
                        ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isActive ? "bg-emerald-500" : "bg-slate-400/60"
                      }`}
                    />
                    Active
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsActive(false)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                      !isActive
                        ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        !isActive ? "bg-slate-500 dark:bg-slate-300" : "bg-slate-400/60"
                      }`}
                    />
                    Inactive
                  </button>
                </div>
              ) : (
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md w-fit ${
                    category.is_active
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      category.is_active ? "bg-emerald-500" : "bg-slate-400"
                    }`}
                  />
                  {category.is_active ? "Active" : "Inactive"}
                </span>
              )}
            </div>
          </div>
        </form>

        {/* Right 1/3: Informative Metadata Card */}
        <aside className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
          <div className="px-5 py-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Record Information
            </h3>
          </div>

          <div className="p-5 space-y-4">
            {/* Category ID */}
            <div className="space-y-1.5">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Category ID
              </span>
              <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded-lg px-3 py-2">
                <code className="text-xs font-mono text-slate-800 dark:text-slate-200 truncate">
                  {category.id}
                </code>
                <button
                  type="button"
                  onClick={handleCopyId}
                  title="Copy ID"
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0 cursor-pointer transition-colors"
                >
                  {copiedId ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* State Summary */}
            <div className="flex items-start gap-2.5 pt-1">
              <ShieldCheck className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Current Status
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {category.is_active
                    ? "Active — visible for new tickets"
                    : "Inactive — hidden from new tickets"}
                </p>
              </div>
            </div>

            {/* Created */}
            <div className="flex items-start gap-2.5 pt-1">
              <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Created At
                </p>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                  {category.created_at
                    ? new Date(category.created_at).toLocaleString()
                    : "N/A"}
                </p>
              </div>
            </div>

            {/* Updated */}
            <div className="flex items-start gap-2.5 pt-1">
              <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Last Modified
                </p>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                  {category.updated_at
                    ? new Date(category.updated_at).toLocaleString()
                    : "N/A"}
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
