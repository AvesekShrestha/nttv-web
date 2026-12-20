import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  badge?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  actions?: ReactNode;
}

export function PageHeader({
  title,
  subtitle,
  badge,
  showBack = false,
  onBack,
  actions,
}: PageHeaderProps) {
  const navigate = useNavigate();
  const hasBackButton = showBack || Boolean(onBack);

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    navigate(-1);
  };

  return (
    <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3 sm:items-center">
        {hasBackButton && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleBack}
            aria-label="Go back"
            className="h-8 w-8 shrink-0 rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 wrap-break-word text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              {title}
            </h1>
            {badge}
          </div>
          {subtitle && (
            <div className="mt-0.5 wrap-break-word text-xs text-muted-foreground">
              {subtitle}
            </div>
          )}
        </div>
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-auto">
          {actions}
        </div>
      )}
    </header>
  );
}

export default PageHeader;
