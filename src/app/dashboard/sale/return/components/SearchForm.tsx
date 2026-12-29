'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search } from 'lucide-react';
import BillDetails from './BillDetails';
import { BillDetails as BillDetailsType } from '../types/returnTypes';
import { searchSaleInvoices, SaleInvoiceApiResponse } from '../services/saleInvoiceApi';
import { fetchSaleInvoiceByInvoiceNumber } from '../services/saleInvoiceApi';

interface SearchFormProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedSearchType: 'invoice' | 'barcode' | null;
  onSearchTypeChange: (type: 'invoice' | 'barcode') => void;
  onSearchBill: (invoice: SaleInvoiceApiResponse) => void;
  foundBill?: BillDetailsType | null;
  onCreateReturn?: () => void;
}

export default function SearchForm({
  searchQuery,
  onSearchChange,
  selectedSearchType,
  onSearchTypeChange,
  onSearchBill,
  foundBill,
  onCreateReturn,
}: SearchFormProps) {
  const [searchResults, setSearchResults] = useState<SaleInvoiceApiResponse[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNoResults, setShowNoResults] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<SaleInvoiceApiResponse | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Debounced search for invoice/customer mode
  const performSearch = useCallback(async (query: string) => {
    if (!query.trim() || selectedSearchType !== 'invoice') {
      setSearchResults([]);
      setShowDropdown(false);
      setShowNoResults(false);
      return;
    }

    setIsSearching(true);
    setShowNoResults(false);
    try {
      const results = await searchSaleInvoices(query);
      setSearchResults(results);
      setShowDropdown(results.length > 0);
      // Show "No results found" if search completed with no results
      if (results.length === 0 && query.trim()) {
        setShowNoResults(true);
      }
    } catch (error) {
      console.error('Error searching invoices:', error);
      setSearchResults([]);
      setShowDropdown(false);
      // Show "No results found" on error if there's a query
      if (query.trim()) {
        setShowNoResults(true);
      }
    } finally {
      setIsSearching(false);
    }
  }, [selectedSearchType]);

  // Handle search input change with debouncing
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (selectedSearchType === 'invoice' && searchQuery.trim()) {
      searchTimeoutRef.current = setTimeout(() => {
        performSearch(searchQuery);
      }, 300); // 300ms debounce
    } else {
      setSearchResults([]);
      setShowDropdown(false);
      setShowNoResults(false);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, selectedSearchType, performSearch]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleInvoiceSelect = (invoice: SaleInvoiceApiResponse) => {
    setSelectedInvoice(invoice);
    setShowDropdown(false);
    onSearchBill(invoice);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!searchQuery.trim()) {
      return;
    }

    if (selectedSearchType === 'barcode') {
      // For barcode, try to find invoice by invoice number (assuming barcode might be invoice number)
      try {
        setIsSearching(true);
        const invoice = await fetchSaleInvoiceByInvoiceNumber(searchQuery.trim());
        onSearchBill(invoice);
      } catch (error) {
        console.error('Error fetching invoice by barcode:', error);
        // If not found by invoice number, could search by product barcode in future
      } finally {
        setIsSearching(false);
      }
    } else if (selectedSearchType === 'invoice') {
      // If invoice is already selected, use it
      if (selectedInvoice) {
        onSearchBill(selectedInvoice);
      } else if (searchResults.length > 0) {
        // Use first result if available
        onSearchBill(searchResults[0]);
      } else {
        // Try to fetch by exact invoice number
        try {
          setIsSearching(true);
          const invoice = await fetchSaleInvoiceByInvoiceNumber(searchQuery.trim());
          onSearchBill(invoice);
        } catch (error) {
          console.error('Error fetching invoice:', error);
        } finally {
          setIsSearching(false);
        }
      }
    }
  };

  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Frame 274: gap 24px, width 816px, height 149px */}
      <div className="flex flex-col gap-6">
        {/* Frame 345: gap 16px, width 660px, height 149px */}
        <div className="flex flex-col gap-4">
          {/* Label - Frame 345: 175px width, 26px height */}
          <h2 className="text-[#0F172A] font-semibold text-xl leading-[26px] -tracking-[0.4px]">
            Create New Return
          </h2>

          {/* Text field - Frame 345: gap 16px */}
          <div className="flex flex-col gap-4">
            {/* Search By Label and Buttons - Same Line */}
            <div className="flex flex-row flex-wrap items-center gap-2 sm:gap-4">
              <label className="text-[#0F172A] font-semibold text-base leading-[21px] whitespace-nowrap">
                Search By
              </label>
              {/* Search Type Buttons - Frame 344: width 348px, height 43px, gap 16px */}
              <button
                type="button"
                onClick={() => onSearchTypeChange('invoice')}
                className={`flex justify-center items-center px-4 py-[11px] gap-[10px] rounded-xl border transition-all ${selectedSearchType === 'invoice'
                  ? 'border-[#4F46E5] bg-[rgba(79,70,229,0.05)]'
                  : 'border-[rgba(79,70,229,0.5)] hover:bg-[rgba(79,70,229,0.02)]'
                  }`}
                style={{ minWidth: '235px', height: '43px' }}
              >
                <span className="text-[#4F46E5] font-semibold text-base leading-[21px] whitespace-nowrap">
                  Invoice/Customer Details
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSearchTypeChange('barcode')}
                className={`flex justify-center items-center px-4 py-[11px] gap-[10px] rounded-xl border transition-all ${selectedSearchType === 'barcode'
                  ? 'border-[#4F46E5] bg-[rgba(79,70,229,0.05)]'
                  : 'border-[rgba(79,70,229,0.5)] hover:bg-[rgba(79,70,229,0.02)]'
                  }`}
                style={{ width: '97px', height: '43px' }}
              >
                <span className="text-[#4F46E5] font-semibold text-base leading-[21px]">
                  Barcode
                </span>
              </button>
            </div>

            {/* Search Input Row - Frame 298: gap 16px, width 660px, height 48px */}
            <form onSubmit={handleSubmit} className="flex flex-col items-stretch sm:flex-row sm:items-center gap-4">
              <div className="relative" style={{ width: '503px', height: '48px' }} ref={dropdownRef}>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      onSearchChange(e.target.value);
                      setSelectedInvoice(null);
                      // Clear "No results found" when user types
                      setShowNoResults(false);
                    }}
                    onFocus={() => {
                      if (selectedSearchType === 'invoice' && searchResults.length > 0) {
                        setShowDropdown(true);
                      }
                      // Clear "No results found" message on focus
                      setShowNoResults(false);
                    }}
                    placeholder={
                      selectedSearchType === 'barcode'
                        ? 'Enter Barcode'
                        : 'Enter Invoice #/ Customer Number / Name'
                    }
                    className="w-full h-12 px-6 bg-[rgba(217,217,217,0.16)] rounded-[14px] text-base leading-[21px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                  />
                  {selectedSearchType === 'invoice' && (
                    <Search className="absolute right-4 top-3.5 w-5 h-5 text-[#64748B]" />
                  )}
                </div>

                {/* "No results found" message under input */}
                {selectedSearchType === 'invoice' && showNoResults && !isSearching && searchQuery.trim() && (
                  <div className="absolute top-full mt-1 px-2 text-sm text-[#64748B]">
                    No results found
                  </div>
                )}

                {/* Dropdown for invoice/customer search */}
                {selectedSearchType === 'invoice' && showDropdown && (
                  <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-[14px] shadow-lg max-h-60 overflow-y-auto">
                    {isSearching ? (
                      <div className="px-4 py-3 text-sm text-gray-500">Searching...</div>
                    ) : searchResults.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-gray-500">No invoices found</div>
                    ) : (
                      searchResults.map((invoice) => (
                        <button
                          key={invoice.id}
                          type="button"
                          onClick={() => handleInvoiceSelect(invoice)}
                          className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
                        >
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#0F172A] text-sm">
                                {invoice.invoiceNumber}
                              </span>
                              <span className="font-medium text-[#1E293B] text-sm">
                                ₹ {formatCurrency(invoice.totalAmount)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-[#64748B]">
                              <span>{invoice.customerName}</span>
                              {invoice.customerPhone && (
                                <>
                                  <span>•</span>
                                  <span>{invoice.customerPhone}</span>
                                </>
                              )}
                              <span>•</span>
                              <span>{formatDate(invoice.invoiceDate)}</span>
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={isSearching || !searchQuery.trim()}
                className="flex justify-center items-center px-8 py-[14px] gap-2 bg-[#4F46E5] rounded-[27px] hover:bg-[#4338CA] transition-colors whitespace-nowrap disabled:bg-gray-300 disabled:cursor-not-allowed"
                style={{ width: '141px', height: '48px' }}
              >
                <span className="text-white font-semibold text-base leading-5 -tracking-[0.32px]">
                  {isSearching ? 'Searching...' : 'Search Bill'}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Frame 116: gap 26px, width 1026px, height 100px - shown when bill is found */}
        {foundBill && onCreateReturn && (
          <div className="flex flex-col gap-[26px]">
            <BillDetails bill={foundBill} onCreateReturn={onCreateReturn} />
          </div>
        )}
      </div>
    </div>
  );
}

