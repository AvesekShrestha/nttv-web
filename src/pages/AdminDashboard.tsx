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
  useTicketsLocation,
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

import TicketHeatmap from '@/components/custom/Heatmap';

const SUMMARY_QUERY: TicketAnalyticsQueryDTO = {};
const LEADERBOARD_QUERY: LeaderboardQueryDTO = {};
const AGENT_SCORES_QUERY: AgentScoreHistoryQueryDTO = {};

const SERIES_COLORS = [
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#06B6D4',
  '#F97316',
  '#EC4899',
];

const formatNumber = (value: number) =>
  new Intl.NumberFormat().format(value);

const AdminDashboard = () => {
  const [distributionBy, setDistributionBy] =
    useState<TicketDistributionGroupBy>('status');

  // ==================== SUMMARY ====================

  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
  } = useTicketSummaryQuery(SUMMARY_QUERY);

  // ==================== DISTRIBUTION ====================

  const {
    data: distribution,
    isLoading: distributionLoading,
    isError: distributionError,
  } = useTicketDistributionQuery({
    group_by: distributionBy,
  });

  // ==================== LEADERBOARD ====================

  const {
    data: leaderboard,
    isLoading: leaderboardLoading,
    isError: leaderboardError,
  } = useLeaderboardQuery(LEADERBOARD_QUERY);

  // ==================== AGENT SCORES ====================

  const {
    data: agentScores,
    isLoading: agentScoresLoading,
    isError: agentScoresError,
  } = useAllAgentScoresQuery(AGENT_SCORES_QUERY);

  // ==================== TICKET LOCATIONS ====================

  const {
    data: ticketsLocation,
    isLoading: ticketsLocationIsLoading,
    isError: ticketsLocationIsError,
  } = useTicketsLocation();

  // ==================== CATEGORIES ====================

  const { data: categoriesResponse } = useCategoriesQuery({
    limit: 100,
  });

  // ==================== AGENT USER IDS ====================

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

  const {
    userNameMap,
    isLoading: userNamesLoading,
  } = useUsersByIdsQuery(agentIds);

  // ==================== CATEGORY NAME MAP ====================

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();

    for (const category of categoriesResponse?.items ?? []) {
      map.set(category.id, category.name);
    }

    return map;
  }, [categoriesResponse]);

  // ==================== DISTRIBUTION ITEMS ====================

  const distributionItems = useMemo(() => {
    const items = distribution?.items ?? [];

    if (distributionBy !== 'category') return items;

    return items.map((item) => ({
      ...item,
      name: categoryNameMap.get(item.name) ?? item.name,
    }));
  }, [distribution, distributionBy, categoryNameMap]);

  // ==================== AGENT SCORE SERIES ====================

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

  // ==================== RENDER ====================

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">

      {/* ==================== SUMMARY CARDS ==================== */}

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

      {/* ==================== TICKET DISTRIBUTION ==================== */}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Ticket Distribution
          </h2>

          <select
            value={distributionBy}
            onChange={(event) =>
              setDistributionBy(
                event.target.value as TicketDistributionGroupBy,
              )
            }
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          >
            <option value="status">By Status</option>
            <option value="priority">By Priority</option>
            <option value="category">By Category</option>
          </select>
        </div>

        {distributionLoading ? (
          <div className="h-80 animate-pulse rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60" />
        ) : distributionError ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-12 text-center text-sm text-red-600 dark:text-red-400">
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

      {/* ==================== TICKET LOCATION HEATMAP ==================== */}

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Ticket Location Heatmap
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Geographic distribution of reported tickets across locations.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 shadow-sm">
          {ticketsLocationIsLoading ? (
            <div className="h-112.5 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          ) : ticketsLocationIsError ? (
            <div className="h-80 flex items-center justify-center text-sm text-red-600 dark:text-red-400">
              Failed to load ticket locations.
            </div>
          ) : !ticketsLocation?.points?.length ? (
            <div className="h-80 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
              <Ticket className="h-8 w-8 opacity-50" />
              <p className="text-sm">
                No ticket location data available.
              </p>
            </div>
          ) : (
            <TicketHeatmap data={ticketsLocation} height="450px" />
          )}

          {!ticketsLocationIsLoading &&
            !ticketsLocationIsError &&
            !!ticketsLocation?.points?.length && (
              <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {formatNumber(ticketsLocation.points.length)} ticket locations
                </span>

                <span>
                  Higher intensity indicates more reported tickets
                </span>
              </div>
            )}
        </div>
      </section>

      {/* ==================== AGENT LEADERBOARD ==================== */}

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 backdrop-blur-md p-5 shadow-sm dark:shadow-xl transition-colors">
        <div className="mb-4 flex items-center gap-2.5">
          <Trophy className="h-5 w-5 text-amber-500" />

          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Agent Leaderboard
          </h2>
        </div>

        {leaderboardLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/60"
              />
            ))}
          </div>
        ) : leaderboardError ? (
          <div className="py-8 text-center text-sm text-red-600 dark:text-red-400">
            Failed to load leaderboard
          </div>
        ) : !leaderboard?.length ? (
          <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No leaderboard data
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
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
                      className="border-b border-slate-100 dark:border-slate-800/70 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          {agent.rank <= 3 ? (
                            <Trophy
                              className={`h-4 w-4 ${agent.rank === 1
                                ? 'text-yellow-500'
                                : agent.rank === 2
                                  ? 'text-slate-400'
                                  : 'text-amber-700 dark:text-amber-500'
                                }`}
                            />
                          ) : (
                            <span className="w-4 text-center text-slate-500 dark:text-slate-400">
                              {agent.rank}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                        {userNameMap.get(agent.agent_id) ??
                          (userNamesLoading
                            ? 'Loading...'
                            : agent.agent_id)}
                      </td>

                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatNumber(agent.total_points)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ==================== AGENT SCORE OVER TIME ==================== */}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Agent Score Over Time
        </h2>

        {agentScoresLoading ? (
          <div className="h-80 animate-pulse rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60" />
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

