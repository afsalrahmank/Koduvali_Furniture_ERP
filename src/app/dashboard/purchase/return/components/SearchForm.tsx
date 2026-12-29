'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, CreditCard } from 'lucide-react';
import { useRouter } from 'next/navigation';
import PurchaseBillDetails from './PurchaseBillDetails';
import { BillDetails as BillDetailsType } from '../types/purchaseReturnTypes';
import { searchPurchaseInvoices, type PurchaseInvoiceApiResponse } from '../services/purchaseReturnApi';

interface SearchFormProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedSearchType: 'invoice' | 'barcode' | null;
  onSearchTypeChange: (type: 'invoice' | 'barcode') => void;
  onSearchBill: (invoice: PurchaseInvoiceApiResponse) => void;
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
  const router = useRouter();
  const [searchResults, setSearchResults] = useState<PurchaseInvoiceApiResponse[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNoResults, setShowNoResults] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const performSearch = useCallback(async (query: string) => {
    if (!query.trim() || query.length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      setShowNoResults(false);
      return;
    }

    setIsSearching(true);
    setShowNoResults(false);
    try {
      // Use limit 3 as requested by user
      const results = await searchPurchaseInvoices(
        selectedSearchType === 'invoice' ? query : undefined,
        3,
        selectedSearchType === 'barcode' ? query : undefined
      );
      setSearchResults(results);
      setShowDropdown(results.length > 0);
      if (results.length === 0 && query.trim()) {
        setShowNoResults(true);
      }
    } catch (error) {
      console.error('Error searching invoices:', error);
      setSearchResults([]);
      setShowDropdown(false);
      if (query.trim()) {
        setShowNoResults(true);
      }
    } finally {
      setIsSearching(false);
    }
  }, [selectedSearchType]);

  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Skip search if the query matches the currently found bill (prevents loops on selection)
    if (foundBill && searchQuery === foundBill.invoiceNumber) {
      setSearchResults([]);
      setShowDropdown(false);
      setShowNoResults(false);
      return;
    }

    if (searchQuery.trim() && ((selectedSearchType === 'invoice' && searchQuery.length >= 3) || (selectedSearchType === 'barcode' && searchQuery.length >= 2))) {
      searchTimeoutRef.current = setTimeout(() => {
        performSearch(searchQuery);
      }, 300);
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
  }, [searchQuery, selectedSearchType, performSearch, foundBill]);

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

  const handleInvoiceSelect = (invoice: PurchaseInvoiceApiResponse) => {
    setShowDropdown(false);
    onSearchBill(invoice);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSearching || !searchQuery.trim()) return;

    if (searchResults.length > 0) {
      handleInvoiceSelect(searchResults[0]);
    } else {
      // Force a search if no results are shown yet
      setIsSearching(true);
      setShowNoResults(false);
      try {
        const results = await searchPurchaseInvoices(
          selectedSearchType === 'invoice' ? searchQuery : undefined,
          3,
          selectedSearchType === 'barcode' ? searchQuery : undefined
        );
        setSearchResults(results);
        if (results.length > 0) {
          handleInvoiceSelect(results[0]);
        } else {
          setShowNoResults(true);
        }
      } catch (error) {
        console.error('Error in manual search:', error);
        setShowNoResults(true);
      } finally {
        setIsSearching(false);
      }
    }
  };

  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num || 0);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <h2 className="text-[#0F172A] font-semibold text-xl leading-[26px] -tracking-[0.4px]">
            Create New Return
          </h2>

          <div className="flex flex-col gap-4">
            <div className="flex flex-row flex-wrap items-center gap-2 sm:gap-4">
              <label className="text-[#0F172A] font-semibold text-base leading-[21px] whitespace-nowrap">
                Search By
              </label>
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
                  Invoice/Vendor Details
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

              <button
                type="button"
                onClick={() => router.push('/dashboard/purchase/vendor-credit-note')}
                className="sm:ml-auto flex items-center justify-center px-6 py-[11px] gap-2 rounded-xl border border-[#4F46E5] bg-white hover:bg-[rgba(79,70,229,0.02)] transition-all h-[43px]"
              >
                <CreditCard className="w-5 h-5 text-[#4F46E5]" />
                <span className="text-[#4F46E5] font-semibold text-base leading-[21px] whitespace-nowrap">
                  Vendor Credits
                </span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col items-stretch sm:flex-row sm:items-center gap-4">
              <div className="relative" style={{ width: '503px', height: '48px' }} ref={dropdownRef}>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      onSearchChange(e.target.value);
                      setShowNoResults(false);
                    }}
                    onFocus={() => {
                      if (selectedSearchType === 'invoice' && searchResults.length > 0) {
                        setShowDropdown(true);
                      }
                      setShowNoResults(false);
                    }}
                    placeholder={
                      selectedSearchType === 'barcode'
                        ? 'Enter Barcode'
                        : 'Enter Invoice #/ Vendor Number / Name'
                    }
                    className="w-full h-12 px-6 bg-[rgba(217,217,217,0.16)] rounded-[14px] text-base leading-[21px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                  />
                  {selectedSearchType === 'invoice' && (
                    <Search className="absolute right-4 top-3.5 w-5 h-5 text-[#64748B]" />
                  )}
                </div>

                {showNoResults && !isSearching && searchQuery.trim().length >= 2 && (
                  <div className="absolute top-full mt-1 px-2 text-sm text-red-500">
                    No results found
                  </div>
                )}


                {showDropdown && (
                  <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-[14px] shadow-lg max-h-60 overflow-y-auto">
                    {isSearching ? (
                      <div className="px-4 py-3 text-sm text-gray-500">Searching...</div>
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
                              <span>{invoice.vendorName}</span>
                              {invoice.vendorPhone && (
                                <>
                                  <span>•</span>
                                  <span>{invoice.vendorPhone}</span>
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
                  {isSearching ? '...' : 'Search Bill'}
                </span>
              </button>
            </form>
          </div>
        </div>

        {foundBill && onCreateReturn && (
          <div className="flex flex-col gap-[26px]">
            <PurchaseBillDetails bill={foundBill} onCreateReturn={onCreateReturn} />
          </div>
        )}
      </div>
    </div>
  );
}

