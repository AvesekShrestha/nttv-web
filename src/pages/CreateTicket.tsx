import { useState, useMemo, useEffect, useRef, type ChangeEvent } from "react";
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
  LocateFixed,
} from "lucide-react";

import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import { Button } from "@/components/ui/button";
import { useCreateTicketMutation } from "@/api/ticket.api";
import { useCategoriesQuery } from "@/api/category.api";

import type {
  TicketPriority,
  TicketLocationDTO,
} from "@/types/ticket.type";

// ==================== LEAFLET CONFIG ====================

// Required with Vite/Webpack so the default marker icon resolves correctly.
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })
  ._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Tailwind's preflight sets `img { max-width: 100% }` which breaks
// Leaflet tiles and marker images. This restores Leaflet's expectations.
const LEAFLET_TAILWIND_FIX = `
  .leaflet-container .leaflet-tile,
  .leaflet-container .leaflet-marker-icon,
  .leaflet-container .leaflet-marker-shadow {
    max-width: none !important;
    max-height: none !important;
  }
`;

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

interface LocationPickerProps {
  onLocationSelect: (location: TicketLocationDTO) => void;
  location: TicketLocationDTO | null;
}

// ==================== CONSTANTS ====================

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

// Fallback map center (Kathmandu) used until geolocation resolves.
// This does not automatically select a ticket location.
const DEFAULT_MAP_CENTER: [number, number] = [27.7172, 85.324];

const PRIORITIES: PriorityOption[] = [
  {
    id: "low",
    label: "Low",
    description: "Minor inquiry or request",
    value: "LOW",
    dotColor: "bg-slate-400",
  },
  {
    id: "medium",
    label: "Medium",
    description: "Standard service issue",
    value: "MEDIUM",
    dotColor: "bg-blue-500",
  },
  {
    id: "high",
    label: "High",
    description: "Degraded performance",
    value: "HIGH",
    dotColor: "bg-amber-500",
  },
  {
    id: "urgent",
    label: "Urgent",
    description: "Critical outage or blocker",
    value: "CRITICAL",
    dotColor: "bg-rose-500",
  },
];

const STEPS = [
  { id: 1, title: "Category & Priority", subtitle: "Scope & urgency" },
  { id: 2, title: "Ticket Details", subtitle: "Subject & description" },
  { id: 3, title: "Review & Submit", subtitle: "Final confirmation" },
];

// ==================== MAP COMPONENT ====================

