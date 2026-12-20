import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import type { TicketDistributionDTO } from "@/types/analytics.type";

interface AnalyticsPieChartProps {
  data: TicketDistributionDTO[];
  title?: string;
  description?: string;
  height?: number;
  innerRadius?: number;
  outerRadius?: number;
  showLegend?: boolean;
  centerLabel?: string;
  colorMap?: Record<string, string>;
}

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--muted-foreground)",
];

export const AnalyticsPieChart = ({
  data,
  title = "Distribution",
  description,
  height = 240,
  innerRadius = 60,
  outerRadius = 90,
  showLegend = true,
  centerLabel = "Total Tickets",
  colorMap,
}: AnalyticsPieChartProps) => {
  const total = data.reduce((sum, item) => sum + item.total, 0);

  const chartData = data.map((item, index) => ({
    name: item.name,
    value: item.total,
    fill:
      colorMap?.[item.name.toUpperCase()] ??
      CHART_COLORS[index % CHART_COLORS.length],
  }));

  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors">
      <div className="mb-3">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>

      {!data.length || total === 0 ? (
        <div
          className="flex items-center justify-center text-sm text-muted-foreground"
          style={{ height }}
        >
          No distribution data available
        </div>
      ) : (
        <>
          <div className="relative w-full" style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={innerRadius}
                  outerRadius={outerRadius}
                  paddingAngle={2}
                  stroke="none"
                />
                <Tooltip
                  formatter={(value) => {
                    const v = Number(value ?? 0);
                    return [
                      `${v} (${((v / total) * 100).toFixed(1)}%)`,
                      "Tickets",
                    ];
                  }}
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    color: "var(--popover-foreground)",
                    fontSize: "12px",
                  }}
                  itemStyle={{ color: "var(--popover-foreground)" }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-foreground">
                {total}
              </span>
              <span className="text-xs text-muted-foreground">
                {centerLabel}
              </span>
            </div>
          </div>

          {showLegend && (
            <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
              {chartData.map((entry) => (
                <li key={entry.name} className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: entry.fill }}
                    aria-hidden="true"
                  />
                  <span className="max-w-[140px] truncate text-foreground">
                    {entry.name}
                  </span>
                  <span className="tabular-nums">({entry.value})</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
};

export default AnalyticsPieChart;
