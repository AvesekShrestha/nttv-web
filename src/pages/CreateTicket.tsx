import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  FileText,
  Loader2,
  MapPin,
  Send,
  UploadCloud,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { LocationPicker } from "@/components/custom/LocationPicker";
import { useCreateTicketMutation } from "@/api/ticket.api";
import { useCategoriesQuery } from "@/api/category.api";
import type { CategoryResponseDTO } from "@/types/category.type";
import type {
  TicketCreateDTO,
  TicketLocationDTO,
  TicketPriority,
} from "@/types/ticket.type";

// ==================== TYPES & CONSTANTS ====================

interface TicketFormState {
  category_id: string;
  priority: TicketPriority;
  title: string;
  description: string;
  file: File | null;
}

type FormErrors = Partial<
  Record<"category_id" | "title" | "description" | "file", string>
>;

interface PriorityOption {
  value: TicketPriority;
  label: string;
  dotClass: string;
  activeDotClass: string;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const INITIAL_FORM: TicketFormState = {
  category_id: "",
  priority: "LOW",
  title: "",
  description: "",
  file: null,
};

const PRIORITIES: PriorityOption[] = [
  { value: "LOW", label: "Low", dotClass: "bg-muted-foreground" },
  { value: "MEDIUM", label: "Medium", dotClass: "bg-primary" },
  { value: "HIGH", label: "High", dotClass: "bg-warning" },
  { value: "CRITICAL", label: "Critical", dotClass: "bg-destructive" },
];

// ==================== HELPERS ====================

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ==================== COMPONENT ====================

export function CreateTicketPage() {
  const navigate = useNavigate();
  const createTicketMutation = useCreateTicketMutation();

  const { data: categoriesResponse, isLoading: isCategoriesLoading } =
    useCategoriesQuery({ page: 1, limit: 100 });

  const activeCategories = useMemo<CategoryResponseDTO[]>(
    () => (categoriesResponse?.items ?? []).filter((cat) => cat.is_active),
    [categoriesResponse?.items],
  );

  const [form, setForm] = useState<TicketFormState>(INITIAL_FORM);
  const [location, setLocation] = useState<TicketLocationDTO | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!form.file || !form.file.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(form.file);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [form.file]);

