import { useState } from "react";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import { RowActions } from "@/components/custom/admin/RowActions";
import { useUpdateCategoryMutation } from "@/api/category.api";
import { useNavigate } from "react-router-dom";
import type { FilterConfig } from "@/components/custom/Searchbar";
import Searchbar from "@/components/custom/Searchbar";
import DashboardCard from "@/components/custom/DashboardCard";
import DataTable from "@/components/custom/DataTable";
import { Tag, CheckCircle2, AlertCircle, PlusCircle } from "lucide-react";
import type { Column } from "@/types/table.type";
import type { CategoryResponseDTO, CategoryQueryDTO } from "@/types/category.type";
import { useCategoriesQuery } from "@/api/category.api";
import { Button } from "@/components/ui/button";

export function CategoryPage() {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [page, setPage] = useState(1);
  const limit = 5;

  const queryParams: CategoryQueryDTO = {
    page,
    limit,
    search: searchQuery || undefined,
  };

  const { data: response, isLoading } = useCategoriesQuery(queryParams);

  const categories = response?.items || [];
  const totalCount = response?.total || 0;

  // Calculate summary metrics dynamically
  const activeCount = categories.filter((c) => c.is_active).length;
  const inactiveCount = categories.filter((c) => !c.is_active).length;

  const filters: FilterConfig[] = [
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

  // Client-side filtering for status if backend query doesn't handle status filtering directly
  const filteredCategories = categories.filter((cat) => {
    if (statusFilter === "true") return cat.is_active === true;
    if (statusFilter === "false") return cat.is_active === false;
    return true;
  });

  const paginationData = {
    page,
    limit,
    total: totalCount,
  };

  const statusMutation = useUpdateCategoryMutation();

  const columns: Column<CategoryResponseDTO>[] = [
    {
      header: "Category ID",
      accessorKey: "id",
      className: "font-mono font-medium text-slate-900",
    },
    {
      header: "Category Name",
      accessorKey: "name",
      className: "font-medium text-slate-800",
    },
    {
      header: "Description",
      accessorKey: "description",
      className: "text-slate-600 max-w-xs truncate",
    },
    {
      header: "Status",
      cell: (category) => (
        <span
          className={`inline-flex items-center gap-2 text-xs font-medium ${category.is_active
            ? "text-emerald-600"
            : "text-slate-500"
            }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${category.is_active ? "bg-emerald-500" : "bg-slate-400"
              }`}
          />
          {category.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      header: "Created Date",
      cell: (category) => (
        <span className="text-slate-500 text-xs font-mono">
          {category.created_at ? new Date(category.created_at).toLocaleDateString() : "N/A"}
        </span>
      ),
    },
    {
      header: "Actions",
      className: "text-right",
      cell: (category) => (
        <RowActions
          active={category.is_active}
          onManage={() => navigate(`/dashboard/categories/${category.id}`)}
          onToggle={() => {
            if (category.is_active && !window.confirm(`Deactivate category "${category.name}"?`)) return;
            statusMutation.mutate({ id: category.id, payload: { is_active: !category.is_active } });
          }}
          toggling={statusMutation.isPending && statusMutation.variables?.id === category.id}
          hideToggle={false}
        />
      ),
    },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-6 text-slate-900 transition-colors">

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b-2 border-ntc-700">
        <h1 className="text-xl font-bold text-ntc-800">Categories Management</h1>
        <Button
          onClick={() => navigate("/dashboard/categories/new")}
          className="gap-2 bg-ntc-700 hover:bg-ntc-800 text-white font-semibold text-xs h-9 px-4 rounded-lg shadow-sm cursor-pointer w-fit"
        >
          <PlusCircle className="w-4 h-4" />
          Add New Category
        </Button>
      </div>


      {/* Metric Cards at the Top */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <DashboardCard icon={Tag} title="Total Categories" value={totalCount} />
        <DashboardCard icon={CheckCircle2} title="Active Categories" value={activeCount} />
        <DashboardCard icon={AlertCircle} title="Inactive Categories" value={inactiveCount} />
      </div>

      {/* Search & Filter Bar */}
      <Searchbar
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(1);
        }}
        searchPlaceholder="Search categories by name, ID, or description..."
        filters={filters}
      />

      {/* Data Table */}
      <ErrorAlert error={statusMutation.error} fallback="Failed to change the status." />

      <DataTable<CategoryResponseDTO>
        columns={columns}
        data={filteredCategories}
        pagination={paginationData}
        onPageChange={(newPage) => setPage(newPage)}
        getRowId={(category) => category.id}
        isLoading={isLoading}
        emptyMessage="No categories found matching your criteria"
      />
    </div>
  );
}

export default CategoryPage;
