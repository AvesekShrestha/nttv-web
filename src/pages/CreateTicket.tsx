import { useState, useMemo, useRef, useEffect, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  UploadCloud,
  X,
  AlertCircle,
  FileText,
  ArrowRight,
  ArrowLeft,
  Send,
  Check,
  MapPin,
  ChevronDown,
} from "lucide-react";

import LocationPicker from "@/components/custom/LocationPicker";
import { PageHeader } from "@/components/custom/PageHeader";
import { Button } from "@/components/ui/button";
import { useCreateTicketMutation } from "@/api/ticket.api";
import { useCategoriesQuery } from "@/api/category.api";

import type {
  TicketPriority,
  TicketLocationDTO,
} from "@/types/ticket.type";

// ==================== TYPES ====================

export type PriorityId = "low" | "medium" | "high" | "urgent";

interface PriorityOption {
  id: PriorityId;
  label: string;
  description: string;
  value: TicketPriority;
  dotColor: string;
}

interface TicketFormData {
  title: string;
  description: string;
  category_id: string;
  priority: TicketPriority;
  file: File | null;
}

interface FormErrors {
  title?: string;
  description?: string;
  category_id?: string;
  file?: string;
}

// ==================== CONSTANTS ====================

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const PRIORITIES: PriorityOption[] = [
  {
    id: "low",
    label: "Low",
    description: "Minor inquiry or request",
    value: "LOW",
    dotColor: "bg-muted-foreground",
  },
  {
    id: "medium",
    label: "Medium",
    description: "Standard service issue",
    value: "MEDIUM",
    dotColor: "bg-primary",
  },
  {
    id: "high",
    label: "High",
    description: "Degraded performance",
    value: "HIGH",
    dotColor: "bg-warning",
  },
  {
    id: "urgent",
    label: "Urgent",
    description: "Critical outage or blocker",
    value: "CRITICAL",
    dotColor: "bg-destructive",
  },
];

const STEPS = [
  { id: 1, title: "Category & Priority", subtitle: "Scope & urgency" },
  { id: 2, title: "Ticket Details", subtitle: "Subject & description" },
  { id: 3, title: "Review & Submit", subtitle: "Final confirmation" },
];

// ==================== MAIN COMPONENT ====================

