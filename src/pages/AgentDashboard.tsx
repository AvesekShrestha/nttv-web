import { useMemo } from "react";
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

import { useCurrentUserQuery, useUsersQuery } from "@/api/user.api";
import {
  usePerformanceMetricsQuery,
  useAgentScoreHistoryQuery,
  useLeaderboardQuery,
} from "@/api/analytics.api";

const ACTIVITY_LABELS: Record<string, string> = {
  ACKNOWLEDGED: "Ticket Acknowledged",
  COMPLETED: "Ticket Resolved",
  RESOLVED: "Ticket Resolved",
  FORWARDED: "Ticket Forwarded",
  ESCALATED: "Ticket Escalated",
  ACKNOWLEDGMENT_SLA_BREACHED: "Acknowledgment SLA Breached",
  RESOLUTION_SLA_BREACHED: "Resolution SLA Breached",
};

function formatActivityLabel(type: string): string {
  return (
    ACTIVITY_LABELS[type] ??
    type
      .toLowerCase()
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function formatDateTime(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function calculateSlaCompliance(eligible: number, breached: number): number {
  if (eligible <= 0) return 0;
  return Math.round(((eligible - breached) / eligible) * 100);
}

export function AgentDashboard() {
  const {
    data: user,
    isLoading: isUserLoading,
    isError: isUserError,
  } = useCurrentUserQuery();

  const agentId = user?.id ?? "";
  const enabled = Boolean(agentId);

  const {
    data: performance,
    isLoading: isPerformanceLoading,
    isError: isPerformanceError,
  } = usePerformanceMetricsQuery(
    { dimension_type: "AGENT", dimension_id: agentId },
    enabled
  );

  const {
    data: scoreHistory,
    isLoading: isScoreLoading,
    isError: isScoreError,
  } = useAgentScoreHistoryQuery(agentId, {}, enabled);

  const {
    data: leaderboard,
    isLoading: isLeaderboardLoading,
    isError: isLeaderboardError,
  } = useLeaderboardQuery({});

  const { data: agentsResponse } = useUsersQuery({
    page: 1,
    limit: 100,
    role: "AGENT",
  });

  const agentNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const agent of agentsResponse?.items ?? []) {
      const displayName =
        agent.full_name || agent.username || agent.email || agent.id;
      map.set(agent.id, displayName);
    }
    return map;
  }, [agentsResponse?.items]);

  const isLoading =
    isUserLoading ||
    (enabled &&
      (isPerformanceLoading || isScoreLoading || isLeaderboardLoading));

  const hasError =
    isUserError || isPerformanceError || isScoreError || isLeaderboardError;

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

  // Analytics API KPI metrics
  const agentPerf =
    performance?.dimension_type === "AGENT" ? performance : undefined;

  const receivedCount = agentPerf?.tickets_received ?? 0;
  const acknowledgedCount = agentPerf?.tickets_acknowledged ?? 0;
  const resolvedCount = agentPerf?.tickets_resolved ?? 0;
  const earnedPoints = scoreHistory?.total_points ?? 0;

  // SLA compliance & distributions
  const ackEligible = agentPerf?.acknowledgment_sla_eligible ?? 0;
  const ackBreached = agentPerf?.acknowledgment_sla_breached ?? 0;
  const resEligible = agentPerf?.resolution_sla_eligible ?? 0;
  const resBreached = agentPerf?.resolution_sla_breached ?? 0;

  const acknowledgmentDistribution = [
    { name: "Within SLA", total: Math.max(0, ackEligible - ackBreached) },
    { name: "Breached", total: ackBreached },
  ];

  const resolutionDistribution = [
    { name: "Within SLA", total: Math.max(0, resEligible - resBreached) },
    { name: "Breached", total: resBreached },
  ];

  const topAgents = leaderboard?.slice(0, 5) ?? [];
  const recentActivities = [...(scoreHistory?.activity_breakdown ?? [])]
    .sort(
      (a, b) =>
        new Date(b.occurred_at ?? 0).getTime() -
        new Date(a.occurred_at ?? 0).getTime()
    )
    .slice(0, 8);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-10 space-y-8 text-slate-900 dark:text-slate-100">
      {/* Performance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <DashboardCard
          icon={Ticket}
          title="Tickets Received"
          value={receivedCount}
        />
        <DashboardCard
          icon={Clock}
          title="Tickets Acknowledged"
          value={acknowledgedCount}
        />
        <DashboardCard
          icon={CheckCircle2}
          title="Tickets Resolved"
          value={resolvedCount}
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
            description={`${calculateSlaCompliance(ackEligible, ackBreached)}% compliance`}
            data={acknowledgmentDistribution}
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 px-2">
            {ackBreached} breached out of {ackEligible} eligible tickets
          </p>
        </div>

        <div className="space-y-2">
          <AnalyticsPieChart
            title="Resolution SLA"
            description={`${calculateSlaCompliance(resEligible, resBreached)}% compliance`}
            data={resolutionDistribution}
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 px-2">
            {resBreached} breached out of {resEligible} eligible tickets
          </p>
        </div>
      </div>

      {/* Leaderboard & Score Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Leaderboard */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="px-6 pt-6 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
            <h2 className="text-base font-semibold">Agent Leaderboard</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Top 5 agents ranked by total points
            </p>
          </div>

          {topAgents.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-10 text-center">
              No leaderboard data available.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {topAgents.map((entry) => {
                const isCurrentAgent = entry.agent_id === agentId;
                const agentName =
                  agentNameMap.get(entry.agent_id) ?? entry.agent_id;

                return (
                  <div
                    key={entry.agent_id}
                    className={`px-6 py-4 flex items-center justify-between gap-3 ${
                      isCurrentAgent ? "bg-blue-50/70 dark:bg-blue-950/20" : ""
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="text-sm font-mono font-semibold text-slate-400 w-6">
                        #{entry.rank}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {isCurrentAgent ? `${agentName} (You)` : agentName}
                        </p>
                        {isCurrentAgent && (
                          <p className="text-xs text-blue-500">Your position</p>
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
          )}
        </div>

        {/* Score Breakdown */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="px-6 pt-6 pb-4 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80">
            <div>
              <h2 className="text-base font-semibold">Score Breakdown</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Recent point-earning and penalty events
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
              {earnedPoints} pts
            </span>
          </div>

          {recentActivities.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-10 px-6 text-center">
              No score activity available.
            </p>
          ) : (
            <div className="w-full divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {recentActivities.map((item, idx) => {
                const isNegative = item.total_points < 0;
                const formattedTime = formatDateTime(item.occurred_at);

                return (
                  <div
                    key={`${item.activity_type}-${item.occurred_at}-${idx}`}
                    className="w-full px-6 py-3.5 flex items-center justify-between gap-3 transition-colors hover:bg-slate-100/80 dark:hover:bg-slate-800/50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {formatActivityLabel(item.activity_type)}
                      </p>
                      {formattedTime && (
                        <p className="text-xs text-slate-400 mt-0.5">
                          {formattedTime}
                        </p>
                      )}
                    </div>
                    <span
                      className={`text-sm font-mono font-semibold shrink-0 ${
                        isNegative
                          ? "text-red-600 dark:text-red-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {item.total_points > 0 ? "+" : ""}
                      {item.total_points} pts
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AgentDashboard;
