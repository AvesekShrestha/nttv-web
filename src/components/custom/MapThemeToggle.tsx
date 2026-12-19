import { Moon, Sun } from "lucide-react";

interface MapThemeToggleProps {
  isDark: boolean;
  onToggle: () => void;
  className?: string;
}

export function MapThemeToggle({
  isDark,
  onToggle,
  className = "absolute right-2.5 top-2.5 z-[1001]",
}: MapThemeToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isDark}
      aria-label={isDark ? "Switch map to light mode" : "Switch map to dark mode"}
      title={isDark ? "Switch map to light mode" : "Switch map to dark mode"}
      className={`inline-flex h-8 select-none items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium shadow-sm backdrop-blur-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isDark
          ? "border-slate-700/80 bg-slate-900/90 text-slate-100 hover:bg-slate-800"
          : "border-slate-200 bg-white/95 text-slate-800 hover:bg-slate-50"
      } ${className}`}
    >
      {isDark ? (
        <>
          <Sun aria-hidden="true" className="h-3.5 w-3.5 text-amber-400" />
          <span>Light</span>
        </>
      ) : (
        <>
          <Moon aria-hidden="true" className="h-3.5 w-3.5 text-slate-600" />
          <span>Dark</span>
        </>
      )}
    </button>
  );
}

export default MapThemeToggle;
