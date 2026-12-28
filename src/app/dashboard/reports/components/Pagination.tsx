"use client";

import React, { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    rowsPerPage: number;
    onPageChange: (page: number) => void;
    onRowsPerPageChange: (rows: number) => void;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
}

export function Pagination({
    currentPage,
    totalPages,
    rowsPerPage,
    onPageChange,
    onRowsPerPageChange,
    hasNextPage,
    hasPreviousPage,
}: PaginationProps) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    // Use API-provided flags if available, otherwise calculate from page numbers
    const isFirstPage = hasPreviousPage !== undefined ? !hasPreviousPage : currentPage === 1;
    const isLastPage = hasNextPage !== undefined ? !hasNextPage : currentPage === totalPages;

    const rowsPerPageOptions = [10, 20, 30, 50, 100];
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsDropdownOpen(false);
            }
        };

        if (isDropdownOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isDropdownOpen]);

    return (
        <>
            <div className="flex w-full items-center justify-end gap-2 pointer-events-auto">
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={isFirstPage}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors pointer-events-auto ${isFirstPage
                        ? "text-[#9CA3AF] cursor-not-allowed"
                        : "text-[#1E293B] hover:text-[#4F46E5] cursor-pointer"
                        }`}
                    aria-label="Previous page"
                >
                    <ChevronLeft size={14} />
                </button>
                <span className="text-[12px] font-semibold text-[#1E293B]">
                    {currentPage} of {totalPages}
                </span>
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={isLastPage}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors pointer-events-auto ${isLastPage
                        ? "text-[#9CA3AF] cursor-not-allowed"
                        : "text-[#1E293B] hover:text-[#4F46E5] cursor-pointer"
                        }`}
                    aria-label="Next page"
                >
                    <ChevronRight size={14} />
                </button>
            </div>

            <div className="flex absolute bottom-[-48px] right-12 items-center justify-end gap-3 pointer-events-auto">
                <div className="relative pointer-events-auto" ref={dropdownRef}>
                    <button
                        type="button"
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        className="flex h-9 items-center gap-2 px-4 text-sm font-medium text-[#1E293B] transition-colors hover:text-[#4F46E5] pointer-events-auto"
                    >
                        <span>Rows per page: {rowsPerPage}</span>
                        <ChevronDown
                            size={16}
                            className={`text-[#64748B] transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""
                                }`}
                        />
                    </button>
                    {isDropdownOpen && (
                        <div className="absolute bottom-[calc(100%+8px)] right-0 z-50 w-full min-w-[120px] py-2 rounded-lg bg-white shadow-[0_4px_20px_rgba(0,0,0,0.1)] border border-[#D1D5DB] max-h-[240px] overflow-y-auto">
                            {rowsPerPageOptions.map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => {
                                        onRowsPerPageChange(option);
                                        setIsDropdownOpen(false);
                                    }}
                                    className={`flex w-full items-center px-4 py-2 text-sm transition-colors hover:bg-gray-50 ${option === rowsPerPage
                                        ? "bg-gray-50 text-[#4F46E5] font-semibold"
                                        : "text-[#1E293B]"
                                        }`}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={isFirstPage}
                    className={`flex h-9 items-center gap-1.5 px-4 rounded-lg border text-sm font-medium transition-colors pointer-events-auto ${isFirstPage
                        ? "border-[#D1D5DB] bg-[#F9FAFB] text-[#9CA3AF] cursor-not-allowed"
                        : "border-[#D1D5DB] bg-white text-[#1E293B] hover:border-[#4F46E5] hover:text-[#4F46E5]"
                        }`}
                    aria-label="Previous page"
                >
                    <ChevronLeft size={16} />
                    <span>Prev</span>
                </button>
                <span className="text-sm font-medium text-[#64748B]">
                    {currentPage} of {totalPages}
                </span>
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={isLastPage}
                    className={`flex h-9 items-center gap-1.5 px-4 rounded-lg border text-sm font-medium transition-colors pointer-events-auto ${isLastPage
                        ? "border-[#D1D5DB] bg-[#F9FAFB] text-[#9CA3AF] cursor-not-allowed"
                        : "border-[#4F46E5] bg-[#4F46E5] text-white hover:bg-[#4338CA] hover:border-[#4338CA]"
                        }`}
                    aria-label="Next page"
                >
                    <span>Next</span>
                    <ChevronRight size={16} />
                </button>
            </div>
        </>
    );
}
