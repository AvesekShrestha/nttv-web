

import {
  Ticket,
  CheckCircle2,
  Clock,
  Award,
  Loader2,
  AlertCircle,
} from "lucide-react";

import DashboardCard from "@/components/custom/DashboardCard";
import AnalyticsPieChart from "@/components/custom/PieChart";

import { useCurrentUserQuery } from "@/api/user.api";

import {
  usePerformanceMetricsQuery,
  useAgentScoreHistoryQuery,
  useLeaderboardQuery,
} from "@/api/analytics.api";

import type {
  AgentScoreHistoryQueryDTO,
  PerformanceMetricQueryDTO,
} from "@/types/analytics.type";

// --------------------------------------------------
// Types
// --------------------------------------------------

interface CurrentUserProfile {
  id: string;
  username?: string;
  name?: string;
  full_name?: string;
  email?: string;
  role?: string;
  level?: string | number | null;
}

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function calculateSlaCompliance(
  eligible: number,
  breached: number,
): number {
  if (eligible <= 0) return 0;

  return Math.round(
    ((eligible - breached) / eligible) * 100,
  );
}

// --------------------------------------------------
// Score Activity
// --------------------------------------------------

function ScoreActivityRow({
  activityType,
  points,
}: {
  activityType: string;
  points: number;
}) {
  const isNegative = points < 0;

  return (
    <div className="w-full px-6 py-3.5 flex items-center justify-between gap-3 transition-colors hover:bg-slate-100/80 dark:hover:bg-slate-800/50">
      <p className="text-sm font-medium truncate">
        {activityType}
      </p>

      <span
        className={`text-sm font-mono font-semibold shrink-0 ${isNegative
          ? "text-red-600 dark:text-red-400"
          : "text-emerald-600 dark:text-emerald-400"
          }`}
      >
        {points > 0 ? "+" : ""}
        {points} pts
      </span>
    </div>
  );
}

// --------------------------------------------------
// Leaderboard
// --------------------------------------------------

function Leaderboard({
  entries,
  currentAgentId,
}: {
  entries: {
    rank: number;
    agent_id: string;
    total_points: number;
  }[];
  currentAgentId: string;
}) {
  if (!entries.length) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400 py-10 text-center">
        No leaderboard data available.
      </p>
    );
  }

  return (
    <div className="divide-y divide-slate-200 dark:divide-slate-800">
      {entries.slice(0, 5).map((entry) => {
        const isCurrentAgent =
          entry.agent_id === currentAgentId;

        return (
          <div
            key={entry.agent_id}
            className={`px-6 py-4 flex items-center justify-between gap-3 ${isCurrentAgent
              ? "bg-blue-50/70 dark:bg-blue-950/20"
              : ""
              }`}
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="text-sm font-mono font-semibold text-slate-400 w-6">
                #{entry.rank}
              </span>

              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {isCurrentAgent
                    ? "You"
                    : entry.agent_id}
                </p>

                {isCurrentAgent && (
                  <p className="text-xs text-blue-500">
                    Your position
                  </p>
                )}
              </div>
            </div>

            <span className="text-sm font-semibold font-mono shrink-0">
              {entry.total_points} pts
            </span>
          </div>
        );
      })}
    </div>
  );
}

// --------------------------------------------------
// Dashboard
// --------------------------------------------------

