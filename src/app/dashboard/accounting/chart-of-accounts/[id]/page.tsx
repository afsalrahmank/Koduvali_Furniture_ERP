"use client";

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Loader2, Info, FileText, CheckCircle2, XCircle } from 'lucide-react';
import DashboardLayout, { CardGrid } from "../../../components/DashboardLayout";
import DashboardHeader from "../../../components/DashboardHeader";
import { DashboardProvider } from "../../../context/DashboardContext";
import { getLedgerAccountById, LedgerAccount } from "../services/chartOfAccountsApi";

const getTypeColor = (type: string) => {
    switch (type) {
        case 'ASSET': return 'bg-blue-50 border-blue-200 text-blue-600';
        case 'LIABILITY': return 'bg-orange-50 border-orange-200 text-orange-600';
        case 'EQUITY': return 'bg-purple-50 border-purple-200 text-purple-600';
        case 'INCOME': return 'bg-green-50 border-green-200 text-green-600';
        case 'EXPENSE': return 'bg-red-50 border-red-200 text-red-600';
        default: return 'bg-gray-50 border-gray-200 text-gray-600';
    }
};

const formatAmount = (amount: number | string): string => {
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return `₹ ${(numericAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
};

const AccountDetailsPage = () => {
    const params = useParams();
    const id = params?.id as string;

    const [account, setAccount] = useState<LedgerAccount | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;
        const fetchAccount = async () => {
            setIsLoading(true);
            try {
                const data = await getLedgerAccountById(id);
                console.log("Account Data:", data);
                setAccount(data);
            } catch (err) {
                console.error("Failed to fetch account:", err);
                setError((err as Error).message || 'Failed to load account details.');
            } finally {
                setIsLoading(false);
            }
        };

        fetchAccount();
    }, [id]);

    const GridItem = ({ label, value, icon: Icon }: { label: string, value: React.ReactNode, icon?: React.ElementType }) => (
        <div className="bg-gray-50/50 border border-gray-100 rounded-2xl p-5 flex flex-col gap-1 transition-all hover:bg-gray-50 hover:shadow-sm">
            <span className="flex items-center gap-2 text-sm text-[#94A3B8] font-semibold font-['DM_Sans']">
                {Icon && <Icon size={14} />}
                {label}
            </span>
            <span className="text-base text-[#1E293B] font-medium font-['Inter'] mt-1">
                {value || '-'}
            </span>
        </div>
    );

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />

                {/* ── Page Header ── */}
                <div className="flex flex-col gap-4 mb-6 font-['DM_Sans']">
                    <Link href="/dashboard/accounting/chart-of-accounts" className="flex items-center gap-1 text-sm text-[#64748B] hover:text-[#4F46E5] transition-colors w-fit">
                        <ChevronLeft size={16} />
                        Back to Chart of Accounts
                    </Link>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <h2 className="text-xl lg:text-2xl font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                                Account Details
                            </h2>
                            <p className="text-sm text-[#64748B] mt-1 font-['DM_Sans']">
                                View precise ledger account information
                            </p>
                        </div>
                    </div>
                </div>

                <CardGrid>
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 w-full overflow-hidden">
                        {isLoading ? (
                            <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
                                <Loader2 size={32} className="animate-spin text-[#4F46E5]" />
                                <p className="text-gray-400 font-medium">Loading details...</p>
                            </div>
                        ) : error ? (
                            <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
                                <div className="p-4 bg-red-50 text-red-500 rounded-full">
                                    <Info size={32} />
                                </div>
                                <p className="text-red-500 font-medium">{error}</p>
                                <button
                                    onClick={() => window.location.reload()}
                                    className="px-6 py-2.5 mt-2 bg-[#4F46E5] text-white font-bold rounded-xl hover:bg-[#4338CA] transition-all shadow-md"
                                >
                                    Retry
                                </button>
                            </div>
                        ) : account ? (
                            <div>
                                {/* Top Banner/Header Inside Card */}
                                <div className="px-8 py-8 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-6 bg-gradient-to-r from-gray-50/50 to-white">
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center gap-3">
                                            <h3 className="text-2xl font-bold text-[#0F172A] font-['Inter'] tracking-tight">
                                                {account.name}
                                            </h3>
                                            <span className={`px-4 py-1.5 rounded-full border text-xs font-bold font-['DM_Sans'] tracking-wide ${getTypeColor(account.type)}`}>
                                                {account.type.charAt(0) + account.type.slice(1).toLowerCase()}
                                            </span>
                                            {account.isActive ? (
                                                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[rgba(16,185,129,0.1)] border border-[#10B981] text-[#10B981] text-xs font-bold font-['DM_Sans']">
                                                    <CheckCircle2 size={12} /> Active
                                                </span>
                                            ) : (
                                                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 border border-gray-300 text-gray-600 text-xs font-bold font-['DM_Sans']">
                                                    <XCircle size={12} /> Inactive
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[#64748B] text-sm flex items-center gap-2 font-['DM_Sans']">
                                            <span className="inline-block px-2.5 py-0.5 bg-gray-200/50 rounded-md text-xs font-semibold text-gray-500 font-mono">
                                                ID: {account.id}
                                            </span>
                                        </p>
                                    </div>
                                    <div className="flex flex-col sm:items-end gap-1">
                                        <span className="text-sm font-semibold text-[#94A3B8] font-['DM_Sans']">Current Balance</span>
                                        <div className="flex items-baseline gap-2">
                                            <span className={`text-xl font-bold font-['Inter'] ${account.openingBalanceType === 'DEBIT' ? 'text-blue-600' : 'text-red-500'}`}>
                                                {account.openingBalanceType === 'DEBIT' ? 'DR' : 'CR'}
                                            </span>
                                            <span className="text-3xl font-black text-[#0F172A] font-['Inter'] tracking-tight">
                                                {formatAmount(account.openingBalance)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Body Information */}
                                <div className="p-8">
                                    <h4 className="text-sm font-bold text-[#0F172A] uppercase tracking-widest mb-5 font-['DM_Sans'] flex items-center gap-2">
                                        <FileText size={16} className="text-[#4F46E5]" />
                                        Account Properties
                                    </h4>
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                        <GridItem 
                                            label="Account Code" 
                                            value={<span className="font-mono bg-gray-100 px-2 py-1 rounded text-sm">{account.code}</span>} 
                                        />
                                        <GridItem 
                                            label="Sub Type" 
                                            value={account.subType?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || '-'} 
                                        />
                                        <GridItem 
                                            label="Nature" 
                                            value={account.openingBalanceType === 'DEBIT' ? 'Debit (DR)' : 'Credit (CR)'} 
                                        />
                                        <GridItem 
                                            label="System Account" 
                                            value={account.isSystem ? 'Yes' : 'No'} 
                                        />
                                        {account.createdAt && (
                                            <GridItem 
                                                label="Created At" 
                                                value={new Date(account.createdAt).toLocaleDateString()} 
                                            />
                                        )}
                                        {account.updatedAt && (
                                            <GridItem 
                                                label="Last Updated" 
                                                value={new Date(account.updatedAt).toLocaleDateString()} 
                                            />
                                        )}
                                    </div>

                                    {(account.description || account.parentId) && (
                                        <div className="mt-8 pt-8 border-t border-gray-100">
                                            <h4 className="text-sm font-bold text-[#0F172A] uppercase tracking-widest mb-5 font-['DM_Sans'] flex items-center gap-2">
                                                <Info size={16} className="text-[#4F46E5]" />
                                                Additional Details
                                            </h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {account.description && (
                                                    <div className="bg-gray-50 border border-gray-200 border-dashed rounded-2xl p-5">
                                                        <span className="block text-sm text-[#94A3B8] font-semibold font-['DM_Sans'] mb-2">Description</span>
                                                        <p className="text-[#1E293B] text-[15px] leading-relaxed font-['Inter']">{account.description}</p>
                                                    </div>
                                                )}
                                                {account.parentId && (
                                                    <div className="bg-gray-50 border border-gray-200 border-dashed rounded-2xl p-5">
                                                        <span className="block text-sm text-[#94A3B8] font-semibold font-['DM_Sans'] mb-2">Parent ID</span>
                                                        <span className="font-mono bg-gray-200/50 px-2.5 py-1 rounded-md text-sm text-gray-600 block w-fit">{account.parentId}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : null}
                    </div>
                </CardGrid>
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default AccountDetailsPage;
