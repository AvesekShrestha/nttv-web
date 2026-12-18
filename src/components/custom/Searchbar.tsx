import React from "react";
import { ChevronDown, Search } from "lucide-react";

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
    <div className="bg-card text-card-foreground backdrop-blur-xl px-5 py-4 rounded-2xl border border-border shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 transition-all">
      {/* Search Input Container */}
      {onSearchChange !== undefined && (
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchQuery ?? ""}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-background border border-input rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-ring focus:bg-card transition-all shadow-2xs"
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
              className="w-full sm:w-auto px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-ring transition-all shadow-2xs appearance-none pr-9"
            >
              {filter.options.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                  className="bg-popover text-popover-foreground py-1"
                >
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-4 h-4 text-muted-foreground" />
          </div>
        ))}

        {children}
      </div>
    </div>
  );
};

export default Searchbar;
