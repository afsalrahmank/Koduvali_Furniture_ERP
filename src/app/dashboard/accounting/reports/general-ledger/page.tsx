'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, Info, TrendingUp, ArrowUpRight, ArrowDownRight, BookOpen } from 'lucide-react';
import Link from 'next/link';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { DashboardProvider } from '@/app/dashboard/context/DashboardContext';
import { ExportModal, type ExportParams, ReportTable, type ReportColumn, ReportSearchActions } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { getGeneralLedgerReport, GeneralLedgerReport, AccountTransactionRow } from '../services/accountingReportsApi';
import { getLedgerAccounts, LedgerAccount } from '../../chart-of-accounts/services/chartOfAccountsApi';
import { getCustomers } from '@/app/dashboard/customers/services/customerApi';
import { fetchVendors } from '@/app/dashboard/vendors/services/vendorApi';
import { UnifiedLedgerSelect, type UnifiedLedgerItem } from './components/UnifiedLedgerSelect';
import { useAuthContext } from '@/context/AuthContext';

const GRID_TEMPLATE = "grid-cols-[0.8fr_1fr_2.5fr_0.9fr_0.9fr_1fr]";

const GeneralLedgerReportPage = () => {
    const { isInitialized } = useAuthContext();
    const [isLoading, setIsLoading] = useState(false);
    const [isLedgersLoading, setIsLedgersLoading] = useState(false);
    const [report, setReport] = useState<GeneralLedgerReport | null>(null);
    const [ledgerOptions, setLedgerOptions] = useState<UnifiedLedgerItem[]>([]);
    const [error, setError] = useState<string | null>(null);

    const [showFilters, setShowFilters] = useState(false);
    const [searchInput, setSearchInput] = useState('');
    const [filters, setFilters] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        accountId: '',
        search: ''
    });
    const [tempFilters, setTempFilters] = useState(filters);

    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    // Initial load for accounts, customers, and vendors
    useEffect(() => {
        const loadAllLedgers = async () => {
            setIsLedgersLoading(true);
            try {
                const [accRes, custRes, vendRes] = await Promise.allSettled([
                    getLedgerAccounts({ includeInactive: false }),
                    getCustomers({ limit: 200 }),
                    fetchVendors({ limit: 200 }),
                ]);

                const items: UnifiedLedgerItem[] = [];

                if (accRes.status === 'fulfilled') {
                    const rawAcc = Array.isArray(accRes.value)
                        ? accRes.value
                        : ((accRes.value as { data?: LedgerAccount[] })?.data || []);
                    rawAcc.forEach((acc) => {
                        items.push({
                            id: acc.id,
                            name: acc.name,
                            code: acc.code,
                            category: 'ACCOUNT',
                            typeLabel: acc.type || 'Account',
                            subtitle: `Chart of Accounts · ${acc.type || ''}`,
                        });
                    });
                }

                if (custRes.status === 'fulfilled') {
                    const rawCust = custRes.value?.data || [];
                    rawCust.forEach((cust) => {
                        items.push({
                            id: cust.id,
                            name: cust.customerName,
                            code: cust.customerCode,
                            category: 'CUSTOMER',
                            typeLabel: 'Customer',
                            subtitle: cust.phoneNumber || cust.email || 'Customer Ledger',
                        });
                    });
                }

                if (vendRes.status === 'fulfilled') {
                    const rawVend = vendRes.value?.data || [];
                    rawVend.forEach((vend) => {
                        items.push({
                            id: vend.id,
                            name: vend.vendorName,
                            code: vend.vendorCode,
                            category: 'VENDOR',
                            typeLabel: 'Vendor',
                            subtitle: vend.contactNumber || vend.email || 'Vendor Ledger',
                        });
                    });
                }

                setLedgerOptions(items);
            } catch (err) {
                console.error('Failed to load ledger options:', err);
            } finally {
                setIsLedgersLoading(false);
            }
        };

        if (isInitialized) loadAllLedgers();
    }, [isInitialized]);

    const extractReportObject = (raw: unknown): Record<string, unknown> => {
        if (!raw || typeof raw !== 'object') return {};
        const obj = raw as Record<string, unknown>;
        if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
            return obj.data as Record<string, unknown>;
        }
        return obj;
    };

    const extractRawEntries = (repObj: Record<string, unknown>): Record<string, unknown>[] => {
        if (Array.isArray(repObj.entries) && repObj.entries.length > 0) return repObj.entries as Record<string, unknown>[];
        if (Array.isArray(repObj.lines) && repObj.lines.length > 0) return repObj.lines as Record<string, unknown>[];
        if (Array.isArray(repObj.rows) && repObj.rows.length > 0) return repObj.rows as Record<string, unknown>[];
        return [];
    };

    const fetchData = useCallback(async (activeFilters: typeof filters) => {
        if (!activeFilters.accountId) return;
        setIsLoading(true);
        setError(null);
        try {
            // Find selected item metadata
            const selectedItem = ledgerOptions.find((i) => i.id === activeFilters.accountId);
            const isParty = selectedItem && (selectedItem.category === 'CUSTOMER' || selectedItem.category === 'VENDOR');

            const queryParams = isParty ? {
                ...activeFilters,
                contactId: selectedItem.id,
                customerId: selectedItem.category === 'CUSTOMER' ? selectedItem.id : undefined,
                vendorId: selectedItem.category === 'VENDOR' ? selectedItem.id : undefined,
            } : activeFilters;

            const resData = await getGeneralLedgerReport(queryParams);
            let reportObj = extractReportObject(resData);
            let rawEntries = extractRawEntries(reportObj);

            // Fallback for Customer / Vendor ledgers if accountId/contactId query returns no entries or empty report
            if (
                selectedItem &&
                (selectedItem.category === 'CUSTOMER' || selectedItem.category === 'VENDOR') &&
                rawEntries.length === 0
            ) {
                try {
                    const fallbackRes = await getGeneralLedgerReport({
                        ...activeFilters,
                        accountId: '',
                        search: selectedItem.name || selectedItem.code || activeFilters.search,
                    });
                    const fallbackObj = extractReportObject(fallbackRes);
                    const fallbackEntries = extractRawEntries(fallbackObj);

                    if (fallbackEntries.length > 0) {
                        reportObj = {
                            ...fallbackObj,
                            accountName: selectedItem.name,
                            accountCode: selectedItem.code || (fallbackObj.accountCode as string) || '',
                        };
                        rawEntries = fallbackEntries;
                    }
                } catch {
                    // ignore fallback error and keep primary data
                }
            }

            // Normalize entries to ensure debit, credit, balance, date are valid numbers and strings
            const normalizedEntries: AccountTransactionRow[] = rawEntries.map((t, index) => {
                const rawDebit = t.debit ?? t.debitAmount;
                const rawCredit = t.credit ?? t.creditAmount;
                const rawBalance = t.runningBalance ?? t.balance;
                const rawDate = (t.date || t.entryDate || t.createdOn || t.createdAt || '') as string;

                const debit = rawDebit !== undefined && rawDebit !== null && !isNaN(Number(rawDebit)) ? Number(rawDebit) : 0;
                const credit = rawCredit !== undefined && rawCredit !== null && !isNaN(Number(rawCredit)) ? Number(rawCredit) : 0;
                const runningBalance = rawBalance !== undefined && rawBalance !== null && !isNaN(Number(rawBalance)) ? Number(rawBalance) : 0;

                return {
                    id: String(t.id || t.journalEntryId || `entry-${index}`),
                    date: rawDate,
                    entryNumber: String(t.entryNumber || t.journalEntryNumber || '-'),
                    type: String(t.type || t.sourceType || 'JOURNAL'),
                    accountName: String(t.accountName || reportObj.accountName || selectedItem?.name || ''),
                    narration: String(t.narration || t.lineNarration || '-'),
                    debit,
                    credit,
                    balance: runningBalance,
                    runningBalance,
                };
            });

            const openingBalance = Number(reportObj.openingBalance ?? 0);
            const closingBalance = Number(reportObj.closingBalance ?? (reportObj.balance ?? 0));

            console.log('[General Ledger] Processed Data:', { ...reportObj, entries: normalizedEntries });
            setReport({
                ...(reportObj as unknown as GeneralLedgerReport),
                accountId: String(reportObj.accountId || activeFilters.accountId),
                accountCode: String(reportObj.accountCode || selectedItem?.code || ''),
                accountName: String(reportObj.accountName || selectedItem?.name || 'Ledger Account'),
                accountType: String(reportObj.accountType || selectedItem?.typeLabel || 'Account'),
                openingBalance,
                closingBalance,
                entries: normalizedEntries,
            });
        } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : 'Failed to load report data';
            console.error('[General Ledger] Fetch error:', err);
            setError(errorMsg);
        } finally {
            setIsLoading(false);
        }
    }, [ledgerOptions]);

    useEffect(() => {
        if (isInitialized && filters.accountId) fetchData(filters);
    }, [isInitialized, filters, fetchData]);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setFilters(prev => ({ ...prev, search: searchInput }));
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const totalDebit = useMemo(() => {
        return report?.entries?.reduce((sum, r) => sum + (r.debit || 0), 0) ?? 0;
    }, [report]);

    const totalCredit = useMemo(() => {
        return report?.entries?.reduce((sum, r) => sum + (r.credit || 0), 0) ?? 0;
    }, [report]);

    const formatAmount = (amt: number | string | undefined | null) => {
        if (amt === undefined || amt === null || amt === '') return '—';
        const num = Number(amt);
        if (isNaN(num) || num === 0) return '—';
        return `₹ ${Math.abs(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const getBalanceTypeTag = (
        amt: number | string | undefined | null,
        balanceType?: string,
        accountType?: string
    ): 'Dr' | 'Cr' => {
        if (amt === undefined || amt === null || amt === '') return 'Dr';
        const num = Number(amt);
        if (isNaN(num)) return 'Dr';

        const bType = (balanceType || '').toUpperCase();
        if (bType === 'DEBIT' || bType === 'DR') return 'Dr';
        if (bType === 'CREDIT' || bType === 'CR') return 'Cr';
        if (num < 0) return 'Cr';

        const aType = (accountType || '').toUpperCase();
        if (aType === 'LIABILITY' || aType === 'EQUITY' || aType === 'INCOME') return 'Cr';
        return 'Dr';
    };

    const formatBalanceWithDrCr = (
        amt: number | string | undefined | null,
        balanceType?: string,
        accountType?: string
    ) => {
        if (amt === undefined || amt === null || amt === '') return '₹ 0.00 Dr';
        const num = Number(amt);
        if (isNaN(num)) return '₹ 0.00 Dr';

        const absVal = Math.abs(num).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

        const tag = getBalanceTypeTag(amt, balanceType, accountType);
        return `₹ ${absVal} ${tag}`;
    };

    const renderBalanceWithDrCr = (
        amt: number | string | undefined | null,
        balanceType?: string,
        accountType?: string
    ) => {
        const num = Number(amt || 0);
        const absVal = Math.abs(isNaN(num) ? 0 : num).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

        const tag = getBalanceTypeTag(amt, balanceType, accountType);
        const isDr = tag === 'Dr';

        return (
            <span className="inline-flex items-center gap-1.5">
                <span className="font-bold text-[#1E293B]">₹ {absVal}</span>
                <span className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                    isDr 
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                        : 'bg-rose-50 text-rose-600 border border-rose-100'
                }`}>
                    {tag}
                </span>
            </span>
        );
    };

    const formatDate = (dateInput: string | number | undefined | null) => {
        if (!dateInput) return '—';
        try {
            const d = new Date(dateInput);
            if (isNaN(d.getTime())) return String(dateInput || '—');
            return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        } catch {
            return String(dateInput || '—');
        }
    };

    const handleExport = async (_params: ExportParams) => {
        if (!report) return;
        try {
            setExportLoading(true);
            const exportData: ExportData = {
                storeName: 'Koduvali Furniture',
                dateRange: `${filters.startDate} to ${filters.endDate}`,
                summary: [
                    { label: 'Ledger', value: `${report.accountCode ? report.accountCode + ' - ' : ''}${report.accountName}` },
                    { label: 'Opening Balance', value: formatBalanceWithDrCr(report.openingBalance, report.openingBalanceType, report.accountType) },
                    { label: 'Total Debit', value: formatAmount(totalDebit) },
                    { label: 'Total Credit', value: formatAmount(totalCredit) },
                    { label: 'Closing Balance', value: formatBalanceWithDrCr(report.closingBalance, report.closingBalanceType, report.accountType) }
                ],
                columns: [
                    { key: 'date', label: 'Date' },
                    { key: 'entryNumber', label: 'Entry #' },
                    { key: 'narration', label: 'Narration' },
                    { key: 'debit', label: 'Debit' },
                    { key: 'credit', label: 'Credit' },
                    { key: 'balance', label: 'Running Balance' }
                ],
                rows: (report.entries || []).map(t => ({
                    date: formatDate(t.date),
                    entryNumber: t.entryNumber,
                    narration: t.narration || '-',
                    debit: t.debit > 0 ? formatAmount(t.debit) : '-',
                    credit: t.credit > 0 ? formatAmount(t.credit) : '-',
                    balance: formatAmount(t.runningBalance || 0)
                }))
            };

            const filename = `General_Ledger_${filters.accountId}_${filters.startDate}_to_${filters.endDate}`;
            if (_params.fileType === 'pdf') generatePDF(exportData, filename, 'General Ledger Report');
            else if (_params.fileType === 'xls') generateXLS(exportData, filename);
            else generateCSV(exportData, filename);

            setShowExportModal(false);
        } catch (err) {
            console.error('Export failed:', err);
        } finally {
            setExportLoading(false);
        }
    };

    const columns: ReportColumn<AccountTransactionRow>[] = [
        {
            key: 'date',
            label: 'Date',
            render: (r) => <span className="text-[13px] text-[#64748B] font-['Inter']">{formatDate(r.date)}</span>
        },
        {
            key: 'entryNumber',
            label: 'Entry #',
            render: (r) => <span className="text-[14px] font-bold text-[#1E293B] font-['Inter'] group-hover:text-[#4F46E5] transition-colors">{r.entryNumber}</span>
        },
        {
            key: 'narration',
            label: 'Narration',
            render: (r) => <span className="text-[13px] text-[#64748B] font-['Inter'] truncate" title={r.narration}>{r.narration || '-'}</span>
        },
        {
            key: 'debit',
            label: 'Debit (Dr)',
            align: 'right',
            render: (r) => (
                <span className={`text-[14px] font-bold font-['Inter'] ${r.debit > 0 ? 'text-emerald-600' : 'text-[#94A3B8]'}`}>
                    {formatAmount(r.debit)}
                </span>
            )
        },
        {
            key: 'credit',
            label: 'Credit (Cr)',
            align: 'right',
            render: (r) => (
                <span className={`text-[14px] font-bold font-['Inter'] ${r.credit > 0 ? 'text-rose-600' : 'text-[#94A3B8]'}`}>
                    {formatAmount(r.credit)}
                </span>
            )
        },
        {
            key: 'balance',
            label: 'Balance',
            align: 'right',
            render: (r) => (
                <div className="flex justify-end">
                    {renderBalanceWithDrCr(r.runningBalance ?? r.balance, undefined, report?.accountType)}
                </div>
            )
        }
    ];

    const renderTotals = () => {
        if (!report || !report.entries || report.entries.length === 0) return null;
        return (
            <div className={`grid ${GRID_TEMPLATE} gap-6 px-6 py-4 bg-gray-50/80 border border-gray-100 items-center text-[#1E293B] rounded-xl mt-4 font-['Inter'] shadow-sm`}>
                <div className="text-[12px] font-extrabold uppercase tracking-[0.15em] text-[#64748B] font-['DM_Sans'] col-span-3">
                    Total ({report.entries.length} {report.entries.length === 1 ? 'transaction' : 'transactions'})
                </div>
                <div className="text-right font-black text-[15px] text-emerald-600">
                    {formatAmount(totalDebit)}
                </div>
                <div className="text-right font-black text-[15px] text-rose-600">
                    {formatAmount(totalCredit)}
                </div>
                <div className="text-right text-[12px] text-[#94A3B8] font-bold">
                    —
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
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-[0_10px_30px_rgba(15,23,42,0.03)] border border-gray-100">
                        <div className="flex-1">
                            <h2 className="text-xl lg:text-2xl font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                                General Ledger
                            </h2>
                            <p className="text-sm text-[#64748B] mt-1 italic">
                                Transaction-by-transaction view for any account, customer, or vendor ledger
                            </p>
                        </div>
                        {/* Global Ledger Selector */}
                        <div className="w-full md:w-[380px] lg:w-[420px] flex-shrink-0">
                            <UnifiedLedgerSelect
                                label="Select Ledger Account"
                                value={filters.accountId}
                                items={ledgerOptions}
                                loading={isLedgersLoading}
                                onChange={(val) => {
                                    setTempFilters(p => ({ ...p, accountId: val }));
                                    setFilters(p => ({ ...p, accountId: val }));
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* Premium Table Card / Select Prompt */}
                {!filters.accountId ? (
                    <div className="mx-auto mb-[48px] flex w-full max-w-[1180px] flex-col items-center justify-center rounded-2xl bg-white px-12 py-20 shadow-[0_10px_30px_rgba(15,23,42,0.03)] border border-gray-100 text-center font-['DM_Sans']">
                        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#4F46E5] mb-4 shadow-sm">
                            <BookOpen size={28} />
                        </div>
                        <h3 className="text-lg font-bold text-[#0F172A] tracking-[-0.01em]">
                            No Ledger Account Selected
                        </h3>
                        <p className="text-sm text-[#64748B] mt-1.5 max-w-[440px] leading-relaxed">
                            Please search and select a chart of account, customer, or vendor from the <span className="font-semibold text-[#0F172A]">&quot;Select Ledger Account&quot;</span> dropdown above to view transactions.
                        </p>
                    </div>
                ) : (
                    <div className="mx-auto mb-[48px] relative flex w-full max-w-[1180px] flex-col gap-[26px] rounded-2xl bg-white px-12 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)] border border-gray-100">

                        <ReportSearchActions
                            searchQuery={searchInput}
                            onSearchChange={setSearchInput}
                            placeholder="Search by entry # or narration..."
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
                                        <div className="flex flex-col gap-2 flex-1 min-w-[180px] max-w-[220px]">
                                            <label className="text-[#0F172A] text-[16px] font-bold leading-[21px] tracking-[-0.02em] font-['DM_Sans']">
                                                From Date
                                            </label>
                                            <input
                                                type="date"
                                                value={tempFilters.startDate}
                                                onChange={(e) => setTempFilters(p => ({ ...p, startDate: e.target.value }))}
                                                className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 font-['Inter'] shadow-sm"
                                            />
                                        </div>
                                        <div className="flex flex-col gap-2 flex-1 min-w-[180px] max-w-[220px]">
                                            <label className="text-[#0F172A] text-[16px] font-bold leading-[21px] tracking-[-0.02em] font-['DM_Sans']">
                                                To Date
                                            </label>
                                            <input
                                                type="date"
                                                value={tempFilters.endDate}
                                                onChange={(e) => setTempFilters(p => ({ ...p, endDate: e.target.value }))}
                                                className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 font-['Inter'] shadow-sm"
                                            />
                                        </div>
                                        <div className="h-11 flex items-center gap-3 ml-auto">
                                            <button
                                                onClick={() => {
                                                    const defaultFilters = {
                                                        ...filters,
                                                        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
                                                        endDate: new Date().toISOString().split('T')[0],
                                                        accountId: '',
                                                        search: ''
                                                    };
                                                    setTempFilters(defaultFilters);
                                                    setFilters(defaultFilters);
                                                    setSearchInput('');
                                                    setReport(null);
                                                }}
                                                className="h-11 px-6 text-sm font-bold text-[#64748B] hover:bg-gray-100 rounded-full transition-all"
                                            >
                                                Reset
                                            </button>
                                            <button
                                                onClick={() => setFilters(tempFilters)}
                                                className="h-11 px-8 bg-[#4F46E5] text-white rounded-xl text-sm font-bold hover:bg-[#be1a3d] transition-all shadow-md active:scale-95"
                                            >
                                                Apply Date Filters
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Summary Row */}
                        {report && !isLoading && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-2">
                                {/* Opening Balance */}
                                <div className="bg-gray-50/60 rounded-2xl p-5 border border-gray-100 flex items-center justify-between group transition-all">
                                    <div className="flex flex-col gap-1.5 min-w-0">
                                        <span className="text-[11px] font-black text-[#94A3B8] uppercase tracking-[0.2em] font-['DM_Sans']">Opening Balance</span>
                                        <div className="text-xl font-black text-[#1E293B] font-['Inter'] tracking-tight">
                                            {renderBalanceWithDrCr(report.openingBalance, report.openingBalanceType, report.accountType)}
                                        </div>
                                    </div>
                                    <div className="w-10 h-10 rounded-xl bg-white shadow-sm border border-gray-100 flex items-center justify-center text-gray-400 group-hover:text-[#4F46E5] transition-all flex-shrink-0">
                                        <Info size={18} />
                                    </div>
                                </div>

                                {/* Total Debit */}
                                <div className="bg-emerald-50/40 rounded-2xl p-5 border border-emerald-100/80 flex items-center justify-between group transition-all">
                                    <div className="flex flex-col gap-1.5 min-w-0">
                                        <span className="text-[11px] font-black text-emerald-700 uppercase tracking-[0.2em] font-['DM_Sans']">Total Debit (Dr)</span>
                                        <span className="text-xl font-black text-emerald-600 font-['Inter'] tracking-tight">
                                            ₹ {totalDebit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                    <div className="w-10 h-10 rounded-xl bg-emerald-100/60 border border-emerald-200/60 flex items-center justify-center text-emerald-600 group-hover:scale-105 transition-transform flex-shrink-0">
                                        <ArrowUpRight size={18} />
                                    </div>
                                </div>

                                {/* Total Credit */}
                                <div className="bg-rose-50/40 rounded-2xl p-5 border border-rose-100/80 flex items-center justify-between group transition-all">
                                    <div className="flex flex-col gap-1.5 min-w-0">
                                        <span className="text-[11px] font-black text-rose-700 uppercase tracking-[0.2em] font-['DM_Sans']">Total Credit (Cr)</span>
                                        <span className="text-xl font-black text-rose-600 font-['Inter'] tracking-tight">
                                            ₹ {totalCredit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                    <div className="w-10 h-10 rounded-xl bg-rose-100/60 border border-rose-200/60 flex items-center justify-center text-rose-600 group-hover:scale-105 transition-transform flex-shrink-0">
                                        <ArrowDownRight size={18} />
                                    </div>
                                </div>

                                {/* Closing Balance */}
                                <div className="bg-gray-50/60 rounded-2xl p-5 border border-gray-100 flex items-center justify-between group transition-all">
                                    <div className="flex flex-col gap-1.5 min-w-0">
                                        <span className="text-[11px] font-black text-[#94A3B8] uppercase tracking-[0.2em] font-['DM_Sans']">Closing Balance</span>
                                        <div className="text-xl font-black text-[#1E293B] font-['Inter'] tracking-tight">
                                            {renderBalanceWithDrCr(report.closingBalance, report.closingBalanceType, report.accountType)}
                                        </div>
                                    </div>
                                    <div className="w-10 h-10 rounded-xl bg-[#4F46E5] shadow-md shadow-[#4F46E5]/20 flex items-center justify-center text-white transform group-hover:scale-105 transition-transform flex-shrink-0">
                                        <TrendingUp size={18} />
                                    </div>
                                </div>
                            </div>
                        )}

                        <ReportTable
                            columns={columns}
                            records={report?.entries || []}
                            loading={isLoading}
                            error={error}
                            gridTemplate={GRID_TEMPLATE}
                            totals={{ render: renderTotals }}
                            emptyMessage="No transactions found for the selected period"
                        />
                    </div>
                )}

                <ExportModal
                    isOpen={showExportModal}
                    onClose={() => setShowExportModal(false)}
                    onExport={handleExport}
                    loading={exportLoading}
                />
            </DashboardLayout>
        </DashboardProvider >
    );
};

export default GeneralLedgerReportPage;

