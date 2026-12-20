import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { FilterConfig } from "@/components/custom/Searchbar";
import Searchbar from "@/components/custom/Searchbar";
import DashboardCard from "@/components/custom/DashboardCard";
import DataTable from "@/components/custom/DataTable";
import { Tag, CheckCircle2, AlertCircle, PlusCircle } from "lucide-react";
import type { Column } from "@/types/table.type";
import type {
  CategoryResponseDTO,
  CategoryQueryDTO,
} from "@/types/category.type";
import {
  useCategoriesQuery,
  useCategorySummary,
} from "@/api/category.api";
import { formatDate } from "@/lib/date.formater";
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

  const {
    data: response,
    isLoading,
    isError,
  } = useCategoriesQuery(queryParams);

  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
  } = useCategorySummary();

  const categories = response?.items ?? [];
  const totalCount = response?.total ?? 0;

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

  // Client-side filtering for status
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

  const columns: Column<CategoryResponseDTO>[] = [
    {
      header: "Category ID",
      accessorKey: "id",
      className: "font-mono font-medium text-foreground",
    },
    {
      header: "Category Name",
      accessorKey: "name",
      className: "font-medium text-foreground",
    },
    {
      header: "Description",
      accessorKey: "description",
      className: "text-muted-foreground max-w-xs truncate",
    },
    {
      header: "Status",
      cell: (category) => (
        <span
          className={`inline-flex items-center gap-2 text-xs font-medium ${category.is_active
              ? "text-success"
              : "text-muted-foreground"
            }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${category.is_active
                ? "bg-success"
                : "bg-muted-foreground/60"
              }`}
          />
          {category.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      header: "Created Date",
      cell: (category) => (
        <span className="text-muted-foreground text-xs font-mono">
          {formatDate(category.created_at)}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-background p-6 lg:p-8 space-y-6 text-foreground transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-border">
        <h1 className="text-2xl font-bold tracking-tight">
          Categories Management
        </h1>

        <Button
          onClick={() => navigate("/dashboard/categories/new")}
          className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs h-9 px-4 rounded-lg shadow-sm w-fit"
        >
          <PlusCircle className="w-4 h-4" />
          Add New Category
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <DashboardCard
          icon={Tag}
          title="Total Categories"
          value={
            summaryLoading ? "..." : summary?.total_category ?? 0
          }
        />

        <DashboardCard
          icon={CheckCircle2}
          title="Active Categories"
          value={
            summaryLoading ? "..." : summary?.active_category ?? 0
          }
        />

        <DashboardCard
          icon={AlertCircle}
          title="Inactive Categories"
          value={
            summaryLoading ? "..." : summary?.inactive_category ?? 0
          }
        />
      </div>

      {summaryError && (
        <p className="text-sm text-destructive">
          Failed to load category summary.
        </p>
      )}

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
      {isError ? (
        <div className="rounded-2xl border border-border bg-card py-12 text-center text-sm text-destructive">
          Failed to load categories.
        </div>
      ) : (
        <DataTable<CategoryResponseDTO>
          columns={columns}
          data={filteredCategories}
          pagination={paginationData}
          onPageChange={(newPage) => setPage(newPage)}
          onRowClick={(category) =>
            navigate(`/dashboard/categories/${category.id}`)
          }
          getRowId={(category) => category.id}
          isLoading={isLoading}
          emptyMessage="No categories found matching your criteria"
        />
      )}
    </div>
  );
}

export default CategoryPage;
