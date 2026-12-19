import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { Breadcrumbs, type BreadcrumbItem } from "@/components/custom/Breadcrumbs";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  badge?: ReactNode;
  /** Optional icon tile or avatar rendered beside the title */
  leading?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  showBack?: boolean;
  backTo?: string;
  /** Overrides the accessible label and tooltip (defaults to "Back to <parent>") */
  backLabel?: string;
  onBack?: () => void;
  /** Right-side status indicators, metadata, or action buttons */
  actions?: ReactNode;
  bottom?: ReactNode;
  sticky?: boolean;
  bordered?: boolean;
  isLoading?: boolean;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  badge,
  leading,
  breadcrumbs,
  showBack = false,
  backTo = "/dashboard",
  backLabel,
  onBack,
  actions,
  bottom,
  sticky = true,
  bordered = true,
  isLoading = false,
  className,
}: PageHeaderProps) {
  const navigate = useNavigate();

  const hasBreadcrumbs = Boolean(breadcrumbs && breadcrumbs.length > 0);
  const parentCrumb =
    breadcrumbs && breadcrumbs.length > 1
      ? breadcrumbs[breadcrumbs.length - 2]
      : undefined;
  const hasBack = showBack || Boolean(onBack);

  const resolvedBackLabel =
    backLabel ?? (parentCrumb ? `Back to ${parentCrumb.label}` : "Go back");

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }

    const historyIdx = window.history.state?.idx;
    if (typeof historyIdx === "number" && historyIdx > 0) {
      navigate(-1);
      return;
    }

    navigate(backTo, { replace: true });
  };

  return (
    <header
      className={cn(
        "w-full shrink-0 px-4 pt-2.5 sm:px-6 sm:pt-3 lg:px-8",
        !bordered && "pb-2.5 sm:pb-3",
        sticky && "sticky top-14 z-30 bg-background/85 backdrop-blur-md lg:top-0",
        className,
      )}
    >
      <div className={cn("min-w-0", bordered && "pb-2.5 sm:pb-3")}>
        <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          {/* Left: Vertically centered back button + Title/Badge → Subtitle → Breadcrumbs */}
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            {hasBack && (
              <button
                type="button"
                onClick={handleBack}
                aria-label={resolvedBackLabel}
                title={resolvedBackLabel}
                className="group inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-card/70 text-muted-foreground shadow-xs transition-colors hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-8 sm:w-8"
              >
                <ArrowLeft
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
                />
              </button>
            )}

            {leading && !isLoading && (
              <div className="shrink-0">{leading}</div>
            )}

            <div className="min-w-0 flex-1">
              {isLoading ? (
                <div
                  className="space-y-2 py-0.5"
                  aria-busy="true"
                  aria-live="polite"
                >
                  <div className="h-6 w-52 max-w-full animate-pulse rounded-md bg-muted" />
                  <div className="h-3.5 w-36 max-w-full animate-pulse rounded-md bg-muted/70" />
                </div>
              ) : (
                <>
                  <div className="flex min-w-0 flex-wrap items-center gap-2 lg:flex-nowrap">
                    <h1
                      title={typeof title === "string" ? title : undefined}
                      className={cn(
                        "min-w-0 wrap-break-word text-lg font-semibold leading-tight tracking-tight text-foreground sm:text-xl",
                        sticky && "lg:truncate",
                      )}
                    >
                      {title}
                    </h1>

                    {badge && (
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {badge}
                      </div>
                    )}
                  </div>

                  {subtitle && (
                    <div className="mt-0.5 min-w-0 wrap-break-word text-xs leading-relaxed text-muted-foreground lg:line-clamp-1">
                      {subtitle}
                    </div>
                  )}
                </>
              )}

              {hasBreadcrumbs && (
                <div className="mt-1 min-w-0 overflow-x-auto">
                  <Breadcrumbs items={breadcrumbs!} />
                </div>
              )}
            </div>
          </div>

          {/* Right: Optional compact utility buttons or page actions */}
          {actions && !isLoading && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          )}
        </div>

        {bottom && <div className="mt-2.5">{bottom}</div>}
      </div>

      {bordered && (
        <div aria-hidden="true" className="h-px w-full bg-border/80" />
      )}
    </header>
  );
}

export default PageHeader;
