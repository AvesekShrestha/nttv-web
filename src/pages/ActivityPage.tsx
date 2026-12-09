import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  RotateCcw,
  Ticket,
  UserCheck,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import Searchbar, { type FilterConfig } from '@/components/custom/Searchbar';

import {
  useTicketActivitiesQuery,
  useTicketAnalyticsQuery,
} from '@/api/analytics.api';
import { useUsersQuery } from '@/api/user.api';
import { useCategoriesQuery } from '@/api/category.api';

import type { UserResponseDTO } from '@/types/user.type';
import type { TicketAnalyticsDTO } from '@/types/analytics.type';

const formatDateTime = (isoString: string | null | undefined) => {
  if (!isoString) return 'N/A';
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? isoString : date.toLocaleString();
};

interface DatePickerInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

const DatePickerInput = ({
  label,
  value,
  onChange,
}: DatePickerInputProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const openPicker = () => {
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
      } catch {
        // Fallback when browser blocks programmatic showPicker
      }
    }
  };

  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-400">
      <span>{label}</span>
      <div
        onClick={openPicker}
        className="relative flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 hover:border-slate-300 dark:hover:border-slate-600 focus-within:ring-2 focus-within:ring-indigo-500 transition-colors cursor-pointer"
      >
        <input
          ref={inputRef}
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onClick={(e) => {
            e.stopPropagation();
            openPicker();
          }}
          className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 outline-none cursor-pointer scheme-light dark:scheme-dark"
        />
      </div>
    </label>
  );
};

interface TicketActivityAccordionProps {
  ticket: TicketAnalyticsDTO;
  agentId: string;
  categoryName: string;
  isExpanded: boolean;
  onToggle: () => void;
}

