import { AlertCircle } from "lucide-react";
import { getErrorMessage } from "@/lib/errors";

interface ErrorAlertProps {
  error: unknown;
  fallback?: string;
  className?: string;
}

/** Renders a backend/API error in a consistent style. Renders nothing when there is no error. */
export function ErrorAlert({ error, fallback, className = "" }: ErrorAlertProps) {
  if (!error) return null;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-600 font-medium ${className}`}
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
      <span>{getErrorMessage(error, fallback)}</span>
    </div>
  );
}

export default ErrorAlert;
