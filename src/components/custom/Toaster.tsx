import { Bell, CheckCircle2, AlertCircle, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToastStore } from "@/store/toast.store";

const ICONS = {
  info: Bell,
  success: CheckCircle2,
  error: AlertCircle,
} as const;

const ICON_STYLES = {
  info: "text-ntc-600 bg-ntc-50",
  success: "text-emerald-600 bg-emerald-50",
  error: "text-rose-600 bg-rose-50",
} as const;

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  const navigate = useNavigate();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-100 flex flex-col gap-2 w-[min(22rem,calc(100vw-2rem))]">
      {toasts.map((toast) => {
        const variant = toast.variant ?? "info";
        const Icon = ICONS[variant];
        return (
          <div
            key={toast.id}
            role="status"
            className="group flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-200"
          >
            <div className={`h-8 w-8 shrink-0 rounded-lg flex items-center justify-center ${ICON_STYLES[variant]}`}>
              <Icon className="w-4 h-4" />
            </div>
            <button
              type="button"
              disabled={!toast.href}
              onClick={() => {
                if (toast.href) {
                  navigate(toast.href);
                  dismiss(toast.id);
                }
              }}
              className={`min-w-0 flex-1 text-left ${toast.href ? "cursor-pointer" : "cursor-default"}`}
            >
              <p className="text-sm font-semibold text-slate-900 truncate">{toast.title}</p>
              {toast.message && (
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{toast.message}</p>
              )}
            </button>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default Toaster;
