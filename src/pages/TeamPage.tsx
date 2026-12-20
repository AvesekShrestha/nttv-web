import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { FilterConfig } from "@/components/custom/Searchbar";
import Searchbar from "@/components/custom/Searchbar";
import DashboardCard from "@/components/custom/DashboardCard";
import DataTable from "@/components/custom/DataTable";
import { Button } from "@/components/ui/button";
import {
  Users,
  Layers,
  ShieldCheck,
  UserPlus,
} from "lucide-react";

import type { Column } from "@/types/table.type";
import type {
  TeamDetailResponseDTO,
  TeamLevel,
  TeamQueryDTO,
} from "@/types/team.type";

import {
  useTeamsQuery,
  useTeamSummary,
} from "@/api/team.api";

import { useCategoriesQuery } from "@/api/category.api";
import { formatDate } from "@/lib/date.formater";

export function TeamPage() {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<TeamLevel | "all">("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const limit = 100;

  const { data: categoriesResponse } = useCategoriesQuery({ limit: 100 });
  const categories = categoriesResponse?.items ?? [];

  const queryParams: TeamQueryDTO = {
    page,
    limit,
    level: levelFilter !== "all" ? levelFilter : undefined,
    is_active: statusFilter === "all" ? undefined : statusFilter === "true",
    category_id: categoryId,
    search: searchQuery || undefined,
  };

  const {
    data: response,
    isLoading,
    isError,
  } = useTeamsQuery(queryParams);

  const {
    data: teamSummary,
    isLoading: summaryLoading,
    isError: summaryError,
  } = useTeamSummary();

  const teams = response?.items ?? [];
  const totalCount = response?.total ?? 0;

  const filters: FilterConfig[] = [
    {
      key: "category",
      value: categoryId ?? "",
      onChange: (val) => {
        setCategoryId(val === "" ? null : val);
        setPage(1);
      },
      options: [
        { label: "All Categories", value: "" },
        ...categories.map((cat) => ({
          label: cat.name,
          value: cat.id,
        })),
      ],
    },
    {
      key: "level",
      value: levelFilter,
      onChange: (val) => {
        setLevelFilter(val as TeamLevel | "all");
        setPage(1);
      },
      options: [
        { label: "All Levels", value: "all" },
        { label: "Level 1 (L1)", value: "L1" },
        { label: "Level 2 (L2)", value: "L2" },
        { label: "Level 3 (L3)", value: "L3" },
      ],
    },
    {
      key: "status",
      value: statusFilter,
      onChange: (val) => {
        setStatusFilter(val);
        setPage(1);
      },
      options: [
        { label: "All Status", value: "all" },
        { label: "Active", value: "true" },
        { label: "Inactive", value: "false" },
      ],
    },
  ];

  const paginationData = {
    page,
    limit,
    total: totalCount,
  };

  const columns: Column<TeamDetailResponseDTO>[] = [
    {
      header: "Team ID",
      accessorKey: "id",
      className: "font-mono font-medium text-foreground",
    },
    {
      header: "Team Name",
      accessorKey: "name",
      className: "font-medium text-foreground",
    },
    {
      header: "Level",
      cell: (team) => (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-primary/10 text-primary font-mono">
          <Layers className="w-3.5 h-3.5" />
          {team.level}
        </span>
      ),
    },
    {
      header: "Members",
      cell: (team) => {
        const activeMembersCount =
          team.members?.filter((m) => m.is_active).length ?? 0;

        return (
          <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
            <Users className="w-3.5 h-3.5 text-muted-foreground" />
            {activeMembersCount}{" "}
            {activeMembersCount === 1 ? "Member" : "Members"}
          </span>
        );
      },
    },
    {
      header: "Category ID",
      accessorKey: "category_id",
      className: "text-muted-foreground font-mono text-xs",
    },
    {
      header: "Status",
      cell: (team) => (
        <span
          className={`inline-flex items-center gap-2 text-xs font-medium ${team.is_active ? "text-success" : "text-muted-foreground"
            }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${team.is_active ? "bg-success" : "bg-muted-foreground/60"
              }`}
          />
          {team.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      header: "Created Date",
      cell: (team) => (
        <span className="text-muted-foreground text-xs font-mono">
          {formatDate(team.created_at)}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-background p-6 lg:p-8 space-y-6 text-foreground transition-colors">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-border">
        <h1 className="text-2xl font-bold tracking-tight">
          Teams Management
        </h1>

        <Button
          onClick={() => navigate("/dashboard/teams/new")}
          className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs h-9 px-4 rounded-lg shadow-sm w-fit"
        >
          <UserPlus className="w-4 h-4" />
          Add New Team
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard
          icon={Users}
          title="Total Teams"
          value={summaryLoading ? "..." : teamSummary?.total_team ?? 0}
        />

        <DashboardCard
          icon={ShieldCheck}
          title="Level 1 (L1)"
          value={summaryLoading ? "..." : teamSummary?.total_level_1 ?? 0}
        />

        <DashboardCard
          icon={Layers}
          title="Level 2 (L2)"
          value={summaryLoading ? "..." : teamSummary?.total_level_2 ?? 0}
        />

        <DashboardCard
          icon={Layers}
          title="Level 3 (L3)"
          value={summaryLoading ? "..." : teamSummary?.total_level_3 ?? 0}
        />
      </div>

      {summaryError && (
        <p className="text-sm text-destructive">
          Failed to load team summary.
        </p>
      )}

      {/* Search & Filter Bar */}
      <Searchbar
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(1);
        }}
        searchPlaceholder="Search teams by name, ID, or description..."
        filters={filters}
      />

      {/* Data Table */}
      {isError ? (
        <div className="rounded-2xl border border-border bg-card py-12 text-center text-sm text-destructive">
          Failed to load teams.
        </div>
      ) : (
        <DataTable<TeamDetailResponseDTO>
          columns={columns}
          data={teams}
          pagination={paginationData}
          onPageChange={(newPage) => setPage(newPage)}
          onRowClick={(team) => navigate(`/dashboard/teams/${team.id}`)}
          getRowId={(team) => team.id}
          isLoading={isLoading}
          emptyMessage="No teams found matching your criteria"
        />
      )}
    </div>
  );
}

export default TeamPage;

