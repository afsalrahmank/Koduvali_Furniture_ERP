'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, Loader2, TrendingUp, TrendingDown, DollarSign, PieChart } from 'lucide-react';
import Link from 'next/link';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { DashboardProvider } from '@/app/dashboard/context/DashboardContext';
import { ExportModal, type ExportParams, ReportTable, type ReportColumn, ReportSearchActions, FilterSelect } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { getProfitLossReport, ProfitLossReport, ProfitLossLineItem } from '../services/accountingReportsApi';
import { useAuthContext } from '@/context/AuthContext';

const GRID_TEMPLATE = "grid-cols-[2.5fr_1fr]";

const PARTICULAR_TYPE_OPTIONS = [
    { label: 'All Types', value: 'ALL' },
    { label: 'Revenue', value: 'Revenue' },
    { label: 'Cost of Goods Sold', value: 'Cost of Goods Sold' },
    { label: 'Contra Revenue', value: 'Contra Revenue' },
    { label: 'Contra COGS', value: 'Contra COGS' },
    { label: 'Expense', value: 'Expense' },
];

export interface ExtendedPLLineItem extends ProfitLossLineItem {
    category: 'Revenue' | 'Cost of Goods Sold' | 'Contra Revenue' | 'Contra COGS' | 'Expense';
    displayName: string;
}

