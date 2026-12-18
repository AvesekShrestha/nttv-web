import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Tag, FileText, ArrowLeft, PlusCircle } from "lucide-react";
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

  const trimmedName = formData.name.trim();
  const trimmedDescription = formData.description.trim();
  const canSubmit = Boolean(trimmedName && trimmedDescription);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;

    createCategoryMutation.mutate(
      {
        name: trimmedName,
        description: trimmedDescription,
      },
      {
        onSuccess: () => {
          navigate("/dashboard/categories");
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-background p-6 lg:p-8 space-y-6 text-foreground transition-colors">
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => navigate("/dashboard/categories")}
            aria-label="Back to categories"
            className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md border border-border transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Create New Category
            </h1>
            <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
              Add a new root topic or service category for ticket routing and team assignments
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-card text-card-foreground border border-border rounded-xl p-5 shadow-sm space-y-2">
            <label
              htmlFor="category-name"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2"
            >
              <Tag className="w-4 h-4 text-primary" /> Category Name
            </label>
            <input
              id="category-name"
              type="text"
              required
              placeholder="e.g. Voice"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              className="w-full h-11 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-ring font-medium transition-all"
            />
          </div>

          <div className="bg-card text-card-foreground border border-border rounded-xl p-5 shadow-sm space-y-2">
            <label
              htmlFor="category-description"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2"
            >
              <FileText className="w-4 h-4 text-primary" /> Description
            </label>
            <textarea
              id="category-description"
              required
              rows={4}
              placeholder="e.g. Voice category description."
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, description: e.target.value }))
              }
              className="w-full p-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-ring font-medium resize-none transition-all"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={createCategoryMutation.isPending}
              onClick={() => navigate("/dashboard/categories")}
              className="h-10 px-5 text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createCategoryMutation.isPending || !canSubmit}
              className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium h-10 px-6 text-xs shadow-sm"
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
