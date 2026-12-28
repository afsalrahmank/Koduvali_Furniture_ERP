'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { PaymentContent } from '../../components/PaymentContent';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardHeader from '../../components/DashboardHeader';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { getPaymentOuts, getAllPaymentOuts, getPaymentOutById, PaymentInRecord } from '../../customers/services/paymentApi';
import { PaymentOutTable } from './components/PaymentOutTable';
import { SimplePagination } from '../../sale/quotation/components/SimplePagination';
import { ReportSearchActions, ExportModal } from '../../reports/components';
import type { ExportParams } from '../../reports/components/ExportModal';
import { generateCSV, generateXLS, generatePDF } from '../../reports/utils/exportUtils';
import { getStore } from '@/lib/auth';
import StatusModal from '@/components/StatusModal';
import { useAuthContext } from '@/context/AuthContext';
import { useSettingsContext } from '../../settings/context/SettingsContext';
import { printSaleInvoice } from '../../sale/new/utils/printInvoice';
import { numberToWords } from '../../settings/invoice-options/templates/utils/numberToWords';
import { TemplateId } from '../../settings/invoice-options/templates/types';

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

function PaymentOutPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isInitialized } = useAuthContext();

  const vendorId = searchParams?.get('vendorId');
  const customerId = searchParams?.get('customerId');

  const [isAddingNew, setIsAddingNew] = useState(false);
  const [payments, setPayments] = useState<PaymentInRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // States for filtering & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [sortBy, setSortBy] = useState<string>('paymentDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [statusModal, setStatusModal] = useState<{
    isOpen: boolean;
    type: 'success' | 'error';
    message: string;
  }>({
    isOpen: false,
    type: 'success',
    message: '',
  });

  const loadPayments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getPaymentOuts({
        page: currentPage,
        limit: itemsPerPage,
        search: searchQuery || undefined,
        sortBy,
        sortOrder,
        vendorId: vendorId || undefined,
        customerId: customerId || undefined,
      });
      console.log("Payment Out listing response:", response);
      const recordData = response.data || (Array.isArray(response) ? response : []);
      setPayments(recordData);
      setPagination(response.pagination || null);
    } catch (err: unknown) {
      console.error('Failed to load payments:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to load payment records';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, itemsPerPage, searchQuery, sortBy, sortOrder, vendorId, customerId]);

  // Initial load
  useEffect(() => {
    if (isInitialized && !isAddingNew) {
      loadPayments();
    }
  }, [loadPayments, isAddingNew, isInitialized]);

  // Reset to page 1 on search
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Sync state to URL
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (currentPage > 1) params.set('page', currentPage.toString());
    if (itemsPerPage !== 10) params.set('limit', itemsPerPage.toString());
    if (sortBy !== 'paymentDate') params.set('sortBy', sortBy);
    if (sortOrder !== 'desc') params.set('sortOrder', sortOrder);
    if (vendorId) params.set('vendorId', vendorId);
    if (customerId) params.set('customerId', customerId);

    const queryString = params.toString();
    const url = queryString ? `${pathname}?${queryString}` : pathname;

    router.replace(url, { scroll: false });
  }, [searchQuery, currentPage, itemsPerPage, pathname, router, sortBy, sortOrder, vendorId, customerId]);

  const handleRowsPerPageChange = (newLimit: number) => {
    setItemsPerPage(newLimit);
    setCurrentPage(1);
  };

  const handleSort = (key: string, order: 'asc' | 'desc') => {
    setSortBy(key);
    setSortOrder(order);
  };

  const { invoiceSettings, printSettings } = useSettingsContext();

  const handlePrint = async (id: string) => {
    try {
      setPrintingId(id);
      const payment = await getPaymentOutById(id);

      if (!payment) {
        throw new Error('Payment record not found');
      }

      // Preparation for printing
      const getLogoDataUrl = (logoBase64?: string): string | undefined => {
        if (!logoBase64) return undefined;
        if (logoBase64.startsWith("data:")) return logoBase64;
        return `data:image/png;base64,${logoBase64}`;
      };

      const template = (invoiceSettings?.invoiceTemplate || 'template1') as TemplateId;

      const printItems = payment.paymentBreakdown ? payment.paymentBreakdown.map((item: { method: string; amount: number; transactionId?: string; upiId?: string; checkNumber?: string }) => ({
        itemName: `${item.method.toUpperCase()} Payment ${item.transactionId || item.upiId || item.checkNumber || ''}`,
        quantity: 1,
        rate: item.amount,
        amount: item.amount,
      })) : [{
        itemName: `${(payment.paymentMethod || 'Payment').toUpperCase()}`,
        quantity: 1,
        rate: payment.amount,
        amount: payment.amount,
      }];

      const invoiceProps = {
        // Company info from settings
        companyName: invoiceSettings?.saleInvoiceShowCompanyName ? invoiceSettings.saleInvoicePrintCompanyName : undefined,
        companyLogo: invoiceSettings?.saleInvoiceShowCompanyLogo ? getLogoDataUrl(invoiceSettings.saleInvoicePrintCompanyLogo) : undefined,
        companyAddress: invoiceSettings?.saleInvoiceShowCompanyAddress ? invoiceSettings.saleInvoicePrintCompanyAddress : undefined,
        companyEmail: invoiceSettings?.saleInvoiceShowCompanyEmail ? invoiceSettings.saleInvoicePrintCompanyEmail : undefined,
        companyPhone: invoiceSettings?.saleInvoiceShowCompanyPhone ? invoiceSettings.saleInvoicePrintCompanyPhone : undefined,
        companyGstin: invoiceSettings?.saleInvoiceShowCompanyGstNumber ? invoiceSettings.saleInvoicePrintCompanyGstNumber : undefined,

        primaryColor: invoiceSettings?.invoicePrimaryColor,
        paperSize: printSettings?.printPaperSize,
        orientation: printSettings?.printOrientation as 'portrait' | 'landscape',
        endingNote: invoiceSettings?.invoiceEndingNote,
        paperType: invoiceSettings?.invoicePaperType,
        extraSpaceTop: invoiceSettings?.invoiceExtraSpaceTop,

        visibleColumns: ["itemName", "qty", "rate", "amount"],
        documentTitle: "PAYMENT VOUCHER",

        invoiceNumber: payment.paymentNumber,
        invoiceDate: payment.paymentDate,
        customerName: payment.customerName || payment.vendorName || payment.customer?.customerName || payment.vendor?.vendorName || payment.partyName || '—',
        customerPhone: payment.customerPhone || payment.vendorPhone || payment.customer?.contactNumber || payment.vendor?.contactNumber || payment.partyPhone || '—',
        customerAddress: payment.customer?.address || payment.vendor?.address || '—',

        items: printItems,
        subTotal: payment.amount,
        total: payment.amount,
        totalInWords: numberToWords(payment.amount),

        remarks: payment.remarks || '',
        paymentMode: payment.paymentMethod || (payment.paymentBreakdown?.[0]?.method) || 'Cash',
      };

      printSaleInvoice(template, invoiceProps);
    } catch (err) {
      console.error('Print failed:', err);
      setStatusModal({
        isOpen: true,
        type: 'error',
        message: 'Failed to print payment voucher',
      });
    } finally {
      setPrintingId(null);
    }
  };

  const handleExport = async (params: ExportParams) => {
    try {
      setExportLoading(true);
      const allPayments = await getAllPaymentOuts({
        search: searchQuery || undefined,
        sortBy,
        sortOrder,
        vendorId: vendorId || undefined,
        customerId: customerId || undefined,
      });

      const store = getStore();
      const exportData = {
        storeName: store?.storeName || 'Koduvali Furniture',
        dateRange: params.startDate && params.endDate ? `${params.startDate} to ${params.endDate}` : 'All Time',
        summary: [
          { label: 'Total Records', value: allPayments.length.toString() },
          { label: 'Total Amount', value: `₹ ${allPayments.reduce((sum, p) => sum + (p.amount || 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` }
        ],
        columns: [
          { key: 'date', label: 'Date' },
          { key: 'paymentNumber', label: 'Payment No' },
          { key: 'partyName', label: 'Party Name' },
          { key: 'method', label: 'Method' },
          { key: 'amount', label: 'Amount' },
          { key: 'status', label: 'Status' },
        ],
        rows: allPayments.map(p => ({
          date: new Date(p.paymentDate).toLocaleDateString('en-IN'),
          paymentNumber: p.paymentNumber,
          partyName: p.customerName || p.vendorName || p.customer?.customerName || p.vendor?.vendorName || p.partyName || '—',
          method: p.paymentMethod || p.paymentMethods?.join(', ') || '—',
          amount: `₹ ${Number(p.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
          status: 'Success'
        }))
      };

      const filename = `PaymentOut_${new Date().toISOString().split('T')[0]}`;

      if (params.fileType === 'csv') {
        generateCSV(exportData, filename);
      } else if (params.fileType === 'xls') {
        generateXLS(exportData, filename);
      } else if (params.fileType === 'pdf') {
        generatePDF(exportData, filename, 'PAYMENT OUT RECORDS');
      }

      setShowExportModal(false);
    } catch (err) {
      console.error('Export failed:', err);
      setStatusModal({
        isOpen: true,
        type: 'error',
        message: 'Failed to export payment records',
      });
    } finally {
      setExportLoading(false);
    }
  };

  if (isAddingNew) {
    return (
      <DashboardLayout>
        <DashboardHeader />
        <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-2 pt-0 pb-8">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[26px] font-bold text-[#0F172A]">Create Payment Out</h2>
            </div>
          </div>
          <div className="flex w-full items-center justify-center">
            <PaymentContent
              type="OUT"
              onCancel={() => {
                setIsAddingNew(false);
                loadPayments();
              }}
            />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-2 pb-10">

        <div className="sticky top-[80px] lg:top-[92px] z-10 bg-[#F6F7FB] flex flex-col gap-3 pt-0 pb-4 -mx-1 px-1">
          <div className="flex items-center justify-between">
            <h2 className="text-[26px] font-bold text-[#0F172A]">Payment Out records</h2>
          </div>
        </div>

        <div className="mx-auto mt-2 mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">

          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-6">
              <ReportSearchActions
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                placeholder="Search by payment no or vendor..."
                onExportClick={() => setShowExportModal(true)}
                showActionButton={true}
                actionButtonLabel="Add Payment Out"
                onActionClick={() => setIsAddingNew(true)}
              />
            </div>

            {error && (
              <div className="rounded-md bg-red-50 p-4">
                <div className="flex">
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">Error loading payments</h3>
                    <div className="mt-2 text-sm text-red-700">
                      <p>{error}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <PaymentOutTable
              records={payments}
              isLoading={isLoading}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={handleSort}
              onPrint={handlePrint}
              printingId={printingId}
            />

            {pagination && (
              <SimplePagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                rowsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onRowsPerPageChange={handleRowsPerPageChange}
                hasNextPage={pagination.hasNextPage}
                hasPreviousPage={pagination.hasPreviousPage}
                showTopControls={false}
              />
            )}
          </div>

        </div>
      </div>

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        onExport={handleExport}
        loading={exportLoading}
        showDateFilters={false}
      />

      <StatusModal
        isOpen={statusModal.isOpen}
        type={statusModal.type}
        message={statusModal.message}
        onClose={() => setStatusModal(prev => ({ ...prev, isOpen: false }))}
        autoClose={statusModal.type === 'success'}
        autoCloseDelay={3000}
      />
    </DashboardLayout>
  );
}

export default function PaymentOutPage() {
  return (
    <Suspense fallback={
      <DashboardLayout>
        <DashboardHeader />
        <div className="flex h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#4F46E5] border-t-transparent shadow-lg" />
        </div>
      </DashboardLayout>
    }>
      <PaymentOutPageContent />
    </Suspense>
  );
}