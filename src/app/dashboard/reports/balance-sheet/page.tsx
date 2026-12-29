'use client';

import { DEMO_MODE } from '@/lib/demo/config';
import React, { useState, useEffect, useCallback } from 'react';
import { redirect } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { Loader2, Download, Calendar as CalendarIcon } from 'lucide-react';
import { useAuthContext } from '@/context/AuthContext';
import { getBalanceSheet, getBalanceSheetEntries, type BalanceSheetResponse, type BalanceSheetParams, type BalanceSheetEntry, type BalanceSheetSection } from './services/balanceSheetApi';


import { CustomDateModal } from '@/app/dashboard/reports/components';
import { generatePDF, type ExportData } from '../utils/exportUtils';
import AddEntryModal from './components/AddEntryModal';
import { Edit2 } from 'lucide-react';



const FIXED_NAME_ENTRIES = [
    'tax payable',
    'tcs payable',
    'tds payable',
    'accounts payable'
];

const CURRENT_LIABILITY_PREDEFINED = [
    'Tax Payable',
    'TCS Payable',
    'TDS Payable',
    'Accounts Payable'
];

const SYSTEM_ENTRIES = [
    ...FIXED_NAME_ENTRIES,
    'net profit',
    'net loss'
];


function isSystemEntry(name: string) {
    return SYSTEM_ENTRIES.some(systemName => name.toLowerCase().includes(systemName));
}

function isFixedNameEntry(name: string) {
    return FIXED_NAME_ENTRIES.some(fixedName => name.toLowerCase().includes(fixedName));
}





// The live backend's /reports/balance-sheet has a different shape and does not
// balance, so outside the demo the accounting balance sheet is used instead.
export default function BalanceSheetPage() {
    if (!DEMO_MODE) redirect('/dashboard/accounting/reports/balance-sheet');
    return <DemoBalanceSheet />;
}

