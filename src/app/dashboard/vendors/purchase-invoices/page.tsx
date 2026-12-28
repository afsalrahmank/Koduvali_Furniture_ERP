'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { useAuthContext } from '@/context/AuthContext';
import { fetchPurchaseInvoices, type PurchaseInvoiceApiResponse } from '@/app/dashboard/purchase/invoice/services/purchaseInvoiceApi';
import { getVendorById } from '../services/vendorApi';
import { SimplePagination } from '@/app/dashboard/sale/invoice/components/SimplePagination';
import ShimmerLoader from '@/app/dashboard/components/ShimmerLoader';
import { PaymentForm, type PaymentFormData } from '@/app/dashboard/customers/components/PaymentForm';
import { createPaymentOut } from '../services/paymentApi';
import StatusModal from '@/components/StatusModal';
import { useAuth } from '@/hooks/useAuth';
import { ReportSearchActions, ExportModal, type ExportParams } from '@/app/dashboard/reports/components';
import { PurchaseInvoiceFilters, type PurchaseInvoiceFiltersType } from '@/app/dashboard/purchase/invoice/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { getStore } from '@/lib/auth';

function VendorPurchaseInvoicesContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const vendorId = searchParams?.get('vendorId');
    const urlVendorName = searchParams?.get('vendorName');
    const { isInitialized } = useAuthContext();
    const { user } = useAuth();

    const [vendorName, setVendorName] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [invoices, setInvoices] = useState<PurchaseInvoiceApiResponse[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Filter States
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<PurchaseInvoiceFiltersType>({});
    const [tempFilters, setTempFilters] = useState<PurchaseInvoiceFiltersType>({});

    // Payment States
    const [openPaymentFormId, setOpenPaymentFormId] = useState<string | null>(null);
    const [isSavingPayment, setIsSavingPayment] = useState(false);
    const [paymentError, setPaymentError] = useState<string | null>(null);
    const [statusModal, setStatusModal] = useState<{
        isOpen: boolean;
        type: "success" | "error";
        message: string;
    }>({
        isOpen: false,
        type: "success",
        message: "",
    });

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
    });

    // Export States
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    useEffect(() => {
        if (!isInitialized || !vendorId) return;

        if (urlVendorName) {
            setVendorName(decodeURIComponent(urlVendorName));
            return;
        }

        const fetchVendorDetails = async () => {
            try {
                const vendor = await getVendorById(vendorId);
                setVendorName(vendor.vendorName);
            } catch (err) {
                console.error('Error fetching vendor details:', err);
            }
        };

        fetchVendorDetails();
    }, [isInitialized, vendorId, urlVendorName]);

    const loadInvoices = useCallback(async () => {
        if (!vendorId) return;

        try {
            setIsLoading(true);
            setError(null);

            const response = await fetchPurchaseInvoices({
                vendorId,
                search: searchQuery,
                page: currentPage,
                limit: itemsPerPage,
                status: filters.status || undefined,
                paymentStatus: filters.paymentStatus || undefined,
                startDate: filters.startDate || undefined,
                endDate: filters.endDate || undefined,
                sortBy: 'date',
                sortOrder: 'desc',
            });

            const safeData = Array.isArray(response.data) ? response.data : [];
            const safePagination = response.pagination ?? {
                page: currentPage,
                limit: itemsPerPage,
                total: safeData.length,
                totalPages: 1,
            };

            setInvoices(safeData);
            setPagination({
                ...safePagination,
                hasNextPage: safePagination.hasNextPage ?? (safePagination.page < safePagination.totalPages),
                hasPreviousPage: safePagination.hasPreviousPage ?? (safePagination.page > 1),
            });
        } catch (err) {
            console.error('Error fetching purchase invoices:', err);
            setError(err instanceof Error ? err.message : 'Failed to load invoices');
        } finally {
            setIsLoading(false);
        }
    }, [vendorId, searchQuery, currentPage, itemsPerPage, filters]);

    useEffect(() => {
        if (!isInitialized) return;
        loadInvoices();
    }, [loadInvoices, isInitialized]);

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    const handleRowsPerPageChange = (rows: number) => {
        setItemsPerPage(rows);
        setCurrentPage(1);
    };

    // Sync tempFilters when filters change externally (e.g., clear all)
    useEffect(() => {
        setTempFilters({ ...filters });
    }, [filters]);

    const handleFilterChange = (key: keyof PurchaseInvoiceFiltersType, value: string) => {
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
        const resetFilters = {};
        setTempFilters(resetFilters);
        setFilters(resetFilters);
        setCurrentPage(1);
    };

    const hasActiveFilters = Boolean(
        filters.paymentStatus ||
        filters.startDate ||
        filters.endDate
    );

    const handleBack = () => {
        router.push('/dashboard/vendors');
    };

    const handleSettleNowClick = (invoiceId: string) => {
        setOpenPaymentFormId(openPaymentFormId === invoiceId ? null : invoiceId);
        setPaymentError(null);
    };

    const handleStatusModalClose = () => {
        setStatusModal({ isOpen: false, type: "success", message: "" });
    };

    const handleSavePayment = async (
        invoiceId: string,
        paymentData: PaymentFormData
    ) => {
        if (!vendorId) return;

        try {
            setIsSavingPayment(true);
            setPaymentError(null);

            const invoice = invoices.find((inv) => inv.id === invoiceId);
            if (!invoice) throw new Error("Invoice not found");

            // Helper to map UI methods back to API expected values
            const mapPaymentMethodToApi = (
                method: PaymentFormData["paymentMethod"]
            ): "upi" | "card" | "cash" | "check" | "bnpl" => {
                const methodMap: Record<string, "upi" | "card" | "cash" | "check" | "bnpl"> = {
                    UPI: "upi",
                    Card: "card",
                    Cash: "cash",
                    Cheque: "check",
                    BNPL: "bnpl",
                    Both: "cash", // Fallback for mixed (primary)
                };
                return methodMap[method] || "cash";
            };

            const now = new Date();
            const paymentDate = now.toISOString().split("T")[0];
            const paymentTime = now.toISOString();

            if (paymentData.paymentMethod === "Both") {
                // Handle Split Payment
                const paymentBreakdown: Array<{
                    method: string;
                    amount: number;
                    transactionId?: string;
                    checkNumber?: string;
                    upiId?: string;
                    paymentDate?: string;
                }> = [];
                const paymentMethods: string[] = [];

                // Breakdown Logic (mirrors CustomerReport)
                if (paymentData.cashAmount) {
                    const val = parseFloat(paymentData.cashAmount.replace(/[₹,\s]/g, ""));
                    if (val > 0) {
                        paymentBreakdown.push({ method: "cash", amount: val, paymentDate: paymentTime });
                        paymentMethods.push("cash");
                    }
                }
                if (paymentData.upiAmount) {
                    const val = parseFloat(paymentData.upiAmount.replace(/[₹,\s]/g, ""));
                    if (val > 0) {
                        paymentBreakdown.push({
                            method: "upi",
                            amount: val,
                            transactionId: paymentData.upiTransactionId,
                            upiId: paymentData.upiTransactionId,
                            paymentDate: paymentTime
                        });
                        paymentMethods.push("upi");
                    }
                }
                if (paymentData.cardAmount) {
                    const val = parseFloat(paymentData.cardAmount.replace(/[₹,\s]/g, ""));
                    if (val > 0) {
                        paymentBreakdown.push({
                            method: "card",
                            amount: val,
                            transactionId: paymentData.cardTransactionId,
                            paymentDate: paymentTime
                        });
                        paymentMethods.push("card");
                    }
                }
                if (paymentData.chequeAmount) {
                    const val = parseFloat(paymentData.chequeAmount.replace(/[₹,\s]/g, ""));
                    if (val > 0) {
                        paymentBreakdown.push({
                            method: "check",
                            amount: val,
                            checkNumber: paymentData.chequeRefNoBoth,
                            paymentDate: paymentTime
                        });
                        paymentMethods.push("check");
                    }
                }
                // BNPL and Custom methods logic can be added here if needed, keeping simple for now based on snippet

                if (paymentBreakdown.length === 0) throw new Error("Please enter at least one payment amount");

                const totalAmount = paymentBreakdown.reduce((sum, item) => sum + item.amount, 0);

                await createPaymentOut({
                    amount: totalAmount,
                    paymentMethod: "cash", // Primary as cash for mixed
                    paymentMethods,
                    paymentBreakdown,
                    paymentDate,
                    paymentTime,
                    vendorId,
                    purchaseInvoiceId: invoiceId,
                    vendorName: vendorName,
                    vendorPhone: invoice.vendor?.contactNumber || "",
                    receiverName: paymentData.receiverName,
                    receiverPhone: paymentData.receiverPhone,
                    givenBy: user?.username || "",
                    remarks: paymentData.notes || "",
                });

                setStatusModal({
                    isOpen: true,
                    type: "success",
                    message: `Payment of ₹${totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} recorded successfully.`,
                });

            } else {
                // Single Payment
                const amount = parseFloat(paymentData.paymentAmount.replace(/[₹,\s]/g, ""));
                if (isNaN(amount) || amount <= 0) throw new Error("Invalid payment amount");

                const apiMethod = mapPaymentMethodToApi(paymentData.paymentMethod);

                await createPaymentOut({
                    amount,
                    paymentMethod: apiMethod,
                    paymentDate,
                    paymentTime,
                    vendorId,
                    purchaseInvoiceId: invoiceId,
                    vendorName: vendorName,
                    vendorPhone: invoice.vendor?.contactNumber || "",
                    receiverName: paymentData.receiverName,
                    receiverPhone: paymentData.receiverPhone,
                    givenBy: user?.username || "",
                    remarks: paymentData.notes || "",
                    transactionId: (apiMethod === 'upi' || apiMethod === 'card') ? paymentData.transactionId : undefined,
                    checkNumber: (apiMethod === 'check') ? paymentData.chequeRefNo : undefined,
                });

                setStatusModal({
                    isOpen: true,
                    type: "success",
                    message: `Payment of ₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} recorded successfully.`,
                });
            }

            setOpenPaymentFormId(null);
            setPaymentError(null);
            loadInvoices(); // Refresh list

        } catch (err) {
            console.error("Error saving payment:", err);
            const msg = err instanceof Error ? err.message : "Failed to save payment";
            setPaymentError(msg);
            setStatusModal({ isOpen: true, type: "error", message: msg });
        } finally {
            setIsSavingPayment(false);
        }
    };

    const handleExport = async (params: ExportParams) => {
        if (!vendorId) return;
        try {
            setExportLoading(true);
            setError(null);

            // Fetch all invoices for this vendor for export
            const response = await fetchPurchaseInvoices({
                vendorId,
                search: searchQuery || undefined,
                status: filters.status || undefined,
                paymentStatus: filters.paymentStatus || undefined,
                startDate: filters.startDate || undefined,
                endDate: filters.endDate || undefined,
                sortBy: 'date',
                sortOrder: 'desc',
                page: 1,
                limit: pagination.total || 1000,
            });

            const store = getStore();
            const storeName = store?.storeName || 'Koduvali Furniture';

            // Calculate totals for summary
            const totalAmountSum = response.data.reduce((sum, inv) => sum + parseFloat(String(inv.totalAmount || 0)), 0);
            const paidAmountSum = response.data.reduce((sum, inv) => sum + parseFloat(String(inv.paidAmount || 0)), 0);
            const balanceAmountSum = response.data.reduce((sum, inv) => sum + parseFloat(String(inv.balanceAmount || 0)), 0);

            const exportData: ExportData = {
                storeName,
                dateRange: params.startDate && params.endDate ? `${params.startDate} to ${params.endDate}` : 'All Invoices',
                summary: [
                    { label: 'Total Invoices', value: response.pagination?.total?.toString() || response.data.length.toString() },
                    { label: 'Total Amount', value: `₹ ${totalAmountSum.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` },
                    { label: 'Total Paid', value: `₹ ${paidAmountSum.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` },
                    { label: 'Total Balance Due', value: `₹ ${balanceAmountSum.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` },
                ],
                columns: [
                    { key: 'invoiceNumber', label: 'Invoice No.' },
                    { key: 'invoiceDate', label: 'Date' },
                    { key: 'totalAmount', label: 'Total Amount' },
                    { key: 'paidAmount', label: 'Paid Amount' },
                    { key: 'balanceAmount', label: 'Balance Due' },
                ],
                rows: response.data.map(invoice => ({
                    invoiceNumber: invoice.invoiceNumber,
                    invoiceDate: new Date(invoice.invoiceDate).toLocaleDateString('en-GB'),
                    totalAmount: `₹ ${parseFloat(String(invoice.totalAmount)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
                    paidAmount: `₹ ${parseFloat(String(invoice.paidAmount)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
                    balanceAmount: `₹ ${parseFloat(String(invoice.balanceAmount)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
                }))
            };

            const filename = `${vendorName}_PurchaseInvoices_${new Date().toISOString().split('T')[0]}`;

            if (params.fileType === 'csv') generateCSV(exportData, filename);
            else if (params.fileType === 'xls') generateXLS(exportData, filename);
            else if (params.fileType === 'pdf') generatePDF(exportData, filename, `${vendorName}'s Purchase Invoices`);

            setShowExportModal(false);
        } catch (err) {
            console.error('Error exporting vendor invoices:', err);
            setError(err instanceof Error ? err.message : 'Failed to export invoices');
        } finally {
            setExportLoading(false);
        }
    };

    return (
        <DashboardLayout>
            <DashboardHeader />
            <div className="flex flex-col gap-6 pb-10">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <h2 className="text-[24px] font-bold text-[#1E293B] leading-6 tracking-[-0.02em]">
                            {vendorName ? `${vendorName}'s Purchase Invoices` : 'Vendor Purchase Invoices'}
                        </h2>
                    </div>
                    <button
                        onClick={handleBack}
                        className="inline-flex items-center justify-center gap-[6px] rounded-[41px] bg-[#4F46E5] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[#4F46E5]/90 transition-colors"
                    >
                        <ArrowLeft size={18} />
                        Go back
                    </button>
                </div>

                {/* Content Card */}
                <div className="mx-auto mt-[24px] mb-[80px] relative flex w-full max-w-[1180px] flex-col gap-[60px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
                    {/* Search & Actions */}
                    <div className="flex flex-col gap-6">
                        <ReportSearchActions
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            placeholder="Search by invoice number"
                            onFilterClick={() => setShowFilters((prev) => !prev)}
                            onExportClick={() => setShowExportModal(true)}
                            isFilterActive={hasActiveFilters || showFilters}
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
                                    <PurchaseInvoiceFilters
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
                    </div>

                    {/* Table */}
                    <div className="flex flex-col gap-4">
                        {/* Header */}
                        <div className="flex items-center justify-between w-full text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px]">
                            <div className="w-[150px]">Invoice No.</div>
                            <div className="w-[150px]">Date</div>
                            <div className="w-[150px]">Total Amount</div>
                            <div className="w-[150px]">Paid Amount</div>
                            <div className="w-[150px]">Balance Due</div>
                            <div className="w-[100px] text-right">Action</div>
                        </div>

                        <div className="h-px w-full border-b border-[#E9EDF7]" />

                        {/* Rows */}
                        <div className="flex flex-col gap-4">
                            {isLoading ? (
                                <div className="flex flex-col gap-4">
                                    {[...Array(6)].map((_, idx) => (
                                        <div key={idx} className="flex items-center justify-between w-full text-[14px] py-2 border-b border-[#F3F4F6]">
                                            <div className="w-[150px]"><ShimmerLoader height={20} className="w-[100px]" /></div>
                                            <div className="w-[150px]"><ShimmerLoader height={20} className="w-[100px]" /></div>
                                            <div className="w-[150px]"><ShimmerLoader height={20} className="w-[80px]" /></div>
                                            <div className="w-[150px]"><ShimmerLoader height={20} className="w-[80px]" /></div>
                                            <div className="w-[150px]"><ShimmerLoader height={20} className="w-[80px]" /></div>
                                            <div className="w-[100px] flex justify-end"><ShimmerLoader height={20} className="w-[20px]" /></div>
                                        </div>
                                    ))}
                                </div>
                            ) : error ? (
                                <div className="py-10 text-center text-sm text-red-500">
                                    {error}
                                </div>
                            ) : invoices.length === 0 ? (
                                <div className="py-10 text-center text-sm text-[#9CA3AF]">
                                    No purchase invoices found.
                                </div>
                            ) : (
                                invoices.map((invoice) => (
                                    <div
                                        key={invoice.id}
                                        className="flex flex-col group cursor-pointer"
                                        onClick={() => router.push(`/dashboard/purchase/invoice/${invoice.id}`)}
                                    >
                                        <div className="flex items-center justify-between w-full text-[14px] py-2 border-b border-[#F3F4F6] transition-colors group-hover:bg-gray-50/80 rounded-lg px-2 -mx-2">
                                            <div
                                                className="w-[150px] font-bold text-[#4F46E5] hover:underline underline-offset-4 decoration-2 decoration-[#4F46E5]/30 transition-all"
                                                title="View Invoice Details"
                                            >
                                                {invoice.invoiceNumber}
                                            </div>
                                            <div className="w-[150px] text-[#1E293B]">
                                                {new Date(invoice.invoiceDate).toLocaleDateString('en-GB')}
                                            </div>
                                            <div className="w-[150px] font-bold text-[#1E293B]">
                                                {`₹ ${parseFloat(String(invoice.totalAmount)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                                            </div>
                                            <div className="w-[150px] font-bold text-[#10B981]">
                                                {`₹ ${parseFloat(String(invoice.paidAmount)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                                            </div>
                                            <div className={`w-[150px] font-bold ${Number(invoice.balanceAmount ?? 0) > 0 ? "text-[#DC2626]" : "text-[#94A3B8]"}`}>
                                                {`₹ ${parseFloat(String(invoice.balanceAmount)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                                            </div>
                                            <div className="w-[100px] flex justify-end">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleSettleNowClick(invoice.id);
                                                    }}
                                                    disabled={invoice.paymentStatus !== 'unpaid'}
                                                    className="inline-flex items-center justify-center gap-[10px] rounded-[25px] bg-[#4F46E5] px-4 py-2 text-[10px] font-semibold leading-[13px] text-white hover:bg-[#4F46E5]/90 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    Settle Now
                                                </button>
                                            </div>
                                        </div>

                                        {/* Payment Form Expansion */}
                                        <div
                                            className={`grid transition-[grid-template-rows,opacity] duration-[400ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${openPaymentFormId === invoice.id
                                                ? "grid-rows-[1fr] opacity-100"
                                                : "grid-rows-[0fr] opacity-0"
                                                }`}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <div className="overflow-hidden min-h-0">
                                                {openPaymentFormId === invoice.id && (
                                                    <div className="mt-4 mb-4">
                                                        <PaymentForm
                                                            invoiceNumber={invoice.invoiceNumber}
                                                            totalAmountDue={String(invoice.balanceAmount)}
                                                            onClose={() => setOpenPaymentFormId(null)}
                                                            onSave={(data) => handleSavePayment(invoice.id, data)}
                                                            isLoading={isSavingPayment}
                                                            error={paymentError}
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))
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

                <StatusModal
                    isOpen={statusModal.isOpen}
                    type={statusModal.type}
                    message={statusModal.message}
                    onClose={handleStatusModalClose}
                    autoClose={statusModal.type === "success"}
                    autoCloseDelay={3000}
                />

                <ExportModal
                    isOpen={showExportModal}
                    onClose={() => setShowExportModal(false)}
                    onExport={handleExport}
                    loading={exportLoading}
                    showDateFilters={false}
                />
            </div>
        </DashboardLayout>
    );
}

export default function VendorPurchaseInvoicesPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <VendorPurchaseInvoicesContent />
        </Suspense>
    );
}