export function AgentDashboard() {
  // Current authenticated user
  const {
    data: rawUser,
    isLoading: isUserLoading,
    isError: isUserError,
  } = useCurrentUserQuery();

  const user = rawUser as
    | CurrentUserProfile
    | undefined;

  const agentId = user?.id;

  // --------------------------------------------------
  // Performance Metrics
  // --------------------------------------------------

  const performanceQuery: PerformanceMetricQueryDTO = {
    dimension_type: "AGENT",
    dimension_id: agentId ?? "",
  };

  const {
    data: performance,
    isLoading: isPerformanceLoading,
    isError: isPerformanceError,
  } = usePerformanceMetricsQuery(
    performanceQuery,
    Boolean(agentId),
  );

  // --------------------------------------------------
  // Agent Score History
  // --------------------------------------------------

  const scoreHistoryQuery: AgentScoreHistoryQueryDTO = {};

  const {
    data: scoreHistory,
    isLoading: isScoreLoading,
    isError: isScoreError,
  } = useAgentScoreHistoryQuery(
    agentId ?? "",
    scoreHistoryQuery,
    Boolean(agentId),
  );

  // --------------------------------------------------
  // Leaderboard
  // --------------------------------------------------

  const {
    data: leaderboard,
    isLoading: isLeaderboardLoading,
    isError: isLeaderboardError,
  } = useLeaderboardQuery({});

  // --------------------------------------------------
  // Loading & Error States
  // --------------------------------------------------

  const isLoading =
    isUserLoading ||
    (Boolean(agentId) &&
      (isPerformanceLoading ||
        isScoreLoading ||
        isLeaderboardLoading));

  const hasError =
    isUserError ||
    isPerformanceError ||
    isScoreError ||
    isLeaderboardError;

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />

        <p className="text-sm text-slate-500 dark:text-slate-400">
          Loading dashboard...
        </p>
      </div>
    );
  }

  if (hasError || !agentId) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950 p-6">
        <AlertCircle className="w-8 h-8 text-red-500" />

        <p className="text-sm text-red-600 dark:text-red-400">
          Failed to load dashboard data.
        </p>
      </div>
    );
  }

  // --------------------------------------------------
  // Derived Data
  // --------------------------------------------------
  const earnedPoints =
    scoreHistory?.total_points ?? 0;

  const activityBreakdown =
    scoreHistory?.activity_breakdown ?? [];

  const topActivities =
    activityBreakdown.slice(0, 6);

  const topAgents =
    leaderboard?.slice(0, 5) ?? [];

  // SLA calculations
  const acknowledgmentCompliance =
    calculateSlaCompliance(
      performance?.acknowledgment_sla_eligible ?? 0,
      performance?.acknowledgment_sla_breached ?? 0,
    );

  const resolutionCompliance =
    calculateSlaCompliance(
      performance?.resolution_sla_eligible ?? 0,
      performance?.resolution_sla_breached ?? 0,
    );

  // SLA chart data
  const acknowledgmentDistribution = [
    {
      name: "Within SLA",
      total: Math.max(
        0,
        (performance?.acknowledgment_sla_eligible ?? 0) -
        (performance?.acknowledgment_sla_breached ?? 0),
      ),
    },
    {
      name: "Breached",
      total:
        performance?.acknowledgment_sla_breached ?? 0,
    },
  ];

  const resolutionDistribution = [
    {
      name: "Within SLA",
      total: Math.max(
        0,
        (performance?.resolution_sla_eligible ?? 0) -
        (performance?.resolution_sla_breached ?? 0),
      ),
    },
    {
      name: "Breached",
      total:
        performance?.resolution_sla_breached ?? 0,
    },
  ];

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-10 space-y-8 text-slate-900 dark:text-slate-100">

      {/* Performance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

        <DashboardCard
          icon={Ticket}
          title="Tickets Received"
          value={performance?.tickets_received ?? 0}
        />

        <DashboardCard
          icon={Clock}
          title="Tickets Acknowledged"
          value={performance?.tickets_acknowledged ?? 0}
        />

        <DashboardCard
          icon={CheckCircle2}
          title="Tickets Resolved"
          value={performance?.tickets_resolved ?? 0}
        />

        <DashboardCard
          icon={Award}
          title="Score Earned"
          value={earnedPoints}
        />

      </div>

      {/* SLA Compliance */}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        <div className="space-y-2">
          <AnalyticsPieChart
            title="Acknowledgment SLA"
            description={`${acknowledgmentCompliance}% compliance`}
            data={acknowledgmentDistribution}
          />

          <p className="text-xs text-slate-500 dark:text-slate-400 px-2">
            {performance?.acknowledgment_sla_breached ?? 0}
            {" "}breached out of{" "}
            {performance?.acknowledgment_sla_eligible ?? 0}
            {" "}eligible tickets
          </p>
        </div>

        <div className="space-y-2">
          <AnalyticsPieChart
            title="Resolution SLA"
            description={`${resolutionCompliance}% compliance`}
            data={resolutionDistribution}
          />

          <p className="text-xs text-slate-500 dark:text-slate-400 px-2">
            {performance?.resolution_sla_breached ?? 0}
            {" "}breached out of{" "}
            {performance?.resolution_sla_eligible ?? 0}
            {" "}eligible tickets
          </p>
        </div>

      </div>

      {/* Leaderboard & Score Activity */}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Leaderboard */}

        <div className="lg:col-span-7 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">

          <div className="px-6 pt-6 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
            <h2 className="text-base font-semibold">
              Agent Leaderboard
            </h2>

            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Top 5 agents ranked by total points
            </p>
          </div>

          <Leaderboard
            entries={topAgents}
            currentAgentId={agentId}
          />

        </div>

        {/* Score Activity */}

        <div className="lg:col-span-5 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">

          <div className="px-6 pt-6 pb-4 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80">

            <div>
              <h2 className="text-base font-semibold">
                Score Breakdown
              </h2>

              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Points grouped by activity type
              </p>
            </div>

            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {earnedPoints} pts
            </span>

          </div>

          {topActivities.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-10 px-6 text-center">
              No score activity available.
            </p>
          ) : (
            <div className="w-full divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {topActivities.map((item) => (
                <ScoreActivityRow
                  key={item.activity_type}
                  activityType={item.activity_type}
                  points={item.total_points}
                />
              ))}
            </div>
          )}

        </div>

      </div>

    </div>
  );
}

export default AgentDashboard;

