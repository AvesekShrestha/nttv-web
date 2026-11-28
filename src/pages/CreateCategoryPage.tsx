import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Tag, FileText, ArrowLeft, PlusCircle } from "lucide-react";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import { Button } from "@/components/ui/button";
import { useCreateCategoryMutation } from "@/api/category.api";
import type { CategoryCreateDTO } from "@/types/category.type";

export function CreateCategoryPage() {
  const navigate = useNavigate();
  const createCategoryMutation = useCreateCategoryMutation();

  const [formData, setFormData] = useState<CategoryCreateDTO>({
    name: "",
    description: "",
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    createCategoryMutation.mutate(formData, {
      onSuccess: () => {
        navigate("/dashboard/categories");
      },
    });
  };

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
            <h1 className="text-xl font-bold text-ntc-800">Create New Category</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Add a new root topic or service category for ticket routing and team assignments
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white border border-slate-200/80 rounded-lg p-5 shadow-sm space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-2">
              <Tag className="w-4 h-4 text-ntc-500" /> Category Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Voice"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full h-11 px-4 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-ntc-500 font-medium transition-all"
            />
          </div>

          <div className="bg-white border border-slate-200/80 rounded-lg p-5 shadow-sm space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-2">
              <FileText className="w-4 h-4 text-ntc-500" /> Description
            </label>
            <textarea
              required
              rows={4}
              placeholder="e.g. Voice category description."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-4 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-ntc-500 font-medium resize-none transition-all"
            />
          </div>

          <ErrorAlert error={createCategoryMutation.error} />

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/dashboard/categories")}
              className="cursor-pointer h-10 px-5 text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createCategoryMutation.isPending}
              className="gap-2 bg-ntc-700 hover:bg-ntc-800 text-white font-medium h-10 px-6 text-xs cursor-pointer shadow-sm"
            >
              <PlusCircle className="w-4 h-4" />
              {createCategoryMutation.isPending ? "Creating..." : "Create Category"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateCategoryPage;
