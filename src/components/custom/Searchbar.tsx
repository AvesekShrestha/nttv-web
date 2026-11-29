import React from "react";
import { Search } from "lucide-react";

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterConfig {
  key: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  placeholder?: string;
}

interface SearchbarProps {
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterConfig[];
  children?: React.ReactNode;
}

const Searchbar = ({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Search tickets...",
  filters = [],
  children,
}: SearchbarProps) => {
  return (
    <div className="bg-white px-4 py-3 rounded border border-line flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
      {/* Search Input Container */}
      {onSearchChange !== undefined && (
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchQuery ?? ""}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-9 pl-9 pr-3 bg-white border border-slate-300 rounded text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-ntc-600 focus:ring-2 focus:ring-ntc-100"
          />
        </div>
      )}

      {/* Filters and Custom Actions Container */}
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto justify-start lg:justify-end">
        {filters.map((filter) => (
          <div key={filter.key} className="relative">
            <select
              value={filter.value}
              onChange={(e) => filter.onChange(e.target.value)}
              className="w-full sm:w-auto h-9 pl-3 pr-8 bg-white border border-slate-300 rounded text-sm text-slate-700 focus:outline-none focus:border-ntc-600 focus:ring-2 focus:ring-ntc-100 cursor-pointer appearance-none"
            >
              {filter.options.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                  className="bg-white text-slate-800 py-1"
                >
                  {option.label}
                </option>
              ))}
            </select>
            {/* Custom select chevron indicator */}
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 text-[9px]">
              ▼
            </div>
          </div>
        ))}

        {children}
      </div>
    </div>
  );
};

export default Searchbar;
