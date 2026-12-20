import { useState, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  X,
  Search,
  Users,
  ChevronDown,
  ChevronRight,
  Share2,
  TrendingUp,
  ArrowRight,
  Check,
} from "lucide-react";
import { fetchTeams, fetchTeamsBulk, fetchTeamById } from "@/api/team.api";
import { fetchUsers } from "@/api/user.api";
import type { TeamDetailResponseDTO, TeamLevel } from "@/types/team.type";
import type { UserResponseDTO } from "@/types/user.type";

export interface SelectedTeamAssignment {
  team_id: string;
  team_name: string;
  agent_ids: string[];
  agent_names: Record<string, string>;
}

interface ReassignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (selections: SelectedTeamAssignment[]) => void;
  title: string;
  action: "forward" | "escalate";
  categoryId: string;
  currentTeamIds?: string[];
  initialSelections?: SelectedTeamAssignment[];
  isLoading?: boolean;
}

const MAX_TEAM_LEVEL = 3;

const levelRankMap: Record<TeamLevel, number> = {
  L1: 1,
  L2: 2,
  L3: 3,
};

const rankToLevelMap: Record<number, TeamLevel> = {
  1: "L1",
  2: "L2",
  3: "L3",
};

const getLevelRank = (level?: TeamLevel | string): number => {
  if (!level) return 1;
  const normalized = String(level).trim().toUpperCase() as TeamLevel;
  if (levelRankMap[normalized]) return levelRankMap[normalized];
  const numericMatch = normalized.match(/(\d+)/);
  const parsed = numericMatch ? Number(numericMatch[1]) : 1;
  return Math.min(Math.max(parsed, 1), MAX_TEAM_LEVEL);
};

