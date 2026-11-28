import type { LucideIcon } from "lucide-react";

export type StatTone = "blue" | "red" | "amber" | "green" | "slate";

const TONE_BORDER: Record<StatTone, string> = {
  blue: "border-t-ntc-700",
  red: "border-t-ntc-red",
  amber: "border-t-amber-500",
  green: "border-t-emerald-600",
  slate: "border-t-slate-400",
};

interface DashboardCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  tone?: StatTone;
  loading?: boolean;
  onClick?: () => void;
}

/** Flat corporate statistic panel: coloured top rule, uppercase label, figure. */
const DashboardCard = ({ title, value, icon: Icon, tone = "blue", loading = false, onClick }: DashboardCardProps) => {
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`w-full text-left bg-white border border-line border-t-[3px] ${TONE_BORDER[tone]} rounded px-4 py-3.5 ${
        onClick ? "cursor-pointer hover:bg-ntc-50/60 transition-colors" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">{title}</p>
        <Icon className="w-4 h-4 text-ntc-600 shrink-0" />
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums truncate">
        {loading ? <span className="inline-block h-7 w-12 bg-slate-100 rounded-sm animate-pulse" /> : value}
      </p>
    </Wrapper>
  );
};

export default DashboardCard;