function DemoBalanceSheet() {
    const { isInitialized } = useAuthContext();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [data, setData] = useState<BalanceSheetResponse | null>(null);

    // Filter States
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

    const [showDatePicker, setShowDatePicker] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    // Add Entry Modal State
    const [addModal, setAddModal] = useState<{
        isOpen: boolean;
        category: string;
        side: 'asset' | 'liability';
        displayName: string;
        initialData?: BalanceSheetEntry | null;
    }>({
        isOpen: false,
        category: '',
        side: 'asset',
        displayName: '',
        initialData: null
    });



    const fetchBalanceSheet = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const today = new Date().toISOString().split('T')[0];
            const isToday = startDate === today && endDate === today;

            const params: BalanceSheetParams = {
                dateFilter: isToday ? 'today' : 'custom',
                startDate: startDate,
                endDate: endDate,
            };

            const entriesParams = {
                asOfDate: endDate || new Date().toISOString().split('T')[0],
            };


            const [reportData, manualEntries] = await Promise.all([
                getBalanceSheet(params),
                getBalanceSheetEntries(entriesParams)
            ]);

            // Merge manual entries with report data to get real IDs
            const mergeEntries = (section: BalanceSheetSection, categoryKey: string, side: 'asset' | 'liability') => {

                if (!section?.entries) return;

                section.entries = section.entries.map((reportEntry: BalanceSheetEntry) => {
                    const match = manualEntries.find(me =>
                        me.ledgerName === reportEntry.ledgerName &&
                        me.category === categoryKey &&
                        me.side === side
                    );

                    return match ? { ...reportEntry, ...match } : reportEntry;
                });
            };

            mergeEntries(reportData.liabilities.capital, 'capital', 'liability');
            mergeEntries(reportData.liabilities.currentLiability, 'current_liability', 'liability');
            mergeEntries(reportData.liabilities.loans, 'loans', 'liability');
            mergeEntries(reportData.assets.currentAssets, 'current_assets', 'asset');
            mergeEntries(reportData.assets.fixedAssets, 'fixed_assets', 'asset');
            mergeEntries(reportData.assets.investments, 'investments', 'asset');
            mergeEntries(reportData.assets.loansAdvance, 'loans_advance', 'asset');


            const ensureVisibleEntries = (section: BalanceSheetSection, predefinedNames: string[]) => {
                if (!section.entries) section.entries = [];

                predefinedNames.forEach(name => {
                    const exists = section.entries.some((e: BalanceSheetEntry) => e.ledgerName.toLowerCase() === name.toLowerCase());

                    if (!exists) {
                        section.entries.push({
                            ledgerName: name,
                            amount: 0,
                            isAutoCalculated: true
                        });
                    }
                });
            };

            ensureVisibleEntries(reportData.liabilities.currentLiability, CURRENT_LIABILITY_PREDEFINED);

            setData(reportData);


        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch balance sheet data');
        } finally {
            setLoading(false);
        }
    }, [startDate, endDate]);

    useEffect(() => {
        if (isInitialized) {
            fetchBalanceSheet();
        }
    }, [isInitialized, fetchBalanceSheet]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 2,
        }).format(amount);
    };

    const handleExport = async () => {
        if (!data) return;
        try {
            setExportLoading(true);

            const storeInfo = JSON.parse(localStorage.getItem('store') || '{}');
            const storeName = storeInfo.storeName || 'Koduvali Furniture';

            const exportData: ExportData = {
                storeName,
                dateRange: startDate === endDate ? `As of ${new Date(endDate).toLocaleDateString('en-GB')}` : `${new Date(startDate).toLocaleDateString('en-GB')} to ${new Date(endDate).toLocaleDateString('en-GB')}`,
                summary: [
                    { label: 'Total Assets', value: formatCurrency(data.assets.total) },
                    { label: 'Total Liabilities', value: formatCurrency(data.liabilities.total) },
                    { label: 'Difference', value: formatCurrency(data.balanceCheck.difference) },
                ],
                columns: [
                    { key: 'category', label: 'Category' },
                    { key: 'item', label: 'Item' },
                    { key: 'amount', label: 'Amount' },
                ],
                rows: [
                    { category: 'ASSETS', item: '', amount: '' },
                    ...data.assets.currentAssets.entries.map(e => ({ category: 'Current Assets', item: e.ledgerName, amount: formatCurrency(e.amount) })),
                    ...data.assets.fixedAssets.entries.map(e => ({ category: 'Fixed Assets', item: e.ledgerName, amount: formatCurrency(e.amount) })),
                    ...data.assets.investments.entries.map(e => ({ category: 'Investments', item: e.ledgerName, amount: formatCurrency(e.amount) })),
                    ...data.assets.loansAdvance.entries.map(e => ({ category: 'Loans Advance', item: e.ledgerName, amount: formatCurrency(e.amount) })),
                    { category: '', item: 'TOTAL ASSETS', amount: formatCurrency(data.assets.total) },
                    { category: 'LIABILITIES', item: '', amount: '' },
                    ...data.liabilities.capital.entries.map(e => ({ category: 'Capital', item: e.ledgerName, amount: formatCurrency(e.amount) })),
                    ...data.liabilities.currentLiability.entries.map(e => ({ category: 'Current Liability', item: e.ledgerName, amount: formatCurrency(e.amount) })),
                    ...data.liabilities.loans.entries.map(e => ({ category: 'Loans', item: e.ledgerName, amount: formatCurrency(e.amount) })),
                    { category: '', item: 'TOTAL LIABILITIES', amount: formatCurrency(data.liabilities.total) },
                ],
            };

            generatePDF(exportData, `Balance_Sheet_${endDate}`, 'Balance Sheet Report');
        } catch (err) {
            console.error('Export failed:', err);
        } finally {
            setExportLoading(false);
        }
    };

    if (loading && !data) {
        return (
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex items-center justify-center h-[60vh]">
                    <Loader2 className="w-12 h-12 animate-spin text-[#4F46E5]" />
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <DashboardHeader />
            <div className="flex flex-col gap-8 pb-10">
                <div className="flex flex-col gap-4">
                    <div className="w-full h-[0.5px] bg-gray-300" />
                    <div className="flex items-center justify-between">
                        <h2 className="text-3xl font-bold text-[#1E293B] font-sans tracking-[-0.02em]">Balance Sheet</h2>
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => setShowDatePicker(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all text-sm font-medium text-gray-700 font-sans"
                            >
                                <CalendarIcon size={18} />
                                {startDate === endDate
                                    ? `As of: ${new Date(endDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}`
                                    : `${new Date(startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} - ${new Date(endDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`
                                }
                            </button>
                            <button
                                onClick={handleExport}
                                disabled={exportLoading}
                                className="flex items-center gap-2 bg-[#4F46E5] text-white px-5 py-2.5 rounded-xl hover:bg-[#4338CA] transition-all text-sm font-bold shadow-sm font-sans"
                            >
                                {exportLoading ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                                Export PDF
                            </button>
                        </div>
                    </div>
                </div>

                <AddEntryModal
                    isOpen={addModal.isOpen}
                    onClose={() => setAddModal({ ...addModal, isOpen: false })}
                    onSuccess={() => fetchBalanceSheet()}
                    category={addModal.category}
                    side={addModal.side}
                    displayName={addModal.displayName}
                    initialData={addModal.initialData}
                />



                {error && (
                    <div className="p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100 flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-red-500" />
                        <span className="font-medium">{error}</span>
                    </div>
                )}

                <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-8 rounded-[32px] bg-white px-8 pb-8 pt-8 shadow-sm border border-gray-100 overflow-hidden">
                    {data && (
                        <div className="bg-white rounded-2xl overflow-hidden border border-gray-100">
                            <div className="grid grid-cols-2 border-b border-gray-100">
                                <div className="px-8 py-4 bg-gray-50/50 border-r border-gray-100">
                                    <span className="text-[12px] font-black text-gray-400 uppercase tracking-[0.2em]">Liabilities & Equity</span>
                                </div>
                                <div className="px-8 py-4 bg-gray-50/50">
                                    <span className="text-[12px] font-black text-gray-400 uppercase tracking-[0.2em]">Assets</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 relative min-h-[500px]">
                                <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-gray-100 -translate-x-1/2 z-10" />

                                <div className="flex flex-col">
                                    <div className="p-8 space-y-10">
                                        {[
                                            { section: data.liabilities.capital, key: 'capital' },
                                            { section: data.liabilities.currentLiability, key: 'current_liability' },
                                            { section: data.liabilities.loans, key: 'loans' }
                                        ].map(({ section, key }, idx) => (

                                            <div key={idx} className="space-y-4">
                                                <SectionHeader
                                                    label={section.displayName}
                                                    total={section.total}
                                                />


                                                {section.entries.length > 0 ? (
                                                    section.entries.map((entry, entryIdx) => (
                                                        <BalanceRow
                                                            key={entryIdx}
                                                            label={entry.ledgerName}
                                                            value={entry.amount}
                                                            isPositive={entry.amount > 0}
                                                            isEmphasized={isSystemEntry(entry.ledgerName)}
                                                            onEdit={!DEMO_MODE || (entry.isAutoCalculated && !isFixedNameEntry(entry.ledgerName)) ? undefined : () => setAddModal({
                                                                isOpen: true,
                                                                category: key,
                                                                side: 'liability',
                                                                displayName: section.displayName,
                                                                initialData: entry
                                                            })}
                                                        />


                                                    ))
                                                ) : (
                                                    <div className="text-xs text-gray-300 italic py-1">No active entries</div>
                                                )}

                                                {DEMO_MODE && <button
                                                    onClick={() => setAddModal({
                                                        isOpen: true,
                                                        category: key,
                                                        side: 'liability',
                                                        displayName: section.displayName
                                                    })}
                                                    className="w-fit px-2 py-1 text-[11px] font-bold text-[#4F46E5] hover:bg-[#4F46E5]/5 rounded-lg transition-all"
                                                >
                                                    + Add New Entry
                                                </button>}
                                            </div>

                                        ))}
                                    </div>

                                    <div className="mt-auto bg-gray-900 px-8 py-6 text-white flex justify-between items-center mr-[0.5px]">
                                        <div>
                                            <span className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] block mb-1">Total Liabilities</span>
                                            <span className="text-[11px] text-white/40 font-medium italic">Balanced against assets</span>
                                        </div>
                                        <span className="text-2xl font-black">{formatCurrency(data.balanceCheck.liabilitiesTotal)}</span>
                                    </div>
                                </div>

                                <div className="flex flex-col">
                                    <div className="p-8 space-y-10">
                                        {[
                                            { section: data.assets.currentAssets, key: 'current_assets' },
                                            { section: data.assets.fixedAssets, key: 'fixed_assets' },
                                            { section: data.assets.investments, key: 'investments' },
                                            { section: data.assets.loansAdvance, key: 'loans_advance' }
                                        ].map(({ section, key }, idx) => (

                                            <div key={idx} className="space-y-4">
                                                <SectionHeader
                                                    label={section.displayName}
                                                    total={section.total}
                                                />


                                                {section.entries.length > 0 ? (
                                                    section.entries.map((entry, entryIdx) => (
                                                        <BalanceRow
                                                            key={entryIdx}
                                                            label={entry.ledgerName}
                                                            value={entry.amount}
                                                            isPositive={entry.amount > 0}
                                                            onEdit={!DEMO_MODE || (entry.isAutoCalculated && !isFixedNameEntry(entry.ledgerName)) ? undefined : () => setAddModal({
                                                                isOpen: true,
                                                                category: key,
                                                                side: 'asset',
                                                                displayName: section.displayName,
                                                                initialData: entry
                                                            })}
                                                        />


                                                    ))
                                                ) : (
                                                    <div className="text-xs text-gray-300 italic py-1">No active entries</div>
                                                )}
                                                {DEMO_MODE && <button
                                                    onClick={() => setAddModal({
                                                        isOpen: true,
                                                        category: key,
                                                        side: 'asset',
                                                        displayName: section.displayName
                                                    })}
                                                    className="w-fit px-2 py-1 text-[11px] font-bold text-[#4F46E5] hover:bg-[#4F46E5]/5 rounded-lg transition-all"
                                                >
                                                    + Add New Entry
                                                </button>}

                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-auto bg-[#4F46E5] px-8 py-6 text-white flex justify-between items-center ml-[0.5px]">
                                        <div>
                                            <span className="text-white/80 text-[10px] font-black uppercase tracking-[0.2em] block mb-1">Total Assets</span>
                                            <span className="text-[11px] text-white/50 font-medium italic">Net book value</span>
                                        </div>
                                        <span className="text-2xl font-black">{formatCurrency(data.balanceCheck.assetsTotal)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <CustomDateModal
                    isOpen={showDatePicker}
                    onClose={() => setShowDatePicker(false)}
                    initialStartDate={startDate}
                    initialEndDate={endDate}
                    onApply={(start, end) => {
                        setStartDate(start);
                        setEndDate(end);
                        setShowDatePicker(false);
                    }}
                />
            </div>
        </DashboardLayout>
    );
}


function SectionHeader({ label, total }: { label: string, total: number }) {
    return (
        <div className="pb-1 border-b border-gray-100 flex justify-between items-center group font-dm-sans">
            <h4 className="text-[12px] font-black text-[#1E293B] uppercase tracking-[0.15em]">{label}</h4>
            <div className="flex items-center gap-3">
                <span className="text-[14px] font-black text-[#4F46E5] tabular-nums">
                    {new Intl.NumberFormat('en-IN', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 2,
                    }).format(total)}
                </span>
                <div className="h-[2px] w-0 bg-[#4F46E5]/30 transition-all duration-300 group-hover:w-12 rounded-full" />
            </div>
        </div>
    );
}




function BalanceRow({
    label,
    value,
    isPositive = false,
    isEmphasized = false,
    onEdit
}: {
    label: string,
    value: number,
    isPositive?: boolean,
    isEmphasized?: boolean,
    onEdit?: () => void
}) {
    return (
        <div className={`flex items-center justify-between py-2 group/row transition-all duration-200 hover:px-2 hover:bg-gray-100 rounded-lg ${isEmphasized ? 'bg-gray-50/80 px-2' : ''} font-dm-sans`}>
            <div className="flex items-center gap-2">
                <span className={`text-[15px] ${isEmphasized ? 'font-bold text-[#1E293B]' : 'font-medium text-gray-500'}`}>{label}</span>
                {onEdit && (
                    <button
                        onClick={onEdit}
                        className="opacity-0 group-hover/row:opacity-100 p-1 hover:bg-gray-200 rounded transition-all text-gray-400 hover:text-[#4F46E5]"
                    >
                        <Edit2 size={12} />
                    </button>
                )}
            </div>
            <span className={`text-[16px] font-black font-inter tabular-nums transition-colors ${isEmphasized ? 'text-[#4F46E5]' :

                isPositive ? 'text-green-600' : 'text-[#1E293B]'
                }`}>
                {new Intl.NumberFormat('en-IN', {
                    style: 'currency',
                    currency: 'INR',
                    minimumFractionDigits: 2,
                }).format(value)}
            </span>
        </div>
    );
}
