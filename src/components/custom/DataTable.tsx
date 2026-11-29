import React from "react";
import { ChevronLeft, ChevronRight, Loader2, Inbox } from "lucide-react";
import type { Column, PaginationMetaData } from "@/types/table.type";

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  pagination: PaginationMetaData;
  onPageChange: (newPage: number) => void;
  onRowClick?: (item: T) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  getRowId?: (item: T, index: number) => string | number;
}

export function DataTable<T>({
  columns,
  data,
  pagination,
  onPageChange,
  onRowClick,
  isLoading = false,
  emptyMessage = "No data available",
  getRowId = (_, index) => index,
}: DataTableProps<T>) {
  const { page, limit, total } = pagination;
  const totalPages = Math.ceil(total / limit) || 1;

  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <div className="w-full space-y-4">
      <div className="relative overflow-x-auto rounded border border-line bg-white">
        <table className="w-full text-left border-collapse text-sm text-slate-700">
          <thead className="bg-ntc-50 border-b-2 border-ntc-200 text-ntc-800 font-bold uppercase text-[11px] tracking-wider">
            <tr>
              {columns.map((col, idx) => (
                <th key={idx} className={`px-4 py-2.5 whitespace-nowrap ${col.className || ""}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 [&>tr:nth-child(even)]:bg-slate-50/70">
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-slate-400">
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-ntc-600" />
                    <span>Loading data...</span>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Inbox className="w-8 h-8 text-slate-300" />
                    <span>{emptyMessage}</span>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((item, rowIndex) => (
                <tr
                  key={getRowId(item, rowIndex)}
                  onClick={() => onRowClick?.(item)}
                  className={`transition-colors ${onRowClick ? "cursor-pointer hover:bg-ntc-50" : ""
                    }`}
                >
                  {columns.map((col, colIndex) => (
                    <td
                      key={colIndex}
                      className={`px-4 py-2.5 whitespace-nowrap text-slate-900 ${col.className || ""
                        }`}
                    >
                      {col.cell
                        ? col.cell(item)
                        : col.accessorKey
                          ? (item[col.accessorKey] as React.ReactNode)
                          : null}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2 py-1 text-sm text-slate-500">
        <div>
          Showing <span className="font-semibold text-slate-900">{startItem}</span> to{" "}
          <span className="font-semibold text-slate-900">{endItem}</span> of{" "}
          <span className="font-semibold text-slate-900">{total}</span> entries
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1 || isLoading}
            className="flex items-center gap-1 h-8 px-3 rounded border border-slate-300 bg-white text-slate-700 text-sm hover:bg-ntc-50 hover:border-ntc-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="px-3 py-1.5 font-medium text-slate-900">
            Page {page} of {totalPages}
          </div>

          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages || isLoading}
            className="flex items-center gap-1 h-8 px-3 rounded border border-slate-300 bg-white text-slate-700 text-sm hover:bg-ntc-50 hover:border-ntc-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default DataTable;
