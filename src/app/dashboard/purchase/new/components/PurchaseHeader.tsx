'use client';

import React, { useState, useRef, useEffect } from 'react';
import { fetchVendors, VendorApiItem } from '../../../vendors/services/vendorApi';
import { searchEmployees, Employee } from '../services/employeeApi';
import { CustomDateInput } from '@/components/CustomDateInput';

interface PurchaseHeaderProps {
  type: string;
  date?: string; // top-right display (current date)
  time?: string; // top-right display (current time)
  purchaseDate: string; // ISO yyyy-mm-dd
  purchaseTime: string; // HH:MM (24h) or any string
  onTypeChange: (type: string) => void;
  onPurchaseDateChange: (value: string) => void;
  onPurchaseTimeChange: (value: string) => void;
  vendorId?: string;
  vendorName?: string;
  onVendorChange?: (vendorId: string, vendorName: string, vendorCode: string, contactNumber?: string) => void;
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
  onSalesPersonChange?: (
    salesmanId: string,
    salesmanCode: string,
    salesmanName: string
  ) => void;
  reference?: string;
  onReferenceChange?: (value: string) => void;
  settings?: {
    purchaseInvoiceEnableType?: boolean;
    purchaseInvoiceEnableSalesman?: boolean;
    purchaseInvoiceEnableReference?: boolean;
  } | null;
  disabled?: boolean;
  accounts?: Array<{ id: string; code: string; name: string }>;
  selectedAccountId?: string;
  onAccountSelect?: (accountCode: string) => void;
}

const typeOptions = [
  'GENERAL',
  'LOCAL',
  'TYPE 1',
  'TYPE 2',
  'TYPE 3',
  'TYPE 4',
  'TYPE 5',
];

