import { useParams, useNavigate } from "react-router-dom";
import {
  FolderTree,
  Clock,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  FileText,
  Hash,
} from "lucide-react";
import { useCategoryDetailQuery } from "@/api/category.api";
import { useAuthStore } from "@/store/auth.store";
import { normalizeRole } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { CategoryManager } from "@/components/custom/admin/CategoryManager";

export function CategoryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const currentUser = useAuthStore((state) => state.user);
  const isAdmin = normalizeRole(currentUser?.role) === "ADMIN";

  const { data: category, isLoading, isError } = useCategoryDetailQuery(id || "");

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 flex items-center justify-center text-slate-500 transition-colors">
        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="w-3.5 h-3.5 border-2 border-ntc-500 border-t-transparent rounded-full animate-spin" />
          Loading category profile...
        </div>
      </div>
    );
  }

  if (isError || !category) {
    return (
      <div className="p-6 lg:p-8 flex flex-col items-center justify-center space-y-4 text-center transition-colors">
        <AlertCircle className="w-8 h-8 text-rose-500" />
        <h2 className="text-lg font-semibold text-slate-900">Category Not Found</h2>
        <p className="text-xs text-slate-500">The requested category profile could not be loaded.</p>
        <Button
          onClick={() => navigate(-1)}
          className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-xs h-8 px-3.5 rounded-md border border-slate-200 cursor-pointer transition-colors"
        >
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-6 text-slate-900 transition-colors">
      <div className="flex items-center justify-between pb-4 border-b-2 border-ntc-700">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md border border-slate-200 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-ntc-800">Category Details</h1>
            <p className="text-xs text-slate-500 mt-0.5">ID: {category.id}</p>
          </div>
        </div>

      </div>

      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm flex items-center justify-between transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-lg bg-ntc-50 border border-ntc-100 flex items-center justify-center text-ntc-600 font-bold text-xl">
              <FolderTree className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{category.name}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{category.description || "No description provided."}</p>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full ${category.is_active
                ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                : "bg-slate-100 text-slate-600 border border-slate-200"
              }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${category.is_active ? "bg-emerald-500" : "bg-slate-400"}`} />
            {category.is_active ? "Active" : "Inactive"}
          </span>
        </div>

        <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6 transition-colors">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Category Metadata</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-500 text-xs">
                <Hash className="w-3.5 h-3.5 text-ntc-600" />
                <span>Category ID</span>
              </div>
              <p className="text-xs font-mono text-slate-800">{category.id}</p>
            </div>

            <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-slate-500 text-xs">
                <FolderTree className="w-3.5 h-3.5 text-ntc-600" />
                <span>Category Name</span>
              </div>
              <p className="text-xs font-medium text-slate-800">{category.name}</p>
            </div>

            <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 p-4 rounded-lg md:col-span-2">
              <div className="flex items-center gap-2 text-slate-500 text-xs">
                <FileText className="w-3.5 h-3.5 text-ntc-600" />
                <span>Description</span>
              </div>
              <p className="text-xs text-slate-800">{category.description || "No description provided."}</p>
            </div>

            <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 p-4 rounded-lg md:col-span-2">
              <div className="flex items-center gap-2 text-slate-500 text-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-ntc-600" />
                <span>Status</span>
              </div>
              <p className="text-xs font-medium text-slate-800">
                  {category.is_active ? "Active" : "Inactive"}
                </p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-slate-500 font-mono">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-slate-400" />
              <span>Created: {category.created_at ? new Date(category.created_at).toLocaleString() : "N/A"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-slate-400" />
              <span>Updated: {category.updated_at ? new Date(category.updated_at).toLocaleString() : "N/A"}</span>
            </div>
          </div>
        </section>

        {isAdmin && <CategoryManager key={category.id} category={category} />}
      </div>
    </div>
  );
}

export default CategoryDetailPage;
