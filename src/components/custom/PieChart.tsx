import {
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';

import type { TicketDistributionDTO } from '@/types/analytics.type';

interface AnalyticsPieChartProps {
  data: TicketDistributionDTO[];
  title?: string;
  description?: string;
  height?: number;
  innerRadius?: number;
  outerRadius?: number;
  showLegend?: boolean;
}

const COLORS = [
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#06B6D4',
  '#F97316',
  '#EC4899',
];

export const AnalyticsPieChart = ({
  data,
  title = 'Distribution',
  description,
  height = 300,
  innerRadius = 65,
  outerRadius = 95,
  showLegend = true,
}: AnalyticsPieChartProps) => {
  const total = data.reduce((sum, item) => sum + item.total, 0);

  const chartData = data.map((item, index) => ({
    name: item.name,
    value: item.total,
    fill: COLORS[index % COLORS.length],
  }));

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 backdrop-blur-md p-5 shadow-sm dark:shadow-xl transition-colors">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          {title}
        </h3>

        {description && (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>

      {!data.length || total === 0 ? (
        <div
          className="flex items-center justify-center text-sm text-slate-500 dark:text-slate-400"
          style={{ height }}
        >
          No distribution data available
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={innerRadius}
              outerRadius={outerRadius}
              paddingAngle={3}
              stroke="none"
            />

            <text
              x="50%"
              y="47%"
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-slate-900 dark:fill-white text-2xl font-bold"
            >
              {total}
            </text>

            <text
              x="50%"
              y="57%"
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-slate-500 dark:text-slate-400 text-xs"
            >
              Total Tickets
            </text>

            <Tooltip
              formatter={(value) => [
                `${value} (${((Number(value) / total) * 100).toFixed(1)}%)`,
                'Tickets',
              ]}
              contentStyle={{
                backgroundColor: '#0f172a',
                borderColor: '#1e293b',
                borderRadius: '0.75rem',
                color: '#f8fafc',
                fontSize: '12px',
              }}
              itemStyle={{ color: '#f8fafc' }}
            />

            {showLegend && (
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default AnalyticsPieChart;
