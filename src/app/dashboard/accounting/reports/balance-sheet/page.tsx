'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { DashboardProvider } from '@/app/dashboard/context/DashboardContext';
import { ReportTable, type ReportColumn, ExportModal, ReportSearchActions, type ExportParams } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { getBalanceSheetReport, BalanceSheetReport, BSAccount } from '../services/accountingReportsApi';
import { useAuthContext } from '@/context/AuthContext';

const GRID_TEMPLATE = "grid-cols-[2.5fr_1fr]";

const BalanceSheetReportPage = () => {
    const { isInitialized } = useAuthContext();
    const [isLoading, setIsLoading] = useState(true);
    const [report, setReport] = useState<BalanceSheetReport | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [searchInput, setSearchInput] = useState('');
    const [showFilters, setShowFilters] = useState(false);

    const [filters, setFilters] = useState({ endDate: new Date().toISOString().split('T')[0] });
    const [tempFilters, setTempFilters] = useState(filters);
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    const fetchData = useCallback(async (activeFilters: typeof filters) => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await getBalanceSheetReport(activeFilters);
            console.log('[Balance Sheet] API Response:', data);

            const normalized: BalanceSheetReport = {
                asOfDate: data?.asOfDate || activeFilters.endDate,
                assets: data?.assets || [],
                totalAssets: data?.totalAssets || 0,
                liabilities: data?.liabilities || [],
                totalLiabilities: data?.totalLiabilities || 0,
                equity: data?.equity || [],
                totalEquity: data?.totalEquity || 0,
                isBalanced: !!data?.isBalanced
            };
            setReport(normalized);
        } catch (err: unknown) {
            console.error('[Balance Sheet] Error:', err);
            setError(err instanceof Error ? err.message : 'Failed to load report');
            setReport(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isInitialized) fetchData(filters);
    }, [isInitialized, filters, fetchData]);

    useEffect(() => {
        const timer = setTimeout(() => {
            // Apply search locally, no need to trigger api fetch if we don't pass search to api
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const formatAmount = (amt: number | undefined) => {
        if (amt === undefined || amt === 0) return '—';
        return `${amt < 0 ? '-' : ''}₹ ${Math.abs(amt).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const flatRows = useMemo(() => {
        if (!report) return [];
        const search = searchInput.toLowerCase();
        const all = [
            ...report.assets.map(r => ({ ...r, category: 'Asset' })),
            ...report.liabilities.map(r => ({ ...r, category: 'Liability' })),
            ...report.equity.map(r => ({ ...r, category: 'Equity' }))
        ];
        return all.filter(r =>
            r.accountName.toLowerCase().includes(search) ||
            (r.accountCode && r.accountCode.toLowerCase().includes(search))
        );
    }, [report, searchInput]);

    const columns: ReportColumn<BSAccount & { category: string }>[] = [
        {
            key: 'account',
            label: 'Account Details',
            render: (r) => (
                <div className="flex flex-col gap-0.5 max-w-[240px]">
                    <span className="text-[14px] font-medium text-[#1E293B] truncate" title={r.accountName}>{r.accountName}</span>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">{r.accountCode}</span>
                        <span className="px-1.2 py-0.3 rounded-sm bg-gray-50 text-[9px] font-medium text-[#94A3B8] border border-gray-100 uppercase tracking-[0.05em]">
                            {r.category}
                        </span>
                    </div>
                </div>
            )
        },
        {
            key: 'amount',
            label: 'Balance',
            align: 'right',
            render: (r) => <span className="text-[14px] font-semibold text-[#0F172A]">{formatAmount(r.amount)}</span>
        }
    ];

    const handleExport = async (params: ExportParams) => {
        if (!report) return;
        try {
            setExportLoading(true);

            const storeInfo = JSON.parse(typeof window !== 'undefined' ? localStorage.getItem('store') || '{}' : '{}');
            const storeName = storeInfo.storeName || 'Koduvali Furniture';

            const exportData: ExportData = {
                storeName,
                dateRange: `As of ${report.asOfDate || filters.endDate}`,
                summary: [
                    { label: 'Total Assets', value: formatAmount(report.totalAssets) },
                    { label: 'Total Liabilities', value: formatAmount(report.totalLiabilities) },
                    { label: 'Total Equity', value: formatAmount(report.totalEquity) },
                    { label: 'Balanced Status', value: report.isBalanced ? 'Balanced' : 'Unbalanced' }
                ],
                columns: [
                    { key: 'category', label: 'Category' },
                    { key: 'accountCode', label: 'Account Code' },
                    { key: 'accountName', label: 'Account Name' },
                    { key: 'amount', label: 'Amount' }
                ],
                rows: flatRows.map(r => ({
                    category: r.category,
                    accountCode: r.accountCode || '—',
                    accountName: r.accountName,
                    amount: formatAmount(r.amount)
                }))
            };

            const filename = `Balance_Sheet_As_Of_${report.asOfDate || filters.endDate}`;

            if (params.fileType === 'pdf') {
                generatePDF(exportData, filename, 'Balance Sheet Report');
            } else if (params.fileType === 'xls') {
                generateXLS(exportData, filename);
            } else {
                generateCSV(exportData, filename);
            }
            setShowExportModal(false);
        } catch (err) {
            console.error('[Balance Sheet Export] Error:', err);
        } finally {
            setExportLoading(false);
        }
    };

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex flex-col gap-4 mb-6 font-['DM_Sans']">
                    <Link href="/dashboard/accounting/reports" className="flex items-center gap-1 text-sm text-[#64748B] hover:text-[#4F46E5] transition-colors w-fit"><ChevronLeft size={16} /> Back to Reports</Link>
                    <h2 className="text-xl lg:text-[26px] font-bold text-[#0F172A] tracking-[-0.02em]">Balance Sheet</h2>
                </div>

                <div className="mx-auto mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)] border border-gray-100">
                    <ReportSearchActions
                        searchQuery={searchInput}
                        onSearchChange={setSearchInput}
                        placeholder="Search by account name or code..."
                        onFilterClick={() => setShowFilters(!showFilters)}
                        onExportClick={() => setShowExportModal(true)}
                        isFilterActive={showFilters}
                    />

                    <div className={`grid transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${showFilters ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 overflow-hidden'}`}>
                        <div className="min-h-0">
                            <div className="flex flex-col gap-5 pb-2">
                                <div className="h-px w-full border-b border-[#E9EDF7]" />
                                <div className="flex flex-wrap items-end gap-6">
                                    <div className="flex flex-col gap-2 flex-1 min-w-[200px] max-w-[240px]">
                                        <label className="text-[#0F172A] text-[16px] font-bold leading-[21px] tracking-[-0.02em]">As of Date</label>
                                        <input
                                            type="date"
                                            value={tempFilters.endDate}
                                            onChange={(e) => setTempFilters(p => ({ ...p, endDate: e.target.value }))}
                                            className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 shadow-sm"
                                        />
                                    </div>
                                    <div className="h-11 flex items-center gap-3 ml-auto">
                                        <button
                                            onClick={() => {
                                                const defaultFilters = { endDate: new Date().toISOString().split('T')[0] };
                                                setTempFilters(defaultFilters);
                                                setFilters(defaultFilters);
                                            }}
                                            className="h-11 px-6 text-sm font-bold text-[#64748B] hover:bg-gray-100 rounded-full transition-all"
                                        >
                                            Reset
                                        </button>
                                        <button
                                            onClick={() => setFilters(tempFilters)}
                                            className="h-11 px-10 bg-[#4F46E5] text-white rounded-xl text-sm font-bold shadow-md hover:bg-[#4338CA] transition-all active:scale-95"
                                        >
                                            Apply
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="w-full">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-40"><Loader2 className="animate-spin text-[#4F46E5]" size={40} /></div>
                        ) : (
                            <ReportTable
                                columns={columns}
                                records={flatRows}
                                loading={false}
                                error={error}
                                gridTemplate={GRID_TEMPLATE}
                                emptyMessage="No balance sheet data found for the selected date."
                            />
                        )}
                    </div>
                </div>
                <ExportModal isOpen={showExportModal} onClose={() => setShowExportModal(false)} onExport={handleExport} loading={exportLoading} />
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default BalanceSheetReportPage;