  const updateField = <K extends keyof TicketFormState>(
    key: K,
    value: TicketFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key in errors) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const applyFile = (selectedFile: File | null) => {
    if (!selectedFile) return;

    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        file: "Must be 10MB or less",
      }));
      return;
    }

    updateField("file", selectedFile);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] ?? null;
    e.target.value = "";
    applyFile(selectedFile);
  };

  const handleDragLeave = (e: DragEvent<HTMLLabelElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    applyFile(e.dataTransfer.files?.[0] ?? null);
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};

    if (!form.category_id) {
      next.category_id = "Required";
    } else if (!activeCategories.some((c) => c.id === form.category_id)) {
      next.category_id = "Category inactive";
    }

    if (!form.title.trim()) {
      next.title = "Required";
    }

    if (!form.description.trim()) {
      next.description = "Required";
    }

    if (form.file && form.file.size > MAX_FILE_SIZE_BYTES) {
      next.file = "Must be 10MB or less";
    }

    return next;
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: TicketCreateDTO = {
      title: form.title.trim(),
      description: form.description.trim(),
      priority: form.priority,
      category_id: form.category_id,
      ...(location ? { location } : {}),
    };

    createTicketMutation.mutate(
      { payload, file: form.file },
      { onSuccess: () => navigate("/dashboard/tickets") },
    );
  };

  const isPending = createTicketMutation.isPending;

  return (
    <div className="flex w-full flex-col bg-background text-foreground lg:h-full lg:min-h-0 lg:overflow-hidden">
      {/* TOP BAR — matches ApplicationSidebar h-16 header */}
      <header className="flex w-full shrink-0 items-center border-b border-border bg-card px-5 py-3.5 sm:px-8 md:h-16 md:py-0 lg:px-10 xl:px-12">
        <h1 className="text-base font-semibold tracking-tight sm:text-lg">
          Create New Ticket
        </h1>
      </header>

      {/* WORKSPACE — scrolls on mobile/tablet, fits viewport on laptop/desktop */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex w-full flex-1 flex-col px-5 pt-5 pb-10 sm:px-8 sm:pt-6 lg:min-h-0 lg:px-10 lg:pb-12 xl:px-12"
      >
        <div className="grid grid-cols-1 items-stretch gap-5 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:gap-6">
          {/* LEFT: FORM FIELDS */}
          <section className="flex flex-col gap-3.5 rounded-xl border border-border bg-card p-5 shadow-xs lg:col-span-7 lg:min-h-0">
            {/* CATEGORY */}
            <div className="shrink-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="ticket-category"
                  className="text-sm font-medium"
                >
                  Service Category
                </label>
                {errors.category_id && (
                  <InlineError message={errors.category_id} />
                )}
              </div>
              <select
                id="ticket-category"
                value={form.category_id}
                onChange={(e) => updateField("category_id", e.target.value)}
                disabled={isCategoriesLoading || activeCategories.length === 0}
                aria-invalid={Boolean(errors.category_id)}
                className="h-9 w-full cursor-pointer rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-ring focus:ring-2 focus:ring-ring/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="" disabled>
                  {isCategoriesLoading
                    ? "Loading categories..."
                    : activeCategories.length === 0
                      ? "No active categories available"
                      : "Choose a category..."}
                </option>
                {activeCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* PRIORITY */}
            <div className="shrink-0 space-y-1.5">
              <span className="block text-sm font-medium">Priority</span>
              <div
                role="radiogroup"
                aria-label="Priority"
                className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted p-1 sm:grid-cols-4"
              >
                {PRIORITIES.map((p) => {
                  const isSelected = form.priority === p.value;
                  return (
                    <button
                      key={p.value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => updateField("priority", p.value)}
                      className={`flex h-9 items-center justify-center gap-2 rounded-md px-2.5 text-xs transition-all ${
                        isSelected
                          ? "bg-card font-medium text-foreground shadow-xs ring-1 ring-border dark:ring-input"
                          : "font-normal text-muted-foreground hover:bg-card/50 hover:text-foreground"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${p.dotClass} ${
                          isSelected ? "opacity-100" : "opacity-45"
                        }`}
                      />
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SUBJECT */}
            <div className="shrink-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ticket-title" className="text-sm font-medium">
                  Subject
                </label>
                {errors.title && <InlineError message={errors.title} />}
              </div>
              <Input
                id="ticket-title"
                type="text"
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                aria-invalid={Boolean(errors.title)}
                placeholder="Brief summary of the issue"
                className="h-9 bg-background px-3 text-sm"
              />
            </div>

            {/* DESCRIPTION */}
            <div className="flex flex-col gap-1.5 lg:min-h-0 lg:flex-[1.2]">
              <div className="flex shrink-0 items-center justify-between gap-2">
                <label
                  htmlFor="ticket-description"
                  className="text-sm font-medium"
                >
                  Description
                </label>
                {errors.description && (
                  <InlineError message={errors.description} />
                )}
              </div>
              <textarea
                id="ticket-description"
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                aria-invalid={Boolean(errors.description)}
                placeholder="Steps to reproduce, affected service, and expected behavior..."
                className="min-h-[120px] w-full flex-1 resize-y rounded-lg border border-input bg-background p-3 text-sm leading-relaxed text-foreground focus:border-ring focus:ring-2 focus:ring-ring/30 focus:outline-none lg:min-h-0 lg:resize-none"
              />
            </div>

            {/* ATTACHMENT DROPZONE */}
            <div className="flex flex-col gap-1.5 lg:min-h-0 lg:flex-1">
              <div className="flex shrink-0 items-center justify-between gap-2">
                <span className="text-sm font-medium">
                  Attachment{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    (Optional)
                  </span>
                </span>
                {errors.file && <InlineError message={errors.file} />}
              </div>

              {!form.file ? (
                <label
                  htmlFor="ticket-file"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`flex min-h-[130px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-4 text-center transition-colors lg:min-h-0 lg:flex-1 ${
                    isDragging
                      ? "border-primary bg-muted/60"
                      : "border-input bg-muted/35 hover:border-primary/60 hover:bg-muted/60"
                  }`}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card">
                    <UploadCloud className="h-4 w-4 text-primary" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium">
                      Drop a file here, or{" "}
                      <span className="text-primary underline underline-offset-2">
                        browse
                      </span>
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Screenshots, PDFs, or logs — max 10MB
                    </p>
                  </div>
                  <input
                    id="ticket-file"
                    type="file"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>
              ) : (
                <div className="flex min-h-[110px] items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 p-3.5 lg:min-h-0 lg:flex-1">
                  <div className="flex min-w-0 items-center gap-3">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Attachment preview"
                        className="h-16 w-16 shrink-0 rounded-md border border-border object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-border bg-card">
                        <FileText className="h-5 w-5 text-primary" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-sm font-medium">
                        {form.file.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(form.file.size)}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => updateField("file", null)}
                    className="shrink-0 gap-1.5 text-destructive hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
              )}
            </div>
          </section>

          {/* RIGHT: MAP & ACTIONS */}
          <aside className="flex flex-col gap-3.5 rounded-xl border border-border bg-card p-5 shadow-xs lg:col-span-5 lg:min-h-0">
            <div className="flex shrink-0 items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">
                  Issue Location{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    (Optional)
                  </span>
                </h2>
                <p className="text-xs text-muted-foreground">
                  Click the map to place a pin, or drag to adjust.
                </p>
              </div>
              {location && (
                <button
                  type="button"
                  onClick={() => setLocation(null)}
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-destructive hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>

            <div className="relative h-[300px] w-full sm:h-[340px] lg:h-auto lg:min-h-0 lg:flex-1">
              <LocationPicker
                location={location}
                onLocationChange={setLocation}
                className="h-full"
              />
            </div>

            <div className="flex h-9 shrink-0 items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 text-xs">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              {location ? (
                <span className="truncate font-mono text-foreground tabular-nums">
                  {location.latitude.toFixed(6)},{" "}
                  {location.longitude.toFixed(6)}
                </span>
              ) : (
                <span className="truncate text-muted-foreground">
                  No pin placed yet
                </span>
              )}
            </div>

            <Separator className="shrink-0" />

            <div className="flex shrink-0 items-center justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/dashboard/tickets")}
                disabled={isPending}
                className="h-9 px-4"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="h-9 gap-1.5 px-5"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Create Ticket
                  </>
                )}
              </Button>
            </div>
          </aside>
        </div>
      </form>
    </div>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <span
      role="alert"
      className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-destructive"
    >
      <AlertCircle className="h-3 w-3" />
      {message}
    </span>
  );
}

export default CreateTicketPage;
