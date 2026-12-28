'use client';

import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';

import {
    ExportModal,
    type ExportParams,
    CustomDateModal,
} from '@/app/dashboard/reports/components';
import { getProfitLossReport, type ProfitLossResponse } from './services/profitLossApi';
import { useAuthContext } from '@/context/AuthContext';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '../utils/exportUtils';

const periodFilters = [
    { label: 'Today', value: 'today' },
    { label: 'Yesterday', value: 'yesterday' },
    { label: 'This week', value: 'this_week' },
    { label: 'This month', value: 'this_month' },
    { label: 'This year', value: 'this_year' },
    { label: 'This financial year', value: 'this_financial_year' },
    { label: 'Custom', value: 'custom' },
];

export default function ProfitLossReportPage() {
    const { isInitialized } = useAuthContext();
    const [selectedPeriod, setSelectedPeriod] = useState('this_week');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reportData, setReportData] = useState<ProfitLossResponse | null>(null);
    const [showExportModal, setShowExportModal] = useState(false);
    const [showCustomDateModal, setShowCustomDateModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    const fetchReport = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await getProfitLossReport({
                dateFilter: selectedPeriod,
                startDate: selectedPeriod === 'custom' ? startDate : undefined,
                endDate: selectedPeriod === 'custom' ? endDate : undefined,
            });
            console.log('Profit & Loss Page Received Data:', data);
            setReportData(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred while fetching report data');
        } finally {
            setLoading(false);
        }
    }, [selectedPeriod, startDate, endDate]);

    useEffect(() => {
        if (isInitialized) {
            fetchReport();
        }
    }, [fetchReport, isInitialized]);


    const formatCurrency = (amount?: number) => {
        const currencySymbol = reportData?.currency === 'INR' ? '₹' : reportData?.currency || '₹';
        const safeAmount = typeof amount === 'number' && !isNaN(amount) ? amount : 0;
        const formattedAmount = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safeAmount);
        return (
            <>
                <span style={{ fontFamily: 'Inter, sans-serif' }}>{currencySymbol}</span> {formattedAmount}
            </>
        );
    };

    // String version for export
    const formatCurrencyString = (amount?: number, currency?: string) => {
        const currencySymbol = currency === 'INR' ? '₹' : currency || '₹';
        const safeAmount = typeof amount === 'number' && !isNaN(amount) ? amount : 0;
        const formattedAmount = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safeAmount);
        return `${currencySymbol} ${formattedAmount}`;
    };

    const formatDate = (dateStr?: string) => {
        if (!dateStr) return 'N/A';
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return 'N/A';
        return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    };


    const handleExportClick = () => {
        setShowExportModal(true);
    };

    const handleExport = async (params: ExportParams) => {
        try {
            setExportLoading(true);
            const data = await getProfitLossReport({
                dateFilter: 'custom',
                startDate: params.startDate,
                endDate: params.endDate,
            });

            const storeInfo = JSON.parse(localStorage.getItem('store') || '{}');
            const storeName = storeInfo.storeName || 'Koduvali Furniture';

            const formatDateForExport = (dateStr: string | undefined) => {
                if (!dateStr) return 'N/A';
                const [year, month, day] = dateStr.split('-');
                return `${day}/${month}/${year}`;
            };

            const particulars = data?.particulars || {};
            const exportData: ExportData = {
                storeName,
                dateRange: `${formatDateForExport(params.startDate)} to ${formatDateForExport(params.endDate)}`,
                summary: [
                    { label: 'Sale', value: formatCurrencyString(particulars.sale, data?.currency) },
                    { label: 'Sale Return', value: formatCurrencyString(particulars.saleReturn, data?.currency) },
                    { label: 'Purchase', value: formatCurrencyString(particulars.purchase, data?.currency) },
                    { label: 'Purchase Return', value: formatCurrencyString(particulars.purchaseReturn, data?.currency) },
                    { label: 'Tax Payable', value: formatCurrencyString(particulars.taxPayable, data?.currency) },
                    { label: 'Tax Receivable', value: formatCurrencyString(particulars.taxReceivable, data?.currency) },
                    { label: 'Opening Stock', value: formatCurrencyString(particulars.openingStock, data?.currency) },
                    { label: 'Closing Stock', value: formatCurrencyString(particulars.closingStock, data?.currency) },
                    { label: 'Gross Profit', value: formatCurrencyString(data?.grossProfit, data?.currency) },
                    { label: 'Other Income', value: formatCurrencyString(data?.otherIncome, data?.currency) },
                    { label: 'Indirect Expenses', value: formatCurrencyString(data?.indirectExpenses, data?.currency) },
                    { label: 'Net Profit', value: formatCurrencyString(data?.netProfit, data?.currency) },
                    { label: 'Profit Margin', value: `${(data?.profitMargin ?? 0).toFixed(2)}%` },
                ],
                columns: [{ key: 'particulars', label: 'PARTICULARS' }, { key: 'amount', label: 'AMOUNT' }],
                rows: [
                    { particulars: 'Sale(-)', amount: formatCurrencyString(particulars.sale, data?.currency) },
                    { particulars: 'Cr. Note/Sale Return(-)', amount: formatCurrencyString(particulars.saleReturn, data?.currency) },
                    { particulars: 'Purchase(-)', amount: formatCurrencyString(particulars.purchase, data?.currency) },
                    { particulars: 'Dr. Note/Purchase Return(-)', amount: formatCurrencyString(particulars.purchaseReturn, data?.currency) },
                    { particulars: 'Tax Payable(-)', amount: formatCurrencyString(particulars.taxPayable, data?.currency) },
                    { particulars: 'Tax Receivable(-)', amount: formatCurrencyString(particulars.taxReceivable, data?.currency) },
                    { particulars: 'Opening Stock(-)', amount: formatCurrencyString(particulars.openingStock, data?.currency) },
                    { particulars: 'Closing Stock(+)', amount: formatCurrencyString(particulars.closingStock, data?.currency) },
                    { particulars: 'Gross Profit', amount: formatCurrencyString(data?.grossProfit, data?.currency) },
                    { particulars: 'Other Income(+)', amount: formatCurrencyString(data?.otherIncome, data?.currency) },
                    { particulars: 'Indirect Expenses(-)', amount: formatCurrencyString(data?.indirectExpenses, data?.currency) },
                    { particulars: 'Net Profit', amount: formatCurrencyString(data?.netProfit, data?.currency) },
                ],
            };

            const filename = `Profit_Loss_Report_${params.startDate}_to_${params.endDate}`;

            if (params.fileType === 'pdf') {
                generatePDF(exportData, filename, 'Profit & Loss Report');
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

    return (
        <DashboardLayout>
            <DashboardHeader />
            <div className="flex flex-col gap-6 pb-10">
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[26px] font-bold text-[#0F172A]">Profit And Loss Report</h2>
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-[3px]">
                                {periodFilters.map((period) => (
                                    <button
                                        key={period.value}
                                        onClick={() => {
                                            if (period.value === 'custom') {
                                                setShowCustomDateModal(true);
                                            } else {
                                                setSelectedPeriod(period.value);
                                            }
                                        }}
                                        className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${selectedPeriod === period.value
                                            ? 'bg-[#EEF2FF] text-[#4F46E5] border border-[#E0E7FF]'
                                            : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                                            }`}
                                    >
                                        {period.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mx-auto mt-[24px] mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
                    {/* Period Display and Export Button */}
                    <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-600">
                            {loading ? (
                                <div className="h-5 w-48 bg-gray-200 rounded animate-pulse"></div>
                            ) : reportData ? (
                                <span>
                                    Period: {formatDate(reportData.period?.start)} to {formatDate(reportData.period?.end)}
                                </span>
                            ) : null}
                        </div>
                        <button
                            onClick={handleExportClick}
                            disabled={loading || !reportData}
                            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#4F46E5] px-6 text-sm font-semibold text-white whitespace-nowrap transition-all hover:bg-[#4338CA] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Export
                        </button>
                    </div>

                    {error && (
                        <div className="bg-red-50 text-red-600 p-4 rounded-lg text-sm font-medium">
                            {error}
                        </div>
                    )}

                    {/* Particulars Table */}
                    <div>
                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-gray-50">
                                        <th className="text-left px-6 py-4 text-sm font-semibold text-[#0F172A] border-b border-gray-200">
                                            PARTICULARS
                                        </th>
                                        <th className="text-right px-6 py-4 text-sm font-semibold text-[#0F172A] border-b border-gray-200">
                                            AMOUNT
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <>
                                            {[...Array(12)].map((_, index) => (
                                                <tr key={index} className="border-b border-gray-100">
                                                    <td className="px-6 py-3">
                                                        <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
                                                    </td>
                                                    <td className="px-6 py-3">
                                                        <div className="h-4 bg-gray-200 rounded animate-pulse w-24 ml-auto"></div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </>
                                    ) : reportData ? (
                                        <>
                                            <tr className="border-b border-gray-100 hover:bg-gray-50">
                                                <td className="px-6 py-3 text-sm text-[#0F172A]">Sale(-)</td>
                                                <td className="px-6 py-3 text-sm text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.particulars?.sale)}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 hover:bg-gray-50">
                                                <td className="px-6 py-3 text-sm text-[#0F172A]">Cr. Note/Sale Return(-)</td>
                                                <td className="px-6 py-3 text-sm text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.particulars?.saleReturn)}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 hover:bg-gray-50">
                                                <td className="px-6 py-3 text-sm text-[#0F172A]">Purchase(-)</td>
                                                <td className="px-6 py-3 text-sm text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.particulars?.purchase)}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 hover:bg-gray-50">
                                                <td className="px-6 py-3 text-sm text-[#0F172A]">Dr. Note/Purchase Return(-)</td>
                                                <td className="px-6 py-3 text-sm text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.particulars?.purchaseReturn)}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 hover:bg-gray-50">
                                                <td className="px-6 py-3 text-sm text-[#0F172A]">Tax Payable(-)</td>
                                                <td className="px-6 py-3 text-sm text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.particulars?.taxPayable)}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 hover:bg-gray-50">
                                                <td className="px-6 py-3 text-sm text-[#0F172A]">Tax Receivable(-)</td>
                                                <td className="px-6 py-3 text-sm text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.particulars?.taxReceivable)}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 hover:bg-gray-50">
                                                <td className="px-6 py-3 text-sm text-[#0F172A]">Opening Stock(-)</td>
                                                <td className="px-6 py-3 text-sm text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.particulars?.openingStock)}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-200 hover:bg-gray-50">
                                                <td className="px-6 py-3 text-sm text-[#0F172A]">Closing Stock(+)</td>
                                                <td className="px-6 py-3 text-sm text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.particulars?.closingStock)}
                                                </td>
                                            </tr>
                                            <tr className="bg-[#EEF2FF] border-b border-gray-200">
                                                <td className="px-6 py-4 text-base font-bold text-[#0F172A]">Gross Profit</td>
                                                <td className="px-6 py-4 text-base font-bold text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.grossProfit)}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 hover:bg-gray-50">
                                                <td className="px-6 py-3 text-sm text-[#0F172A]">Other Income(+)</td>
                                                <td className="px-6 py-3 text-sm text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.otherIncome)}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-200 hover:bg-gray-50">
                                                <td className="px-6 py-3 text-sm text-[#0F172A]">Indirect Expenses(-)</td>
                                                <td className="px-6 py-3 text-sm text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.indirectExpenses)}
                                                </td>
                                            </tr>
                                            <tr className="bg-[#EEF2FF]">
                                                <td className="px-6 py-4 text-base font-bold text-[#0F172A]">Net Profit</td>
                                                <td className="px-6 py-4 text-base font-bold text-right text-[#0F172A]">
                                                    {formatCurrency(reportData.netProfit)}
                                                </td>
                                            </tr>
                                        </>
                                    ) : (
                                        <tr>
                                            <td colSpan={2} className="text-center py-8 text-gray-500">
                                                No data available
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Profit Margin */}
                        {/* {loading ? (
                            <div className="mt-4 text-right">
                                <div className="h-5 w-32 bg-gray-200 rounded animate-pulse ml-auto"></div>
                            </div>
                        ) : reportData ? (
                            <div className="mt-4 text-right">
                                <span className="text-sm text-gray-600">
                                    Profit Margin: <span className="font-semibold text-[#0F172A]">{reportData.profitMargin.toFixed(2)}%</span>
                                </span>
                            </div>
                        ) : null} */}
                    </div>
                </div>

                <ExportModal
                    isOpen={showExportModal}
                    onClose={() => setShowExportModal(false)}
                    onExport={handleExport}
                    loading={exportLoading}
                />
                <CustomDateModal
                    isOpen={showCustomDateModal}
                    onClose={() => setShowCustomDateModal(false)}
                    initialStartDate={startDate}
                    initialEndDate={endDate}
                    onApply={(start, end) => {
                        setStartDate(start);
                        setEndDate(end);
                        setSelectedPeriod('custom');
                    }}
                />
            </div>
        </DashboardLayout>
    );
}
