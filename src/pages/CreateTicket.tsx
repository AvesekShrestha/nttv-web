import { useState } from "react";
import { isAxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  RefreshCw,
  Send,
  Tag,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCreateTicketMutation } from "@/api/ticket.api";
import { useCategoriesQuery } from "@/api/category.api";
import type {
  TicketCreateDTO,
  TicketPriority,
} from "@/types/ticket.type";

interface FormErrors {
  title?: string;
  description?: string;
  category_id?: string;
}

const PRIORITIES: {
  label: string;
  value: TicketPriority;
}[] = [
  { label: "Low", value: "LOW" },
  { label: "Medium", value: "MEDIUM" },
  { label: "High", value: "HIGH" },
  { label: "Urgent", value: "CRITICAL" },
];

const STEPS = [
  { id: 1, title: "Category & Priority" },
  { id: 2, title: "Details & Context" },
  { id: 3, title: "Review & Submit" },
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

    if (error.response?.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.response?.status === 403) {
      return "Your account does not have permission for this request.";
    }

    if (!error.response) {
      return "Cannot reach the server. Please try again.";
    }

    return `The server returned HTTP ${error.response?.status}.`;
  }

  return "The request failed. Please try again.";
}

export function CreateTicketPage() {
  const navigate = useNavigate();
  const createTicket = useCreateTicketMutation();

  const {
    data: categoriesResponse,
    isPending: categoriesLoading,
    isError: categoriesFailed,
    error: categoriesError,
    isFetching: categoriesFetching,
    refetch: reloadCategories,
  } = useCategoriesQuery({ page: 1, limit: 5 });

  const invalidCategoryResponse =
    categoriesResponse !== undefined &&
    !Array.isArray(categoriesResponse.items);

  const categories = Array.isArray(categoriesResponse?.items)
    ? categoriesResponse.items
    : [];

  const [currentStep, setCurrentStep] = useState(1);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("LOW");
  const [errors, setErrors] = useState<FormErrors>({});

  const selectedCategory = categories.find(
    (category) => category.id === categoryId,
  );

  const busy = createTicket.isPending;

  const categoryUnavailable =
    categoriesLoading ||
    categoriesFailed ||
    invalidCategoryResponse ||
    categories.length === 0;

  function validateCategory(): FormErrors {
    if (categoryUnavailable) {
      return {
        category_id: "Load the available categories before continuing.",
      };
    }

    if (!selectedCategory) {
      return {
        category_id: "Please select an available category.",
      };
    }

    return {};
  }

  function validateDetails(): FormErrors {
    const result: FormErrors = {};

    if (!title.trim()) {
      result.title = "Title is required.";
    }

    if (!description.trim()) {
      result.description = "Description is required.";
    }

    return result;
  }

  function handleNext() {
    if (busy) return;

    const result =
      currentStep === 1
        ? validateCategory()
        : validateDetails();

    setErrors(result);

    if (Object.keys(result).length === 0) {
      setCurrentStep((step) => Math.min(step + 1, 3));
    }
  }

  function handleSubmit() {
    if (busy || currentStep !== 3) return;

    const categoryErrors = validateCategory();
    const detailErrors = validateDetails();

    setErrors({
      ...categoryErrors,
      ...detailErrors,
    });

    if (Object.keys(categoryErrors).length > 0) {
      setCurrentStep(1);
      return;
    }

    if (Object.keys(detailErrors).length > 0) {
      setCurrentStep(2);
      return;
    }

    const payload: TicketCreateDTO = {
      title: title.trim(),
      description: description.trim(),
      category_id: categoryId,
      priority,
    };

    createTicket.mutate(payload, {
      onSuccess: () => {
        navigate("/dashboard/tickets");
      },
    });
  }

  const panelClass =
    "space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/50";

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400";

  return (
    <div className="min-h-screen space-y-6 bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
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
            <h1 className="text-xl font-semibold">
              Create New Ticket
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Submit a support request to the engineering team.
            </p>
          </div>
        </div>

        <span className="text-xs font-medium text-slate-500">
          Step {currentStep} of {STEPS.length}
        </span>
      </header>

      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-3">
        <aside className="space-y-5 border-b border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-950/50 lg:border-b-0 lg:border-r">
          <h2 className={labelClass}>Progress</h2>

          <ol className="space-y-3">
            {STEPS.map((step) => {
              const active = currentStep === step.id;
              const completed = currentStep > step.id;

              return (
                <li key={step.id}>
                  <button
                    type="button"
                    disabled={!completed || busy}
                    aria-current={active ? "step" : undefined}
                    onClick={() => setCurrentStep(step.id)}
                    className={`flex w-full items-center gap-3 rounded-xl p-3 text-left text-sm ${
                      active
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
                        : "text-slate-500"
                    }`}
                  >
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-lg text-xs ${
                        completed
                          ? "bg-emerald-600 text-white"
                          : active
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-200 dark:bg-slate-800"
                      }`}
                    >
                      {completed ? (
                        <Check className="size-4" />
                      ) : (
                        step.id
                      )}
                    </span>

                    {step.title}
                  </button>
                </li>
              );
            })}
          </ol>

          {selectedCategory && (
            <div className={panelClass}>
              <p className={labelClass}>Selected category</p>
              <p className="break-words text-sm font-medium">
                {selectedCategory.name}
              </p>
            </div>
          )}
        </aside>

        <section className="flex flex-col justify-between space-y-6 p-6 lg:col-span-2 lg:p-8">
          {currentStep === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">
                  Category & Priority
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose the service category for your request.
                </p>
              </div>

              <div className={panelClass}>
                <label htmlFor="ticket-category" className={labelClass}>
                  <Tag className="mr-1 inline size-4" />
                  Category
                </label>

                {categoriesLoading && (
                  <p role="status" className="text-sm text-slate-500">
                    Loading categories…
                  </p>
                )}

                {(categoriesFailed || invalidCategoryResponse) && (
                  <div role="alert" className="space-y-2">
                    <p className="text-sm text-rose-600 dark:text-rose-400">
                      {categoriesFailed
                        ? getErrorMessage(categoriesError)
                        : "The category response is missing its items list."}
                    </p>

                    <Button
                      type="button"
                      variant="outline"
                      disabled={categoriesFetching}
                      onClick={() => void reloadCategories()}
                    >
                      <RefreshCw className="mr-2 size-4" />
                      {categoriesFetching ? "Retrying…" : "Retry"}
                    </Button>
                  </div>
                )}

                {!categoriesLoading &&
                  !categoriesFailed &&
                  !invalidCategoryResponse &&
                  categories.length === 0 && (
                    <p role="status" className="text-sm text-amber-600 dark:text-amber-400">
                      No categories are available. Ask an administrator
                      to create one, then retry.
                    </p>
                  )}

                <select
                  id="ticket-category"
                  value={categoryId}
                  disabled={categoryUnavailable || busy}
                  aria-invalid={!!errors.category_id}
                  aria-describedby={
                    errors.category_id ? "category-error" : undefined
                  }
                  onChange={(event) => {
                    setCategoryId(event.target.value);
                    setErrors((previous) => ({
                      ...previous,
                      category_id: undefined,
                    }));
                  }}
                  className={inputClass}
                >
                  <option value="" disabled>
                    {categoriesLoading
                      ? "Loading categories…"
                      : "Select a category"}
                  </option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                {errors.category_id && (
                  <p
                    id="category-error"
                    role="alert"
                    className="text-xs text-rose-500"
                  >
                    {errors.category_id}
                  </p>
                )}

                {!categoriesFailed && !invalidCategoryResponse && (
                  <button
                    type="button"
                    disabled={categoriesFetching}
                    onClick={() => void reloadCategories()}
                    className="text-xs text-indigo-600 underline disabled:opacity-50 dark:text-indigo-400"
                  >
                    {categoriesFetching ? "Refreshing…" : "Refresh categories"}
                  </button>
                )}
              </div>

              <fieldset className={panelClass} disabled={busy}>
                <legend className={labelClass}>Priority</legend>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PRIORITIES.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={priority === option.value}
                      onClick={() => setPriority(option.value)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                        priority === option.value
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold">
                Ticket Information
              </h2>

              <div className={panelClass}>
                <label htmlFor="ticket-title" className={labelClass}>
                  Title
                </label>

                <input
                  id="ticket-title"
                  type="text"
                  value={title}
                  disabled={busy}
                  aria-invalid={!!errors.title}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    setErrors((previous) => ({
                      ...previous,
                      title: undefined,
                    }));
                  }}
                  placeholder="Briefly describe the issue"
                  className={inputClass}
                />

                {errors.title && (
                  <p role="alert" className="text-xs text-rose-500">
                    {errors.title}
                  </p>
                )}
              </div>

              <div className={panelClass}>
                <label
                  htmlFor="ticket-description"
                  className={labelClass}
                >
                  Description
                </label>

                <textarea
                  id="ticket-description"
                  rows={6}
                  value={description}
                  disabled={busy}
                  aria-invalid={!!errors.description}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    setErrors((previous) => ({
                      ...previous,
                      description: undefined,
                    }));
                  }}
                  placeholder="Explain what happened and any steps to reproduce it"
                  className={inputClass}
                />

                {errors.description && (
                  <p role="alert" className="text-xs text-rose-500">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className={panelClass}>
                <p className="text-sm text-slate-500">
                  Attachments are not available yet.
                </p>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">
                  Review your ticket
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Check the details before creating your ticket.
                </p>
              </div>

              <dl className={panelClass}>
                <div className="grid grid-cols-2 gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <dt className={labelClass}>Category</dt>
                    <dd className="mt-1 break-words text-sm font-medium">
                      {selectedCategory?.name ?? "Unavailable"}
                    </dd>
                  </div>

                  <div>
                    <dt className={labelClass}>Priority</dt>
                    <dd className="mt-1 text-sm font-medium">
                      {PRIORITIES.find(
                        (option) => option.value === priority,
                      )?.label}
                    </dd>
                  </div>
                </div>

                <div className="pt-2">
                  <dt className={labelClass}>Title</dt>
                  <dd className="mt-1 break-words text-sm">
                    {title.trim()}
                  </dd>
                </div>

                <div className="pt-2">
                  <dt className={labelClass}>Description</dt>
                  <dd className="mt-1 max-h-64 overflow-y-auto whitespace-pre-wrap break-words text-sm text-slate-600 dark:text-slate-300">
                    {description.trim()}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {createTicket.isError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{getErrorMessage(createTicket.error)}</span>
            </div>
          )}

          <footer className="flex items-center justify-between border-t border-slate-200 pt-5 dark:border-slate-800">
            {currentStep > 1 ? (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setCurrentStep((step) => step - 1)}
              >
                <ArrowLeft className="mr-2 size-4" />
                Back
              </Button>
            ) : (
              <span />
            )}

            {currentStep < 3 ? (
              <Button
                type="button"
                disabled={
                  busy ||
                  (currentStep === 1 && categoryUnavailable)
                }
                onClick={handleNext}
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                Continue
                <ArrowRight className="ml-2 size-4" />
              </Button>
            ) : (
              <Button
                type="button"
                disabled={busy || categoryUnavailable}
                onClick={handleSubmit}
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                <Send className="mr-2 size-4" />
                {busy ? "Creating ticket…" : "Create ticket"}
              </Button>
            )}
          </footer>
        </section>
      </div>
    </div>
  );
}

export default CreateTicketPage;
