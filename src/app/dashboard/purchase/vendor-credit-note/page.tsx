'use client';

import React, { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { useAuthContext } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { Loader2, Plus } from 'lucide-react';
import VendorCreditNotesTable from './components/VendorCreditNotesTable';
import {
    fetchVendorCreditNotes,
    type VendorCreditNoteListItem,
} from './services/vendorCreditNoteApi';
import { ExportModal, type ExportParams } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { printVendorCreditNote } from './utils/printVendorCreditNote';
import { getStore } from '@/lib/auth';

const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);

const formatDateDisplay = (dateString: string) => {
    if (!dateString) return '';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

const formatDateRangeValue = (dateStr?: string) => {
    if (!dateStr) return '';
    return formatDateDisplay(dateStr);
};

export default function VendorCreditNoteListPage() {
    const { isInitialized } = useAuthContext();
    const router = useRouter();

    const [records, setRecords] = useState<VendorCreditNoteListItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    // Delete confirmation
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; number: string } | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const loadRecords = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);
            const response = await fetchVendorCreditNotes();
            const data = response.data || [];
            setRecords(data);


        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch vendor credit notes');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isInitialized) loadRecords();
    }, [isInitialized, loadRecords]);

    const handlePrint = (id: string) => {
        const record = records.find((r) => r.id === id);
        if (!record) return;
        printVendorCreditNote({
            creditNoteNumber: record.vendorCreditNoteNumber || record.creditNoteNumber,
            creditNoteDate: formatDateDisplay(record.creditNoteDate || record.createdAt),
            vendorName: record.vendorName,
            vendorPhone: record.vendorPhone,
            items: [],
            subTotal: Number(record.totalAmount) || 0,
            totalAmount: Number(record.totalAmount) || 0,
        });
    };

    const handleDeleteRequest = (record: VendorCreditNoteListItem) => {
        setDeleteTarget({ id: record.id, number: record.vendorCreditNoteNumber || record.creditNoteNumber });
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setIsDeleting(true);
            // DELETE endpoint not yet in API service — reload after attempt
            await loadRecords();
        } finally {
            setIsDeleting(false);
            setDeleteTarget(null);
        }
    };

    const handleExport = async (params: ExportParams) => {
        try {
            setExportLoading(true);
            const response = await fetchVendorCreditNotes({
                startDate: params.startDate,
                endDate: params.endDate,
            });
            const data = response.data || [];

            const exportRows = data.map((r) => ({
                date: formatDateDisplay(r.creditNoteDate || r.createdAt),
                creditNoteNumber: r.vendorCreditNoteNumber || r.creditNoteNumber,
                vendor: `${r.vendorName}${r.vendorPhone ? ` (${r.vendorPhone})` : ''}`,
                invoiceNumber: r.purchaseInvoiceNumber || '—',
                totalAmount: `₹ ${formatCurrency(Number(r.totalAmount) || 0)}`,
                availableCredit: `₹ ${formatCurrency(Number(r.availableAmount) || 0)}`,
                status: (r.status || 'draft').charAt(0).toUpperCase() + (r.status || 'draft').slice(1),
            }));

            const totalAmt = data.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0);
            const totalAvailable = data.reduce((s, r) => s + (Number(r.availableAmount) || 0), 0);
            const storeInfo = getStore();

            const exportData: ExportData = {
                storeName: storeInfo?.storeName || 'Koduvali Furniture',
                dateRange: params.startDate && params.endDate
                    ? `${formatDateRangeValue(params.startDate)} to ${formatDateRangeValue(params.endDate)}`
                    : 'All time',
                summary: [
                    { label: 'Total Credit Notes', value: exportRows.length.toString() },
                    { label: 'Total Amount', value: `₹ ${formatCurrency(totalAmt)}` },
                    { label: 'Total Available Credit', value: `₹ ${formatCurrency(totalAvailable)}` },
                ],
                columns: [
                    { key: 'date', label: 'Date' },
                    { key: 'creditNoteNumber', label: 'Credit Note #' },
                    { key: 'vendor', label: 'Vendor Details' },
                    { key: 'invoiceNumber', label: 'Invoice #' },
                    { key: 'totalAmount', label: 'Total Amount' },
                    { key: 'availableCredit', label: 'Available Credit' },
                    { key: 'status', label: 'Status' },
                ],
                rows: exportRows,
            };

            const now = new Date();
            const filename = `vendor-credit-notes-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

            if (params.fileType === 'pdf') {
                generatePDF(exportData, filename, 'Vendor Credit Notes Report');
            } else if (params.fileType === 'xls') {
                generateXLS(exportData, filename);
            } else {
                generateCSV(exportData, filename);
            }
        } catch (err) {
            console.error('Export failed:', err);
        } finally {
            setExportLoading(false);
            setShowExportModal(false);
        }
    };

    if (!isInitialized || isLoading) {
        return (
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex items-center justify-center h-[calc(100vh-100px)]">
                    <Loader2 className="animate-spin w-8 h-8 text-[#4F46E5]" />
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <DashboardHeader />

            <div className="flex flex-col">
                {/* Page Header */}
                <div className="flex flex-col mb-6">
                    <div className="flex flex-row items-center justify-between mt-4">
                        <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px]">
                            Vendor Credit Notes
                        </h1>
                        <button
                            onClick={() => router.push('/dashboard/purchase/vendor-credit-note/new')}
                            className="inline-flex items-center justify-center gap-[6px] rounded-[41px] bg-[#4F46E5] text-[13px] font-semibold text-white hover:bg-[#4F46E5]/90 transition-colors whitespace-nowrap"
                            style={{ height: '36px', padding: '8px 16px' }}
                        >
                            <Plus size={16} className="flex-shrink-0" />
                            <span className="flex-shrink-0">New Credit Note</span>
                        </button>
                    </div>
                </div>

                <div className="flex flex-col gap-6 pr-[28px]">
                {/* Error Banner */}
                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                        {error}
                    </div>
                )}

                {/* Table Card */}
                <div className="bg-white rounded-2xl border border-[#EEF0F4] py-6 overflow-x-auto">
                    <VendorCreditNotesTable
                        records={records}
                        onPrint={handlePrint}
                        onDelete={handleDeleteRequest}
                        onExportClick={() => setShowExportModal(true)}
                    />
                </div>
                </div>
            </div>

            {/* Delete Confirmation */}
            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm px-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-sm flex flex-col gap-6 shadow-xl">
                        <h3 className="text-lg font-bold text-[#1E293B]" style={{ fontFamily: 'DM Sans' }}>
                            Delete Credit Note
                        </h3>
                        <p className="text-sm text-[#64748B]" style={{ fontFamily: 'DM Sans' }}>
                            Are you sure you want to delete <strong>{deleteTarget.number}</strong>? This action cannot be undone.
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setDeleteTarget(null)}
                                disabled={isDeleting}
                                className="px-6 py-2 rounded-[27px] bg-gray-100 text-[#1E293B] font-semibold text-sm hover:bg-gray-200 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDelete}
                                disabled={isDeleting}
                                className="px-6 py-2 rounded-[27px] bg-[#4F46E5] text-white font-semibold text-sm hover:bg-[#4338CA] transition-colors disabled:opacity-50"
                            >
                                {isDeleting ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Export Modal */}
            <ExportModal
                isOpen={showExportModal}
                onClose={() => setShowExportModal(false)}
                onExport={handleExport}
                loading={exportLoading}
            />
        </DashboardLayout>
    );
}
