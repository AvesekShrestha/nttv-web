import { useState } from "react";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import { RowActions } from "@/components/custom/admin/RowActions";
import { useUpdateUserMutation } from "@/api/user.api";
import { useAuthStore } from "@/store/auth.store";
import { useNavigate } from "react-router-dom";
import type { FilterConfig } from "@/components/custom/Searchbar";
import Searchbar from "@/components/custom/Searchbar";
import DashboardCard from "@/components/custom/DashboardCard";
import DataTable from "@/components/custom/DataTable";
import { Button } from "@/components/ui/button";
import { Users, ShieldCheck, Headphones, CheckCircle2, Layers, UserPlus } from "lucide-react";
import type { Column } from "@/types/table.type";
import type { UserResponseDTO, UserQueryDTO } from "@/types/user.type";
import { useUsersQuery } from "@/api/user.api";

export function UserPage() {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [page, setPage] = useState(1);
  const limit = 10;

  const queryParams: UserQueryDTO = {
    page,
    limit,
    role: roleFilter !== "all" ? roleFilter : undefined,
    level: levelFilter !== "all" ? levelFilter : undefined,
    is_active: statusFilter === "all" ? undefined : statusFilter === "true",
    search: searchQuery || undefined,
  };

  const { data: response, isLoading } = useUsersQuery(queryParams);

  const users = response?.items || [];
  const totalCount = response?.total || 0;

  const activeCount = users.filter((u) => u.is_active).length;
  const agentCount = users.filter((u) => u.role === "AGENT").length;
  const adminCount = users.filter((u) => u.role === "ADMIN").length;

  const filters: FilterConfig[] = [
    {
      key: "role",
      value: roleFilter,
      onChange: (val) => {
        setRoleFilter(val);
        setPage(1);
      },
      options: [
        { label: "All Roles", value: "all" },
        { label: "Admin", value: "ADMIN" },
        { label: "Agent", value: "AGENT" },
        { label: "Staff", value: "STAFF" },
        { label: "Customer", value: "CUSTOMER" },
      ],
    },
    {
      key: "level",
      value: levelFilter,
      onChange: (val) => {
        setLevelFilter(val);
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

  const statusMutation = useUpdateUserMutation();
  const currentUserId = useAuthStore((s) => s.user?.id);

  const columns: Column<UserResponseDTO>[] = [
    {
      header: "User ID",
      accessorKey: "id",
      className: "font-mono font-medium text-slate-900",
    },
    {
      header: "Username",
      accessorKey: "username",
      className: "font-medium text-slate-800",
    },
    {
      header: "Email",
      accessorKey: "email",
      className: "text-slate-600 font-mono text-xs",
    },
    {
      header: "Role",
      cell: (user) => (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-ntc-50 text-ntc-600 font-mono">
          <ShieldCheck className="w-3.5 h-3.5" />
          {user.role}
        </span>
      ),
    },
    {
      header: "Level",
      cell: (user) => (
        <span className="text-xs font-mono text-slate-600">
          {user.level ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100">
              <Layers className="w-3 h-3 text-slate-400" />
              {user.level}
            </span>
          ) : (
            "N/A"
          )}
        </span>
      ),
    },
    {
      header: "Status",
      cell: (user) => {
        const pending = !user.is_active && user.is_verified === false;
        return (
          <span
            className={`inline-flex items-center gap-2 text-xs font-medium ${
              user.is_active ? "text-emerald-600" : pending ? "text-amber-600" : "text-slate-500"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${user.is_active ? "bg-emerald-500" : pending ? "bg-amber-500" : "bg-slate-400"}`}
            />
            {user.is_active ? "Active" : pending ? "Pending verification" : "Inactive"}
          </span>
        );
      },
    },
    {
      header: "Created Date",
      cell: (user) => (
        <span className="text-slate-500 text-xs font-mono">
          {user.created_at ? new Date(user.created_at).toLocaleDateString() : "N/A"}
        </span>
      ),
    },
    {
      header: "Actions",
      className: "text-right",
      cell: (user) => (
        <RowActions
          active={user.is_active}
          onManage={() => navigate(`/dashboard/users/${user.id}`)}
          onToggle={() => {
            if (user.is_active && !window.confirm(`Deactivate ${user.username}? They will be signed out and unable to log in.`)) return;
            statusMutation.mutate({ id: user.id, payload: { is_active: !user.is_active } });
          }}
          toggling={statusMutation.isPending && statusMutation.variables?.id === user.id}
          hideToggle={user.id === currentUserId}
        />
      ),
    },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-6 text-slate-900 transition-colors">

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b-2 border-ntc-700">
        <h1 className="text-xl font-bold text-ntc-800">Users Management</h1>
        <Button
          onClick={() => navigate("/dashboard/users/new")}
          className="gap-2 bg-ntc-700 hover:bg-ntc-800 text-white font-semibold text-xs h-9 px-4 rounded-lg shadow-sm cursor-pointer w-fit"
        >
          <UserPlus className="w-4 h-4" />
          Add New Staff
        </Button>
      </div>

      {/* Metric Cards at the Top */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard icon={Users} title="Total Users" value={totalCount} />
        <DashboardCard icon={CheckCircle2} title="Active Users" value={activeCount} />
        <DashboardCard icon={Headphones} title="Agents" value={agentCount} />
        <DashboardCard icon={ShieldCheck} title="Admins" value={adminCount} />
      </div>

      {/* Search & Filter Bar */}
      <Searchbar
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(1);
        }}
        searchPlaceholder="Search users by username, email, or ID..."
        filters={filters}
      />

      {/* Data Table */}
      <ErrorAlert error={statusMutation.error} fallback="Failed to change the status." />

      <DataTable<UserResponseDTO>
        columns={columns}
        data={users}
        pagination={paginationData}
        onPageChange={(newPage) => setPage(newPage)}
        getRowId={(user) => user.id}
        isLoading={isLoading}
        emptyMessage="No users found matching your criteria"
      />
    </div>
  );
}

export default UserPage;
