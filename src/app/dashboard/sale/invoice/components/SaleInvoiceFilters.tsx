"use client";

import React, { useState, useEffect, useRef } from "react";
import { FilterSelect } from "@/app/dashboard/reports/components";
import {
  fetchCustomers,
  type CustomerApiItem,
} from "../../new/services/customerApi";
import { useSettingsContext } from "@/app/dashboard/settings/context/SettingsContext";

export interface SaleInvoiceFilters {
  status?: string;
  paymentStatus?: string;
  customerId?: string;
  paymentMethod?: string;
  startDate?: string;
  endDate?: string;
}

interface SaleInvoiceFiltersProps {
  filters: SaleInvoiceFilters;
  onFilterChange: (key: keyof SaleInvoiceFilters, value: string) => void;
  onApply: () => void;
  onClear: () => void;
  customers?: Array<{ id: string; customerName: string; customerCode: string }>;
}

export function SaleInvoiceFilters({
  filters,
  onFilterChange,
  onApply,
  customers = [],
}: SaleInvoiceFiltersProps) {
  const { paymentMethodSettings } = useSettingsContext();

  // Customer search states
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [customerSuggestions, setCustomerSuggestions] = useState<
    CustomerApiItem[]
  >([]);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(false);
  const [isCustomerInputFocused, setIsCustomerInputFocused] = useState(false);
  const customerSearchRef = useRef<HTMLDivElement>(null);

  // Get selected customer name for display
  const selectedCustomer = customers.find((c) => c.id === filters.customerId);
  const displayValue = selectedCustomer
    ? `${selectedCustomer.customerName} (${selectedCustomer.customerCode})`
    : "All Customers";

  // Determine what to show in the input field
  const getInputValue = () => {
    if (isCustomerInputFocused) {
      // When focused, show only the search query
      return customerSearchQuery;
    }
    // When not focused:
    // - If customer is selected, show customer name
    // - If no customer selected, show "All Customers" (ignore search query)
    return selectedCustomer ? displayValue : "All Customers";
  };

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        customerSearchRef.current &&
        !customerSearchRef.current.contains(event.target as Node)
      ) {
        setShowCustomerSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced customer search
  useEffect(() => {
    if (!customerSearchQuery.trim()) {
      setCustomerSuggestions([]);
      setShowCustomerSuggestions(false);
      return;
    }

    setIsLoadingCustomers(true);
    const timeout = setTimeout(async () => {
      try {
        const results = await fetchCustomers(customerSearchQuery);
        setCustomerSuggestions(results);
        setShowCustomerSuggestions(true);
      } catch (error) {
        console.error("Error fetching customers:", error);
        setCustomerSuggestions([]);
        setShowCustomerSuggestions(true);
      } finally {
        setIsLoadingCustomers(false);
      }
    }, 500); // Debounce delay

    return () => clearTimeout(timeout);
  }, [customerSearchQuery]);

  const handleCustomerSelect = (customer: CustomerApiItem) => {
    onFilterChange("customerId", customer.id);
    setCustomerSearchQuery("");
    setShowCustomerSuggestions(false);
  };

  const handleCustomerInputChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = e.target.value;
    setCustomerSearchQuery(value);
    // Clear selection if input is cleared
    if (!value.trim()) {
      onFilterChange("customerId", "");
    }
  };

  return (
    <div className="flex flex-wrap items-end gap-4">
      <FilterSelect
        label="Status"
        value={filters.status || ""}
        options={[
          { label: "All Status", value: "" },
          { label: "Draft", value: "draft" },
          { label: "Pending", value: "pending" },
          { label: "Confirmed", value: "confirmed" },
          { label: "Cancelled", value: "cancelled" },
        ]}
        onChange={(value) => onFilterChange("status", value)}
        className="flex-1 min-w-[180px] max-w-[220px]"
      />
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
        className="flex-1 min-w-[180px] max-w-[220px]"
      />
      <FilterSelect
        label="Payment Method"
        value={filters.paymentMethod || ""}
        options={[
          { label: "All Methods", value: "" },
          { label: "UPI", value: "upi" },
          { label: "Cash", value: "cash" },
          { label: "Card", value: "card" },
          { label: "Cheque", value: "cheque" },
          { label: "BNPL", value: "bnpl" },
          // Add custom methods from settings if any
          ...(paymentMethodSettings?.paymentMethodCustomMethods?.map((method) => ({
            label: method,
            value: method.toLowerCase(),
          })) || []),
        ]}
        onChange={(value) => onFilterChange("paymentMethod", value)}
        className="flex-1 min-w-[180px] max-w-[220px]"
      />

      {/* Customer Searchable Select */}
      <div
        className="flex flex-col gap-2 flex-1 min-w-[180px] max-w-[220px]"
        ref={customerSearchRef}
      >
        <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
          Customer
        </label>
        <div className="relative">
          <input
            type="text"
            value={getInputValue()}
            onChange={handleCustomerInputChange}
            onFocus={() => {
              setIsCustomerInputFocused(true);
              if (!customerSearchQuery) {
                setCustomerSearchQuery("");
              }
              if (
                customerSearchQuery.trim() &&
                customerSuggestions.length > 0
              ) {
                setShowCustomerSuggestions(true);
              }
            }}
            onBlur={() => {
              setTimeout(() => {
                setIsCustomerInputFocused(false);
                if (!selectedCustomer) {
                  setCustomerSearchQuery("");
                }
              }, 200);
            }}
            placeholder="Enter Customer"
            className="w-full h-10 rounded-xl border border-gray-300 bg-white px-6 text-[16px] text-[#0F172A] transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-1 focus:ring-gray-700 placeholder:text-[#94A3B8]"
          />

          {/* Customer Suggestions Dropdown */}
          {customerSearchQuery.trim() &&
            (showCustomerSuggestions || isLoadingCustomers) && (
              <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-xl shadow-lg border border-gray-200 max-h-[300px] overflow-y-auto z-50">
                {isLoadingCustomers ? (
                  <div className="px-6 py-3 text-[#94A3B8] text-sm">
                    Searching...
                  </div>
                ) : customerSuggestions.length > 0 ? (
                  <>
                    <div
                      className="px-6 py-3 hover:bg-gray-50 cursor-pointer transition-colors border-b border-gray-100"
                      onClick={() => {
                        onFilterChange("customerId", "");
                        setCustomerSearchQuery("");
                        setShowCustomerSuggestions(false);
                      }}
                    >
                      <div className="text-[#1E293B] font-semibold text-sm">
                        All Customers
                      </div>
                    </div>
                    {customerSuggestions.map((customer) => (
                      <div
                        key={customer.id}
                        className="px-6 py-3 hover:bg-gray-50 cursor-pointer transition-colors border-b border-gray-100 last:border-b-0"
                        onClick={() => handleCustomerSelect(customer)}
                      >
                        <div className="flex flex-col gap-1">
                          <span className="text-[#1E293B] font-semibold text-sm">
                            {customer.customerName}
                          </span>
                          <div className="flex gap-2 text-xs text-[#64748B]">
                            <span>Code: {customer.customerCode}</span>
                            {customer.phoneNumber && (
                              <>
                                <span>•</span>
                                <span>{customer.phoneNumber}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    <div
                      className="px-6 py-3 hover:bg-gray-50 cursor-pointer transition-colors border-b border-gray-100"
                      onClick={() => {
                        onFilterChange("customerId", "");
                        setCustomerSearchQuery("");
                        setShowCustomerSuggestions(false);
                      }}
                    >
                      <div className="text-[#1E293B] font-semibold text-sm">
                        All Customers
                      </div>
                    </div>
                    <div className="px-6 py-3 text-[#94A3B8] text-sm">
                      No customers found
                    </div>
                  </>
                )}
              </div>
            )}
        </div>
      </div>
      <div className="flex-shrink-0">
        <button
          type="button"
          onClick={onApply}
          className="inline-flex h-10 items-center justify-center rounded-xl bg-[#4F46E5] px-8 text-sm font-semibold text-white whitespace-nowrap transition-all hover:bg-[#4338CA]"
        >
          Apply
        </button>
      </div>
    </div>
  );
}
