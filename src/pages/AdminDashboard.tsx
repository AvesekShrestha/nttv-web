import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import DashboardCard from "@/components/custom/DashboardCard";
import {
  Ticket,
  Clock,
  AlertCircle,
  CheckCircle2,
  Loader2,
  TrendingUp,
  Layers,
  Activity,
} from "lucide-react";
import { useTicketAnalyticsQuery } from "@/api/analytics.api";

const STATUS_COLORS = [
  "#3b82f6", // NEW
  "#6366f1", // ASSIGNED
  "#f59e0b", // IN_PROGRESS
  "#10b981", // COMPLETED
  "#ef4444", // CANCELLED
];

const PRIORITY_COLORS = [
  "#94a3b8", // LOW
  "#3b82f6", // MEDIUM
  "#f59e0b", // HIGH
  "#ef4444", // URGENT
];

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0s";
  const mins = Math.floor(seconds / 60);
  const remSec = Math.round(seconds % 60);
  if (mins === 0) return `${remSec}s`;
  const hrs = Math.floor(mins / 60);
  const remMin = mins % 60;
  return hrs > 0 ? `${hrs}h ${remMin}m` : `${mins}m ${remSec}s`;
}

export function AdminDashboard() {
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const hasBothDates = Boolean(startDate && endDate);
  const isDateRangeValid = !hasBothDates || startDate <= endDate;

  const queryParams =
    hasBothDates && isDateRangeValid
      ? { start_date: startDate, end_date: endDate }
      : { start_date: null, end_date: null };

  const {
    data: analytics,
    isLoading,
    isError,
  } = useTicketAnalyticsQuery(queryParams);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Loading admin dashboard...
        </p>
      </div>
    );
  }

  if (isError || !analytics) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950">
        <AlertCircle className="w-8 h-8 text-red-500" />
        <p className="text-sm text-red-500">
          Failed to load ticket analytics. Please try again.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const trendData = analytics.trends ?? [];

  const statusChartData = Object.entries(analytics.distribution.by_status).map(
    ([name, value]) => ({ name, value })
  );

  const priorityChartData = Object.entries(
    analytics.distribution.by_priority
  ).map(([name, value]) => ({ name, value }));

  const categoryChartData = Object.entries(
    analytics.distribution.by_category
  ).map(([name, value]) => ({ name, value }));

  const comparisonChartData = [
    {
      period: "Previous Period",
      tickets: analytics.comparison.previous_period_tickets,
    },
    {
      period: "Current Period",
      tickets: analytics.comparison.current_period_tickets,
    },
  ];

  const cardSurfaceClass =
    "bg-white dark:bg-slate-900/60 backdrop-blur-md p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-xl";

  const tooltipStyle = {
    backgroundColor: "#0f172a",
    borderColor: "#1e293b",
    borderRadius: "0.75rem",
    fontSize: "12px",
    color: "#f8fafc",
  };

  const isPartialDateSelection = Boolean(startDate) !== Boolean(endDate);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header & Date Filter Bar */}
      <div
        className={`${cardSurfaceClass} flex flex-wrap items-center justify-between gap-4`}
      >
        <div className="space-y-1">
          <h1 className="text-lg font-semibold tracking-tight">
            Admin Ticket Analytics
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-3.5 h-3.5" />
              Growth: {analytics.comparison.growth_percentage}%
            </span>
            <span>
              Resolved: {analytics.summary.resolved_tickets} of{" "}
              {analytics.summary.total_tickets}
            </span>
            {isPartialDateSelection && (
              <span className="text-amber-600 dark:text-amber-400">
                Select both From and To dates to apply range filter.
              </span>
            )}
            {!isDateRangeValid && (
              <span className="text-red-500">
                From date must be on or before To date.
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label
            htmlFor="start-date"
            className="text-slate-500 dark:text-slate-400"
          >
            From:
          </label>
          <input
            id="start-date"
            type="date"
            value={startDate}
            max={endDate || undefined}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 [scheme:light] dark:[scheme:dark] focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-colors"
          />
          <label
            htmlFor="end-date"
            className="text-slate-500 dark:text-slate-400"
          >
            To:
          </label>
          <input
            id="end-date"
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 [scheme:light] dark:[scheme:dark] focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-colors"
          />
          {(startDate || endDate) && (
            <button
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:opacity-80 transition-opacity"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard
          icon={Ticket}
          title="Total Tickets"
          value={analytics.summary.total_tickets}
        />
        <DashboardCard
          icon={Clock}
          title="Unresolved Tickets"
          value={analytics.summary.unresolved_tickets}
        />
        <DashboardCard
          icon={AlertCircle}
          title="Avg Resolution Time"
          value={formatDuration(analytics.summary.average_resolution_seconds)}
        />
        <DashboardCard
          icon={CheckCircle2}
          title="Resolution Rate"
          value={`${analytics.summary.resolution_rate}%`}
        />
      </div>

      {/* Row 1: Created vs Resolved Trends (Area) & Period Comparison (Bar) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`${cardSurfaceClass} lg:col-span-2`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-500" />
              Created vs. Resolved Trends
            </h2>
            <span className="text-xs text-slate-400">Time Series</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                  opacity={0.2}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.2}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={cardSurfaceClass}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              Period Comparison
            </h2>
            <span className="text-xs text-slate-400">Volume</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                  opacity={0.2}
                />
                <XAxis
                  dataKey="period"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  dataKey="tickets"
                  name="Tickets"
                  fill="#6366f1"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Distribution by Status (Donut), Priority (Bar), Category (Horizontal Bar) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={cardSurfaceClass}>
          <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-500" />
            Distribution by Status
          </h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={3}
                >
                  {statusChartData.map((_, idx) => (
                    <Cell
                      key={`status-${idx}`}
                      fill={STATUS_COLORS[idx % STATUS_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={cardSurfaceClass}>
          <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            Distribution by Priority
          </h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityChartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                  opacity={0.2}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="value" name="Tickets" radius={[6, 6, 0, 0]}>
                  {priorityChartData.map((_, idx) => (
                    <Cell
                      key={`priority-${idx}`}
                      fill={PRIORITY_COLORS[idx % PRIORITY_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={cardSurfaceClass}>
          <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
            <Ticket className="w-4 h-4 text-cyan-500" />
            Distribution by Category
          </h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} layout="vertical">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                  opacity={0.2}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={70}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  dataKey="value"
                  name="Tickets"
                  fill="#06b6d4"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