const ProfitLossReportPage = () => {
    const { isInitialized } = useAuthContext();
    const [isLoading, setIsLoading] = useState(true);
    const [report, setReport] = useState<ProfitLossReport | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [searchInput, setSearchInput] = useState('');
    const [showFilters, setShowFilters] = useState(false);

    // Initial date range: Beginning of current year to today for broader initial coverage
    const initialStartDate = useMemo(() => new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0], []);
    const initialEndDate = useMemo(() => new Date().toISOString().split('T')[0], []);

    const [filters, setFilters] = useState({
        startDate: initialStartDate,
        endDate: initialEndDate,
        category: 'ALL'
    });
    const [tempFilters, setTempFilters] = useState(filters);
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await getProfitLossReport({ startDate: filters.startDate, endDate: filters.endDate });
            console.log('Profit & Loss API Response:', data);
            setReport(data);
        } catch (err: unknown) {
            console.error('Profit & Loss fetch error:', err);
            setError(err instanceof Error ? err.message : 'Failed to load report');
            setReport(null);
        } finally {
            setIsLoading(false);
        }
    }, [filters.startDate, filters.endDate]);

    useEffect(() => {
        if (isInitialized) fetchData();
    }, [isInitialized, fetchData]);

    const formatAmount = (amt: number | undefined) => {
        if (amt === undefined || amt === null || isNaN(amt)) return '₹ 0.00';
        if (amt === 0) return '₹ 0.00';
        const formatted = Math.abs(amt).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return amt < 0 ? `- ₹ ${formatted}` : `₹ ${formatted}`;
    };

    const ensureArray = <T,>(val: unknown): T[] => {
        if (!val) return [];
        if (Array.isArray(val)) return val;
        if (typeof val === 'object' && val !== null) {
            const obj = val as Record<string, unknown>;
            if (Array.isArray(obj.lines)) return obj.lines as T[];
            if (Array.isArray(obj.items)) return obj.items as T[];
            if (Array.isArray(obj.rows)) return obj.rows as T[];
            const values = Object.values(obj);
            if (values.length > 0 && Array.isArray(values[0])) {
                return values[0] as T[];
            }
            if (values.length > 0 && typeof values[0] === 'object' && values[0] !== null) {
                return values.filter(v => typeof v === 'object' && v !== null) as T[];
            }
        }
        return [];
    };

    const extractSectionTotal = (val: unknown): number | null => {
        if (typeof val === 'number') return val;
        if (val && typeof val === 'object' && val !== null && 'total' in val && typeof (val as { total: unknown }).total === 'number') {
            return (val as { total: number }).total;
        }
        return null;
    };

    const activeReport = useMemo(() => {
        if (!report) return null;
        const repObj = report as Record<string, unknown>;
        if (repObj.data && typeof repObj.data === 'object' && !Array.isArray((repObj.data as Record<string, unknown>).revenue)) {
            return repObj.data as ProfitLossReport;
        }
        return report;
    }, [report]);

    const summaryMetrics = useMemo(() => {
        if (!activeReport) {
            return { totalRevenue: 0, totalCogs: 0, grossProfit: 0, totalExpenses: 0, netProfit: 0 };
        }
        const repObj = activeReport as Record<string, unknown>;

        const revArr = ensureArray<ProfitLossLineItem>(repObj.revenue || repObj.revenues || repObj.income);
        const contraRevArr = ensureArray<ProfitLossLineItem>(repObj.contraRevenue || repObj.contraRevenues);
        const cogsArr = ensureArray<ProfitLossLineItem>(repObj.costOfGoodsSold || repObj.cogs);
        const contraCogsArr = ensureArray<ProfitLossLineItem>(repObj.contraCogs || repObj.contraCostOfGoodsSold);
        const expArr = ensureArray<ProfitLossLineItem>(repObj.operatingExpenses || repObj.expenses || repObj.opEx);

        const sumArrayAmount = (arr: ProfitLossLineItem[]) =>
            arr.reduce((sum, item) => sum + Math.abs(Number(item.amount) || 0), 0);

        const rawRev = extractSectionTotal(repObj.revenue) ??
                       extractSectionTotal(repObj.netRevenue) ??
                       extractSectionTotal(repObj.totalRevenue) ??
                       extractSectionTotal(repObj.total_revenue) ??
                       extractSectionTotal(repObj.totalIncome);
        let totalRev = rawRev !== null ? Math.abs(rawRev) : 0;
        if (totalRev === 0 && revArr.length > 0) {
            totalRev = sumArrayAmount(revArr) - sumArrayAmount(contraRevArr);
        }

        const rawCogs = extractSectionTotal(repObj.costOfGoodsSold) ??
                        extractSectionTotal(repObj.cogs) ??
                        extractSectionTotal(repObj.totalCogs) ??
                        extractSectionTotal(repObj.totalCOGS) ??
                        extractSectionTotal(repObj.total_cogs);
        let totalCogsVal = rawCogs !== null ? Math.abs(rawCogs) : 0;
        if (totalCogsVal === 0 && cogsArr.length > 0) {
            totalCogsVal = sumArrayAmount(cogsArr) - sumArrayAmount(contraCogsArr);
        }

        const grossProf = extractSectionTotal(repObj.grossProfit) ??
                        extractSectionTotal(repObj.gross_profit) ??
                        (totalRev - totalCogsVal);

        const rawExp = extractSectionTotal(repObj.operatingExpenses) ??
                       extractSectionTotal(repObj.totalExpenses) ??
                       extractSectionTotal(repObj.totalOpEx);
        let totalExp = rawExp !== null ? Math.abs(rawExp) : 0;
        if (totalExp === 0 && expArr.length > 0) {
            totalExp = sumArrayAmount(expArr);
        }

        const netProf = extractSectionTotal(repObj.netProfit) ??
                      extractSectionTotal(repObj.operatingProfit) ??
                      extractSectionTotal(repObj.net_profit) ??
                      (grossProf - totalExp);

        return {
            totalRevenue: totalRev,
            totalCogs: totalCogsVal,
            grossProfit: grossProf,
            totalExpenses: totalExp,
            netProfit: netProf
        };
    }, [activeReport]);

    const flatRows = useMemo(() => {
        if (!activeReport) return [];
        const repObj = activeReport as Record<string, unknown>;
        const search = searchInput.toLowerCase().trim();

        const revenues: ExtendedPLLineItem[] = ensureArray<ProfitLossLineItem>(repObj.revenue || repObj.revenues || repObj.income).map(r => ({
            ...r,
            amount: Math.abs(r.amount || 0),
            category: 'Revenue',
            displayName: r.accountName || r.accountCode || 'Revenue Item'
        }));

        const contraRevenues: ExtendedPLLineItem[] = ensureArray<ProfitLossLineItem>(repObj.contraRevenue || repObj.contraRevenues).map(r => ({
            ...r,
            amount: Math.abs(r.amount || 0),
            category: 'Contra Revenue',
            displayName: r.accountName || r.accountCode || 'Sales Return / Discount'
        }));

        const cogsItems: ExtendedPLLineItem[] = ensureArray<ProfitLossLineItem>(repObj.costOfGoodsSold || repObj.cogs).map(r => ({
            ...r,
            amount: Math.abs(r.amount || 0),
            category: 'Cost of Goods Sold',
            displayName: r.accountName || r.accountCode || 'COGS Item'
        }));

        const contraCogsItems: ExtendedPLLineItem[] = ensureArray<ProfitLossLineItem>(repObj.contraCogs || repObj.contraCostOfGoodsSold).map(r => ({
            ...r,
            amount: Math.abs(r.amount || 0),
            category: 'Contra COGS',
            displayName: r.accountName || r.accountCode || 'Purchase Return'
        }));

        const expenses: ExtendedPLLineItem[] = ensureArray<ProfitLossLineItem>(repObj.operatingExpenses || repObj.expenses || repObj.opEx).map(r => ({
            ...r,
            amount: Math.abs(r.amount || 0),
            category: 'Expense',
            displayName: r.accountName || r.accountCode || 'Expense Item'
        }));

        let all = [...revenues, ...contraRevenues, ...cogsItems, ...contraCogsItems, ...expenses];

        if (filters.category && filters.category !== 'ALL') {
            all = all.filter(r => r.category === filters.category);
        }

        if (!search) return all;

        return all.filter(r =>
            (r.displayName && r.displayName.toLowerCase().includes(search)) ||
            (r.accountCode && r.accountCode.toLowerCase().includes(search)) ||
            (r.category && r.category.toLowerCase().includes(search))
        );
    }, [activeReport, searchInput, filters.category]);

    const plColumns: ReportColumn<ExtendedPLLineItem>[] = [
        {
            key: 'displayName',
            label: 'Particulars',
            render: (r) => (
                <div className="flex flex-col gap-0.5 max-w-[320px]">
                    <span className="text-[14px] font-semibold text-[#0F172A] font-['Inter'] truncate" title={r.displayName}>
                        {r.displayName}
                    </span>
                    <div className="flex items-center gap-2">
                        {r.accountCode && (
                            <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider font-mono">
                                {r.accountCode}
                            </span>
                        )}
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                            r.category === 'Revenue' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                            r.category === 'Cost of Goods Sold' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                            r.category === 'Contra Revenue' ? 'bg-orange-50 text-orange-600 border border-orange-100' :
                            r.category === 'Contra COGS' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                            'bg-rose-50 text-rose-600 border border-rose-100'
                        }`}>
                            {r.category}
                        </span>
                    </div>
                </div>
            )
        },
        {
            key: 'amount',
            label: 'Amount',
            align: 'right',
            render: (r) => (
                <span className={`text-[15px] font-bold font-['Inter'] ${
                    r.category === 'Revenue' || r.category === 'Contra COGS' ? 'text-[#0F172A]' : 'text-[#1E293B]'
                }`}>
                    {formatAmount(r.amount)}
                </span>
            )
        }
    ];

    const handleExport = async (params: ExportParams) => {
        if (!activeReport) return;
        try {
            setExportLoading(true);
            const storeInfo = JSON.parse(typeof window !== 'undefined' ? localStorage.getItem('store') || '{}' : '{}');
            const storeName = storeInfo.storeName || 'Koduvali Furniture';

            const exportData: ExportData = {
                storeName,
                dateRange: `${activeReport.startDate || filters.startDate} to ${activeReport.endDate || filters.endDate}`,
                summary: [
                    { label: 'Total Revenue', value: formatAmount(summaryMetrics.totalRevenue) },
                    { label: 'Total COGS', value: formatAmount(summaryMetrics.totalCogs) },
                    { label: 'Gross Profit', value: formatAmount(summaryMetrics.grossProfit) },
                    { label: 'Operational Expenses', value: formatAmount(summaryMetrics.totalExpenses) },
                    { label: 'Net Profit', value: formatAmount(summaryMetrics.netProfit) }
                ],
                columns: [
                    { key: 'category', label: 'Category' },
                    { key: 'accountCode', label: 'Account Code' },
                    { key: 'particulars', label: 'Particulars' },
                    { key: 'amount', label: 'Amount' }
                ],
                rows: flatRows.map(r => ({
                    category: r.category,
                    accountCode: r.accountCode || '—',
                    particulars: r.displayName,
                    amount: formatAmount(r.amount)
                }))
            };
            const filename = `Profit_Loss_Report_${filters.startDate}_to_${filters.endDate}`;
            if (params.fileType === 'pdf') generatePDF(exportData, filename, 'Profit & Loss Statement');
            else if (params.fileType === 'xls') generateXLS(exportData, filename);
            else generateCSV(exportData, filename);
            setShowExportModal(false);
        } catch (err) {
            console.error('Export error:', err);
        } finally {
            setExportLoading(false);
        }
    };

    const netProfit = summaryMetrics.netProfit;
    const isProfitable = netProfit >= 0;

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex flex-col gap-4 mb-6 font-['DM_Sans']">
                    <Link href="/dashboard/accounting/reports" className="flex items-center gap-1 text-sm text-[#64748B] hover:text-[#4F46E5] transition-colors w-fit">
                        <ChevronLeft size={16} /> Back to Reports
                    </Link>
                    <div>
                        <h2 className="text-xl lg:text-[26px] font-bold text-[#0F172A] tracking-[-0.02em]">Profit & Loss Statement</h2>
                        <p className="text-xs text-gray-500 mt-0.5">Accrual-basis income, expenses, and net profit overview</p>
                    </div>
                </div>

                {/* Summary KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6 max-w-[1180px] mx-auto">
                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold uppercase tracking-wider text-gray-400">Total Revenue</span>
                            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600"><TrendingUp size={16} /></div>
                        </div>
                        <span className="text-xl font-extrabold text-[#0F172A]">{formatAmount(summaryMetrics.totalRevenue)}</span>
                    </div>

                    <div className="bg-[#FFFFFF] rounded-2xl p-5 border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold uppercase tracking-wider text-gray-400">Total COGS</span>
                            <div className="p-2 rounded-xl bg-amber-50 text-amber-600"><PieChart size={16} /></div>
                        </div>
                        <span className="text-xl font-extrabold text-[#0F172A]">{formatAmount(summaryMetrics.totalCogs)}</span>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold uppercase tracking-wider text-gray-400">Gross Profit</span>
                            <div className="p-2 rounded-xl bg-blue-50 text-blue-600"><DollarSign size={16} /></div>
                        </div>
                        <span className="text-xl font-extrabold text-[#0F172A]">{formatAmount(summaryMetrics.grossProfit)}</span>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold uppercase tracking-wider text-gray-400">Operational Expenses</span>
                            <div className="p-2 rounded-xl bg-rose-50 text-rose-600"><TrendingDown size={16} /></div>
                        </div>
                        <span className="text-xl font-extrabold text-[#0F172A]">{formatAmount(summaryMetrics.totalExpenses)}</span>
                    </div>

                    <div className={`rounded-2xl p-5 border shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-2 ${
                        isProfitable ? 'bg-emerald-50/50 border-emerald-100' : 'bg-rose-50/50 border-rose-100'
                    }`}>
                        <div className="flex items-center justify-between">
                            <span className={`text-[12px] font-bold uppercase tracking-wider ${isProfitable ? 'text-emerald-700' : 'text-rose-700'}`}>Net Profit</span>
                            <div className={`p-2 rounded-xl ${isProfitable ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                {isProfitable ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                            </div>
                        </div>
                        <span className={`text-xl font-extrabold ${isProfitable ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {formatAmount(netProfit)}
                        </span>
                    </div>
                </div>

                <div className="mx-auto mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)] border border-gray-100">
                    <ReportSearchActions
                        searchQuery={searchInput}
                        onSearchChange={setSearchInput}
                        placeholder="Search particulars, account code, or category..."
                        onFilterClick={() => setShowFilters(!showFilters)}
                        onExportClick={() => setShowExportModal(true)}
                        isFilterActive={showFilters}
                    />

                    {showFilters && (
                        <div className="flex flex-col gap-4 pb-4 border-b border-gray-100">
                            <div className="flex flex-wrap items-end gap-6">
                                <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
                                    <label className="text-[12px] font-bold uppercase tracking-wider text-gray-500">From Date</label>
                                    <input
                                        type="date"
                                        value={tempFilters.startDate}
                                        onChange={(e) => setTempFilters(p => ({ ...p, startDate: e.target.value }))}
                                        className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
                                    />
                                </div>
                                <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
                                    <label className="text-[12px] font-bold uppercase tracking-wider text-gray-500">To Date</label>
                                    <input
                                        type="date"
                                        value={tempFilters.endDate}
                                        onChange={(e) => setTempFilters(p => ({ ...p, endDate: e.target.value }))}
                                        className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
                                    />
                                </div>
                                <FilterSelect
                                    label="Type of Particular"
                                    labelClassName="text-[12px] font-bold uppercase tracking-wider text-gray-500"
                                    value={tempFilters.category}
                                    options={PARTICULAR_TYPE_OPTIONS}
                                    onChange={(val) => setTempFilters(p => ({ ...p, category: val }))}
                                />
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => {
                                            const reset = { startDate: initialStartDate, endDate: initialEndDate, category: 'ALL' };
                                            setTempFilters(reset);
                                            setFilters(reset);
                                        }}
                                        className="h-11 px-6 text-sm font-bold text-gray-500 hover:bg-gray-100 rounded-full transition-all"
                                    >
                                        Reset
                                    </button>
                                    <button
                                        onClick={() => setFilters(tempFilters)}
                                        className="h-11 px-8 bg-[#4F46E5] text-white rounded-xl text-sm font-bold shadow-md hover:bg-[#4338CA] transition-all"
                                    >
                                        Apply Filter
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="w-full">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-40"><Loader2 className="animate-spin text-[#4F46E5]" size={40} /></div>
                        ) : (
                            <ReportTable
                                columns={plColumns}
                                records={flatRows}
                                loading={false}
                                error={error}
                                gridTemplate={GRID_TEMPLATE}
                                emptyMessage="No profit & loss transactions found for the selected date range."
                            />
                        )}
                    </div>
                </div>
                <ExportModal isOpen={showExportModal} onClose={() => setShowExportModal(false)} onExport={handleExport} loading={exportLoading} />
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default ProfitLossReportPage;
