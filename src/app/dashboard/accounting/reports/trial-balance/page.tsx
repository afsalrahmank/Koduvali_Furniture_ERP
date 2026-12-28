'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { DashboardProvider } from '@/app/dashboard/context/DashboardContext';
import { FilterSelect, ExportModal, type ExportParams, ReportTable, type ReportColumn, ReportSearchActions } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { getTrialBalanceReport, TrialBalanceRow } from '../services/accountingReportsApi';
import { useAuthContext } from '@/context/AuthContext';


const GRID_TEMPLATE = "grid-cols-[1.5fr_1fr_1fr_1fr_1fr]";

const TrialBalanceReportPage = () => {
    const { isInitialized } = useAuthContext();
    const [isLoading, setIsLoading] = useState(true);
    const [rows, setRows] = useState<TrialBalanceRow[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [showFilters, setShowFilters] = useState(false);
    const [searchInput, setSearchInput] = useState('');

    const [filters, setFilters] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        accountType: '',
        search: ''
    });

    const [tempFilters, setTempFilters] = useState(filters);
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    const fetchData = useCallback(async (activeFilters: typeof filters) => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await getTrialBalanceReport(activeFilters);
            console.log('[Trial Balance] API Response:', data);

            const normalized = Array.isArray(data) ? data : ((data as { data?: TrialBalanceRow[] })?.data || []);

            let finalData = normalized;
            if (activeFilters.search) {
                const s = activeFilters.search.toLowerCase();
                finalData = finalData.filter(r =>
                    r.accountName.toLowerCase().includes(s) ||
                    r.accountCode.toLowerCase().includes(s)
                );
            }
            if (activeFilters.accountType) {
                finalData = finalData.filter(r => r.accountType === activeFilters.accountType);
            }

            console.log('[Trial Balance] Displaying', finalData.length, 'rows');
            setRows(finalData);
        } catch (err: unknown) {
            console.error('[Trial Balance] Failed to fetch:', err);
            setError(err instanceof Error ? err.message : 'Failed to load trial balance data.');
            setRows([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isInitialized) fetchData(filters);
    }, [isInitialized, filters, fetchData]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setFilters(prev => ({ ...prev, search: searchInput }));
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const formatAmount = (amt: number | undefined) => {
        if (amt === undefined || amt === 0) return '—';
        return `₹ ${Math.abs(amt).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const handleExport = async (params: ExportParams) => {
        try {
            setExportLoading(true);
            const exportData: ExportData = {
                storeName: 'Koduvali Furniture',
                dateRange: `${filters.startDate} to ${filters.endDate}`,
                summary: [
                    { label: 'Total Accounts', value: String(rows.length) },
                    { label: 'Total Debit', value: formatAmount(rows.reduce((sum, r) => sum + r.closingDebit, 0)) },
                    { label: 'Total Credit', value: formatAmount(rows.reduce((sum, r) => sum + r.closingCredit, 0)) }
                ],
                columns: [
                    { key: 'accountCode', label: 'Code' },
                    { key: 'accountName', label: 'Account Name' },
                    { key: 'accountType', label: 'Type' },
                    { key: 'openingDebit', label: 'Opening Debit' },
                    { key: 'openingCredit', label: 'Opening Credit' },
                    { key: 'periodDebit', label: 'Period Debit' },
                    { key: 'periodCredit', label: 'Period Credit' },
                    { key: 'closingDebit', label: 'Closing Debit' },
                    { key: 'closingCredit', label: 'Closing Credit' }
                ],
                rows: rows.map(row => ({
                    accountCode: row.accountCode,
                    accountName: row.accountName,
                    accountType: row.accountType,
                    openingDebit: formatAmount(row.openingDebit),
                    openingCredit: formatAmount(row.openingCredit),
                    periodDebit: formatAmount(row.periodDebit),
                    periodCredit: formatAmount(row.periodCredit),
                    closingDebit: formatAmount(row.closingDebit),
                    closingCredit: formatAmount(row.closingCredit)
                }))
            };

            const filename = `Trial_Balance_${filters.startDate}_to_${filters.endDate}`;
            if (params.fileType === 'pdf') generatePDF(exportData, filename, 'Trial Balance Report');
            else if (params.fileType === 'xls') generateXLS(exportData, filename);
            else generateCSV(exportData, filename);

            setShowExportModal(false);
        } catch (err) {
            console.error('Export failed:', err);
        } finally {
            setExportLoading(false);
        }
    };

    const columns: ReportColumn<TrialBalanceRow>[] = [
        {
            key: 'account',
            label: 'Account Details',
            render: (r) => (
                <div className="flex flex-col gap-0.5 max-w-[240px]">
                    <span className="text-[14px] font-medium text-[#1E293B] truncate" title={r.accountName}>{r.accountName}</span>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider">{r.accountCode}</span>
                        <span className="px-1.2 py-0.3 rounded-sm bg-gray-50 text-[9px] font-medium text-[#94A3B8] border border-gray-100 uppercase tracking-[0.05em]">
                            {r.accountType}
                        </span>
                    </div>
                </div>
            )
        },
        {
            key: 'opening',
            label: 'Opening',
            align: 'right',
            render: (r) => (
                <div className="flex flex-col items-end">
                    <span className="text-[12px] text-[#64748B]">{formatAmount(r.openingDebit)}</span>
                    <span className="text-[12px] text-[#64748B]">{formatAmount(r.openingCredit)}</span>
                </div>
            )
        },
        {
            key: 'period',
            label: 'Period (Dr/Cr)',
            align: 'right',
            render: (r) => (
                <div className="flex flex-col items-end">
                    <span className="text-[13px] font-medium text-[#4F46E5]">{formatAmount(r.periodDebit)}</span>
                    <span className="text-[13px] font-medium text-[#2563EB]">{formatAmount(r.periodCredit)}</span>
                </div>
            )
        },
        {
            key: 'closingDebit',
            label: 'Closing Dr',
            align: 'right',
            render: (r) => <span className="text-[14px] font-semibold text-[#0F172A]">{formatAmount(r.closingDebit)}</span>
        },
        {
            key: 'closingCredit',
            label: 'Closing Cr',
            align: 'right',
            render: (r) => <span className="text-[14px] font-semibold text-[#0F172A]">{formatAmount(r.closingCredit)}</span>
        }
    ];

    const renderTotals = () => {
        const totalPeriodDebit = rows.reduce((sum, r) => sum + r.periodDebit, 0);
        const totalPeriodCredit = rows.reduce((sum, r) => sum + r.periodCredit, 0);
        const totalClosingDebit = rows.reduce((sum, r) => sum + r.closingDebit, 0);
        const totalClosingCredit = rows.reduce((sum, r) => sum + r.closingCredit, 0);

        return (
            <div className={`grid ${GRID_TEMPLATE} gap-6 px-10 py-4 bg-gray-50/80 border border-gray-100 items-center text-[#1E293B] rounded-xl mt-6 shadow-sm`}>
                <div className="text-[11px] font-bold uppercase tracking-[0.15em] pl-2 text-[#64748B]">Final Totals</div>
                <div className="text-right">
                    {/* Empty for opening in totals */}
                </div>
                <div className="flex flex-col items-end">
                    <span className="text-[13px] font-bold text-emerald-600">{formatAmount(totalPeriodDebit)}</span>
                    <span className="text-[13px] font-bold text-rose-600">{formatAmount(totalPeriodCredit)}</span>
                </div>
                <div className="text-[15px] font-black text-right text-emerald-600 tracking-tight">
                    {formatAmount(totalClosingDebit)}
                </div>
                <div className="text-[15px] font-black text-right text-rose-600 tracking-tight">
                    {formatAmount(totalClosingCredit)}
                </div>
            </div>
        );
    };

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />

                {/* header */}
                <div className="flex flex-col gap-4 mb-6 font-['DM_Sans']">
                    <Link href="/dashboard/accounting/reports" className="flex items-center gap-1 text-sm text-[#64748B] hover:text-[#4F46E5] transition-colors w-fit">
                        <ChevronLeft size={16} />
                        Back to Reports
                    </Link>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <h2 className="text-xl lg:text-[26px] font-bold text-[#0F172A] tracking-[-0.02em]">Trial Balance</h2>
                    </div>
                </div>

                {/* Premium Table Card */}
                <div className="mx-auto mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)] border border-gray-100">

                    <ReportSearchActions
                        searchQuery={searchInput}
                        onSearchChange={setSearchInput}
                        placeholder="Search by account name or code..."
                        onFilterClick={() => setShowFilters(!showFilters)}
                        onExportClick={() => setShowExportModal(true)}
                        isFilterActive={showFilters}
                    />

                    {/* filters panel */}
                    <div className={`grid transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${showFilters ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 overflow-hidden'}`}>
                        <div className="min-h-0">
                            <div className="flex flex-col gap-5 pb-2">
                                <div className="h-px w-full border-b border-[#E9EDF7]" />
                                <div className="flex flex-wrap items-end gap-6">
                                    <div className="flex flex-col gap-2 flex-1 min-w-[200px] max-w-[240px]">
                                        <label className="text-[#0F172A] text-[16px] font-bold leading-[21px] tracking-[-0.02em]">
                                            From Date
                                        </label>
                                        <input
                                            type="date"
                                            value={tempFilters.startDate}
                                            onChange={(e) => setTempFilters(p => ({ ...p, startDate: e.target.value }))}
                                            className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 shadow-sm"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-2 flex-1 min-w-[200px] max-w-[240px]">
                                        <label className="text-[#0F172A] text-[16px] font-bold leading-[21px] tracking-[-0.02em]">
                                            To Date
                                        </label>
                                        <input
                                            type="date"
                                            value={tempFilters.endDate}
                                            onChange={(e) => setTempFilters(p => ({ ...p, endDate: e.target.value }))}
                                            className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 shadow-sm"
                                        />
                                    </div>
                                    <FilterSelect
                                        label="Account Type"
                                        value={tempFilters.accountType}
                                        options={[
                                            { label: 'All Types', value: '' },
                                            { label: 'Asset', value: 'ASSET' },
                                            { label: 'Liability', value: 'LIABILITY' },
                                            { label: 'Equity', value: 'EQUITY' },
                                            { label: 'Income', value: 'INCOME' },
                                            { label: 'Expense', value: 'EXPENSE' }
                                        ]}
                                        onChange={(val) => setTempFilters(p => ({ ...p, accountType: val }))}
                                        className="flex-1 min-w-[200px] max-w-[280px]"
                                        labelClassName="text-[#0F172A] text-[16px] font-bold leading-[21px] tracking-[-0.02em]"
                                    />
                                    <div className="h-11 flex items-center gap-3 ml-auto">
                                        <button
                                            onClick={() => {
                                                const defaultFilters = {
                                                    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
                                                    endDate: new Date().toISOString().split('T')[0],
                                                    accountType: '',
                                                    search: ''
                                                };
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
                                            Apply Filters
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="w-full">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-40">
                                <Loader2 className="animate-spin text-[#4F46E5]" size={40} />
                            </div>
                        ) : (
                            <ReportTable
                                columns={columns}
                                records={rows}
                                loading={false}
                                error={error}
                                gridTemplate={GRID_TEMPLATE}
                                emptyMessage="No trial balance data found for the selected period."
                                totals={{ render: renderTotals }}
                            />
                        )}
                    </div>
                </div>

                <ExportModal
                    isOpen={showExportModal}
                    onClose={() => setShowExportModal(false)}
                    onExport={handleExport}
                    loading={exportLoading}
                />
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default TrialBalanceReportPage;
