import React from 'react';
import { FilterSelect } from '@/app/dashboard/reports/components';
import { CustomDateInput } from '@/components/CustomDateInput';

export interface PurchaseInvoiceFilters {
  status?: string;
  paymentStatus?: string;
  vendorId?: string;
  startDate?: string;
  endDate?: string;
}

interface PurchaseInvoiceFiltersProps {
  filters: PurchaseInvoiceFilters;
  onFilterChange?: (key: keyof PurchaseInvoiceFilters, value: string) => void;
  onApply?: () => void;
  onFiltersChange?: (filters: PurchaseInvoiceFilters) => void;
  onClear?: () => void;
  vendors?: Array<{ id: string; vendorName: string; vendorCode: string }>;
}

export function PurchaseInvoiceFilters({
  filters,
  onFilterChange: onFilterChangeProp,
  onApply,
  onFiltersChange,
  onClear,
  vendors = [],
}: PurchaseInvoiceFiltersProps) {
  const onFilterChange = (key: keyof PurchaseInvoiceFilters, value: string) => {
    if (onFilterChangeProp) {
      onFilterChangeProp(key, value);
    } else if (onFiltersChange) {
      onFiltersChange({
        ...filters,
        [key]: value || undefined,
      });
    }
  };
  return (
    <div className="flex flex-wrap items-end gap-4">
      <FilterSelect
        label="Payment Status"
        value={filters.paymentStatus || ""}
        options={[
          { label: "All Payment Status", value: "" },
          { label: "Paid", value: "paid" },
          { label: "Partial", value: "partial" },
          { label: "Unpaid", value: "unpaid" },
        ]}
        onChange={(value) => onFilterChange("paymentStatus", value)}
        className="w-[220px]"
      />

      <div className="flex flex-col gap-2 w-[200px]">
        <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
          Start Date
        </label>
        <CustomDateInput
          value={filters.startDate || ''}
          onChange={(e) => onFilterChange('startDate', e.target.value)}
          className="w-full h-10 rounded-xl border border-gray-300 bg-white px-6 text-[16px] text-[#0F172A] transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-1 focus:ring-gray-700 placeholder:text-[#94A3B8]"
        />
      </div>

      <div className="flex flex-col gap-2 w-[200px]">
        <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
          End Date
        </label>
        <CustomDateInput
          value={filters.endDate || ''}
          onChange={(e) => onFilterChange('endDate', e.target.value)}
          className="w-full h-10 rounded-xl border border-gray-300 bg-white px-6 text-[16px] text-[#0F172A] transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-1 focus:ring-gray-700 placeholder:text-[#94A3B8]"
        />
      </div>

      <FilterSelect
        label="Vendor"
        value={filters.vendorId || ""}
        options={[
          { label: "All Vendors", value: "" },
          ...vendors.map(v => ({
            label: `${v.vendorName} (${v.vendorCode})`,
            value: v.id
          }))
        ]}
        onChange={(value) => onFilterChange("vendorId", value)}
        className="w-[250px]"
      />

      {onApply && (
        <div className="flex-shrink-0">
          <button
            type="button"
            onClick={() => onApply()}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#4F46E5] px-8 text-sm font-semibold text-white whitespace-nowrap transition-all hover:bg-[#4338CA]"
          >
            Apply
          </button>
        </div>
      )}

      {onClear && (
        <div className="flex-shrink-0">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-10 items-center justify-center rounded-full border border-gray-300 bg-white px-8 text-sm font-semibold text-gray-700 whitespace-nowrap transition-all hover:bg-gray-50"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}

