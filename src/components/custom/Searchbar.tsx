import React, { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterConfig {
  key: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  placeholder?: string;
  label?: string;
}

interface SearchbarProps {
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterConfig[];
  children?: React.ReactNode;
}

const Searchbar = ({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Search...",
  filters = [],
  children,
}: SearchbarProps) => {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<CSSProperties>({});

  const filtersRef = useRef<HTMLDivElement>(null);
  const desktopMenuRef = useRef<HTMLDivElement>(null);
  const mobileSheetRef = useRef<HTMLDivElement>(null);

  const activeFilter = filters.find((f) => f.key === openKey) ?? null;
  const isOpen = Boolean(activeFilter);

  useEffect(() => {
    if (!isOpen) return;

    const close = () => setOpenKey(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Node)) return;
      if (
        filtersRef.current?.contains(target) ||
        desktopMenuRef.current?.contains(target) ||
        mobileSheetRef.current?.contains(target)
      ) {
        return;
      }
      close();
    };
    const onScroll = (e: Event) => {
      if (window.innerWidth < 640) return;
      if (e.target instanceof Node && desktopMenuRef.current?.contains(e.target)) {
        return;
      }
      close();
    };

    const prevOverflow = document.body.style.overflow;
    if (window.innerWidth < 640) {
      document.body.style.overflow = "hidden";
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [isOpen]);

  const toggleFilter = (key: string, button: HTMLButtonElement) => {
    if (openKey === key) {
      setOpenKey(null);
      return;
    }

    const rect = button.getBoundingClientRect();
    const estHeight = 240;
    const openUp =
      window.innerHeight - rect.bottom < estHeight && rect.top > estHeight;
    const alignRight = rect.left + rect.width / 2 > window.innerWidth / 2;

    setMenuPos({
      top: openUp ? undefined : rect.bottom + 6,
      bottom: openUp ? window.innerHeight - rect.top + 6 : undefined,
      left: alignRight ? undefined : Math.max(8, rect.left),
      right: alignRight
        ? Math.max(8, window.innerWidth - rect.right)
        : undefined,
      minWidth: Math.max(rect.width, 160),
    });
    setOpenKey(key);
  };

  const renderOptions = (filter: FilterConfig, mobile = false) =>
    filter.options.map((option) => {
      const isSelected = option.value === filter.value;
      return (
        <button
          key={option.value}
          type="button"
          role="option"
          aria-selected={isSelected}
          onClick={() => {
            filter.onChange(option.value);
            setOpenKey(null);
          }}
          className={`flex w-full items-center justify-between gap-3 rounded-lg text-left text-sm transition-colors ${
            mobile ? "min-h-11 px-3.5 py-2.5" : "px-3 py-2"
          } ${
            isSelected
              ? "bg-primary/10 font-medium text-primary"
              : "text-popover-foreground hover:bg-accent active:bg-accent"
          }`}
        >
          <span className="min-w-0 flex-1 wrap-break-word">{option.label}</span>
          {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" />}
        </button>
      );
    });

  return (
    <div className="flex min-w-0 flex-col items-stretch justify-between gap-2.5 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-sm backdrop-blur-xl sm:gap-4 sm:rounded-2xl sm:px-5 sm:py-4 lg:flex-row lg:items-center">
      {onSearchChange !== undefined && (
        <div className="relative w-full min-w-0 flex-1 lg:max-w-md">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="text"
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            value={searchQuery ?? ""}
            onChange={(e) => onSearchChange(e.target.value)}
            className={`h-10 w-full rounded-xl border border-input bg-background pl-9 text-base text-foreground shadow-2xs transition-all placeholder:text-muted-foreground focus:border-ring focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/40 sm:text-sm ${
              searchQuery ? "pr-9" : "pr-3.5"
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {(filters.length > 0 || children) && (
        <div
          ref={filtersRef}
          className="flex w-full flex-wrap items-center gap-2 sm:gap-3 lg:w-auto lg:justify-end"
        >
          {filters.map((filter) => {
            const expanded = openKey === filter.key;
            const selected = filter.options.find((o) => o.value === filter.value);
            const label = filter.label ?? filter.placeholder ?? filter.key;

            return (
              <button
                key={filter.key}
                type="button"
                disabled={filter.options.length === 0}
                aria-label={label}
                aria-haspopup="listbox"
                aria-expanded={expanded}
                onClick={(e) => toggleFilter(filter.key, e.currentTarget)}
                className={`flex h-10 min-w-[calc(50%-0.25rem)] flex-1 items-center justify-between gap-2 rounded-xl border bg-background px-3 text-left text-sm font-medium shadow-2xs transition-all focus:outline-none focus:ring-2 focus:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-0 sm:flex-none sm:px-3.5 ${
                  expanded
                    ? "border-ring ring-2 ring-ring/40"
                    : "border-input hover:border-ring/60"
                }`}
              >
                <span
                  className={`min-w-0 flex-1 truncate ${
                    selected ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {selected?.label ?? filter.placeholder ?? "Select..."}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 ${
                    expanded ? "rotate-180" : ""
                  }`}
                />
              </button>
            );
          })}

          {children}
        </div>
      )}

      {activeFilter &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            {/* Desktop / tablet floating menu */}
            <div
              ref={desktopMenuRef}
              role="listbox"
              aria-label={
                activeFilter.label ?? activeFilter.placeholder ?? activeFilter.key
              }
              style={menuPos}
              className="fixed z-50 hidden max-h-60 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg sm:block"
            >
              {renderOptions(activeFilter)}
            </div>

            {/* Mobile bottom sheet */}
            <div className="fixed inset-0 z-50 flex items-end sm:hidden">
              <div
                aria-hidden="true"
                onClick={() => setOpenKey(null)}
                className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
              />
              <div
                ref={mobileSheetRef}
                role="dialog"
                aria-modal="true"
                aria-label={
                  activeFilter.label ??
                  activeFilter.placeholder ??
                  activeFilter.key
                }
                className="relative z-10 flex max-h-[75dvh] w-full flex-col rounded-t-2xl border-t border-border bg-popover pb-[env(safe-area-inset-bottom)] text-popover-foreground shadow-xl"
              >
                <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
                  <h3 className="text-sm font-semibold capitalize">
                    {activeFilter.label ??
                      activeFilter.placeholder ??
                      activeFilter.key}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOpenKey(null)}
                    aria-label="Close filter options"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div
                  role="listbox"
                  aria-label={
                    activeFilter.label ??
                    activeFilter.placeholder ??
                    activeFilter.key
                  }
                  className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2"
                >
                  {renderOptions(activeFilter, true)}
                </div>
              </div>
            </div>
          </>,
          document.body,
        )}
    </div>
  );
};

export default Searchbar;
