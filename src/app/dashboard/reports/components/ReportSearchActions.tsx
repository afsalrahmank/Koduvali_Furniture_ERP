import React from "react";
import Image from "next/image";
import { Search, Funnel, SquareArrowOutUpRight, Plus } from "lucide-react";
import Link from "next/link";

interface ReportSearchActionsProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  inputWrapperClassName?: string;
  onFilterClick?: () => void;
  onExportClick?: () => void;
  isFilterActive?: boolean;
  showActionButton?: boolean;
  actionButtonHref?: string;
  onActionClick?: () => void;
  actionButtonLabel?: string;
  actionButtonIcon?: React.ReactNode;
}

export function ReportSearchActions({
  searchQuery,
  onSearchChange,
  placeholder = "Search by code, name or phone",
  className,
  inputWrapperClassName,
  onFilterClick,
  onExportClick,
  isFilterActive = false,
  showActionButton = false,
  actionButtonHref,
  onActionClick,
  actionButtonLabel = "Add New",
  actionButtonIcon,
}: ReportSearchActionsProps) {
  const containerClass = [
    "flex flex-col gap-4 md:flex-row md:items-center flex-wrap md:justify-between",
    className || "",
  ]
    .join(" ")
    .trim();

  const inputWrapperClass = [
    "relative flex-1",
    inputWrapperClassName || "",
  ]
    .join(" ")
    .trim();

  const [isFocused, setIsFocused] = React.useState(false);

  return (
    <div className={containerClass}>
      <div className={inputWrapperClass + " pointer-events-auto"}>
        <div
          className={`absolute inset-0 rounded-[12px] bg-[rgba(148,163,184,0.1)] transition-all duration-200 pointer-events-none ${isFocused ? "ring-1 ring-gray-700" : ""
            }`}
        />
        <Search
          className="absolute left-5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none"
          size={16}
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className="relative h-[37px] w-full rounded-[12px] border-none bg-transparent pl-12 pr-10 text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none [&::-webkit-search-cancel-button]:appearance-none pointer-events-auto"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:opacity-70 transition-opacity pointer-events-auto"
          >
            <Image
              src="/close-square.svg"
              alt="Clear search"
              width={16}
              height={16}
              className="text-[#64748B]"
            />
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-3 pointer-events-auto">
        <button
          type="button"
          onClick={onFilterClick}
          className={`inline-flex h-[36px] w-[125px] items-center justify-center gap-2 rounded-full border px-6 text-sm font-semibold transition-colors pointer-events-auto ${isFilterActive
            ? "border-[#4F46E5] bg-[rgba(79,70,229,0.1)] text-[#4F46E5]"
            : "border-[#1E293B] border-opacity-60 bg-[rgba(30,41,59,0.05)] text-[#1E293B]"
            }`}
        >
          <Funnel size={16} />
          Filters
        </button>
        <button
          type="button"
          onClick={onExportClick}
          className="inline-flex h-[36px] w-[146px] items-center justify-center gap-2 rounded-xl border border-[#4F46E5] border-opacity-60 bg-[rgba(79,70,229,0.05)] px-6 text-sm font-semibold text-[#4F46E5] pointer-events-auto"
        >
          <SquareArrowOutUpRight size={16} />
          Export
        </button>
        {showActionButton && onActionClick && (
          <button
            type="button"
            onClick={onActionClick}
            className="inline-flex items-center justify-center gap-[6px] rounded-[41px] bg-[#4F46E5] text-[13px] font-semibold text-white hover:bg-[#4F46E5]/90 whitespace-nowrap overflow-hidden pointer-events-auto"
            style={{ width: "163px", height: "36px", padding: "8px 16px" }}
          >
            {actionButtonIcon || <Plus size={16} className="flex-shrink-0" />}
            <span className="flex-shrink-0">{actionButtonLabel}</span>
          </button>
        )}
        {showActionButton && actionButtonHref && !onActionClick && (
          <Link
            href={actionButtonHref}
            className="inline-flex items-center justify-center gap-[6px] rounded-[41px] bg-[#4F46E5] text-[13px] font-semibold text-white hover:bg-[#4F46E5]/90 whitespace-nowrap overflow-hidden pointer-events-auto"
            style={{ width: "163px", height: "36px", padding: "8px 16px" }}
          >
            {actionButtonIcon || <Plus size={16} className="flex-shrink-0" />}
            <span className="flex-shrink-0">{actionButtonLabel}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