const TicketActivityAccordion = ({
  ticket,
  agentId,
  categoryName,
  isExpanded,
  onToggle,
}: TicketActivityAccordionProps) => {
  const {
    data: activities,
    isLoading,
    isError,
  } = useTicketActivitiesQuery(ticket.ticket_id, agentId, isExpanded);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-colors">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          )}

          <Ticket className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />

          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
            #{ticket.ticket_id}
          </span>

          <span className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
            {categoryName}
          </span>

          <span className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
            {ticket.priority}
          </span>
        </div>

        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
          Resolved: {formatDateTime(ticket.resolved_at)}
        </span>
      </button>

      {isExpanded && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 px-4 py-3.5">
          {isLoading ? (
            <div className="flex items-center gap-2 py-3 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
              Loading ticket activities...
            </div>
          ) : isError ? (
            <div className="py-3 text-xs text-rose-600 dark:text-rose-400">
              Failed to load activities for this ticket.
            </div>
          ) : !activities?.length ? (
            <div className="py-3 text-xs text-slate-500 dark:text-slate-400">
              No activities recorded for this agent on this ticket.
            </div>
          ) : (
            <div className="relative pl-5 space-y-3 before:absolute before:left-1.5 before:top-1.5 before:bottom-1.5 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
              {activities.map((act) => (
                <div key={act.id} className="relative flex flex-col gap-1">
                  <span className="absolute -left-5 top-1.5 w-2.5 h-2.5 rounded-full bg-indigo-500 ring-2 ring-white dark:ring-slate-950" />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                      {act.activity_type}
                    </span>

                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDateTime(act.occurred_at)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span>Event: {act.source_event_id}</span>
                    {act.team_id && <span>Team: {act.team_id}</span>}
                    {act.assignment_id && (
                      <span>Assignment: {act.assignment_id}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface AgentExpandableTableRowProps {
  agent: UserResponseDTO;
  categoryNameMap: Map<string, string>;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

const AgentExpandableTableRow = ({
  agent,
  categoryNameMap,
  isExpanded,
  onToggleExpand,
}: AgentExpandableTableRowProps) => {
  const [startDateInput, setStartDateInput] = useState('');
  const [endDateInput, setEndDateInput] = useState('');
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);

  const hasPartialDateSelection =
    Boolean(startDateInput) !== Boolean(endDateInput);
  const hasBothDates = Boolean(startDateInput && endDateInput);
  const hasInvalidDateRange = Boolean(
    hasBothDates && startDateInput > endDateInput,
  );

  const queryParams = useMemo(() => {
    if (hasBothDates && !hasInvalidDateRange) {
      return {
        user_id: agent.id,
        start_date: startDateInput,
        end_date: endDateInput,
      };
    }
    return {
      user_id: agent.id,
    };
  }, [agent.id, hasBothDates, hasInvalidDateRange, startDateInput, endDateInput]);

  const {
    data: ticketsData,
    isLoading: ticketsLoading,
    isError: ticketsError,
  } = useTicketAnalyticsQuery(queryParams);

  const completedTickets = useMemo(() => {
    if (!isExpanded || hasInvalidDateRange) return [];
    const list = ticketsData ?? [];
    return list.filter(
      (t) =>
        t.current_status?.toUpperCase() === 'COMPLETED' ||
        t.current_status?.toUpperCase() === 'RESOLVED' ||
        Boolean(t.resolved_at),
    );
  }, [ticketsData, isExpanded, hasInvalidDateRange]);

  const handleResetFilters = () => {
    setStartDateInput('');
    setEndDateInput('');
    setExpandedTicketId(null);
  };

  return (
    <React.Fragment>
      <tr
        onClick={onToggleExpand}
        aria-expanded={isExpanded}
        className={`border-b border-slate-100 dark:border-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer ${isExpanded ? 'bg-slate-50/80 dark:bg-slate-800/30' : ''
          }`}
      >
        <td className="px-4 py-3.5 w-10 text-slate-400">
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-slate-600 dark:text-slate-300" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
        </td>

        <td className="px-4 py-3.5">
          <div className="font-medium text-slate-900 dark:text-slate-100">
            {agent.username}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {agent.email}
          </div>
        </td>

        <td className="px-4 py-3.5">
          {agent.level ? (
            <span className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-mono font-medium text-slate-700 dark:text-slate-300">
              {agent.level}
            </span>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          )}
        </td>

        <td className="px-4 py-3.5">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${agent.is_active
              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
          >
            {agent.is_active ? 'Active' : 'Inactive'}
          </span>
        </td>

        <td className="px-4 py-3.5 text-right">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-2.5 py-1 text-xs font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            {completedTickets.length}
          </span>
        </td>
      </tr>

      {isExpanded && (
        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
          <td colSpan={5} className="p-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <div className="flex flex-wrap items-end gap-4">
                  <div className="flex items-center gap-1.5 pb-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <Calendar className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Date Filter</span>
                  </div>

                  <DatePickerInput
                    label="From"
                    value={startDateInput}
                    onChange={setStartDateInput}
                  />

                  <DatePickerInput
                    label="To"
                    value={endDateInput}
                    onChange={setEndDateInput}
                  />
                </div>

                {(startDateInput || endDateInput) && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                )}
              </div>

              {hasPartialDateSelection && (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Select both From and To dates to apply the date filter.
                </p>
              )}

              {hasInvalidDateRange && (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  From date must be earlier than or equal to To date.
                </p>
              )}

              {ticketsLoading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500 dark:text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                  Loading completed tickets...
                </div>
              ) : ticketsError ? (
                <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-slate-900 py-8 text-center text-xs text-rose-600 dark:text-rose-400">
                  Failed to load completed tickets for {agent.username}.
                </div>
              ) : !completedTickets.length ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No completed tickets found for {agent.username} in this range.
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium">
                      Completed Tickets ({completedTickets.length})
                    </span>
                    <span>Click a ticket to inspect activities</span>
                  </div>

                  {completedTickets.map((ticket) => (
                    <TicketActivityAccordion
                      key={ticket.ticket_id}
                      ticket={ticket}
                      agentId={agent.id}
                      categoryName={
                        categoryNameMap.get(ticket.category_id) ??
                        ticket.category_id
                      }
                      isExpanded={expandedTicketId === ticket.ticket_id}
                      onToggle={() =>
                        setExpandedTicketId((prev) =>
                          prev === ticket.ticket_id ? null : ticket.ticket_id,
                        )
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </React.Fragment>
  );
};

export default function ActivityPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedAgentId, setExpandedAgentId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const limit = 10;

  const {
    data: usersData,
    isLoading: usersLoading,
    isError: usersError,
  } = useUsersQuery({
    page: 1,
    limit: 100,
    role: 'AGENT',
  });

  const { data: categoriesData } = useCategoriesQuery({ limit: 100 });

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categoriesData?.items ?? []) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categoriesData]);

  const filters: FilterConfig[] = useMemo(
    () => [
      {
        key: 'status',
        value: statusFilter,
        onChange: (val) => {
          setStatusFilter(val);
          setPage(1);
          setExpandedAgentId(null);
        },
        options: [
          { label: 'All Agents', value: 'all' },
          { label: 'Active', value: 'active' },
          { label: 'Inactive', value: 'inactive' },
        ],
      },
    ],
    [statusFilter],
  );

  const filteredAgents = useMemo(() => {
    const items = usersData?.items ?? [];
    const q = searchTerm.trim().toLowerCase();

    return items.filter((u) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && u.is_active) ||
        (statusFilter === 'inactive' && !u.is_active);

      if (!matchesStatus) return false;
      if (!q) return true;

      return (
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.level ?? '').toLowerCase().includes(q)
      );
    });
  }, [usersData, searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAgents.length / limit));
  const currentPage = Math.min(page, totalPages);

  const paginatedAgents = useMemo(() => {
    const start = (currentPage - 1) * limit;
    return filteredAgents.slice(start, start + limit);
  }, [filteredAgents, currentPage, limit]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Clean Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-8 w-8 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-800 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Agent Activities</h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
              Select an agent row to expand completed tickets and activity logs
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto space-y-6">
        <Searchbar
          searchQuery={searchTerm}
          onSearchChange={(val) => {
            setSearchTerm(val);
            setPage(1);
            setExpandedAgentId(null);
          }}
          searchPlaceholder="Search agent by name, email, or level..."
          filters={filters}
        />

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 backdrop-blur-md shadow-sm dark:shadow-xl overflow-hidden transition-colors">
          {usersLoading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/60"
                />
              ))}
            </div>
          ) : usersError ? (
            <div className="py-12 text-center text-xs text-rose-600 dark:text-rose-400">
              Failed to load agents list.
            </div>
          ) : !paginatedAgents.length ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2">
              <UserCheck className="w-5 h-5 text-slate-400" />
              <span>No agents found.</span>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <th className="px-4 py-3 w-10" />
                      <th className="px-4 py-3">Agent</th>
                      <th className="px-4 py-3">Level</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Completed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedAgents.map((agent) => (
                      <AgentExpandableTableRow
                        key={agent.id}
                        agent={agent}
                        categoryNameMap={categoryNameMap}
                        isExpanded={expandedAgentId === agent.id}
                        onToggleExpand={() =>
                          setExpandedAgentId((prev) =>
                            prev === agent.id ? null : agent.id,
                          )
                        }
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Showing{' '}
                  <strong className="font-mono text-slate-800 dark:text-slate-200">
                    {(currentPage - 1) * limit + 1}
                  </strong>
                  –
                  <strong className="font-mono text-slate-800 dark:text-slate-200">
                    {Math.min(currentPage * limit, filteredAgents.length)}
                  </strong>{' '}
                  of{' '}
                  <strong className="font-mono text-slate-800 dark:text-slate-200">
                    {filteredAgents.length}
                  </strong>{' '}
                  agents
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      setExpandedAgentId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>

                  <span className="font-mono px-2 text-slate-700 dark:text-slate-300">
                    {currentPage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      setExpandedAgentId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