export function ReassignmentModal({
  isOpen,
  onClose,
  onSubmit,
  title,
  action,
  categoryId,
  currentTeamIds = [],
  initialSelections = [],
  isLoading = false,
}: ReassignmentModalProps) {
  const [allTeams, setAllTeams] = useState<TeamDetailResponseDTO[]>([]);
  const [userMap, setUserMap] = useState<Record<string, UserResponseDTO>>({});
  const [loadingData, setLoadingData] = useState(false);

  const [expandedTeams, setExpandedTeams] = useState<Record<string, boolean>>({});
  const [selectedTeams, setSelectedTeams] = useState<
    Record<string, SelectedTeamAssignment>
  >({});
  const [searchQuery, setSearchQuery] = useState("");

  const [prevIsOpen, setPrevIsOpen] = useState(false);

  const fetchData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [teamsRes, usersRes] = await Promise.allSettled([
        fetchTeams({
          page: 1,
          limit: 100,
          category_id: categoryId,
          is_active: true,
        }),
        fetchUsers({ page: 1, limit: 100, is_active: true }),
      ]);

      let fetchedTeams: TeamDetailResponseDTO[] = [];
      if (teamsRes.status === "fulfilled") {
        fetchedTeams = teamsRes.value.items || [];
      }

      // Resolve any currentTeamIds not present in the category list via bulk endpoint
      // so current level (L1, L2, or L3) is always exact
      const fetchedIds = new Set(fetchedTeams.map((t) => t.id));
      const missingCurrentIds = currentTeamIds.filter(
        (id) => id && !fetchedIds.has(id)
      );

      if (missingCurrentIds.length > 0) {
        try {
          const bulkTeams = await fetchTeamsBulk({
            team_ids: missingCurrentIds,
          });
          fetchedTeams = [...fetchedTeams, ...bulkTeams];
        } catch (err) {
          console.error("Failed to fetch current teams:", err);
        }
      }

      // Hydrate members if any team item lacks `members`
      const hydratedTeams = await Promise.all(
        fetchedTeams.map(async (team) => {
          if (Array.isArray(team.members)) return team;
          try {
            return await fetchTeamById(team.id);
          } catch {
            return { ...team, members: [] };
          }
        })
      );

      setAllTeams(hydratedTeams);

      const resolvedUsers: Record<string, UserResponseDTO> = {};
      if (usersRes.status === "fulfilled") {
        const userList = usersRes.value.items || [];
        userList.forEach((u) => {
          resolvedUsers[u.id] = u;
        });
      }
      setUserMap(resolvedUsers);
    } catch (err) {
      console.error("Failed to fetch teams or users:", err);
    } finally {
      setLoadingData(false);
    }
  }, [categoryId, currentTeamIds]);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      const initialMap: Record<string, SelectedTeamAssignment> = {};
      const initialExpanded: Record<string, boolean> = {};
      initialSelections.forEach((sel) => {
        initialMap[sel.team_id] = { ...sel };
        initialExpanded[sel.team_id] = true;
      });
      setSelectedTeams(initialMap);
      setExpandedTeams(initialExpanded);
      setSearchQuery("");
      fetchData();
    }
  }

  const getUserDisplayName = useCallback(
    (userId: string): string => {
      const user = userMap[userId];
      if (!user) return userId;
      return user.username || user.email || userId;
    },
    [userMap]
  );

  const { currentLevelLabel, targetLevelLabel, eligibleTeams } = useMemo(() => {
    const currentTeams = allTeams.filter((t) => currentTeamIds.includes(t.id));

    // If currentTeamIds were provided but couldn't be resolved, fail closed so L2 never downgrades to L1
    if (currentTeamIds.length > 0 && currentTeams.length === 0) {
      return {
        currentLevelLabel: null,
        targetLevelLabel: null,
        eligibleTeams: [],
      };
    }

    const currentRank =
      currentTeams.length > 0
        ? Math.max(...currentTeams.map((t) => getLevelRank(t.level)))
        : 1;

    const currentLbl = rankToLevelMap[currentRank] ?? "L1";

    // L3 is the highest tier — escalation is blocked, peer forwarding is still allowed
    if (action === "escalate" && currentRank >= MAX_TEAM_LEVEL) {
      return {
        currentLevelLabel: currentLbl,
        targetLevelLabel: null,
        eligibleTeams: [],
      };
    }

    // Forward: strictly same level (L1 -> L1, L2 -> L2, L3 -> L3 — never downgrades)
    // Escalate: strictly +1 level (L1 -> L2, L2 -> L3 — never skips levels)
    const targetRank = action === "forward" ? currentRank : currentRank + 1;
    const targetLbl = rankToLevelMap[targetRank] ?? null;

    const filtered = allTeams.filter((t) => {
      if (t.is_active === false) return false;
      if (categoryId && t.category_id && t.category_id !== categoryId) {
        return false;
      }
      if (currentTeamIds.includes(t.id)) return false;

      const teamLevelRank = getLevelRank(t.level);
      return teamLevelRank === targetRank;
    });

    return {
      currentLevelLabel: currentLbl,
      targetLevelLabel: targetLbl,
      eligibleTeams: filtered,
    };
  }, [allTeams, categoryId, currentTeamIds, action]);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return eligibleTeams;
    return eligibleTeams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        String(t.level || "")
          .toLowerCase()
          .includes(q) ||
        t.members?.some((m) => {
          const name = getUserDisplayName(m.user_id).toLowerCase();
          return name.includes(q) || m.user_id.toLowerCase().includes(q);
        })
    );
  }, [eligibleTeams, searchQuery, getUserDisplayName]);

  const toggleTeamExpand = (teamId: string) => {
    setExpandedTeams((prev) => ({ ...prev, [teamId]: !prev[teamId] }));
  };

  const toggleTeamSelection = (team: TeamDetailResponseDTO) => {
    setSelectedTeams((prev) => {
      const next = { ...prev };
      if (next[team.id]) {
        delete next[team.id];
      } else {
        const activeMembers = (team.members || []).filter(
          (m) => m.is_active !== false
        );
        const agentIds = activeMembers.map((m) => m.user_id);
        const agentNames: Record<string, string> = {};
        agentIds.forEach((uid) => {
          agentNames[uid] = getUserDisplayName(uid);
        });

        next[team.id] = {
          team_id: team.id,
          team_name: team.name,
          agent_ids: agentIds,
          agent_names: agentNames,
        };
        setExpandedTeams((e) => ({ ...e, [team.id]: true }));
      }
      return next;
    });
  };

  const toggleAgentSelection = (
    team: TeamDetailResponseDTO,
    userId: string
  ) => {
    setSelectedTeams((prev) => {
      const next = { ...prev };
      const existing = next[team.id]
        ? {
            ...next[team.id],
            agent_ids: [...next[team.id].agent_ids],
            agent_names: { ...next[team.id].agent_names },
          }
        : {
            team_id: team.id,
            team_name: team.name,
            agent_ids: [],
            agent_names: {},
          };

      const idx = existing.agent_ids.indexOf(userId);
      if (idx > -1) {
        existing.agent_ids.splice(idx, 1);
        delete existing.agent_names[userId];
      } else {
        existing.agent_ids.push(userId);
        existing.agent_names[userId] = getUserDisplayName(userId);
      }

      if (existing.agent_ids.length === 0) {
        delete next[team.id];
      } else {
        next[team.id] = existing;
      }
      return next;
    });
  };

  const handleConfirm = () => {
    onSubmit(Object.values(selectedTeams));
  };

  if (!isOpen) return null;

  const isEscalate = action === "escalate";
  const selectedTeamCount = Object.keys(selectedTeams).length;
  const selectedAgentCount = Object.values(selectedTeams).reduce(
    (sum, t) => sum + t.agent_ids.length,
    0
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden transition-colors">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800/90">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isEscalate
                  ? "bg-warning/10 text-amber-700 dark:text-warning ring-1 ring-warning/25"
                  : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-500/20"
              }`}
            >
              {isEscalate ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {title}
                </h3>
                {!loadingData && currentLevelLabel && targetLevelLabel && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ring-1 ${
                      isEscalate
                        ? "bg-warning/10 text-amber-700 dark:text-warning ring-warning/25"
                        : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-indigo-500/20"
                    }`}
                  >
                    <span>{currentLevelLabel}</span>
                    <ArrowRight className="w-2.5 h-2.5" />
                    <span>{targetLevelLabel}</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isEscalate
                  ? "Escalate to the next support tier (+1 level) and select target specialists."
                  : "Forward ownership to a peer team at your exact current support level."}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Search Input */}
        <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-950/40">
          <div className="relative">
            <Search className="absolute left-3.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                targetLevelLabel
                  ? `Filter ${targetLevelLabel} teams or staff members...`
                  : "Search teams or staff members..."
              }
              className={`w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                isEscalate
                  ? "focus:ring-warning/20 focus:border-warning"
                  : "focus:ring-indigo-500/20 focus:border-indigo-500"
              }`}
            />
          </div>
        </div>

        {/* Team & Agent List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {loadingData ? (
            <div className="flex flex-col items-center justify-center py-14 text-xs text-slate-500 dark:text-slate-400 gap-2.5">
              <div
                className={`w-5 h-5 border-2 border-t-transparent rounded-full animate-spin ${
                  isEscalate ? "border-warning" : "border-indigo-500"
                }`}
              />
              <span>Loading eligible teams...</span>
            </div>
          ) : filteredTeams.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 px-4 text-center space-y-1.5">
              <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-1">
                <Users className="w-4 h-4" />
              </div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                No eligible {targetLevelLabel ? `${targetLevelLabel} ` : ""}teams
                available
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 max-w-xs">
                {searchQuery
                  ? "Try clearing your search filter to view all teams in this tier."
                  : `No active ${
                      targetLevelLabel ?? ""
                    } teams are configured for this ticket category.`}
              </p>
            </div>
          ) : (
            filteredTeams.map((team) => {
              const isExpanded = !!expandedTeams[team.id];
              const isTeamSelected = !!selectedTeams[team.id];
              const activeMembers = (team.members || []).filter(
                (m) => m.is_active !== false
              );
              const selectedCount =
                selectedTeams[team.id]?.agent_ids.length ?? 0;

              return (
                <div
                  key={team.id}
                  className={`rounded-xl border transition-all overflow-hidden ${
                    isTeamSelected
                      ? isEscalate
                        ? "border-warning/40 bg-warning/[0.03] dark:bg-warning/[0.05] shadow-xs"
                        : "border-indigo-500/40 bg-indigo-500/[0.02] dark:bg-indigo-500/[0.03] shadow-xs"
                      : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  {/* Team Row Header */}
                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleTeamExpand(team.id)}
                        aria-label={isExpanded ? "Collapse team" : "Expand team"}
                        className="p-1 -ml-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </button>

                      <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                        <input
                          type="checkbox"
                          checked={isTeamSelected}
                          onChange={() => toggleTeamSelection(team)}
                          className={`w-4 h-4 rounded border-slate-300 dark:border-slate-700 cursor-pointer shrink-0 ${
                            isEscalate
                              ? "accent-amber-600 focus:ring-warning"
                              : "accent-indigo-600 focus:ring-indigo-500"
                          }`}
                        />
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {team.name}
                        </span>
                        <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase shrink-0">
                          {team.level}
                        </span>
                      </label>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isTeamSelected ? (
                        <span
                          className={`text-[10px] font-mono font-medium px-2 py-0.5 rounded-full ring-1 ${
                            isEscalate
                              ? "bg-warning/10 text-amber-700 dark:text-warning ring-warning/25"
                              : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-indigo-500/20"
                          }`}
                        >
                          {selectedCount}/{activeMembers.length} staff
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">
                          {activeMembers.length}{" "}
                          {activeMembers.length === 1 ? "member" : "members"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Expanded Staff List */}
                  {isExpanded && (
                    <div className="px-4 pb-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/30 space-y-1">
                      {activeMembers.length === 0 ? (
                        <p className="py-3 text-center text-xs text-slate-400">
                          No active members in this team.
                        </p>
                      ) : (
                        activeMembers.map((member) => {
                          const displayName = getUserDisplayName(member.user_id);
                          const isAgentSelected =
                            selectedTeams[team.id]?.agent_ids.includes(
                              member.user_id
                            ) ?? false;
                          const email = userMap[member.user_id]?.email;

                          return (
                            <label
                              key={member.id}
                              className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                                isAgentSelected
                                  ? "bg-white dark:bg-slate-900 shadow-2xs ring-1 ring-slate-200/80 dark:ring-slate-800"
                                  : "hover:bg-white/70 dark:hover:bg-slate-900/60"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isAgentSelected}
                                  onChange={() =>
                                    toggleAgentSelection(team, member.user_id)
                                  }
                                  className={`w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-700 cursor-pointer shrink-0 ${
                                    isEscalate
                                      ? "accent-amber-600 focus:ring-warning"
                                      : "accent-indigo-600 focus:ring-indigo-500"
                                  }`}
                                />
                                <div className="w-6 h-6 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold flex items-center justify-center shrink-0">
                                  {displayName.slice(0, 2).toUpperCase()}
                                </div>
                                <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                                  {displayName}
                                </span>
                              </div>
                              {email && (
                                <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate">
                                  {email}
                                </span>
                              )}
                            </label>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-t border-slate-100 dark:border-slate-800/90 bg-slate-50/70 dark:bg-slate-950/50">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {selectedTeamCount > 0 ? (
              <span>
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  {selectedTeamCount}
                </strong>{" "}
                {selectedTeamCount === 1 ? "team" : "teams"} ·{" "}
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  {selectedAgentCount}
                </strong>{" "}
                {selectedAgentCount === 1 ? "specialist" : "specialists"}
              </span>
            ) : (
              <span>Select at least one team to continue</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="text-xs h-8.5 px-3.5 rounded-lg border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={isLoading || selectedTeamCount === 0}
              className={`gap-1.5 text-xs h-8.5 px-4 rounded-lg font-medium shadow-xs cursor-pointer ${
                isEscalate
                  ? "bg-amber-700 hover:bg-amber-800 text-white dark:bg-warning dark:hover:bg-amber-400 dark:text-slate-950"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white"
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              {isLoading
                ? isEscalate
                  ? "Escalating..."
                  : "Forwarding..."
                : isEscalate
                ? `Escalate to ${targetLevelLabel ?? "Next Tier"}`
                : `Forward to ${targetLevelLabel ?? "Peer Team"}`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
