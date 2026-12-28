'use client';

import React from 'react';
import { Search, Plus } from 'lucide-react';
import Link from 'next/link';

interface CustomersSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  placeholder?: string;
}

export function CustomersSearchBar({
  searchQuery,
  onSearchChange,
  placeholder = 'Search',
}: CustomersSearchBarProps) {
  return (
    <div className="flex flex-row items-center justify-between gap-6">
      <div className="relative flex-1">
        <div className="absolute inset-0 rounded-[12px] bg-[rgba(148,163,184,0.1)]" />
        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-[#64748B]" size={16} />
        <input
          type="search"
          placeholder={placeholder}
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          className="relative h-[37px] w-full rounded-[12px] border-none bg-transparent pl-12 pr-4 text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
        />
      </div>
      <Link
        href="/dashboard/customer/create"
        className="inline-flex items-center justify-center gap-[6px] rounded-[41px] bg-[#4F46E5] text-[13px] font-semibold text-white hover:bg-[#4F46E5]/90 whitespace-nowrap overflow-hidden"
        style={{ width: '163px', height: '36px', padding: '8px 16px' }}
      >
        <Plus size={16} className="flex-shrink-0" />
        <span className="flex-shrink-0">Add New Customer</span>
      </Link>
    </div>
  );
}

