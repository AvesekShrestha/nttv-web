import { useMemo } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';

export interface AgentTimePoint {
  ts: number;
  score: number;
}

export interface AgentScoreSeries {
  agentId: string;
  agentName?: string;
  color: string;
  points: AgentTimePoint[];
}

interface MultiAgentTimeVsScoreChartProps {
  seriesList: AgentScoreSeries[];
  title?: string;
  description?: string;
  height?: number;
}

const formatTime = (timestamp: number) =>
  new Date(timestamp).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const MultiAgentTimeVsScoreChart = ({
  seriesList,
  title = 'Agent Score Over Time',
  description,
  height = 300,
}: MultiAgentTimeVsScoreChartProps) => {
  const { chartData, minTs } = useMemo(() => {
    const sortedSeries = seriesList.map((series) => ({
      ...series,
      points: [...series.points].sort((a, b) => a.ts - b.ts),
    }));

    const firstTimestamps = sortedSeries
      .filter((series) => series.points.length > 0)
      .map((series) => series.points[0].ts);

    const originTs =
      firstTimestamps.length > 0 ? Math.min(...firstTimestamps) : 0;

    const pointsMap = new Map<number, Record<string, number>>();

    for (const series of sortedSeries) {
      if (!series.points.length) continue;

      const hasOrigin =
        series.points[0].ts === originTs && series.points[0].score === 0;
      const seriesPoints = hasOrigin
        ? series.points
        : [{ ts: originTs, score: 0 }, ...series.points];

      for (const point of seriesPoints) {
        const existing = pointsMap.get(point.ts) ?? {
          timestamp: point.ts,
        };
        existing[series.agentId] = point.score;
        pointsMap.set(point.ts, existing);
      }
    }

    const sortedRows = Array.from(pointsMap.values()).sort(
      (a, b) => Number(a.timestamp) - Number(b.timestamp),
    );

    return {
      chartData: sortedRows,
      minTs: originTs,
    };
  }, [seriesList]);

  const hasData = chartData.length > 0;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 backdrop-blur-md p-5 shadow-sm dark:shadow-xl space-y-4 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-500" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {title}
            </h3>
          </div>

          {description && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {description}
            </p>
          )}
        </div>

        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          {seriesList.length} agents
        </span>
      </div>

      {!hasData ? (
        <div
          className="flex items-center justify-center text-sm text-slate-500 dark:text-slate-400"
          style={{ height }}
        >
          No score history available
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={height}>
          <LineChart
            data={chartData}
            margin={{
              top: 10,
              right: 20,
              left: 0,
              bottom: 10,
            }}
          >
            <CartesianGrid
              strokeDasharray="4 4"
              stroke="currentColor"
              className="text-slate-200 dark:text-slate-800"
            />

            <XAxis
              dataKey="timestamp"
              type="number"
              scale="time"
              domain={[minTs, 'dataMax']}
              tickFormatter={formatTime}
              tick={{ fontSize: 11, fill: 'currentColor' }}
              className="text-slate-500 dark:text-slate-400"
              stroke="currentColor"
              strokeOpacity={0.3}
              minTickGap={30}
            />

            <YAxis
              type="number"
              domain={[0, 'auto']}
              allowDecimals={false}
              tick={{ fontSize: 11, fill: 'currentColor' }}
              className="text-slate-500 dark:text-slate-400"
              stroke="currentColor"
              strokeOpacity={0.3}
              width={40}
            />

            <Tooltip
              labelFormatter={(value) => formatTime(Number(value))}
              formatter={(value, name) => [
                `${Number(value).toFixed(0)} points`,
                String(name),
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

            <Legend
              wrapperStyle={{
                fontSize: '12px',
                paddingTop: '16px',
              }}
            />

            {seriesList.map((series) => (
              <Line
                key={series.agentId}
                type="monotone"
                dataKey={series.agentId}
                name={series.agentName ?? series.agentId}
                stroke={series.color}
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5 }}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default MultiAgentTimeVsScoreChart;