function LocationPicker({
  onLocationSelect,
  location,
}: LocationPickerProps) {
  const map = useMap();
  const requestedRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useMapEvents({
    click(event) {
      onLocationSelect({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    },
  });

  const locateUser = () => {
    if (!("geolocation" in navigator)) {
      console.warn("Geolocation is not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        onLocationSelect({ latitude, longitude });
        map.setView([latitude, longitude], 16);
      },
      (error) => {
        console.warn("Geolocation failed:", error.message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  // Auto-detect the current location once, only if none is selected yet.
  useEffect(() => {
    if (location || requestedRef.current) return;

    requestedRef.current = true;
    locateUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prevent clicks on the button from also placing a marker on the map.
  useEffect(() => {
    if (buttonRef.current) {
      L.DomEvent.disableClickPropagation(buttonRef.current);
    }
  }, []);

  const handleMarkerDrag = (event: L.DragEndEvent) => {
    const marker = event.target as L.Marker;
    const position = marker.getLatLng();

    onLocationSelect({
      latitude: position.lat,
      longitude: position.lng,
    });
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={locateUser}
        className="absolute top-2 right-2 z-[1000] flex items-center gap-1.5 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-[11px] font-medium px-2.5 py-1.5 rounded-md shadow border border-slate-200 dark:border-slate-700 cursor-pointer"
      >
        <LocateFixed className="w-3.5 h-3.5" />
        Use my location
      </button>

      {location && (
        <Marker
          position={[location.latitude, location.longitude]}
          draggable
          eventHandlers={{
            dragend: handleMarkerDrag,
          }}
        />
      )}
    </>
  );
}

// ==================== MAIN COMPONENT ====================

export function CreateTicketPage() {
  const navigate = useNavigate();

  const createTicketMutation = useCreateTicketMutation();

  const {
    data: categoriesResponse,
    isLoading: isCategoriesLoading,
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

  const handleLocationSelect = (selectedLocation: TicketLocationDTO) => {
    setLocation(selectedLocation);
  };

  const handleRemoveLocation = () => {
    setLocation(null);
  };

  // ==================== VALIDATION ====================

  const validateStep = (step: number): boolean => {
    const newErrors: FormErrors = {};

    if (step === 1) {
      if (!formData.category_id) {
        newErrors.category_id = "Please select a category";
      } else if (
        !activeCategories.some(
          (c) => c.id === formData.category_id,
        )
      ) {
        newErrors.category_id = "Selected category is no longer active";
      }
    } else if (step === 2) {
      if (!formData.title.trim()) {
        newErrors.title = "Title is required";
      }

      if (!formData.description.trim()) {
        newErrors.description = "Description is required";
      }

      if (
        formData.file &&
        formData.file.size > MAX_FILE_SIZE_BYTES
      ) {
        newErrors.file = "File size must be 10MB or less";
      }
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) =>
        Math.min(prev + 1, STEPS.length),
      );
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  // ==================== SUBMISSION ====================

  const handleFinalSubmit = () => {
    if (!validateStep(1) || !validateStep(2)) return;

    createTicketMutation.mutate(
      {
        payload: {
          title: formData.title.trim(),
          description: formData.description.trim(),
          priority: formData.priority,
          category_id: formData.category_id,

          // Include location only when selected.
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

  // ==================== RENDER ====================

  return (
    <div className="min-h-full flex flex-col bg-slate-50/70 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 text-slate-900 dark:text-slate-100 transition-colors">
      <style>{LEAFLET_TAILWIND_FIX}</style>

      {/* HEADER */}

      <div className="w-full flex items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold tracking-tight truncate">
            Create New Ticket
          </h1>

          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            Submit a support request to the engineering team
          </p>
        </div>

        <span className="text-xs font-medium text-slate-400 dark:text-slate-500 shrink-0 tabular-nums">
          Step {currentStep} / {STEPS.length}
        </span>
      </div>

      {/* FORM CONTAINER */}

      <div className="flex-1 flex flex-col justify-center w-full max-w-5xl mx-auto py-6 lg:pb-16">
        <div className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">

          <div className="grid grid-cols-1 lg:grid-cols-12 lg:h-[570px]">

            {/* SIDEBAR */}

            <div className="lg:col-span-4 bg-slate-50/60 dark:bg-slate-950/40 p-5 sm:p-6 lg:p-8 border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">

              <div className="space-y-2.5">
                {STEPS.map((s) => {
                  const isActive = s.id === currentStep;
                  const isDone = s.id < currentStep;

                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={!isDone}
                      onClick={() => isDone && setCurrentStep(s.id)}
                      className={`w-full flex items-center gap-3.5 p-3.5 rounded-xl text-left transition-colors ${isDone
                        ? "cursor-pointer hover:bg-slate-100/80 dark:hover:bg-slate-800/50"
                        : "cursor-default"
                        } ${isActive
                          ? "bg-white dark:bg-slate-900 shadow-2xs ring-1 ring-slate-200/80 dark:ring-slate-800"
                          : ""
                        }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 ${isDone
                          ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                          : isActive
                            ? "bg-blue-600 text-white"
                            : "bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                          }`}
                      >
                        {isDone ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          s.id
                        )}
                      </span>

                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">
                          {s.title}
                        </p>

                        <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                          {s.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* SIDEBAR SUMMARY */}

              <div className="hidden lg:block pt-4 border-t border-slate-200/70 dark:border-slate-800/80 space-y-2.5 text-xs">

                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span>Category</span>

                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[160px]">
                    {selectedCategoryObj?.name || "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span>Priority</span>

                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${selectedPriorityObj?.dotColor}`}
                    />
                    {selectedPriorityObj?.label}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span>Location</span>

                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {location ? "Selected" : "Not selected"}
                  </span>
                </div>
              </div>
            </div>

            {/* MAIN CONTENT */}

            <div className="lg:col-span-8 flex flex-col justify-between h-full min-h-[450px] lg:min-h-0">

              <div className="flex-1 overflow-y-auto p-6 sm:p-8 lg:p-10">

                {/* STEP 1 */}

                {currentStep === 1 && (
                  <div className="space-y-6">

                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        Category & Priority
                      </h2>

                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Select the department category and urgency level.
                      </p>
                    </div>

                    <div className="space-y-6">

                      {/* CATEGORY */}

                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Service Category
                        </label>

                        <select
                          value={formData.category_id}
                          onChange={(e) =>
                            handleCategoryChange(e.target.value)
                          }
                          disabled={
                            isCategoriesLoading ||
                            activeCategories.length === 0
                          }
                          className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 disabled:opacity-60 cursor-pointer"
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

                        {errors.category_id && (
                          <p className="text-xs text-rose-500 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" />
                            {errors.category_id}
                          </p>
                        )}
                      </div>

                      {/* PRIORITY */}

                      <div className="space-y-2.5">
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Priority Level
                        </label>

                        <div
                          role="radiogroup"
                          aria-label="Priority Level"
                          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                        >
                          {PRIORITIES.map((p) => {
                            const isSelected =
                              formData.priority === p.value;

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
                                className={`group relative flex items-start justify-between gap-3 p-4 rounded-xl border text-left transition-all cursor-pointer ${isSelected
                                  ? "border-slate-900 bg-slate-50/70 dark:border-slate-200 dark:bg-slate-800/60"
                                  : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/60 hover:border-slate-300 dark:hover:border-slate-700"
                                  }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`w-2 h-2 rounded-full ${p.dotColor}`}
                                    />

                                    <span className="text-xs font-semibold">
                                      {p.label}
                                    </span>
                                  </div>

                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pl-4">
                                    {p.description}
                                  </p>
                                </div>

                                <span
                                  className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${isSelected
                                    ? "border-slate-900 bg-slate-900 dark:border-slate-200 dark:bg-slate-200"
                                    : "border-slate-300 dark:border-slate-700"
                                    }`}
                                >
                                  {isSelected && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-slate-950" />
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
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        Ticket Details
                      </h2>

                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Describe the issue clearly for faster resolution.
                      </p>
                    </div>

                    <div className="space-y-4">

                      {/* TITLE */}

                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Subject
                        </label>

                        <input
                          type="text"
                          name="title"
                          value={formData.title}
                          onChange={handleInputChange}
                          placeholder="Brief summary of the issue"
                          className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                        />

                        {errors.title && (
                          <p className="text-xs text-rose-500 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" />
                            {errors.title}
                          </p>
                        )}
                      </div>

                      {/* DESCRIPTION */}

                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Description
                        </label>

                        <textarea
                          name="description"
                          rows={4}
                          value={formData.description}
                          onChange={handleInputChange}
                          placeholder="Steps to reproduce, expected behavior, and affected service..."
                          className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 resize-none"
                        />

                        {errors.description && (
                          <p className="text-xs text-rose-500 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" />
                            {errors.description}
                          </p>
                        )}
                      </div>

                      {/* LOCATION PICKER */}

                      <div className="space-y-2">

                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                              Issue Location
                              <span className="text-slate-400 font-normal ml-1">
                                (Optional)
                              </span>
                            </label>

                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Your current location is detected automatically. Click the map or drag the marker to adjust.
                            </p>
                          </div>

                          {location && (
                            <button
                              type="button"
                              onClick={handleRemoveLocation}
                              className="text-[11px] font-medium text-rose-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <X className="w-3 h-3" />
                              Remove
                            </button>
                          )}
                        </div>

                        {/* MAP */}

                        <div className="relative w-full h-[230px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 z-0">

                          <MapContainer
                            center={
                              location
                                ? [
                                  location.latitude,
                                  location.longitude,
                                ]
                                : DEFAULT_MAP_CENTER
                            }
                            zoom={13}
                            scrollWheelZoom
                            className="w-full h-full"
                          >
                            <TileLayer
                              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />

                            <LocationPicker
                              location={location}
                              onLocationSelect={handleLocationSelect}
                            />
                          </MapContainer>

                          {!location && (
                            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none">
                              <span className="bg-white/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 text-[10px] px-3 py-1.5 rounded-full shadow-md whitespace-nowrap">
                                Click anywhere to place a marker
                              </span>
                            </div>
                          )}
                        </div>

                        {/* SELECTED COORDINATES */}

                        {location ? (
                          <div className="flex items-start justify-between gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50">

                            <div className="flex items-start gap-2">
                              <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />

                              <div className="space-y-1">
                                <p className="text-xs font-medium text-blue-800 dark:text-blue-300">
                                  Location selected
                                </p>

                                <p className="text-[11px] text-blue-700 dark:text-blue-400 tabular-nums">
                                  Latitude: {location.latitude.toFixed(6)}
                                </p>

                                <p className="text-[11px] text-blue-700 dark:text-blue-400 tabular-nums">
                                  Longitude: {location.longitude.toFixed(6)}
                                </p>

                                <p className="text-[10px] text-blue-600/70 dark:text-blue-400/70">
                                  Drag the marker to adjust the position.
                                </p>
                              </div>
                            </div>

                            <LocateFixed className="w-4 h-4 text-blue-500 shrink-0" />
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400">
                            No location selected. You can submit without a location.
                          </p>
                        )}
                      </div>

                      {/* FILE ATTACHMENT */}

                      <div className="space-y-1.5">
                        {!formData.file ? (
                          <label className="flex items-center justify-between px-4 py-3 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">

                            <div className="flex items-center gap-2.5">
                              <UploadCloud className="w-4 h-4 text-slate-400" />

                              <span className="text-xs text-slate-600 dark:text-slate-300">
                                Attach file{" "}
                                <span className="text-slate-400">
                                  (optional, up to 10MB)
                                </span>
                              </span>
                            </div>

                            <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                              Browse
                            </span>

                            <input
                              type="file"
                              className="hidden"
                              onChange={handleFileChange}
                            />
                          </label>
                        ) : (
                          <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">

                            <div className="flex items-center gap-2 overflow-hidden">
                              <FileText className="w-4 h-4 text-blue-600 shrink-0" />

                              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                                {formData.file.name}
                              </span>
                            </div>

                            <button
                              type="button"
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
                              className="text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {errors.file && (
                          <p className="text-xs text-rose-500 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" />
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
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        Review & Submit
                      </h2>

                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Verify your ticket information before submitting.
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">

                      {/* CATEGORY AND PRIORITY */}

                      <div className="grid grid-cols-2 gap-4 p-4">
                        <div>
                          <span className="text-[11px] text-slate-400 block">
                            Category
                          </span>

                          <span className="font-medium text-slate-900 dark:text-slate-100 mt-0.5 block">
                            {selectedCategoryObj?.name || "N/A"}
                          </span>
                        </div>

                        <div>
                          <span className="text-[11px] text-slate-400 block">
                            Priority
                          </span>

                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${selectedPriorityObj?.dotColor}`}
                            />
                            {selectedPriorityObj?.label}
                          </span>
                        </div>
                      </div>

                      {/* SUBJECT */}

                      <div className="p-4 space-y-1">
                        <span className="text-[11px] text-slate-400 block">
                          Subject
                        </span>

                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {formData.title}
                        </p>
                      </div>

                      {/* DESCRIPTION */}

                      <div className="p-4 space-y-1">
                        <span className="text-[11px] text-slate-400 block">
                          Description
                        </span>

                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {formData.description}
                        </p>
                      </div>

                      {/* LOCATION */}

                      <div className="p-4 space-y-2">
                        <span className="text-[11px] text-slate-400 block">
                          Issue Location
                        </span>

                        {location ? (
                          <div className="flex items-start gap-2">
                            <MapPin className="w-4 h-4 text-blue-500 shrink-0" />

                            <div>
                              <p className="font-medium text-slate-800 dark:text-slate-200">
                                Coordinates selected
                              </p>

                              <p className="text-[11px] text-slate-500 mt-1">
                                Lat: {location.latitude.toFixed(6)}
                              </p>

                              <p className="text-[11px] text-slate-500">
                                Long: {location.longitude.toFixed(6)}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <p className="text-slate-400">
                            No location provided
                          </p>
                        )}
                      </div>

                      {/* ATTACHMENT */}

                      {formData.file && (
                        <div className="p-4 flex items-center justify-between">
                          <span className="text-[11px] text-slate-400">
                            Attachment
                          </span>

                          <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[260px]">
                            {formData.file.name}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* FOOTER */}

              <div className="px-6 sm:px-8 lg:px-10 py-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 flex items-center justify-between shrink-0">

                {currentStep > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleBack}
                    className="cursor-pointer h-9 px-3.5 text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                    Back
                  </Button>
                ) : (
                  <span />
                )}

                {currentStep < STEPS.length ? (
                  <Button
                    type="button"
                    onClick={handleNext}
                    className="gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-medium h-9 px-5 text-xs rounded-lg cursor-pointer shadow-2xs ml-auto"
                  >
                    Continue
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleFinalSubmit}
                    disabled={createTicketMutation.isPending}
                    className="gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-medium h-9 px-5 text-xs rounded-lg cursor-pointer shadow-2xs ml-auto"
                  >
                    <Send className="w-3.5 h-3.5" />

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
