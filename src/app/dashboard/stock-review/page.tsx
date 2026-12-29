"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';

import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { StockSummaryCards } from './components/StockSummaryCards';
import { StockTable, EditProductModal } from './components';
import type { StockSummaryCard } from './components/types';
import { getStockReviewReport, updateProduct, type StockReviewResponse, type StockReviewItem } from './services/stockReviewApi';
import { fetchVendors, type VendorApiItem } from '../vendors/services/vendorApi';
import { useAuthContext } from '@/context/AuthContext';
import { ReportSearchActions, ExportModal, type ExportParams, Pagination } from '../reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '../reports/utils/exportUtils';
interface FilterToggleProps {
  label: string;
  value: string;
  isActive: boolean;
  onToggle: () => void;
}

const FilterToggle = ({ label, value, isActive, onToggle }: FilterToggleProps) => (
  <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-[#E9EDF7] hover:border-gray-200 transition-all">
    <div className="flex flex-col gap-0.5">
      <span className="text-[10px] text-[#94A3B8] font-bold uppercase tracking-wider">{label}</span>
      <span className="text-[14px] text-[#1E293B] font-semibold">{value}</span>
    </div>
    <button
      type="button"
      onClick={onToggle}
      className="relative inline-flex shrink-0 cursor-pointer transition-colors duration-300 ease-in-out focus:outline-none"
      style={{
        width: "36px",
        height: "18px",
        borderRadius: "38.57px",
        backgroundColor: isActive ? "#4F46E5" : "#D1D5DB",
      }}
      role="switch"
      aria-checked={isActive}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none inline-block transform rounded-full bg-white shadow-lg ring-0 transition-all duration-300 ease-in-out absolute"
        style={{
          width: "14.14px",
          height: "14.14px",
          top: "1.93px",
          left: isActive ? "19.93px" : "1.93px",
        }}
      />
    </button>
  </div>
);

export default function StockReviewPage() {
  const { isInitialized } = useAuthContext();
  const [reportData, setReportData] = useState<StockReviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(50);
  const [showFilters, setShowFilters] = useState(false);

  // Export states
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [includeSearch, setIncludeSearch] = useState(true);
  const [includeVendor, setIncludeVendor] = useState(true);
  const [includeMinStock, setIncludeMinStock] = useState(true);
  const [includeMaxStock, setIncludeMaxStock] = useState(true);

  // Applied Filter states (these trigger the API call)
  const [appliedVendor, setAppliedVendor] = useState<VendorApiItem | null>(null);
  const [appliedMinStockValue, setAppliedMinStockValue] = useState<number | undefined>(undefined);
  const [appliedMaxStockValue, setAppliedMaxStockValue] = useState<number | undefined>(undefined);

  // Sorting state
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC' | undefined>(undefined);

  // Temporary Filter states (used in inputs before clicking Apply)
  const [tempMinStockValue, setTempMinStockValue] = useState<string>('');
  const [tempMaxStockValue, setTempMaxStockValue] = useState<string>('');
  const [vendorSearch, setVendorSearch] = useState('');
  const [vendorSuggestions, setVendorSuggestions] = useState<VendorApiItem[]>([]);
  const [tempSelectedVendor, setTempSelectedVendor] = useState<VendorApiItem | null>(null);
  const [showVendorSuggestions, setShowVendorSuggestions] = useState(false);

  // Edit State
  const [selectedProduct, setSelectedProduct] = useState<StockReviewItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const vendorSearchRef = useRef<HTMLDivElement>(null);

  // Debounced search for the main query
  const [debouncedQuery, setDebouncedQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 500);
    return () => clearTimeout(timer);
  }, [query]);

  // Vendor suggestions logic for the filter panel
  useEffect(() => {
    const fetchVendorSuggestions = async () => {
      if (!vendorSearch.trim()) {
        setVendorSuggestions([]);
        return;
      }
      try {
        const results = await fetchVendors(vendorSearch);
        setVendorSuggestions(results.data);
      } catch (err) {
        console.error('Failed to fetch vendor suggestions:', err);
      }
    };

    const timer = setTimeout(fetchVendorSuggestions, 300);
    return () => clearTimeout(timer);
  }, [vendorSearch]);

  // Click outside vendor search suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (vendorSearchRef.current && !vendorSearchRef.current.contains(event.target as Node)) {
        setShowVendorSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Toast timeout
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const fetchStockReport = useCallback(async () => {
    if (!isInitialized) return;
    try {
      setLoading(true);
      const data = await getStockReviewReport({
        search: debouncedQuery,
        supplierId: appliedVendor?.id,
        minStockValue: appliedMinStockValue,
        maxStockValue: appliedMaxStockValue,
        sortBy,
        sortOrder,
        page,
        limit: itemsPerPage
      });
      setReportData(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch stock review report');
    } finally {
      setLoading(false);
    }
  }, [isInitialized, debouncedQuery, appliedVendor, appliedMinStockValue, appliedMaxStockValue, page, itemsPerPage, sortBy, sortOrder]);

  useEffect(() => {
    fetchStockReport();
  }, [fetchStockReport]);

  const handleApplyFilters = () => {
    setAppliedMinStockValue(tempMinStockValue ? Number(tempMinStockValue) : undefined);
    setAppliedMaxStockValue(tempMaxStockValue ? Number(tempMaxStockValue) : undefined);
    setAppliedVendor(tempSelectedVendor);
    setPage(1);
    setShowFilters(false);
  };

  const handleClearAppliedFilters = () => {
    setAppliedMinStockValue(undefined);
    setAppliedMaxStockValue(undefined);
    setAppliedVendor(null);
    setTempMinStockValue('');
    setTempMaxStockValue('');
    setTempSelectedVendor(null);
    setVendorSearch('');
    setPage(1);
  };

  const handleRowsPerPageChange = (rows: number) => {
    setItemsPerPage(rows);
    setPage(1);
  };

  const handleClearTempVendor = () => {
    setTempSelectedVendor(null);
    setVendorSearch('');
  };

  const handleExportClick = () => {
    setIncludeSearch(!!debouncedQuery);
    setIncludeVendor(!!appliedVendor);
    setIncludeMinStock(appliedMinStockValue !== undefined);
    setIncludeMaxStock(appliedMaxStockValue !== undefined);
    setShowExportModal(true);
  };

  const handleExport = async (params: ExportParams) => {
    try {
      setExportLoading(true);
      // Fetch all data for export (no pagination)
      const data = await getStockReviewReport({
        search: includeSearch ? debouncedQuery : undefined,
        supplierId: includeVendor ? appliedVendor?.id : undefined,
        minStockValue: includeMinStock ? appliedMinStockValue : undefined,
        maxStockValue: includeMaxStock ? appliedMaxStockValue : undefined,

      });

      const formatDateRange = () => {
        return "Whole Data";
      };

      const exportData: ExportData = {
        storeName: 'KODUVALI FURNITURE', // Should ideally come from context
        dateRange: formatDateRange(),
        summary: [
          { label: 'Total Stock Value', value: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(data.dashboard.totalStockValue)}` },
          { label: 'Total Stock Sale Value', value: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(data.dashboard.totalStockSaleValue)}` },
          { label: 'Total Items', value: data.total.toString() }
        ],
        columns: [
          { key: 'itemName', label: 'Product Name' },
          { key: 'productCode', label: 'Code' },
          { key: 'barcode', label: 'Barcode' },
          { key: 'supplierName', label: 'Vendor' },
          { key: 'supplierCode', label: 'Vendor Code' },
          { key: 'currentStock', label: 'Quantity In Hand' },
          { key: 'minQty', label: 'Minimum Qty' },
          { key: 'profit', label: 'Profit Amount' },
          { key: 'rate', label: 'Rate' },
          { key: 'purchasePrice', label: 'P. Rate' },
          { key: 'salePrice', label: 'Sale Rate' },
          { key: 'stockValue', label: 'Stock Value' },
          { key: 'stockSaleValue', label: 'Stock Sale Value' }
        ],
        rows: data.items.map(item => ({
          itemName: item.itemName,
          productCode: item.productCode,
          barcode: item.barcode,
          supplierName: item.supplierName,
          supplierCode: item.supplierCode,
          currentStock: item.currentStock,
          minQty: item.minQty,
          profit: (item.salePrice - item.purchasePrice).toFixed(2),
          rate: item.salePrice,
          purchasePrice: item.purchasePrice,
          salePrice: item.salePrice,
          stockValue: item.stockValue,
          stockSaleValue: item.stockSaleValue
        }))
      };

      const filename = `Stock_Review_Report_${new Date().toISOString().split('T')[0]}`;

      if (params.fileType === 'pdf') {
        generatePDF(exportData, filename, 'Stock Review Report');
      } else if (params.fileType === 'xls') {
        generateXLS(exportData, filename);
      } else {
        generateCSV(exportData, filename);
      }

      setShowExportModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export report');
    } finally {
      setExportLoading(false);
    }
  };


  const summaryCards: StockSummaryCard[] = [
    {
      label: 'Total Stock Value',
      value: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(reportData?.dashboard?.totalStockValue || 0)}`,
      icon: '/TotalPurchase.svg',
      accent: 'rgba(79, 70, 229,0.05)',
      background: '#FFFFFF'
    },
    {
      label: 'Total Stock Sale Value',
      value: `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(reportData?.dashboard?.totalStockSaleValue || 0)}`,
      icon: '/TotalPurchase.svg',
      accent: 'rgba(16, 185, 129,0.1)',
      background: '#FFFFFF'
    }
  ];


  const handleSort = (key: string, order: 'ASC' | 'DESC') => {
    setSortBy(key);
    setSortOrder(order);
    setPage(1);
  };

  const handleRowClick = (product: StockReviewItem) => {
    setSelectedProduct(product);
    setIsEditModalOpen(true);
  };

  const handleProductSave = async (id: string, updatedData: Partial<StockReviewItem>) => {
    try {
      await updateProduct(id, updatedData);
      setToast({ message: 'Product updated successfully', type: 'success' });
      fetchStockReport();
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Failed to update product', type: 'error' });
      throw err;
    }
  };

  const isFilterActive = !!(appliedVendor || appliedMinStockValue !== undefined || appliedMaxStockValue !== undefined);

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-6 pb-10 lg:pr-7" style={{ fontFamily: 'DM Sans' }}>
        <div className="flex flex-col gap-4">
          <h1 className="text-[24px] font-bold text-[#1E293B] tracking-[-0.02em]" style={{ lineHeight: '1em' }}>Stock Review</h1>
        </div>

        <StockSummaryCards cards={summaryCards} loading={loading} />

        <div className="mx-auto mt-[24px] mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          {/* Search and Filters Row */}
          <ReportSearchActions
            searchQuery={query}
            onSearchChange={(val) => {
              setQuery(val);
              setPage(1);
            }}
            placeholder="Search by product name, barcode, or code"
            onFilterClick={() => setShowFilters(!showFilters)}
            onExportClick={handleExportClick}
            isFilterActive={showFilters}
          />

          {/* Collapsible Filters */}
          <div className={`transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${showFilters ? 'max-h-[300px] opacity-100 mt-6 mb-6' : 'max-h-0 opacity-0 overflow-hidden'}`}>
            <div className="flex flex-col gap-5 pb-6">
              <div className="h-px w-full border-b border-[#E9EDF7]" />
              <div className="flex flex-wrap items-end gap-6 pt-2">

                {/* Vendor Search */}
                <div className="flex flex-col gap-2 relative" ref={vendorSearchRef}>
                  <label className="text-[#0F172A] text-[14px] font-semibold tracking-[-0.02em]">Vendor</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search vendor..."
                      className="h-10 w-[300px] rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#1E293B] outline-none hover:border-gray-300 focus:ring-1 focus:ring-gray-700 focus:border-transparent transition-all"
                      value={tempSelectedVendor ? tempSelectedVendor.vendorName : vendorSearch}
                      onChange={(e) => {
                        setVendorSearch(e.target.value);
                        setShowVendorSuggestions(true);
                      }}
                      onFocus={() => setShowVendorSuggestions(true)}
                      disabled={!!tempSelectedVendor}
                    />
                    {tempSelectedVendor && (
                      <button
                        onClick={handleClearTempVendor}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:opacity-70 transition-opacity"
                      >
                        <Image
                          src="/close-square.svg"
                          alt="Clear vendor"
                          width={16}
                          height={16}
                          className="text-[#64748B]"
                        />
                      </button>
                    )}
                  </div>
                  {showVendorSuggestions && vendorSuggestions.length > 0 && (
                    <div className="absolute top-[75px] left-0 w-full bg-white border border-gray-200 rounded-xl shadow-lg z-30 max-h-[200px] overflow-y-auto">
                      {vendorSuggestions.map((v) => (
                        <div
                          key={v.id}
                          className="px-4 py-2 hover:bg-gray-50 cursor-pointer text-[14px] text-[#1E293B]"
                          onClick={() => {
                            setTempSelectedVendor(v);
                            setShowVendorSuggestions(false);
                          }}
                        >
                          <div className="font-semibold">{v.vendorName}</div>
                          <div className="text-[10px] text-[#9CA3AF]">{v.vendorCode}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[#0F172A] text-[14px] font-semibold tracking-[-0.02em]">Min Stock Value</label>
                  <input
                    type="number"
                    className="h-10 w-[150px] rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#1E293B] outline-none hover:border-gray-300 focus:ring-1 focus:ring-gray-700 focus:border-transparent transition-all"
                    value={tempMinStockValue}
                    onChange={(e) => setTempMinStockValue(e.target.value)}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[#0F172A] text-[14px] font-semibold tracking-[-0.02em]">Max Stock Value</label>
                  <input
                    type="number"
                    className="h-10 w-[150px] rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#1E293B] outline-none hover:border-gray-300 focus:ring-1 focus:ring-gray-700 focus:border-transparent transition-all"
                    value={tempMaxStockValue}
                    onChange={(e) => setTempMaxStockValue(e.target.value)}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  />
                </div>

                <div className="flex gap-3 ml-auto">
                  {isFilterActive && (
                    <button
                      onClick={handleClearAppliedFilters}
                      className="h-10 px-8 rounded-full border border-gray-300 text-[#64748B] font-semibold text-sm hover:bg-gray-50 transition-all duration-200"
                    >
                      Clear All
                    </button>
                  )}
                  <button
                    onClick={handleApplyFilters}
                    className="h-10 px-8 rounded-xl bg-[#4F46E5] text-white font-semibold text-sm hover:bg-[#4338CA] transition-all duration-200 shadow-sm active:scale-95"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          </div>

          {reportData && (
            <Pagination
              currentPage={page}
              totalPages={Math.ceil(reportData.total / itemsPerPage) || 1}
              rowsPerPage={itemsPerPage}
              onPageChange={setPage}
              onRowsPerPageChange={handleRowsPerPageChange}
              hasNextPage={page < Math.ceil(reportData.total / itemsPerPage)}
              hasPreviousPage={page > 1}
            />
          )}

          {error && <div className="text-red-500 text-sm mb-4">{error}</div>}

          <div className="mt-4">
            <StockTable
              records={reportData?.items || []}
              loading={loading}
              emptyMessage={`No products found for "${query}".`}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={handleSort}
              onRowClick={handleRowClick}
            />
          </div>

        </div>
      </div>

      <EditProductModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        product={selectedProduct}
        onSave={handleProductSave}
      />

      {toast && (
        <div
          className={`fixed bottom-10 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-2xl shadow-2xl border animate-in fade-in slide-in-from-bottom-4 duration-300 ${toast.type === 'success' ? 'bg-[#059669] border-[#047857] text-white' : 'bg-[#4F46E5] border-[#4338CA] text-white'
            }`}
        >
          <p className="text-sm font-bold tracking-tight">{toast.message}</p>
        </div>
      )}

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        onExport={handleExport}
        loading={exportLoading}
        showDateFilters={false}
      >
        <div className="flex flex-col gap-4 mt-2">
          <label className="text-base font-medium text-[#0F172A]">Applied Filters for Export</label>
          <div className="flex flex-col gap-3">
            {debouncedQuery && (
              <FilterToggle
                label="Search Term"
                value={`"${debouncedQuery}"`}
                isActive={includeSearch}
                onToggle={() => setIncludeSearch(!includeSearch)}
              />
            )}
            {appliedVendor && (
              <FilterToggle
                label="Selected Vendor"
                value={appliedVendor.vendorName}
                isActive={includeVendor}
                onToggle={() => setIncludeVendor(!includeVendor)}
              />
            )}
            {appliedMinStockValue !== undefined && (
              <FilterToggle
                label="Min Stock Value"
                value={`₹ ${appliedMinStockValue}`}
                isActive={includeMinStock}
                onToggle={() => setIncludeMinStock(!includeMinStock)}
              />
            )}
            {appliedMaxStockValue !== undefined && (
              <FilterToggle
                label="Max Stock Value"
                value={`₹ ${appliedMaxStockValue}`}
                isActive={includeMaxStock}
                onToggle={() => setIncludeMaxStock(!includeMaxStock)}
              />
            )}
            {!debouncedQuery && !appliedVendor && appliedMinStockValue === undefined && appliedMaxStockValue === undefined && (
              <div className="p-4 bg-gray-50 rounded-[18px] border border-dashed border-gray-200 text-sm text-[#64748B] text-center italic">
                No active filters. Exporting all data.
              </div>
            )}
          </div>
        </div>
      </ExportModal>
    </DashboardLayout>
  );
}
