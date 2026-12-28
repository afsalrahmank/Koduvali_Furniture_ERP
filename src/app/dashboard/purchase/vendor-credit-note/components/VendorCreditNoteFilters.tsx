"use client";

import React from "react";
import { FilterSelect } from "@/app/dashboard/reports/components";
import { CustomDateInput } from "@/components/CustomDateInput";

export interface VendorCreditNoteFilters {
    status?: string;
    startDate?: string;
    endDate?: string;
}

interface VendorCreditNoteFiltersProps {
    filters: VendorCreditNoteFilters;
    onFilterChange: (key: keyof VendorCreditNoteFilters, value: string) => void;
    onApply: () => void;
    onClear: () => void;
}

export function VendorCreditNoteFilters({
    filters,
    onFilterChange,
    onApply,
    onClear,
}: VendorCreditNoteFiltersProps) {
    return (
        <div className="flex flex-wrap items-end gap-4">
            <FilterSelect
                label="Status"
                value={filters.status || ""}
                options={[
                    { label: "All Status", value: "" },
                    { label: "Draft", value: "draft" },
                    { label: "Open", value: "open" },
                    { label: "Applied", value: "applied" },
                ]}
                onChange={(value) => onFilterChange("status", value)}
                className="flex-1 min-w-[180px] max-w-[220px]"
            />

            <div className="flex flex-col gap-2 flex-1 min-w-[200px] max-w-[220px]">
                <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                    Start Date
                </label>
                <CustomDateInput
                    value={filters.startDate || ""}
                    onChange={(e) => onFilterChange("startDate", e.target.value)}
                    className="w-full h-10 rounded-xl border border-gray-300 bg-white px-6 text-[16px] text-[#0F172A] transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-1 focus:ring-gray-700 placeholder:text-[#94A3B8]"
                />
            </div>

            <div className="flex flex-col gap-2 flex-1 min-w-[200px] max-w-[220px]">
                <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                    End Date
                </label>
                <CustomDateInput
                    value={filters.endDate || ""}
                    onChange={(e) => onFilterChange("endDate", e.target.value)}
                    className="w-full h-10 rounded-xl border border-gray-300 bg-white px-6 text-[16px] text-[#0F172A] transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-1 focus:ring-gray-700 placeholder:text-[#94A3B8]"
                />
            </div>

            <div className="flex gap-2 flex-shrink-0">
                <button
                    type="button"
                    onClick={onApply}
                    className="inline-flex h-10 items-center justify-center rounded-xl bg-[#4F46E5] px-8 text-sm font-semibold text-white whitespace-nowrap transition-all hover:bg-[#4338CA]"
                >
                    Apply
                </button>
                <button
                    type="button"
                    onClick={onClear}
                    className="inline-flex h-10 items-center justify-center rounded-full border border-gray-300 bg-white px-8 text-sm font-semibold text-gray-700 whitespace-nowrap transition-all hover:bg-gray-50"
                >
                    Clear
                </button>
            </div>
        </div>
    );
}
