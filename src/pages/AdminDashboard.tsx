import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Ticket,
  Trophy,
} from 'lucide-react';

import {
  useAllAgentScoresQuery,
  useLeaderboardQuery,
  useTicketDistributionQuery,
  useTicketSummaryQuery,
} from '@/api/analytics.api';
import { useUsersByIdsQuery } from '@/api/user.api';
import { useCategoriesQuery } from '@/api/category.api';

import type {
  AgentScoreHistoryQueryDTO,
  LeaderboardQueryDTO,
  TicketAnalyticsQueryDTO,
  TicketDistributionGroupBy,
} from '@/types/analytics.type';

import DashboardCard from '@/components/custom/DashboardCard';
import AnalyticsPieChart from '@/components/custom/PieChart';
import MultiAgentTimeVsScoreChart, {
  type AgentScoreSeries,
} from '@/components/custom/LeaderboardChart';

const SUMMARY_QUERY: TicketAnalyticsQueryDTO = {};
const LEADERBOARD_QUERY: LeaderboardQueryDTO = {};
const AGENT_SCORES_QUERY: AgentScoreHistoryQueryDTO = {};

const SERIES_COLORS = [
  'var(--chart-1)',
  'var(--success)',
  'var(--warning)',
  'var(--destructive)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

const formatNumber = (value: number) =>
  new Intl.NumberFormat().format(value);

const AdminDashboard = () => {
  const [distributionBy, setDistributionBy] =
    useState<TicketDistributionGroupBy>('status');

  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
  } = useTicketSummaryQuery(SUMMARY_QUERY);

  const {
    data: distribution,
    isLoading: distributionLoading,
    isError: distributionError,
  } = useTicketDistributionQuery({
    group_by: distributionBy,
  });

  const {
    data: leaderboard,
    isLoading: leaderboardLoading,
    isError: leaderboardError,
  } = useLeaderboardQuery(LEADERBOARD_QUERY);

  const {
    data: agentScores,
    isLoading: agentScoresLoading,
    isError: agentScoresError,
  } = useAllAgentScoresQuery(AGENT_SCORES_QUERY);

  const { data: categoriesResponse } = useCategoriesQuery({
    limit: 100,
  });

  const agentIds = useMemo(() => {
    const ids = new Set<string>();
    for (const entry of leaderboard ?? []) {
      if (entry.agent_id) ids.add(entry.agent_id);
    }
    for (const agent of agentScores ?? []) {
      if (agent.agent_id) ids.add(agent.agent_id);
    }
    return Array.from(ids);
  }, [leaderboard, agentScores]);

  const { userNameMap, isLoading: userNamesLoading } =
    useUsersByIdsQuery(agentIds);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categoriesResponse?.items ?? []) {
      map.set(category.id, category.name);
    }
    return map;
  }, [categoriesResponse]);

  const distributionItems = useMemo(() => {
    const items = distribution?.items ?? [];
    if (distributionBy !== 'category') return items;

    return items.map((item) => ({
      ...item,
      name: categoryNameMap.get(item.name) ?? item.name,
    }));
  }, [distribution, distributionBy, categoryNameMap]);

  const seriesList: AgentScoreSeries[] = useMemo(() => {
    if (!agentScores?.length) return [];

    return agentScores.flatMap((agent, index): AgentScoreSeries[] => {
      const sortedEntries = (agent.activity_breakdown ?? [])
        .map((item) => ({
          ts: new Date(item.occurred_at).getTime(),
          points: item.total_points,
        }))
        .filter((entry) => Number.isFinite(entry.ts))
        .sort((a, b) => a.ts - b.ts);

      if (!sortedEntries.length) return [];

      const originTs = sortedEntries[0].ts;
      let cumulativeScore = 0;

      const points = [
        { ts: originTs, score: 0 },
        ...sortedEntries.map((entry) => {
          cumulativeScore += entry.points;
          return {
            ts: entry.ts,
            score: cumulativeScore,
          };
        }),
      ];

      const resolvedName =
        userNameMap.get(agent.agent_id) ??
        (userNamesLoading ? 'Loading...' : agent.agent_id);

      return [
        {
          agentId: agent.agent_id,
          agentName: resolvedName,
          color: SERIES_COLORS[index % SERIES_COLORS.length],
          points,
        },
      ];
    });
  }, [agentScores, userNameMap, userNamesLoading]);

  return (
    <div className="min-h-screen bg-background p-6 lg:p-8 space-y-6 text-foreground transition-colors">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <DashboardCard
          icon={Ticket}
          title="Total Tickets"
          value={
            summaryLoading
              ? '...'
              : summaryError
                ? 'Error'
                : formatNumber(summary?.total_tickets ?? 0)
          }
        />

        <DashboardCard
          icon={CheckCircle2}
          title="Resolved Tickets"
          value={
            summaryLoading
              ? '...'
              : summaryError
                ? 'Error'
                : formatNumber(summary?.resolved_tickets ?? 0)
          }
        />

        <DashboardCard
          icon={Clock}
          title="Unresolved Tickets"
          value={
            summaryLoading
              ? '...'
              : summaryError
                ? 'Error'
                : formatNumber(summary?.unresolved_tickets ?? 0)
          }
        />
      </div>

      {/* Ticket Distribution */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">
            Ticket Distribution
          </h2>

          <select
            value={distributionBy}
            onChange={(event) =>
              setDistributionBy(
                event.target.value as TicketDistributionGroupBy,
              )
            }
            className="rounded-xl border border-input bg-card px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring transition-colors"
          >
            <option value="status">By Status</option>
            <option value="priority">By Priority</option>
            <option value="category">By Category</option>
          </select>
        </div>

        {distributionLoading ? (
          <div className="h-80 animate-pulse rounded-2xl border border-border bg-card" />
        ) : distributionError ? (
          <div className="rounded-2xl border border-border bg-card py-12 text-center text-sm text-destructive">
            Failed to load ticket distribution
          </div>
        ) : (
          <AnalyticsPieChart
            title={`Tickets by ${distributionBy}`}
            description=""
            data={distributionItems}
          />
        )}
      </section>

      {/* Agent Leaderboard */}
      <section className="rounded-2xl border border-border bg-card text-card-foreground backdrop-blur-md p-5 shadow-sm transition-colors">
        <div className="mb-4 flex items-center gap-2.5">
          <Trophy className="h-5 w-5 text-warning" />
          <h2 className="text-lg font-semibold text-foreground">
            Agent Leaderboard
          </h2>
        </div>

        {leaderboardLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="h-12 animate-pulse rounded-lg bg-muted"
              />
            ))}
          </div>
        ) : leaderboardError ? (
          <div className="py-8 text-center text-sm text-destructive">
            Failed to load leaderboard
          </div>
        ) : !leaderboard?.length ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            No leaderboard data
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Rank</th>
                  <th className="px-4 py-3 font-medium">Agent</th>
                  <th className="px-4 py-3 text-right font-medium">
                    Total Points
                  </th>
                </tr>
              </thead>

              <tbody>
                {[...leaderboard]
                  .sort((a, b) => a.rank - b.rank)
                  .map((agent) => (
                    <tr
                      key={agent.agent_id}
                      className="border-b border-border last:border-0 hover:bg-muted/60 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          {agent.rank <= 3 ? (
                            <Trophy
                              className={`h-4 w-4 ${
                                agent.rank === 1
                                  ? 'text-warning'
                                  : agent.rank === 2
                                    ? 'text-muted-foreground'
                                    : 'text-warning/70'
                              }`}
                            />
                          ) : (
                            <span className="w-4 text-center text-muted-foreground">
                              {agent.rank}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-medium text-foreground">
                        {userNameMap.get(agent.agent_id) ??
                          (userNamesLoading ? 'Loading...' : agent.agent_id)}
                      </td>

                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-foreground">
                        {formatNumber(agent.total_points)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Agent Score Over Time */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Agent Score Over Time
        </h2>

        {agentScoresLoading ? (
          <div className="h-80 animate-pulse rounded-2xl border border-border bg-card" />
        ) : agentScoresError ? (
          <MultiAgentTimeVsScoreChart
            seriesList={[]}
            title="Agent Score Over Time"
            description="No score history available"
          />
        ) : (
          <MultiAgentTimeVsScoreChart
            seriesList={seriesList}
            title="Agent Score Over Time"
            description=""
          />
        )}
      </section>
    </div>
  );
};

export default AdminDashboard;
