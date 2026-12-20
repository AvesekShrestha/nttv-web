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
import { formatDateTime } from "@/lib/date.formater";

const LEADERBOARD_QUERY = {};
const SCORE_HISTORY_QUERY = {};

const HIDDEN_SCROLLBAR_CLASS =
  "overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

const SCORE_ACTIVITY_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
};

const ACTIVITY_LABELS: Record<string, string> = {
  ACKNOWLEDGED: "Ticket Acknowledged",
  COMPLETED: "Ticket Resolved",
  RESOLVED: "Ticket Resolved",
  FORWARDED: "Ticket Forwarded",
  ESCALATED: "Ticket Escalated",
  SLA_BREACHED: "SLA Breached",
  ACKNOWLEDGMENT_SLA_BREACHED: "Acknowledgment SLA Breached",
  RESOLUTION_SLA_BREACHED: "Resolution SLA Breached",
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat().format(value);

function formatActivityLabel(type: string): string {
  return (
    ACTIVITY_LABELS[type] ??
    type
      .toLowerCase()
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function toTimestamp(value?: string): number {
  if (!value) return 0;
  const ms = new Date(value).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

function calculateSlaCompliance(
  eligible: number,
  breached: number
): number | null {
  if (eligible <= 0) return null;
  const withinSla = Math.max(0, eligible - breached);
  return Math.round((withinSla / eligible) * 100);
}

function formatSlaDescription(eligible: number, breached: number): string {
  const compliance = calculateSlaCompliance(eligible, breached);
  return compliance === null
    ? "No eligible tickets yet"
    : `${compliance}% compliance`;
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
  } = useAgentScoreHistoryQuery(agentId, SCORE_HISTORY_QUERY, enabled);

  const {
    data: leaderboard,
    isLoading: isLeaderboardLoading,
    isError: isLeaderboardError,
  } = useLeaderboardQuery(LEADERBOARD_QUERY);

  const { data: agentsResponse } = useUsersQuery({
    page: 1,
    limit: 100,
    role: "AGENT",
  });

  const agentNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const agent of agentsResponse?.items ?? []) {
      const displayName =
        agent.username || agent.email || agent.id;
      map.set(agent.id, displayName);
    }
    return map;
  }, [agentsResponse?.items]);

  const sortedLeaderboard = useMemo(
    () => [...(leaderboard ?? [])].sort((a, b) => a.rank - b.rank),
    [leaderboard]
  );

  const currentAgentEntry = useMemo(() => {
    if (!agentId) return undefined;
    const inTopFive = sortedLeaderboard
      .slice(0, 5)
      .some((entry) => entry.agent_id === agentId);
    if (inTopFive) return undefined;
    return sortedLeaderboard.find((entry) => entry.agent_id === agentId);
  }, [agentId, sortedLeaderboard]);

  const recentActivities = useMemo(
    () =>
      [...(scoreHistory?.activity_breakdown ?? [])].sort(
        (a, b) => toTimestamp(b.occurred_at) - toTimestamp(a.occurred_at)
      ),
    [scoreHistory?.activity_breakdown]
  );

  const isLoading =
    isUserLoading ||
    (enabled &&
      (isPerformanceLoading || isScoreLoading || isLeaderboardLoading));

  const hasError =
    isUserError || isPerformanceError || isScoreError || isLeaderboardError;

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading dashboard...</p>
      </div>
    );
  }

  if (hasError || !agentId) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background p-6">
        <AlertCircle className="w-8 h-8 text-destructive" />
        <p className="text-sm text-destructive">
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

  const renderLeaderboardRow = (entry: (typeof sortedLeaderboard)[number]) => {
    const isCurrentAgent = entry.agent_id === agentId;
    const agentName = agentNameMap.get(entry.agent_id) ?? entry.agent_id;

    return (
      <div
        key={entry.agent_id}
        className={`px-6 py-4 flex items-center justify-between gap-3 ${isCurrentAgent ? "bg-primary/10" : ""
          }`}
      >
        <div className="flex items-center gap-4 min-w-0">
          <span className="text-sm font-mono font-semibold text-muted-foreground w-6">
            #{entry.rank}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {isCurrentAgent ? `${agentName} (You)` : agentName}
            </p>
            {isCurrentAgent && (
              <p className="text-xs text-primary">Your position</p>
            )}
          </div>
        </div>
        <span className="text-sm font-semibold font-mono text-foreground shrink-0">
          {formatNumber(entry.total_points)} pts
        </span>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background p-6 lg:p-10 space-y-8 text-foreground transition-colors">
      {/* Performance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <DashboardCard
          icon={Ticket}
          title="Tickets Received"
          value={formatNumber(receivedCount)}
        />
        <DashboardCard
          icon={Clock}
          title="Tickets Acknowledged"
          value={formatNumber(acknowledgedCount)}
        />
        <DashboardCard
          icon={CheckCircle2}
          title="Tickets Resolved"
          value={formatNumber(resolvedCount)}
        />
        <DashboardCard
          icon={Award}
          title="Score Earned"
          value={formatNumber(earnedPoints)}
        />
      </div>

      {/* SLA Compliance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <AnalyticsPieChart
            title="Acknowledgment SLA"
            description={formatSlaDescription(ackEligible, ackBreached)}
            data={acknowledgmentDistribution}
          />
          <p className="text-xs text-muted-foreground px-2">
            {ackBreached} breached out of {ackEligible} eligible tickets
          </p>
        </div>

        <div className="space-y-2">
          <AnalyticsPieChart
            title="Resolution SLA"
            description={formatSlaDescription(resEligible, resBreached)}
            data={resolutionDistribution}
          />
          <p className="text-xs text-muted-foreground px-2">
            {resBreached} breached out of {resEligible} eligible tickets
          </p>
        </div>
      </div>

      {/* Leaderboard & Score Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Leaderboard */}
        <div className="lg:col-span-7 bg-card text-card-foreground border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="px-6 pt-6 pb-4 border-b border-border">
            <h2 className="text-base font-semibold">Agent Leaderboard</h2>
            <p className="text-xs text-muted-foreground mt-1">
              Agents ranked by total points
            </p>
          </div>

          {sortedLeaderboard.length === 0 ? (
            <p className="text-sm text-muted-foreground py-10 text-center">
              No leaderboard data available.
            </p>
          ) : (
            <>
              <div
                className={`max-h-[265px] ${HIDDEN_SCROLLBAR_CLASS} divide-y divide-border`}
              >
                {sortedLeaderboard.map(renderLeaderboardRow)}
              </div>
              {currentAgentEntry && (
                <div className="border-t-2 border-dashed border-border">
                  {renderLeaderboardRow(currentAgentEntry)}
                </div>
              )}
            </>
          )}
        </div>

        {/* Score Breakdown */}
        <div className="lg:col-span-5 bg-card text-card-foreground border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="px-6 pt-6 pb-4 flex items-center justify-between border-b border-border">
            <div>
              <h2 className="text-base font-semibold">Score Breakdown</h2>
              <p className="text-xs text-muted-foreground mt-1">
                Recent point-earning and penalty events
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-muted-foreground">
              {formatNumber(earnedPoints)} pts
            </span>
          </div>

          {recentActivities.length === 0 ? (
            <p className="text-sm text-muted-foreground py-10 px-6 text-center">
              No score activity available.
            </p>
          ) : (
            <div
              className={`w-full max-h-[335px] ${HIDDEN_SCROLLBAR_CLASS} divide-y divide-border`}
            >
              {recentActivities.map((item, idx) => {
                const pointsColor =
                  item.total_points < 0
                    ? "text-destructive"
                    : item.total_points > 0
                      ? "text-success"
                      : "text-muted-foreground";
                const formattedTime = formatDateTime(
                  item.occurred_at,
                  "",
                  SCORE_ACTIVITY_DATE_OPTIONS
                );

                return (
                  <div
                    key={`${item.ticket_id}-${item.activity_type}-${item.occurred_at ?? "unknown"}-${idx}`}
                    className="w-full px-6 py-3.5 flex items-center justify-between gap-3 transition-colors hover:bg-muted/60"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {formatActivityLabel(item.activity_type)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        <span className="font-mono">{item.ticket_id}</span>
                        {formattedTime ? ` · ${formattedTime}` : ""}
                      </p>
                    </div>
                    <span
                      className={`text-sm font-mono font-semibold shrink-0 ${pointsColor}`}
                    >
                      {item.total_points > 0 ? "+" : ""}
                      {formatNumber(item.total_points)} pts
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