const PurchaseHeaderBase: React.FC<PurchaseHeaderProps> = ({
  type,
  date: dateProp,
  time: timeProp,
  purchaseDate,
  purchaseTime,
  onTypeChange,
  onPurchaseDateChange,
  onPurchaseTimeChange,
  vendorId = '',
  vendorName = '',
  onVendorChange,

  salesmanCode = "",
  salesmanName = "",
  onSalesPersonChange,
  reference: referenceProp = "",
  onReferenceChange,
  settings,
  disabled = false,
  accounts = [],
  selectedAccountId = '',
  onAccountSelect,
}) => {
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);
  const accountDropdownRef = useRef<HTMLDivElement>(null);
  const [accountSearch, setAccountSearch] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const dateTimeBoxRef = useRef<HTMLDivElement>(null);
  const [isDateTimeOpen, setIsDateTimeOpen] = useState(false);

  // Vendor search states for Vendor Name
  const [vendorSearchQuery, setVendorSearchQuery] = useState(vendorName);
  const [vendorSuggestions, setVendorSuggestions] = useState<VendorApiItem[]>([]);
  const [showVendorSuggestions, setShowVendorSuggestions] = useState(false);
  const [isLoadingVendors, setIsLoadingVendors] = useState(false);
  const vendorSearchRef = useRef<HTMLDivElement>(null);

  // Vendor search states for Vendor ID/Mobile
  const [vendorIdSearchQuery, setVendorIdSearchQuery] = useState('');
  const [vendorIdSuggestions, setVendorIdSuggestions] = useState<VendorApiItem[]>([]);
  const [showVendorIdSuggestions, setShowVendorIdSuggestions] = useState(false);
  const [isLoadingVendorIds, setIsLoadingVendorIds] = useState(false);
  const [selectedVendorContact, setSelectedVendorContact] = useState<string>('');
  const vendorIdSearchRef = useRef<HTMLDivElement>(null);

  // Sales person search states
  const [salesPersonSearchQuery, setSalesPersonSearchQuery] = useState(
    salesmanName || salesmanCode || ""
  );
  const [salesPersonSuggestions, setSalesPersonSuggestions] = useState<
    Employee[]
  >([]);
  const [showSalesPersonSuggestions, setShowSalesPersonSuggestions] =
    useState(false);
  const [isLoadingSalesPerson, setIsLoadingSalesPerson] = useState(false);
  const salesPersonSearchRef = useRef<HTMLDivElement>(null);

  // Reference state
  const [reference, setReference] = useState(referenceProp);

  // Live date and time states for top-right display
  const [currentDate, setCurrentDate] = useState('');
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    // If props are provided, use them (for existing invoices/orders)
    if (dateProp && timeProp) {
      setCurrentDate(dateProp);
      setCurrentTime(timeProp);
      return;
    }

    // Otherwise, show live clock (for new invoices/orders)
    const updateDateTime = () => {
      const now = new Date();
      const formattedDate = now.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
      const formattedTime = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      setCurrentDate(formattedDate);
      setCurrentTime(formattedTime);
    };

    updateDateTime(); // Initial call
    const intervalId = setInterval(updateDateTime, 1000); // Update every second

    return () => clearInterval(intervalId); // Cleanup on unmount
  }, [dateProp, timeProp]);

  // Sync salesPersonSearchQuery with salesmanName prop
  useEffect(() => {
    if (salesmanName) {
      setSalesPersonSearchQuery(salesmanName);
    } else if (salesmanCode && !salesmanName) {
      setSalesPersonSearchQuery(salesmanCode);
    }
  }, [salesmanName, salesmanCode]);

  // Sync reference prop with local state
  useEffect(() => {
    if (referenceProp !== reference) {
      setReference(referenceProp);
    }
  }, [referenceProp, reference]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (dateTimeBoxRef.current && !dateTimeBoxRef.current.contains(event.target as Node)) {
        setIsDateTimeOpen(false);
      }
      if (vendorSearchRef.current && !vendorSearchRef.current.contains(event.target as Node)) {
        setShowVendorSuggestions(false);
      }
      if (vendorIdSearchRef.current && !vendorIdSearchRef.current.contains(event.target as Node)) {
        setShowVendorIdSuggestions(false);
      }
      if (
        salesPersonSearchRef.current &&
        !salesPersonSearchRef.current.contains(event.target as Node)
      ) {
        setShowSalesPersonSuggestions(false);
      }
      if (
        accountDropdownRef.current &&
        !accountDropdownRef.current.contains(event.target as Node)
      ) {
        setIsAccountDropdownOpen(false);
        setAccountSearch('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Debounced vendor name search
  useEffect(() => {
    if (!vendorSearchQuery.trim() || vendorSearchQuery === vendorName) {
      setVendorSuggestions([]);
      setShowVendorSuggestions(false);
      return;
    }

    setIsLoadingVendors(true);
    const timeout = setTimeout(async () => {
      try {
        const results = await fetchVendors(vendorSearchQuery);
        setVendorSuggestions(results.data);
        setShowVendorSuggestions(true);
      } catch (error) {
        console.error('Error fetching vendors:', error);
        setVendorSuggestions([]);
      } finally {
        setIsLoadingVendors(false);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [vendorSearchQuery, vendorName]);

  // Debounced vendor ID/mobile search
  useEffect(() => {
    if (!vendorIdSearchQuery.trim()) {
      setVendorIdSuggestions([]);
      setShowVendorIdSuggestions(false);
      return;
    }

    setIsLoadingVendorIds(true);
    const timeout = setTimeout(async () => {
      try {
        const results = await fetchVendors(vendorIdSearchQuery);
        setVendorIdSuggestions(results.data);
        setShowVendorIdSuggestions(true);
      } catch (error) {
        console.error('Error fetching vendors by ID/mobile:', error);
        setVendorIdSuggestions([]);
      } finally {
        setIsLoadingVendorIds(false);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [vendorIdSearchQuery]);

  // Debounced sales person search
  useEffect(() => {
    if (
      !salesPersonSearchQuery.trim() ||
      salesPersonSearchQuery === salesmanName ||
      salesPersonSearchQuery === salesmanCode
    ) {
      setSalesPersonSuggestions([]);
      setShowSalesPersonSuggestions(false);
      return;
    }

    setIsLoadingSalesPerson(true);
    const timeout = setTimeout(async () => {
      try {
        const employees = await searchEmployees(salesPersonSearchQuery);
        setSalesPersonSuggestions(employees);
        setShowSalesPersonSuggestions(employees.length > 0);

        // Auto-fill if only one result
        if (employees.length === 1) {
          const employee = employees[0];
          setSalesPersonSearchQuery(employee.name);
          setShowSalesPersonSuggestions(false);
          if (onSalesPersonChange) {
            onSalesPersonChange(
              employee.id,
              employee.employeeCode,
              employee.name
            );
          }
        }
      } catch (error) {
        console.error("Error searching employees:", error);
        setSalesPersonSuggestions([]);
      } finally {
        setIsLoadingSalesPerson(false);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [salesPersonSearchQuery, salesmanName, salesmanCode, onSalesPersonChange]);

  const handleVendorSelect = (vendor: VendorApiItem) => {
    setVendorSearchQuery(vendor.vendorName);
    setShowVendorSuggestions(false);
    setVendorIdSearchQuery('');
    setSelectedVendorContact(vendor.contactNumber || '');
    if (onVendorChange) {
      onVendorChange(vendor.id, vendor.vendorName, vendor.vendorCode, vendor.contactNumber);
    }
  };

  const handleVendorIdSelect = (vendor: VendorApiItem) => {
    setVendorIdSearchQuery('');
    setVendorSearchQuery(vendor.vendorName);
    setShowVendorIdSuggestions(false);
    setSelectedVendorContact(vendor.contactNumber || '');
    if (onVendorChange) {
      onVendorChange(vendor.id, vendor.vendorName, vendor.vendorCode, vendor.contactNumber);
    }
  };

  const handleSalesPersonSelect = (employee: Employee) => {
    setSalesPersonSearchQuery(employee.name);
    setShowSalesPersonSuggestions(false);
    if (onSalesPersonChange) {
      onSalesPersonChange(employee.id, employee.employeeCode, employee.name);
    }
  };

  const formattedPurchaseDate = (() => {
    try {
      // Extract date portion if it's an ISO timestamp (contains 'T')
      const dateOnly = purchaseDate.includes('T') ? purchaseDate.split('T')[0] : purchaseDate;

      // Parse date string (yyyy-mm-dd) directly to avoid timezone issues
      // Split the date string and create date in local timezone
      const [year, month, day] = dateOnly.split('-').map(Number);
      if (isNaN(year) || isNaN(month) || isNaN(day)) return purchaseDate;
      const d = new Date(year, month - 1, day); // month is 0-indexed
      if (isNaN(d.getTime())) return purchaseDate;
      return d.toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' });
    } catch {
      return purchaseDate;
    }
  })();

  const displayPurchaseTime = (() => {
    // If already contains AM/PM, return as-is
    if (/am|pm/i.test(purchaseTime)) return purchaseTime;
    // Expect HH:MM; convert to 12h
    const m = purchaseTime.match(/^(\d{1,2}):(\d{2})/);
    if (!m) return purchaseTime;
    let hh = parseInt(m[1], 10);
    const mm = m[2];
    const suffix = hh >= 12 ? 'PM' : 'AM';
    hh = hh % 12;
    if (hh === 0) hh = 12;
    return `${hh.toString().padStart(2, '0')}:${mm} ${suffix}`;
  })();

  return (
    <div className="flex flex-col justify-center gap-6">
      {/* Type, Date and Time Row */}
      <div className="flex flex-col gap-4 md:flex-row md:justify-between md:items-start">
        {/* Type Selector */}
        <div className="flex justify-between items-center w-[495px]">
          <div className="h-[27px] flex items-center">
            <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
              Type
            </label>
          </div>
          <div className="flex justify-end items-center w-[374px] relative" ref={dropdownRef}>
            <div
              className={`bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[374px] h-12 px-6 flex items-center justify-between ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
              onClick={() => !disabled && setIsDropdownOpen(!isDropdownOpen)}
            >
              <span className="text-[#1E293B] font-semibold text-base leading-[21px]">
                {type}
              </span>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                className="text-[#64748B]"
                style={{
                  transform: isDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              >
                <path
                  d="M6 8.59L12 14.59L18 8.59"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
            </div>

            {/* Dropdown Menu */}
            {isDropdownOpen && (
              <div className="absolute top-full left-0 mt-2 w-[374px] bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] overflow-hidden z-10">
                {typeOptions.map((option) => (
                  <div
                    key={option}
                    className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors"
                    onClick={() => {
                      onTypeChange(option);
                      setIsDropdownOpen(false);
                    }}
                  >
                    <span className="text-[#1E293B] font-medium text-base leading-[21px]">
                      {option}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Date and Time Display - Two Lines, Right Aligned */}
        <div className="flex flex-col gap-1 md:gap-3 md:items-end min-w-[200px]">
          <div className="flex items-center gap-2">
            <span className="text-[#0F172A] font-medium text-base leading-[21px]">Date :</span>
            <span className="text-[#64748B] font-semibold text-base leading-[21px]">{currentDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[#0F172A] font-medium text-base leading-[21px]">Time :</span>
            <span className="text-[#64748B] font-semibold text-base leading-[21px]">{currentTime}</span>
          </div>
        </div>
      </div>

      {/* Form Fields Row 1: Purchase Date */}
      <div className="flex gap-[31px]">
        <div className="flex gap-12 w-[495px]">
          <div className="flex justify-between items-center w-[495px]">
            <div className="h-[27px] flex items-center">
              <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
                Purchase Date
              </label>
            </div>
            <div className="flex justify-end items-center w-[374px] relative" ref={dateTimeBoxRef}>
              <div
                className={`bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[374px] h-12 px-6 flex items-center justify-between ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                onClick={() => !disabled && setIsDateTimeOpen(prev => !prev)}
              >
                <span className="text-[#64748B] font-semibold text-base leading-[21px]">
                  {formattedPurchaseDate}
                </span>
                <div className="border-l border-[rgba(148,163,184,0.5)] w-0 h-10" />
                <span className="text-[#64748B] font-semibold text-base leading-[21px]">{displayPurchaseTime}</span>
              </div>

              {isDateTimeOpen && (
                <div className="absolute mt-2 right-0 w-[374px] bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] p-4 z-10">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[#0F172A] font-medium text-sm">Select Date</span>
                      <CustomDateInput
                        value={purchaseDate.includes('T') ? purchaseDate.split('T')[0] : purchaseDate}
                        onChange={(e) => onPurchaseDateChange(e.target.value)}
                        className="bg-[rgba(217,217,217,0.16)] rounded-lg h-10 px-3 text-sm text-[#1E293B] outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#0F172A] font-medium text-sm">Select Time</span>
                      <input
                        type="time"
                        value={(() => {
                          // Normalize to HH:MM for input=time
                          const match = purchaseTime.match(/^(\d{1,2}):(\d{2})/);
                          if (match) return `${match[1].padStart(2, '0')}:${match[2]}`;
                          // Try parse 12h format
                          const d = new Date(`1970-01-01T${purchaseTime}`);
                          if (!isNaN(d.getTime())) {
                            const hh = d.getHours().toString().padStart(2, '0');
                            const mm = d.getMinutes().toString().padStart(2, '0');
                            return `${hh}:${mm}`;
                          }
                          return '00:00';
                        })()}
                        onChange={(e) => onPurchaseTimeChange(e.target.value)}
                        className="bg-[rgba(217,217,217,0.16)] rounded-lg h-10 px-3 text-sm text-[#1E293B] outline-none"
                      />
                    </div>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        className="px-4 py-2 rounded-lg bg-[#1E293B] text-white text-sm"
                        onClick={() => setIsDateTimeOpen(false)}
                      >
                        Done
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Form Fields Row 1.5: Accounts */}
      <div className="flex gap-[31px]">
        {/* Accounts Dropdown */}
        <div className="flex gap-12 w-[495px]">
          <div className="flex justify-between items-center w-[495px]">
            <div className="h-[27px] flex items-center">
              <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
                Accounts
              </label>
            </div>
            <div className="relative" ref={accountDropdownRef}>
              <div
                className={`bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[374px] h-12 px-6 flex items-center justify-between ${
                  disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                }`}
                onClick={() => {
                  if (disabled) return;
                  setIsAccountDropdownOpen(!isAccountDropdownOpen);
                  if (!isAccountDropdownOpen) setAccountSearch('');
                }}
              >
                <span className="text-[#1E293B] font-semibold text-base leading-[21px] truncate">
                  {accounts.find((a) => a.code === selectedAccountId)
                    ? `${accounts.find((a) => a.code === selectedAccountId)!.code} - ${accounts.find((a) => a.code === selectedAccountId)!.name}`
                    : 'Select account'}
                </span>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="text-[#64748B] flex-shrink-0"
                  style={{
                    transform: isAccountDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s ease',
                  }}
                >
                  <path d="M6 8.59L12 14.59L18 8.59" stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>

              {/* Accounts Dropdown Menu */}
              {isAccountDropdownOpen && !disabled && (
                <div className="absolute top-full left-0 mt-2 w-[374px] bg-white rounded-[14px] shadow-xl border border-[rgba(148,163,184,0.3)] overflow-hidden z-10">
                  {/* Search input */}
                  <div className="px-3 py-2 border-b border-[rgba(148,163,184,0.15)]">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Search accounts..."
                      value={accountSearch}
                      onChange={(e) => setAccountSearch(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full bg-[#F5F5F5] rounded-lg px-3 py-2 text-sm text-[#1E293B] placeholder:text-[#94A3B8] outline-none focus:ring-2 focus:ring-[rgba(79,70,229,0.3)]"
                    />
                  </div>
                  {/* List */}
                  <div className="max-h-[240px] overflow-y-auto">
                    {accounts.length === 0 ? (
                      <div className="px-6 py-3 text-[#94A3B8] text-sm">Loading accounts...</div>
                    ) : (() => {
                      const filtered = accounts.filter((a) =>
                        accountSearch.trim() === '' ||
                        a.code.toLowerCase().includes(accountSearch.toLowerCase()) ||
                        a.name.toLowerCase().includes(accountSearch.toLowerCase())
                      );
                      return filtered.length === 0 ? (
                        <div className="px-6 py-3 text-[#94A3B8] text-sm">No accounts found</div>
                      ) : (
                        filtered.map((account) => (
                          <div
                            key={account.id}
                            className={`px-6 py-3 cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0 ${
                              selectedAccountId === account.code
                                ? 'bg-[rgba(79,70,229,0.05)]'
                                : 'hover:bg-[rgba(217,217,217,0.16)]'
                            }`}
                            onClick={() => {
                              onAccountSelect?.(account.code);
                              setIsAccountDropdownOpen(false);
                              setAccountSearch('');
                            }}
                          >
                            <span className="text-[#1E293B] font-medium text-sm">
                              {account.code} - {account.name}
                            </span>
                          </div>
                        ))
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Form Fields Row 2: Vendor ID & Vendor Name */}
      <div className="flex gap-[31px]">
        {/* Vendor ID with Search */}
        <div className="flex gap-12 w-[495px]">
          <div className="flex flex-col w-[495px]">
            <div className="flex justify-between items-center w-[495px]">
              <div className="h-[27px] flex items-center">
                <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
                  Vendor ID
                </label>
              </div>
              <div className="flex justify-end items-center w-[374px] relative" ref={vendorIdSearchRef}>
                <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[374px] h-12 px-6 flex items-center">
                  <input
                    type="text"
                    value={vendorIdSearchQuery || vendorId}
                    onChange={(e) => setVendorIdSearchQuery(e.target.value)}
                    onFocus={() => {
                      if (vendorIdSuggestions.length > 0) {
                        setShowVendorIdSuggestions(true);
                      }
                    }}
                    placeholder="Enter vendor ID or mobile number"
                    disabled={disabled}
                    className={`bg-transparent outline-none w-full text-base leading-[21px] text-[#64748B] placeholder:text-[#94A3B8] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                  />
                </div>

                {/* Vendor ID Suggestions Dropdown */}
                {(showVendorIdSuggestions || isLoadingVendorIds) && (
                  <div className="absolute top-full left-0 mt-2 w-[374px] bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] max-h-[300px] overflow-y-auto z-20">
                    {isLoadingVendorIds ? (
                      <div className="px-6 py-3 text-[#94A3B8] text-sm">
                        Searching...
                      </div>
                    ) : vendorIdSuggestions.length > 0 ? (
                      vendorIdSuggestions.map((vendor) => (
                        <div
                          key={vendor.id}
                          className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0"
                          onClick={() => handleVendorIdSelect(vendor)}
                        >
                          <div className="flex flex-col gap-1">
                            <span className="text-[#1E293B] font-semibold text-sm">
                              {vendor.vendorName}
                            </span>
                            <div className="flex gap-2 text-xs text-[#64748B]">
                              <span>Code: {vendor.vendorCode}</span>
                              {vendor.contactNumber && (
                                <>
                                  <span>•</span>
                                  <span>{vendor.contactNumber}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="flex flex-col">
                        <div className="px-6 py-3 text-[#94A3B8] text-sm">
                          No vendors found
                        </div>
                        <a
                          href="/dashboard/vendor/create"
                          className="px-6 py-2 text-sm font-medium text-[#4F46E5] hover:bg-[rgba(79,70,229,0.08)] border-t border-[rgba(148,163,184,0.1)] transition-colors w-full text-left block"
                        >
                          + Add Vendor
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            {/* Display selected vendor contact number */}
            {selectedVendorContact && (
              <div className="mt-1 pl-[121px]">
                <span className="text-[#22C55E] text-sm font-medium">
                  Mobile Number : {selectedVendorContact}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Vendor Name with Autocomplete */}
        <div className="flex justify-between items-center gap-12 w-[495px]">
          <div className="h-[27px] flex items-center">
            <label className="text-[#0F172A] font-semibold text-base leading-[21px] whitespace-nowrap">
              Vendor Name
            </label>
          </div>
          <div className="flex justify-end items-center w-[350px] relative" ref={vendorSearchRef}>
            <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[350px] h-12 px-6 flex items-center">
              <input
                type="text"
                value={vendorSearchQuery}
                onChange={(e) => setVendorSearchQuery(e.target.value)}
                onFocus={() => {
                  if (vendorSuggestions.length > 0) {
                    setShowVendorSuggestions(true);
                  }
                }}
                placeholder="Search vendor name..."
                disabled={disabled}
                className={`bg-transparent outline-none w-full text-base leading-[21px] text-[#64748B] placeholder:text-[#94A3B8] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
              />
            </div>

            {/* Vendor Suggestions Dropdown */}
            {(showVendorSuggestions || isLoadingVendors) && (
              <div className="absolute top-full left-0 mt-2 w-[350px] bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] max-h-[300px] overflow-y-auto z-20">
                {isLoadingVendors ? (
                  <div className="px-6 py-3 text-[#94A3B8] text-sm">
                    Searching...
                  </div>
                ) : vendorSuggestions.length > 0 ? (
                  vendorSuggestions.map((vendor) => (
                    <div
                      key={vendor.id}
                      className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0"
                      onClick={() => handleVendorSelect(vendor)}
                    >
                      <div className="flex flex-col gap-1">
                        <span className="text-[#1E293B] font-semibold text-sm">
                          {vendor.vendorName}
                        </span>
                        <div className="flex gap-2 text-xs text-[#64748B]">
                          <span>Code: {vendor.vendorCode}</span>
                          {vendor.contactNumber && (
                            <>
                              <span>•</span>
                              <span>{vendor.contactNumber}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col">
                    <div className="px-6 py-3 text-[#94A3B8] text-sm">
                      No vendors found
                    </div>
                    <a
                      href="/dashboard/vendor/create"
                      className="px-6 py-2 text-sm font-medium text-[#4F46E5] hover:bg-[rgba(79,70,229,0.08)] border-t border-[rgba(148,163,184,0.1)] transition-colors w-full text-left block"
                    >
                      + Add Vendor
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Form Fields Row 3: Sales Person & Reference - Conditionally rendered */}
      <div className="flex gap-[31px]">
        {/* Sales Person - Conditionally rendered */}
        {settings?.purchaseInvoiceEnableSalesman !== false && (
          <div className="flex gap-12 w-[495px]">
            <div className="flex justify-between items-center w-[495px]">
              <div className="h-[27px] flex items-center">
                <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
                  Sales Person
                </label>
              </div>
              <div className="flex justify-end items-center w-[374px] relative" ref={salesPersonSearchRef}>
                <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[374px] h-12 px-6 flex items-center">
                  <input
                    type="text"
                    placeholder="Search sales person..."
                    value={salesPersonSearchQuery}
                    onChange={(e) => {
                      if (disabled) return;
                      setSalesPersonSearchQuery(e.target.value);
                    }}
                    onFocus={() => {
                      if (disabled) return;
                      if (salesPersonSuggestions.length > 0) {
                        setShowSalesPersonSuggestions(true);
                      }
                    }}
                    disabled={disabled}
                    className={`bg-transparent outline-none w-full text-base leading-[21px] text-[#64748B] placeholder:text-[#94A3B8] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                  />
                </div>

                {/* Sales Person Suggestions Dropdown */}
                {!disabled &&
                  (showSalesPersonSuggestions || isLoadingSalesPerson) && (
                    <div className="absolute top-full left-0 mt-2 w-[374px] bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] max-h-[300px] overflow-y-auto z-20">
                      {isLoadingSalesPerson ? (
                        <div className="px-6 py-3 text-[#94A3B8] text-sm">
                          Searching...
                        </div>
                      ) : salesPersonSuggestions.length > 0 ? (
                        salesPersonSuggestions.map((employee) => (
                          <div
                            key={employee.id}
                            className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0"
                            onClick={() =>
                              !disabled && handleSalesPersonSelect(employee)
                            }
                          >
                            <div className="flex flex-col gap-1">
                              <span className="text-[#1E293B] font-semibold text-sm">
                                {employee.name}
                              </span>
                              <div className="flex gap-2 text-xs text-[#64748B]">
                                <span>Code: {employee.employeeCode}</span>
                                <span className="text-[#94A3B8]">{employee.jobTitle}</span>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="px-6 py-3 text-[#94A3B8] text-sm">
                          No sales person found
                        </div>
                      )}
                    </div>
                  )}
              </div>
            </div>
          </div>
        )}

        {/* Reference - Conditionally rendered */}
        {settings?.purchaseInvoiceEnableReference !== false && (
          <div className="flex justify-between items-center gap-12 w-[495px]">
            <div className="h-[27px] flex items-center">
              <label className="text-[#0F172A] font-semibold text-base leading-[21px]">
                Reference
              </label>
            </div>
            <div className="flex justify-end items-center w-[350px]">
              <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[350px] h-12 px-6 flex items-center">
                <input
                  type="text"
                  placeholder="Enter referrer name"
                  value={reference}
                  onChange={(e) => {
                    if (disabled) return;
                    setReference(e.target.value);
                    if (onReferenceChange) {
                      onReferenceChange(e.target.value);
                    }
                  }}
                  disabled={disabled}
                  className={`bg-transparent outline-none w-full text-base leading-[21px] text-[#64748B] placeholder:text-[#94A3B8] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export const PurchaseHeader = React.memo(PurchaseHeaderBase);
