"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
    X,
    ChevronDown,
    Loader2,
    RotateCcw
} from 'lucide-react';
import DashboardLayout from "../../../components/DashboardLayout";
import DashboardHeader from "../../../components/DashboardHeader";
import { DashboardProvider } from "../../../context/DashboardContext";
import { 
    getJournalEntryById, 
    getJournalEntries, 
    getJournalActivityLogs,
    voidJournalEntry,
    JournalEntry,
    JournalActivityLog
} from "../services/journalEntriesApi";
import { useAuthContext } from "@/context/AuthContext";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getStatusClasses = (status: JournalEntry['status']): string => {
    switch (status) {
        case 'POSTED':
            return 'bg-[#E6F4F1] text-[#10B981]';
        case 'DRAFT':
            return 'bg-[#FFF9E6] text-[#B7791F]';
        case 'VOID':
            return 'bg-[rgba(79,70,229,0.05)] text-[#4F46E5]';
        default:
            return 'bg-gray-100 text-gray-600';
    }
};

const formatStatus = (status: JournalEntry['status'] | string): string => {
    if (!status) return '';
    const s = status.toUpperCase();
    if (s === 'VOID') return 'Reversed';
    if (s === 'POSTED') return 'Published';
    return status.charAt(0) + status.slice(1).toLowerCase();
};

