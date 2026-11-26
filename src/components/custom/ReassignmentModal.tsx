import { useState, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { X, Search, Users, User as UserIcon, ChevronDown, ChevronRight } from "lucide-react";
import { api } from "@/lib/axios";
import { fetchUsers } from "@/api/user.api";
import type { TeamDetailResponseDTO, TeamLevel } from "@/types/team.type";
import type { UserResponseDTO } from "@/types/user.type";
import type { PaginatedResponse } from "@/types/pagination.type";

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

const levelRankMap: Record<TeamLevel, number> = {
  L1: 1,
  L2: 2,
  L3: 3,
};

const getLevelRank = (level?: TeamLevel | string): number => {
  if (!level) return 1;
  return levelRankMap[level as TeamLevel] || 1;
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
  const [selectedTeams, setSelectedTeams] = useState<Record<string, SelectedTeamAssignment>>({});
  const [searchQuery, setSearchQuery] = useState("");

  const [prevIsOpen, setPrevIsOpen] = useState(false);

  const fetchData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [teamsRes, usersRes] = await Promise.allSettled([
        api.get<PaginatedResponse<TeamDetailResponseDTO> | TeamDetailResponseDTO[]>("/team/", {
          params: { category_id: categoryId, limit: 100 },
        }),
        fetchUsers({ page: 1, limit: 200, is_active: true }),
      ]);

      let fetchedTeams: TeamDetailResponseDTO[] = [];
      if (teamsRes.status === "fulfilled") {
        const raw = teamsRes.value.data;
        fetchedTeams = Array.isArray(raw) ? raw : raw.items || [];
      }
      setAllTeams(fetchedTeams);

      const resolvedUsers: Record<string, UserResponseDTO> = {};
      if (usersRes.status === "fulfilled") {
        const userPaginated = usersRes.value;
        const userList = userPaginated.items || [];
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
  }, [categoryId]);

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

  const eligibleTeams = useMemo(() => {
    const categoryTeams = allTeams.filter(
      (t) => t.is_active && t.category_id === categoryId && !currentTeamIds.includes(t.id)
    );

    const currentTeams = allTeams.filter((t) => currentTeamIds.includes(t.id));
    const currentMaxLevelRank =
      currentTeams.length > 0
        ? Math.max(...currentTeams.map((t) => getLevelRank(t.level)))
        : 1;

    return categoryTeams.filter((t) => {
      const teamLevelRank = getLevelRank(t.level);
      if (action === "forward") {
        return teamLevelRank === currentMaxLevelRank;
      }
      return teamLevelRank > currentMaxLevelRank;
    });
  }, [allTeams, categoryId, currentTeamIds, action]);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return eligibleTeams;
    return eligibleTeams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.level.toLowerCase().includes(q) ||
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
        const activeMembers = (team.members || []).filter((m) => m.is_active);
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

  const toggleAgentSelection = (team: TeamDetailResponseDTO, userId: string) => {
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
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden transition-colors">

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-7 w-7 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${action === "forward" ? "same-level" : "higher-level"} teams or staff usernames...`}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loadingData ? (
            <div className="flex items-center justify-center py-12 text-xs text-slate-500 dark:text-slate-400 font-mono gap-2">
              <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              Loading teams and staff...
            </div>
          ) : filteredTeams.length === 0 ? (
            <div className="text-center py-12 text-xs text-slate-400 dark:text-slate-500">
              No eligible {action === "forward" ? "same-level" : "higher-level"} teams found for this category.
            </div>
          ) : (
            filteredTeams.map((team) => {
              const isExpanded = !!expandedTeams[team.id];
              const isTeamSelected = !!selectedTeams[team.id];
              const activeMembers = (team.members || []).filter((m) => m.is_active);

              return (
                <div
                  key={team.id}
                  className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden transition-colors"
                >
                  <div className="flex items-center justify-between px-4 py-3 bg-slate-50/80 dark:bg-slate-950/50 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => toggleTeamExpand(team.id)}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </button>
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isTeamSelected}
                          onChange={() => toggleTeamSelection(team)}
                          className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {team.name}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {team.level}
                        </span>
                      </label>
                    </div>

                    {isTeamSelected && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/50">
                        {selectedTeams[team.id].agent_ids.length} / {activeMembers.length} selected
                      </span>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 bg-slate-50/30 dark:bg-slate-900/30">
                      {activeMembers.length === 0 ? (
                        <div className="text-center py-3 text-xs text-slate-400">
                          No active members in this team.
                        </div>
                      ) : (
                        activeMembers.map((member) => {
                          const displayName = getUserDisplayName(member.user_id);
                          const isAgentSelected =
                            selectedTeams[team.id]?.agent_ids.includes(member.user_id) ?? false;
                          const email = userMap[member.user_id]?.email;

                          return (
                            <label
                              key={member.id}
                              className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800/60 cursor-pointer transition-colors"
                            >
                              <div className="flex items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={isAgentSelected}
                                  onChange={() => toggleAgentSelection(team, member.user_id)}
                                  className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                />
                                <span className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1.5 font-medium">
                                  <UserIcon className="w-3 h-3 text-slate-400" />
                                  {displayName}
                                </span>
                              </div>
                              {email && (
                                <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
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

        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {Object.keys(selectedTeams).length} team(s) selected
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="text-xs h-8 px-3.5 border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={isLoading || Object.keys(selectedTeams).length === 0}
              className="text-xs h-8 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium cursor-pointer"
            >
              Confirm Selection
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
}
