'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import ShimmerLoader from '@/app/dashboard/components/ShimmerLoader';
import { ReportSearchActions, ExportModal } from '@/app/dashboard/reports/components';
import type { ExportParams } from '@/app/dashboard/reports/components/ExportModal';
import { generateCSV, generateXLS, generatePDF } from '@/app/dashboard/reports/utils/exportUtils';
import { getStore } from '@/lib/auth';
import { SimplePagination } from '@/app/dashboard/sale/invoice/components/SimplePagination';
import { Plus } from 'lucide-react';
import { VendorsTable, VendorFilters, type VendorFiltersType } from './components';
import { DeleteConfirmationModal } from './components/DeleteConfirmationModal';
import StatusModal from '@/components/StatusModal';
import type { VendorRecord } from './types/vendorTypes';
import { fetchVendors, deleteVendor } from './services/vendorApi';
import { useAuthContext } from '@/context/AuthContext';

export default function VendorsPage() {
  const router = useRouter();
  const { isInitialized } = useAuthContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [vendors, setVendors] = useState<VendorRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
  }>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  // Refresh key to trigger reloading
  const [refreshKey, setRefreshKey] = useState(0);
  const [vendorToDelete, setVendorToDelete] = useState<VendorRecord | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [statusModal, setStatusModal] = useState<{
    isOpen: boolean;
    type: 'success' | 'error';
    message: string;
  }>({
    isOpen: false,
    type: 'success',
    message: '',
  });

  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  // Filter States
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<VendorFiltersType>({});
  const [tempFilters, setTempFilters] = useState<VendorFiltersType>({});

  // Sync tempFilters when filters change
  useEffect(() => {
    setTempFilters({ ...filters });
  }, [filters]);

  const loadVendors = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetchVendors({
        search: searchQuery,
        page: currentPage,
        limit: itemsPerPage,
      });

      const safeData = Array.isArray(response.data) ? response.data : [];
      const safePagination = response.pagination ?? {
        page: currentPage,
        limit: itemsPerPage,
        total: safeData.length,
        totalPages: 1,
      };

      const mapped: VendorRecord[] = safeData.map((item) => ({
        id: item.id,
        vendorCode: item.vendorCode,
        vendorName: item.vendorName || item.vendorDetails?.vendorName || '',
        phone: item.contactNumber || item.vendorDetails?.contactNumber || '',
        transactionCount: item.noOfPurchases ?? 0,
        amount: item.totalPurAmount ? `₹ ${Number(item.totalPurAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹ 0.00',
        balanceDue: item.pendingAmount ? `₹ ${Number(item.pendingAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹ 0.00',
        date: (item.createdAt || item.createdOn) ? new Date(item.createdAt || item.createdOn || '').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—',
      }));

      setVendors(mapped);
      setPagination(safePagination);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch vendors';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, currentPage, itemsPerPage]);

  // Debounced fetch vendors
  useEffect(() => {
    if (!isInitialized) return;

    const timeout = setTimeout(() => {
      loadVendors();
    }, 300);

    return () => clearTimeout(timeout);
  }, [loadVendors, isInitialized, refreshKey]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleRowsPerPageChange = (rows: number) => {
    setItemsPerPage(rows);
    setCurrentPage(1); // Reset to first page when rows per page changes
  };

  const handleFilterChange = (key: keyof VendorFiltersType, value: string) => {
    setTempFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleApplyFilters = () => {
    setFilters({ ...tempFilters });
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setTempFilters({});
    setFilters({});
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(
    filters.status ||
    filters.startDate ||
    filters.endDate
  );

  const handleDeleteClick = (vendor: VendorRecord) => {
    setVendorToDelete(vendor);
  };

  const handleDeleteCancel = () => {
    setVendorToDelete(null);
  };

  const handleViewBillClick = (vendor: VendorRecord) => {
    router.push(`/dashboard/vendors/purchase-invoices?vendorId=${vendor.id}&vendorName=${encodeURIComponent(vendor.vendorName)}`);
  };

  const handleDeleteConfirm = async () => {
    if (!vendorToDelete) return;

    try {
      setDeleteLoading(true);
      await deleteVendor(vendorToDelete.id);

      // Refresh the list
      setRefreshKey(prev => prev + 1);

      // Show success message
      setStatusModal({
        isOpen: true,
        type: 'success',
        message: `Vendor "${vendorToDelete.vendorName}" has been deleted successfully.`,
      });

      // Close confirmation modal
      setVendorToDelete(null);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to delete vendor';

      // Show error message
      setStatusModal({
        isOpen: true,
        type: 'error',
        message: errorMessage,
      });

      console.error('Error deleting vendor:', err);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleStatusModalClose = () => {
    setStatusModal({ isOpen: false, type: 'success', message: '' });
  };

  const emptyMessage = useMemo(() => {
    if (isLoading) return 'Loading vendors...';
    if (error) return error;
    if (searchQuery.trim()) return `No vendors found for "${searchQuery}".`;
    return 'No vendors found.';
  }, [isLoading, error, searchQuery]);

  const handleExport = async (params: ExportParams) => {
    try {
      setExportLoading(true);
      // Fetch all vendors (large limit) or at least a reasonable amount for export
      const response = await fetchVendors({
        search: searchQuery,
        page: 1,
        limit: 1000, // Reasonable limit for export
      });

      const store = getStore();
      const exportData = {
        storeName: store?.storeName || 'Koduvali Furniture',
        dateRange: params.startDate && params.endDate ? `${params.startDate} to ${params.endDate}` : 'All Time',
        summary: [
          { label: 'Total Vendors', value: response.pagination?.total?.toString() || response.data.length.toString() }
        ],
        columns: [
          { key: 'vendorCode', label: 'Code' },
          { key: 'vendorName', label: 'Vendor Name' },
          { key: 'contactNumber', label: 'Phone' },
          { key: 'noOfPurchases', label: 'Transactions' },
          { key: 'totalPurAmount', label: 'Total Amount' },
          { key: 'pendingAmount', label: 'Balance Due' },
          { key: 'createdAt', label: 'Created At' },
        ],
        rows: response.data.map(item => ({
          vendorCode: item.vendorCode,
          vendorName: item.vendorName || item.vendorDetails?.vendorName || '',
          contactNumber: item.contactNumber || item.vendorDetails?.contactNumber || '',
          noOfPurchases: item.noOfPurchases ?? 0,
          totalPurAmount: `₹ ${Number(item.totalPurAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
          pendingAmount: `₹ ${Number(item.pendingAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
          createdAt: (item.createdAt || item.createdOn) ? new Date(item.createdAt || item.createdOn || '').toLocaleDateString('en-IN') : '—',
        }))
      };

      const filename = `Vendors_${new Date().toISOString().split('T')[0]}`;

      if (params.fileType === 'csv') {
        generateCSV(exportData, filename);
      } else if (params.fileType === 'xls') {
        generateXLS(exportData, filename);
      } else if (params.fileType === 'pdf') {
        generatePDF(exportData, filename, 'VENDORS LIST');
      }

      setShowExportModal(false);
    } catch (err) {
      console.error('Export failed:', err);
      setStatusModal({
        isOpen: true,
        type: 'error',
        message: 'Failed to export vendors list',
      });
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-6 pb-10">
        {/* Title */}
        <div>
          <h2 className="text-[26px] font-bold text-[#0F172A]">
            Vendors {!isLoading && <span>({pagination.total})</span>}
          </h2>
        </div>

        {/* Vendors Table Card */}
        <div className="mx-auto mb-[60px] relative flex w-full max-w-[1180px] flex-col gap-6 rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
          <ReportSearchActions
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            placeholder="Search by vendor code, name or phone"
            onFilterClick={() => setShowFilters((prev) => !prev)}
            onExportClick={() => setShowExportModal(true)}
            isFilterActive={hasActiveFilters || showFilters}
            showActionButton
            actionButtonHref="/dashboard/vendor/create"
            actionButtonLabel="Add New Vendor"
            actionButtonIcon={<Plus size={16} />}
          />

          {/* Filters */}
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${showFilters
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
              }`}
          >
            <div className={`flex flex-col gap-5 pb-2 min-h-0 ${showFilters ? "" : "overflow-hidden"}`}>
              <div className={`h-px w-full border-b border-[#E9EDF7] transition-opacity duration-500 ${showFilters ? "opacity-100" : "opacity-0"}`} />
              <div className="flex flex-wrap items-end gap-4">
                <VendorFilters
                  filters={tempFilters}
                  onFilterChange={handleFilterChange}
                  onApply={handleApplyFilters}
                />
                {hasActiveFilters && (
                  <div className="flex-shrink-0">
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="h-10 text-sm font-medium text-[#4F46E5] hover:text-[#4338CA] transition-colors whitespace-nowrap"
                    >
                      Clear all
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6 overflow-x-auto">
            <div className="flex flex-col gap-6 w-full">
              {isLoading ? (
                <div className="flex flex-col gap-6">
                  {/* Header skeleton */}
                  <div className="grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] grid-cols-[0.9fr_1.3fr_0.9fr_1fr_1.2fr_1fr_0.8fr]">
                    {[...Array(7)].map((_, idx) => (
                      <ShimmerLoader key={idx} height={16} className="h-4" />
                    ))}
                  </div>
                  <div className="h-px w-full border-b border-[#E9EDF7]" />
                  {/* Rows skeleton */}
                  <div className="flex flex-col gap-6">
                    {[...Array(6)].map((_, rowIdx) => (
                      <div key={rowIdx} className="border-b border-[#F3F4F6] pb-4">
                        <div className="grid w-full items-center gap-6 text-[14px] grid-cols-[0.9fr_1.3fr_0.9fr_1fr_1.2fr_1fr_0.8fr]">
                          <ShimmerLoader height={20} className="h-5" />
                          <div className="flex flex-col gap-2">
                            <ShimmerLoader height={18} className="h-4" />
                            <ShimmerLoader height={14} className="h-3 w-24" />
                          </div>
                          <ShimmerLoader height={18} className="h-4" />
                          <ShimmerLoader height={18} className="h-4" />
                          <ShimmerLoader height={18} className="h-4" />
                          <ShimmerLoader height={18} className="h-4" />
                          <div className="flex items-center justify-end gap-3">
                            {[...Array(3)].map((_, iconIdx) => (
                              <ShimmerLoader key={iconIdx} height={18} width={18} className="h-4 w-4" rounded />
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <VendorsTable
                  vendors={vendors}
                  emptyMessage={emptyMessage}
                  onDeleteClick={handleDeleteClick}
                  onViewBillClick={handleViewBillClick}
                />
              )}
            </div>
          </div>

          <SimplePagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            rowsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onRowsPerPageChange={handleRowsPerPageChange}
            hasNextPage={pagination.hasNextPage}
            hasPreviousPage={pagination.hasPreviousPage}
            topClassName="hidden"
            rightClassName="right-12"
          />
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={vendorToDelete !== null}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        vendorName={vendorToDelete?.vendorName || ''}
        loading={deleteLoading}
      />

      {/* Status Modal */}
      <StatusModal
        isOpen={statusModal.isOpen}
        type={statusModal.type}
        message={statusModal.message}
        onClose={handleStatusModalClose}
        autoClose={statusModal.type === 'success'}
        autoCloseDelay={3000}
      />

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        onExport={handleExport}
        loading={exportLoading}
        showDateFilters={false}
      />
    </DashboardLayout>
  );
}