const formatDate = (iso: string): string => {
    if (!iso) return '-';
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const formatAmount = (amount: string | number, showCurrency = false): string => {
    const n = typeof amount === 'string' ? parseFloat(amount) : amount;
    const formatted = (isNaN(n) ? 0 : n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return showCurrency ? `₹ ${formatted}` : formatted;
};

// ─── Main Component ───────────────────────────────────────────────────────────

const JournalDetailsPage = () => {
    const { id } = useParams();
    const router = useRouter();
    const { isInitialized } = useAuthContext();

    const [entry, setEntry] = useState<JournalEntry | null>(null);
    const [entries, setEntries] = useState<JournalEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'overview' | 'activity'>('overview');
    const [activityLogs, setActivityLogs] = useState<JournalActivityLog[]>([]);
    const [logsLoading, setLogsLoading] = useState(false);
    const [isVoiding, setIsVoiding] = useState(false);

    useEffect(() => {
        if (!isInitialized) return;

        const fetchData = async () => {
            try {
                setIsLoading(true);
                const [entryData, listData] = await Promise.all([
                    getJournalEntryById(id as string),
                    getJournalEntries()
                ]);
                setEntry(entryData);
                setEntries(listData);
            } catch (err) {
                console.error('Error fetching journal details:', err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [id, isInitialized]);

    useEffect(() => {
        if (!isInitialized || activeTab !== 'activity' || !id) return;

        const fetchLogs = async () => {
            try {
                setLogsLoading(true);
                const logs = await getJournalActivityLogs(id as string);
                setActivityLogs(logs);
            } catch (err) {
                console.error('Error fetching activity logs:', err);
            } finally {
                setLogsLoading(false);
            }
        };

        fetchLogs();
    }, [id, isInitialized, activeTab]);

    const handleVoidJournal = async () => {
        if (!entry) return;
        if (!window.confirm(`Are you sure you want to reverse journal entry "${entry.entryNumber}"? This will mark it as VOID.`)) return;

        setIsVoiding(true);
        try {
            await voidJournalEntry(entry.id);
            setEntry(prev => prev ? { ...prev, status: 'VOID' } : null);
            setEntries(prev => prev.map(e => e.id === entry.id ? { ...e, status: 'VOID' } : e));
            try {
                const logs = await getJournalActivityLogs(entry.id);
                setActivityLogs(logs);
            } catch (logErr) {
                console.error('Error re-fetching activity logs:', logErr);
            }
        } catch (err) {
            console.error('Error reversing journal entry:', err);
            alert((err as Error).message || 'Failed to reverse journal entry');
        } finally {
            setIsVoiding(false);
        }
    };

    if (isLoading) {
        return (
            <DashboardProvider>
                <DashboardLayout>
                    <DashboardHeader />
                    <div className="flex items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5]" />
                    </div>
                </DashboardLayout>
            </DashboardProvider>
        );
    }

    if (!entry) {
        return (
            <DashboardProvider>
                <DashboardLayout>
                    <DashboardHeader />
                    <div className="p-8 text-center text-gray-500">
                        Journal entry not found.
                    </div>
                </DashboardLayout>
            </DashboardProvider>
        );
    }

    return (
        <DashboardProvider>
            <DashboardLayout noPadding>
                <div className="flex flex-col h-screen overflow-hidden">
                    <div className="px-[27px]">
                        <DashboardHeader />
                    </div>
                    <div className="flex flex-1 overflow-hidden bg-[#F8F9FB]">
                    {/* ── Left Sidebar: Journal List ── */}
                    <div className="w-[320px] border-r border-[#E9EDF7] bg-white flex flex-col shrink-0 overflow-hidden">
                        <div className="p-4 border-b border-[#E9EDF7]">
                            <div className="flex items-center mb-4">
                                <div className="flex items-center gap-2 text-[#1E293B] font-bold text-[15px] cursor-pointer">
                                    All Manual Jour... <ChevronDown size={16} />
                                </div>
                            </div>

                            <button className="flex items-center gap-1 text-[13px] text-[#1E293B] font-medium mb-2">
                                Period: All <ChevronDown size={14} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto">
                            {entries.length === 0 ? (
                                <div className="p-8 text-center text-gray-400 text-sm italic">No journal entries found</div>
                            ) : (
                                entries.map(e => (
                                    <div 
                                        key={e.id}
                                        onClick={() => router.push(`/dashboard/accounting/journals/${e.id}`)}
                                        className={`p-4 border-b border-[#F3F4F6] cursor-pointer transition-colors ${e.id === entry.id ? 'bg-[#F1F5F9]' : 'hover:bg-gray-50'}`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <input type="checkbox" className="mt-1 rounded border-gray-300" onClick={(e) => e.stopPropagation()} />
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-center mb-1">
                                                    <span className="text-[13px] font-semibold text-[#1E293B]">{formatDate(e.entryDate)}</span>
                                                    <span className="text-[13px] font-bold text-[#0F172A]">{formatAmount(e.totalDebit, true)}</span>
                                                </div>
                                                <div className="flex justify-between items-center">
                                                    <span className="text-[12px] text-[#64748B]">{e.entryNumber}</span>
                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-[4px] tracking-wide uppercase ${getStatusClasses(e.status)}`}>
                                                        {e.status === 'VOID' ? 'Reversed' : e.status}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* ── Main Content: Journal Detail ── */}
                    <div className="flex-1 overflow-hidden flex flex-col bg-white">
                        {/* Detail Header */}
                        <div className="h-[60px] border-b border-[#E9EDF7] px-6 flex items-center justify-between bg-white shrink-0">
                            <h1 className="text-xl font-bold text-[#1E293B]">{entry.entryNumber}</h1>
                            <div className="flex items-center gap-3">
                                {entry.entryType === 'MANUAL' && entry.status === 'POSTED' && (
                                    <button 
                                        type="button"
                                        onClick={handleVoidJournal}
                                        disabled={isVoiding}
                                        className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#4F46E5] border border-[#4F46E5]/30 rounded-lg hover:bg-[#4F46E5]/5 transition-colors disabled:opacity-50"
                                        title="Reverse Journal (Void)"
                                    >
                                        {isVoiding ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                                        <span>Reverse Journal</span>
                                    </button>
                                )}
                                <button 
                                    onClick={() => router.push('/dashboard/accounting/journals')}
                                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>


                        {/* Detail Content */}
                        <div className="flex-1 overflow-y-auto bg-white">
                            <div className="max-w-[1000px] mx-auto p-10">
                                {/* Page Tabs and Buttons */}
                                <div className="flex items-center justify-between mb-8">
                                    <div className="flex gap-8 relative border-b border-gray-100 w-full">
                                        <button 
                                            onClick={() => setActiveTab('overview')}
                                            className={`pb-3 text-[14px] font-bold transition-all relative ${activeTab === 'overview' ? 'text-[#4F46E5]' : 'text-gray-400'}`}
                                        >
                                            Overview
                                            {activeTab === 'overview' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-[#4F46E5]"></div>}
                                        </button>
                                        <button 
                                            onClick={() => setActiveTab('activity')}
                                            className={`pb-3 text-[14px] font-bold transition-all relative ${activeTab === 'activity' ? 'text-[#4F46E5]' : 'text-gray-400'}`}
                                        >
                                            Activity Logs
                                            {activeTab === 'activity' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-[#4F46E5]"></div>}
                                        </button>


                                    </div>
                                </div>

                                {/* Overview Content */}
                                {activeTab === 'overview' && (
                                    <div className="animate-in fade-in duration-300">
                                        <div className="flex items-center gap-3 mb-8">
                                            <h2 className="text-[28px] font-bold text-[#0F172A]">{entry.entryNumber}</h2>
                                            <span className={`text-[12px] font-bold px-3 py-1 rounded-[4px] tracking-wide uppercase ${entry.status === 'POSTED' ? 'bg-[#10B981] text-white' : getStatusClasses(entry.status)}`}>
                                                {formatStatus(entry.status)}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-x-16 gap-y-4 mb-12 max-w-[800px]">
                                            <InfoRow label="Journal#" value={entry.entryNumber} />
                                            <InfoRow label="Reference Number" value={entry.sourceNumber || '-'} />
                                            <InfoRow label="Journal Date" value={formatDate(entry.entryDate)} />
                                            <InfoRow label="Transaction Type" value="Journal" />
                                            <InfoRow label="Currency" value="INR" />
                                            <InfoRow label="Reporting Method" value="Accrual and Cash" />
                                            <InfoRow label="Notes" value={<span className="text-gray-400 lowercase">{entry.narration || 'no notes'}</span>} />
                                        </div>

                                        <div className="mt-16">
                                            <h3 className="text-[18px] font-bold text-[#0F172A] mb-6">Journal Details</h3>
                                            <table className="w-full text-left">
                                                <thead>
                                                    <tr className="border-b border-[#E9EDF7] text-[11px] font-bold text-[#94A3B8] tracking-wider uppercase">
                                                        <th className="py-3 px-1">ITEM</th>
                                                        <th className="py-3 px-1">CONTACT</th>
                                                        <th className="py-3 px-1 text-right w-[120px]">DEBIT</th>
                                                        <th className="py-3 px-1 text-right w-[120px]">CREDIT</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="text-[14px]">
                                                    {entry.lines.map((line, idx) => (
                                                        <tr key={idx} className="border-b border-[#F8F9FA] transition-colors hover:bg-gray-50/50">
                                                            <td className="py-4 px-1 font-semibold text-[#0F172A]">{line.accountName || 'Unknown Account'}</td>
                                                            <td className="py-4 px-1 text-gray-400"> - </td>
                                                            <td className="py-4 px-1 text-right font-medium text-[#1E293B]">
                                                                <div className="max-w-[120px] ml-auto truncate" title={parseFloat(line.debitAmount) > 0 ? formatAmount(line.debitAmount) : ''}>
                                                                    {parseFloat(line.debitAmount) > 0 ? formatAmount(line.debitAmount) : ''}
                                                                </div>
                                                            </td>
                                                            <td className="py-4 px-1 text-right font-medium text-[#1E293B]">
                                                                <div className="max-w-[120px] ml-auto truncate" title={parseFloat(line.creditAmount) > 0 ? formatAmount(line.creditAmount) : ''}>
                                                                    {parseFloat(line.creditAmount) > 0 ? formatAmount(line.creditAmount) : ''}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                                <tfoot>
                                                    <tr className="text-[13px]">
                                                        <td colSpan={2} className="py-6 px-1 text-right text-gray-400 font-medium pr-10">Sub Total</td>
                                                        <td className="py-6 px-1 text-right font-medium text-gray-500">{formatAmount(entry.totalDebit)}</td>
                                                        <td className="py-6 px-1 text-right font-medium text-gray-500">{formatAmount(entry.totalCredit)}</td>
                                                    </tr>
                                                    <tr className="text-[16px] font-bold">
                                                        <td colSpan={2} className="py-4 px-1 text-right text-[#0F172A] pr-10">Total Amount</td>
                                                        <td className="py-4 px-1 text-right text-[#0F172A]">
                                                            <div className="max-w-[120px] ml-auto truncate" title={formatAmount(entry.totalDebit, true)}>
                                                                {formatAmount(entry.totalDebit, true)}
                                                            </div>
                                                        </td>
                                                        <td className="py-4 px-1 text-right text-[#0F172A]">
                                                            <div className="max-w-[120px] ml-auto truncate" title={formatAmount(entry.totalCredit, true)}>
                                                                {formatAmount(entry.totalCredit, true)}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                </tfoot>
                                            </table>
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'activity' && (
                                    <div className="animate-in fade-in duration-300">
                                        <h3 className="text-[18px] font-bold text-[#0F172A] mb-8">Activity Logs</h3>
                                        
                                        {logsLoading ? (
                                            <div className="flex justify-center py-10">
                                                <Loader2 className="animate-spin text-[#4F46E5] w-6 h-6" />
                                            </div>
                                        ) : activityLogs.length === 0 ? (
                                            <div className="py-10 text-center text-gray-400">
                                                No activity logs found for this journal.
                                            </div>
                                        ) : (
                                            <div className="space-y-6">
                                                {activityLogs.map((log, idx) => (
                                                    <div key={idx} className="flex gap-4 p-4 rounded-xl border border-gray-50 bg-[#F8F9FB]/30 hover:bg-[#F8F9FB]/50 transition-colors">
                                                        <div className="w-10 h-10 rounded-full bg-white shadow-sm border border-gray-100 flex items-center justify-center shrink-0">
                                                            <div className={`w-2 h-2 rounded-full ${log.action === 'CREATED' ? 'bg-green-500' : log.action === 'POSTED' ? 'bg-blue-500' : log.action === 'VOID' || log.action === 'VOIDED' ? 'bg-rose-500' : 'bg-gray-400'}`}></div>
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex justify-between items-start mb-1">
                                                                <p className="text-[14px] font-bold text-[#0F172A]">{log.action.replace(/_/g, ' ')}</p>
                                                                <span className="text-[11px] text-gray-400 font-medium">{log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}</span>
                                                            </div>
                                                            <p className="text-[13px] text-[#64748B] leading-relaxed mb-2">{log.description}</p>
                                                            <div className="flex items-center gap-1.5">
                                                                <div className="w-4 h-4 rounded-full bg-[#4F46E5]/10 flex items-center justify-center">
                                                                    <span className="text-[8px] font-bold text-[#4F46E5] uppercase">{log.performedByName.charAt(0)}</span>
                                                                </div>
                                                                <span className="text-[12px] font-medium text-[#1E293B]">Performed by {log.performedByName}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            </DashboardLayout>
        </DashboardProvider>
    );
};



const InfoRow = ({ label, value }: { label: string, value: React.ReactNode }) => (
    <div className="flex items-start">
        <span className="w-[160px] text-[13px] font-semibold text-gray-400 shrink-0">{label}</span>
        <span className="text-[13px] font-bold text-[#0F172A]">{value}</span>
    </div>
);

export default JournalDetailsPage;