export function CreateTicketPage() {
  const navigate = useNavigate();
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const categoryPickerRef = useRef<HTMLDivElement>(null);
  const mobileSheetRef = useRef<HTMLDivElement>(null);

  const createTicketMutation = useCreateTicketMutation();

  const {
    data: categoriesResponse,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
  } = useCategoriesQuery({
    page: 1,
    limit: 100,
  });

  const activeCategories = useMemo(
    () =>
      (categoriesResponse?.items ?? []).filter((cat) => {
        const record = cat as unknown as {
          is_active?: boolean;
          status?: string;
        };

        if (typeof record.is_active === "boolean") {
          return record.is_active;
        }

        if (typeof record.status === "string") {
          return record.status.toLowerCase() === "active";
        }

        return true;
      }),
    [categoriesResponse?.items],
  );

  // ==================== FORM STATE ====================

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isCategoryOpen, setIsCategoryOpen] = useState<boolean>(false);

  const [formData, setFormData] = useState<TicketFormData>({
    title: "",
    description: "",
    category_id: "",
    priority: "LOW",
    file: null,
  });

  // Location has its own independent state.
  const [location, setLocation] = useState<TicketLocationDTO | null>(null);

  const [errors, setErrors] = useState<FormErrors>({});

  const isCategoryDisabled =
    isCategoriesLoading || isCategoriesError || activeCategories.length === 0;

  // ==================== EFFECTS ====================

  useEffect(() => {
    if (!isCategoryOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCategoryOpen(false);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        categoryPickerRef.current?.contains(target) ||
        mobileSheetRef.current?.contains(target)
      ) {
        return;
      }
      setIsCategoryOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    if (window.innerWidth < 640) {
      document.body.style.overflow = "hidden";
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isCategoryOpen]);

  useEffect(() => {
    if (isCategoryDisabled && isCategoryOpen) {
      setIsCategoryOpen(false);
    }
  }, [isCategoryDisabled, isCategoryOpen]);

  // ==================== HELPERS ====================

  const goToStep = (step: number) => {
    setIsCategoryOpen(false);
    setCurrentStep(step);
    contentScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // ==================== HANDLERS ====================

  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  };

  const handleCategoryChange = (catId: string) => {
    setFormData((prev) => ({
      ...prev,
      category_id: catId,
    }));

    if (errors.category_id) {
      setErrors((prev) => ({
        ...prev,
        category_id: undefined,
      }));
    }

    setIsCategoryOpen(false);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null;

    e.target.value = "";

    if (!selectedFile) return;

    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        file: "File size must be 10MB or less",
      }));
      return;
    }

    setErrors((prev) => ({
      ...prev,
      file: undefined,
    }));

    setFormData((prev) => ({
      ...prev,
      file: selectedFile,
    }));
  };

  // ==================== VALIDATION ====================

  const getStepErrors = (step: number): FormErrors => {
    const newErrors: FormErrors = {};

    if (step === 1) {
      if (!formData.category_id) {
        newErrors.category_id = "Please select a category";
      } else if (!activeCategories.some((c) => c.id === formData.category_id)) {
        newErrors.category_id = "Selected category is no longer active";
      }
    } else if (step === 2) {
      if (!formData.title.trim()) {
        newErrors.title = "Title is required";
      }

      if (!formData.description.trim()) {
        newErrors.description = "Description is required";
      }

      if (formData.file && formData.file.size > MAX_FILE_SIZE_BYTES) {
        newErrors.file = "File size must be 10MB or less";
      }
    }

    return newErrors;
  };

  const validateStep = (step: number): boolean => {
    const stepErrors = getStepErrors(step);
    setErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      goToStep(Math.min(currentStep + 1, STEPS.length));
    }
  };

  const handleBack = () => {
    goToStep(Math.max(currentStep - 1, 1));
  };

  // ==================== SUBMISSION ====================

  const handleFinalSubmit = () => {
    if (createTicketMutation.isPending) return;

    const step1Errors = getStepErrors(1);
    const step2Errors = getStepErrors(2);
    const allErrors = { ...step1Errors, ...step2Errors };

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      goToStep(Object.keys(step1Errors).length > 0 ? 1 : 2);
      return;
    }

    createTicketMutation.mutate(
      {
        payload: {
          title: formData.title.trim(),
          description: formData.description.trim(),
          priority: formData.priority,
          category_id: formData.category_id,
          location: location
            ? {
                latitude: location.latitude,
                longitude: location.longitude,
              }
            : undefined,
        },
        file: formData.file,
      },
      {
        onSuccess: () => {
          navigate("/dashboard/tickets");
        },
      },
    );
  };

  // ==================== DERIVED DATA ====================

  const selectedCategoryObj = activeCategories.find(
    (c) => c.id === formData.category_id,
  );

  const selectedPriorityObj = PRIORITIES.find(
    (p) => p.value === formData.priority,
  );

  const categoryTriggerLabel = isCategoriesLoading
    ? "Loading categories..."
    : isCategoriesError
      ? "Failed to load categories"
      : activeCategories.length === 0
        ? "No active categories available"
        : selectedCategoryObj?.name || "Choose a category...";

  // ==================== RENDER ====================

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-background text-foreground transition-colors">
      <PageHeader
        title="Create New Ticket"
        subtitle="Submit a support request to the engineering team"
        badge={
          <span className="shrink-0 whitespace-nowrap rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
            Step {currentStep} / {STEPS.length}
          </span>
        }
        className="px-4 sm:px-6 lg:px-8"
      />

      {/* FORM CONTAINER */}
      <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-1 flex-col justify-center px-4 py-6 sm:px-6 lg:px-8 lg:pb-16">
        <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs">
          <div className="grid grid-cols-1 lg:h-[570px] lg:grid-cols-12">
            {/* SIDEBAR */}
            <div className="flex flex-col justify-between border-b border-border bg-muted/40 p-5 sm:p-6 lg:col-span-4 lg:border-b-0 lg:border-r lg:p-8">
              <div className="space-y-2.5">
                {STEPS.map((s) => {
                  const isActive = s.id === currentStep;
                  const isDone = s.id < currentStep;

                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={!isDone}
                      onClick={() => isDone && goToStep(s.id)}
                      className={`flex w-full items-center gap-3.5 rounded-xl p-3.5 text-left transition-colors ${
                        isDone
                          ? "cursor-pointer hover:bg-accent"
                          : "cursor-default"
                      } ${
                        isActive ? "bg-card shadow-2xs ring-1 ring-border" : ""
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                          isDone
                            ? "bg-foreground text-background"
                            : isActive
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" /> : s.id}
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-foreground">
                          {s.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {s.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* SIDEBAR SUMMARY */}
              <div className="hidden space-y-2.5 border-t border-border pt-4 text-xs lg:block">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Category</span>
                  <span className="max-w-[160px] truncate font-medium text-foreground">
                    {selectedCategoryObj?.name || "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Priority</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${selectedPriorityObj?.dotColor}`}
                    />
                    {selectedPriorityObj?.label}
                  </span>
                </div>

                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Location</span>
                  <span className="font-medium text-foreground">
                    {location ? "Selected" : "Not selected"}
                  </span>
                </div>
              </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="flex min-h-[450px] min-w-0 flex-col justify-between lg:col-span-8 lg:h-full lg:min-h-0">
              <div
                ref={contentScrollRef}
                className="min-w-0 flex-1 p-5 sm:p-8 lg:overflow-y-auto lg:p-10"
              >
                {/* STEP 1 */}
                {currentStep === 1 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        Category & Priority
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Select the department category and urgency level.
                      </p>
                    </div>

                    <div className="space-y-6">
                      {/* CATEGORY */}
                      <div className="min-w-0 space-y-2">
                        <label
                          htmlFor="ticket-category"
                          className="block text-xs font-medium text-foreground"
                        >
                          Service Category
                        </label>

                        <div ref={categoryPickerRef} className="relative min-w-0">
                          <button
                            id="ticket-category"
                            type="button"
                            disabled={isCategoryDisabled}
                            aria-haspopup="listbox"
                            aria-expanded={isCategoryOpen}
                            aria-controls="ticket-category-listbox"
                            onClick={() => setIsCategoryOpen((prev) => !prev)}
                            className={`flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg border bg-background px-3.5 text-left text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60 ${
                              isCategoryOpen
                                ? "border-primary ring-2 ring-ring/30"
                                : "border-input hover:border-primary/60"
                            }`}
                          >
                            <span
                              className={`min-w-0 flex-1 truncate ${
                                selectedCategoryObj
                                  ? "text-foreground"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {categoryTriggerLabel}
                            </span>

                            <ChevronDown
                              aria-hidden="true"
                              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 ${
                                isCategoryOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>

                          {/* Desktop dropdown */}
                          {isCategoryOpen && (
                            <div
                              id="ticket-category-listbox"
                              role="listbox"
                              aria-label="Service categories"
                              className="absolute left-0 right-0 top-full z-30 mt-1.5 hidden max-h-60 overflow-y-auto rounded-xl border border-border bg-card p-1.5 text-card-foreground shadow-lg sm:block"
                            >
                              {activeCategories.map((cat) => {
                                const isSelected =
                                  formData.category_id === cat.id;

                                return (
                                  <button
                                    key={cat.id}
                                    type="button"
                                    role="option"
                                    aria-selected={isSelected}
                                    onClick={() => handleCategoryChange(cat.id)}
                                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                                      isSelected
                                        ? "bg-primary/10 font-medium text-primary"
                                        : "text-foreground hover:bg-accent"
                                    }`}
                                  >
                                    <span className="min-w-0 flex-1 wrap-break-word">
                                      {cat.name}
                                    </span>
                                    {isSelected && (
                                      <Check className="h-4 w-4 shrink-0 text-primary" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Mobile bottom sheet */}
                        {isCategoryOpen &&
                          typeof document !== "undefined" &&
                          createPortal(
                            <div className="fixed inset-0 z-50 flex items-end sm:hidden">
                              <div
                                aria-hidden="true"
                                onClick={() => setIsCategoryOpen(false)}
                                className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
                              />

                              <div
                                ref={mobileSheetRef}
                                role="dialog"
                                aria-modal="true"
                                aria-label="Select service category"
                                className="relative z-10 flex max-h-[75dvh] w-full flex-col rounded-t-2xl border-t border-border bg-card pb-[env(safe-area-inset-bottom)] text-card-foreground shadow-xl"
                              >
                                <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3.5">
                                  <div>
                                    <h3 className="text-sm font-semibold text-foreground">
                                      Select Category
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                      Choose the service related to your issue
                                    </p>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => setIsCategoryOpen(false)}
                                    aria-label="Close category picker"
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                                  >
                                    <X className="h-4 w-4" />
                                  </button>
                                </div>

                                <div
                                  role="listbox"
                                  aria-label="Service categories"
                                  className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2"
                                >
                                  {activeCategories.map((cat) => {
                                    const isSelected =
                                      formData.category_id === cat.id;

                                    return (
                                      <button
                                        key={cat.id}
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        onClick={() =>
                                          handleCategoryChange(cat.id)
                                        }
                                        className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-sm transition-colors ${
                                          isSelected
                                            ? "bg-primary/10 font-medium text-primary"
                                            : "text-foreground hover:bg-accent active:bg-accent"
                                        }`}
                                      >
                                        <span className="min-w-0 flex-1 wrap-break-word">
                                          {cat.name}
                                        </span>
                                        {isSelected && (
                                          <Check className="h-4 w-4 shrink-0 text-primary" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>,
                            document.body,
                          )}

                        {isCategoriesError && (
                          <p className="flex items-center gap-1.5 text-xs text-destructive">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            Could not load service categories. Please refresh and try again.
                          </p>
                        )}

                        {errors.category_id && (
                          <p className="flex items-center gap-1.5 text-xs text-destructive">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            {errors.category_id}
                          </p>
                        )}
                      </div>

                      {/* PRIORITY */}
                      <div className="space-y-2.5">
                        <span className="block text-xs font-medium text-foreground">
                          Priority Level
                        </span>

                        <div
                          role="radiogroup"
                          aria-label="Priority Level"
                          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                        >
                          {PRIORITIES.map((p) => {
                            const isSelected = formData.priority === p.value;

                            return (
                              <button
                                key={p.id}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                onClick={() =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    priority: p.value,
                                  }))
                                }
                                className={`group relative flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 text-left transition-all ${
                                  isSelected
                                    ? "border-primary bg-primary/5"
                                    : "border-border bg-background hover:border-input hover:bg-accent/50"
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`h-2 w-2 rounded-full ${p.dotColor}`}
                                    />
                                    <span className="text-xs font-semibold text-foreground">
                                      {p.label}
                                    </span>
                                  </div>
                                  <p className="mt-1 pl-4 text-[11px] text-muted-foreground">
                                    {p.description}
                                  </p>
                                </div>

                                <span
                                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                    isSelected
                                      ? "border-primary bg-primary"
                                      : "border-input"
                                  }`}
                                >
                                  {isSelected && (
                                    <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2 */}
                {currentStep === 2 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        Ticket Details
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Describe the issue clearly for faster resolution.
                      </p>
                    </div>

                    <div className="space-y-4">
                      {/* TITLE */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="ticket-title"
                          className="block text-xs font-medium text-foreground"
                        >
                          Subject
                        </label>

                        <input
                          id="ticket-title"
                          type="text"
                          name="title"
                          value={formData.title}
                          onChange={handleInputChange}
                          placeholder="Brief summary of the issue"
                          className="h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
                        />

                        {errors.title && (
                          <p className="flex items-center gap-1.5 text-xs text-destructive">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            {errors.title}
                          </p>
                        )}
                      </div>

                      {/* DESCRIPTION */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="ticket-description"
                          className="block text-xs font-medium text-foreground"
                        >
                          Description
                        </label>

                        <textarea
                          id="ticket-description"
                          name="description"
                          rows={4}
                          value={formData.description}
                          onChange={handleInputChange}
                          placeholder="Steps to reproduce, expected behavior, and affected service..."
                          className="w-full resize-none rounded-lg border border-input bg-background p-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
                        />

                        {errors.description && (
                          <p className="flex items-center gap-1.5 text-xs text-destructive">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            {errors.description}
                          </p>
                        )}
                      </div>

                      {/* LOCATION PICKER */}
                      <div className="space-y-2">
                        <div>
                          <span className="block text-xs font-medium text-foreground">
                            Issue Location
                            <span className="ml-1 font-normal text-muted-foreground">
                              (Optional)
                            </span>
                          </span>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            Choose the issue location by clicking the map, dragging the pin, or using your current location.
                          </p>
                        </div>

                        {/* Isolate Leaflet's internal z-index (400-1000) below sticky headers */}
                        <div className="relative z-0 isolate">
                          <LocationPicker
                            value={
                              location
                                ? {
                                    lat: location.latitude,
                                    lng: location.longitude,
                                  }
                                : null
                            }
                            onChange={(position) =>
                              setLocation(
                                position
                                  ? {
                                      latitude: position.lat,
                                      longitude: position.lng,
                                    }
                                  : null,
                              )
                            }
                            height="230px"
                            zoom={13}
                            autoLocate
                          />
                        </div>

                        {location ? (
                          <div className="flex items-start justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
                            <div className="flex min-w-0 items-start gap-2">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                              <div className="space-y-1">
                                <p className="text-xs font-medium text-foreground">
                                  Location selected
                                </p>
                                <p className="text-[11px] text-muted-foreground tabular-nums">
                                  Latitude: {location.latitude.toFixed(6)}
                                </p>
                                <p className="text-[11px] text-muted-foreground tabular-nums">
                                  Longitude: {location.longitude.toFixed(6)}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  Drag the marker to adjust the position.
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setLocation(null)}
                              aria-label="Remove selected location"
                              title="Remove location"
                              className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <p className="text-[11px] text-muted-foreground">
                            No location selected. You can submit without a location.
                          </p>
                        )}
                      </div>

                      {/* FILE ATTACHMENT */}
                      <div className="space-y-1.5">
                        {!formData.file ? (
                          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-input px-4 py-3 transition-colors hover:border-primary hover:bg-accent/50">
                            <div className="flex items-center gap-2.5">
                              <UploadCloud className="h-4 w-4 text-muted-foreground" />
                              <span className="text-xs text-foreground">
                                Attach file{" "}
                                <span className="text-muted-foreground">
                                  (optional, up to 10MB)
                                </span>
                              </span>
                            </div>

                            <span className="text-[11px] font-medium text-primary">
                              Browse
                            </span>

                            <input
                              type="file"
                              className="hidden"
                              onChange={handleFileChange}
                            />
                          </label>
                        ) : (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-4 py-3">
                            <div className="flex min-w-0 items-center gap-2">
                              <FileText className="h-4 w-4 shrink-0 text-primary" />
                              <span className="truncate text-xs font-medium text-foreground">
                                {formData.file.name}
                              </span>
                            </div>

                            <button
                              type="button"
                              aria-label="Remove attachment"
                              onClick={() => {
                                setErrors((prev) => ({
                                  ...prev,
                                  file: undefined,
                                }));

                                setFormData((prev) => ({
                                  ...prev,
                                  file: null,
                                }));
                              }}
                              className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        )}

                        {errors.file && (
                          <p className="flex items-center gap-1.5 text-xs text-destructive">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            {errors.file}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3 */}
                {currentStep === 3 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-base font-semibold text-foreground">
                        Review & Submit
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Verify your ticket information before submitting.
                      </p>
                    </div>

                    <div className="divide-y divide-border rounded-xl border border-border text-xs">
                      <div className="grid grid-cols-2 gap-4 p-4">
                        <div className="min-w-0">
                          <span className="block text-[11px] text-muted-foreground">
                            Category
                          </span>
                          <span className="mt-0.5 block wrap-break-word font-medium text-foreground">
                            {selectedCategoryObj?.name || "N/A"}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <span className="block text-[11px] text-muted-foreground">
                            Priority
                          </span>
                          <span className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-foreground">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${selectedPriorityObj?.dotColor}`}
                            />
                            {selectedPriorityObj?.label}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1 p-4">
                        <span className="block text-[11px] text-muted-foreground">
                          Subject
                        </span>
                        <p className="wrap-break-word text-sm font-medium text-foreground">
                          {formData.title}
                        </p>
                      </div>

                      <div className="space-y-1 p-4">
                        <span className="block text-[11px] text-muted-foreground">
                          Description
                        </span>
                        <p className="wrap-break-word whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
                          {formData.description}
                        </p>
                      </div>

                      <div className="space-y-2 p-4">
                        <span className="block text-[11px] text-muted-foreground">
                          Issue Location
                        </span>

                        {location ? (
                          <div className="flex items-start gap-2">
                            <MapPin className="h-4 w-4 shrink-0 text-primary" />
                            <div>
                              <p className="font-medium text-foreground">
                                Coordinates selected
                              </p>
                              <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                                Lat: {location.latitude.toFixed(6)}
                              </p>
                              <p className="text-[11px] text-muted-foreground tabular-nums">
                                Long: {location.longitude.toFixed(6)}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <p className="text-muted-foreground">
                            No location provided
                          </p>
                        )}
                      </div>

                      {formData.file && (
                        <div className="flex items-center justify-between gap-3 p-4">
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            Attachment
                          </span>
                          <span className="max-w-[260px] truncate font-medium text-foreground">
                            {formData.file.name}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* FOOTER */}
              <div className="flex shrink-0 items-center justify-between border-t border-border bg-muted/30 px-6 py-4 sm:px-8 lg:px-10">
                {currentStep > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleBack}
                    className="h-9 cursor-pointer px-3.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                    Back
                  </Button>
                ) : (
                  <span />
                )}

                {currentStep < STEPS.length ? (
                  <Button
                    type="button"
                    onClick={handleNext}
                    className="ml-auto h-9 cursor-pointer gap-1.5 rounded-lg bg-primary px-5 text-xs font-medium text-primary-foreground shadow-2xs hover:bg-primary/90"
                  >
                    Continue
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleFinalSubmit}
                    disabled={createTicketMutation.isPending}
                    className="ml-auto h-9 cursor-pointer gap-1.5 rounded-lg bg-primary px-5 text-xs font-medium text-primary-foreground shadow-2xs hover:bg-primary/90"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {createTicketMutation.isPending
                      ? "Creating..."
                      : "Create Ticket"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CreateTicketPage;
