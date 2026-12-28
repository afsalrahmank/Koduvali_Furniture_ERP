'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { DashboardProvider } from '@/app/dashboard/context/DashboardContext';
import { ExportModal, ReportTable, type ReportColumn, ReportSearchActions, type ExportParams } from '@/app/dashboard/reports/components';
import { generateCSV, generateXLS, generatePDF, type ExportData } from '@/app/dashboard/reports/utils/exportUtils';
import { getAccountTypeSummaryReport, AccountTypeSummaryReportResponse } from '../services/accountingReportsApi';
import { useAuthContext } from '@/context/AuthContext';

const GRID_TEMPLATE = "grid-cols-[2.5fr_1fr_1fr]";

interface ExtendedRow {
    id: string;
    isHeader?: boolean;
    label: string;
    debit?: number | null;
    credit?: number | null;
}

const AccountTypeSummaryReportPage = () => {
    const { isInitialized } = useAuthContext();
    const [isLoading, setIsLoading] = useState(true);
    const [report, setReport] = useState<AccountTypeSummaryReportResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [searchInput, setSearchInput] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        search: '',
        sourceType: ''
    });
    const [tempFilters, setTempFilters] = useState(filters);
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await getAccountTypeSummaryReport(filters);
            console.log('Account Type Summary API Response:', data);
            setReport(data);
        } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : 'Failed to load report data';
            setError(errorMsg);
        } finally {
            setIsLoading(false);
        }
    }, [filters]);

    useEffect(() => { if (isInitialized) fetchData(); }, [isInitialized, fetchData]);

    const formatAmount = (amt: number | null | undefined) => {
        if (amt === null || amt === undefined) return '';
        const val = Math.abs(amt);
        if (val === 0) return '0.00';
        return val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const flatRows = useMemo(() => {
        if (!report || !report.groups) return [];
        const search = searchInput.toLowerCase();
        const rows: ExtendedRow[] = [];

        report.groups.forEach((group, gIdx) => {
            const filteredLines = group.lines.filter(l =>
                l.subTypeLabel.toLowerCase().includes(search) ||
                group.accountTypeLabel.toLowerCase().includes(search)
            );

            if (filteredLines.length > 0) {
                // Insert group header
                rows.push({
                    id: `header-${gIdx}`,
                    isHeader: true,
                    label: group.accountTypeLabel
                });

                // Insert lines
                filteredLines.forEach((line, lIdx) => {
                    rows.push({
                        id: `line-${gIdx}-${lIdx}`,
                        label: line.subTypeLabel,
                        debit: line.debit,
                        credit: line.credit
                    });
                });
            }
        });

        return rows;
    }, [report, searchInput]);

    const columns: ReportColumn<ExtendedRow>[] = [
        {
            key: 'label',
            label: 'Account Type',
            render: (r) => {
                if (r.isHeader) return <span className="font-bold text-[#0F172A] text-[15px]">{r.label}</span>;
                return <span className="text-[14px] text-[#1E293B] font-['Inter'] pl-4 border-l-2 border-transparent group-hover:border-[#4F46E5] transition-all">{r.label}</span>;
            }
        },
        {
            key: 'debit',
            label: 'Debit',
            align: 'right',
            render: (r) => {
                if (r.isHeader) return null;
                return <span className="text-[14px] font-medium text-[#1E293B] font-['Inter']">{formatAmount(r.debit)}</span>;
            }
        },
        {
            key: 'credit',
            label: 'Credit',
            align: 'right',
            render: (r) => {
                if (r.isHeader) return null;
                return <span className="text-[14px] font-medium text-[#1E293B] font-['Inter']">{formatAmount(r.credit)}</span>;
            }
        }
    ];

    const handleExport = async (_params: ExportParams) => {
        if (!flatRows || flatRows.length === 0) return;
        try {
            setExportLoading(true);

            // Map flat properties preserving structure
            const rawRows = flatRows.map(r => {
                return {
                    isHeader: r.isHeader,
                    accountType: r.isHeader ? r.label : `  ${r.label}`, // Add padding to denote nesting in export
                    debit: r.isHeader ? '' : formatAmount(r.debit),
                    credit: r.isHeader ? '' : formatAmount(r.credit)
                };
            });

            const exportData: ExportData = {
                storeName: 'Koduvali Furniture',
                dateRange: `${filters.startDate} to ${filters.endDate}`,
                summary: [],
                columns: [
                    { key: 'accountType', label: 'Account Type' },
                    { key: 'debit', label: 'Debit' },
                    { key: 'credit', label: 'Credit' }
                ],
                rows: rawRows
            };

            const filename = `Account_Type_Summary_${filters.startDate}_to_${filters.endDate}`;
            if (_params.fileType === 'pdf') generatePDF(exportData, filename, 'Account Type Summary');
            else if (_params.fileType === 'xls') generateXLS(exportData, filename);
            else generateCSV(exportData, filename);

            setShowExportModal(false);
        } catch (err) {
            console.error('Export failed:', err);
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
                    <h2 className="text-xl lg:text-[26px] font-bold text-[#0F172A] tracking-[-0.02em]">Account Type Summary</h2>
                </div>

                <div className="mx-auto mb-[48px] relative flex w-full flex-col gap-[26px] rounded-2xl bg-white px-8 pb-8 pt-10 shadow-[0_10px_30px_rgba(15,23,42,0.05)] border border-gray-100">
                    <ReportSearchActions searchQuery={searchInput} onSearchChange={setSearchInput} placeholder="Search by type or sub-type..." onFilterClick={() => setShowFilters(!showFilters)} onExportClick={() => setShowExportModal(true)} isFilterActive={showFilters} />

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
                                    <div className="h-11 flex items-center gap-3 ml-auto">
                                        <button
                                            onClick={() => {
                                                const defaultFilters = {
                                                    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
                                                    endDate: new Date().toISOString().split('T')[0],
                                                    search: '',
                                                    sourceType: ''
                                                };
                                                setTempFilters(defaultFilters);
                                                setFilters(defaultFilters);
                                                setSearchInput('');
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

                    <div className="w-full relative">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-40"><Loader2 className="animate-spin text-[#4F46E5]" size={40} /></div>
                        ) : (
                            <div className="w-full">
                                <ReportTable columns={columns} records={flatRows} loading={false} error={error} gridTemplate={GRID_TEMPLATE} emptyMessage="No summary data found" />
                            </div>
                        )}
                    </div>
                </div>
                <ExportModal isOpen={showExportModal} onClose={() => setShowExportModal(false)} onExport={handleExport} loading={exportLoading} />
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default AccountTypeSummaryReportPage;
