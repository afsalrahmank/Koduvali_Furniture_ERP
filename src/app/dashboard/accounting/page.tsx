"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import DashboardLayout, { CardGrid } from "../components/DashboardLayout";
import DashboardHeader from "../components/DashboardHeader";
import { DashboardProvider, useDashboardContext, FilterRange } from "../context/DashboardContext";
import GlobalFilters from "../components/GlobalFilters";
import { AlertCircle, PlusCircle, List, BarChart3, ChevronRight, Loader2, CheckCircle2, RefreshCw } from 'lucide-react';
import { useAuthContext } from "@/context/AuthContext";
import { getAccountingDashboardReport, AccountingDashboardReportResponse } from "./reports/services/accountingReportsApi";

const mapFilterToPeriod = (filter: FilterRange): string => {
    switch (filter) {
        case 'Today': return 'today';
        case 'Yesterday': return 'yesterday';
        case 'This week': return 'this_week';
        case 'This month': return 'this_month';
        case 'This year': return 'this_year';
        case 'Custom': return 'custom';
        default: return 'this_month';
    }
};

const formatCurrency = (val: number | string | undefined | null) => {
    if (val === undefined || val === null || val === '') return '₹0.00';
    const num = typeof val === 'string' ? parseFloat(val) : val;
    if (isNaN(num)) return '₹0.00';
    return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const parseAlerts = (data: AccountingDashboardReportResponse | null): { title: string; message: string }[] => {
    if (!data) return [];

    if (Array.isArray(data.criticalAlerts) && data.criticalAlerts.length > 0) {
        return data.criticalAlerts.map(alert => {
            if (typeof alert === 'string') {
                return { title: 'Critical Alert', message: alert };
            }
            return {
                title: alert.title || 'Critical Alert',
                message: alert.message || alert.type || 'Action required'
            };
        });
    }

    if (typeof data.criticalAlerts === 'string' && data.criticalAlerts.trim()) {
        return [{ title: 'Critical Alert', message: data.criticalAlerts }];
    }

    if (data.pendingReconciliationCount && data.pendingReconciliationCount > 0) {
        return [{
            title: 'Critical Alerts',
            message: `${data.pendingReconciliationCount} reconciliation items pending for the current period. Financial statements may be inaccurate.`
        }];
    }

    if (data.criticalAlertsCount && data.criticalAlertsCount > 0) {
        return [{
            title: 'Critical Alerts',
            message: `${data.criticalAlertsCount} critical alert(s) require your attention.`
        }];
    }

    return [];
};

const SummaryCard = ({ title, value, iconSrc, color = "#1E293B", isLoading }: { title: string, value: string, iconSrc: string, color?: string, isLoading?: boolean }) => (
    <div className="bg-white rounded-2xl p-[20px] flex items-center w-full min-h-[97px] shadow-sm border border-gray-50 flex-1">
        <div className="flex-shrink-0 w-[56px] h-[56px] mr-[18px]">
            <Image src={iconSrc} alt={title} width={56} height={56} className="w-full h-full" />
        </div>
        <div className="flex-grow min-w-0">
            <div className="font-medium text-[14px] leading-[24px] text-[#64748B] mb-0.5 truncate" style={{ fontFamily: 'DM Sans', letterSpacing: '-2%' }}>
                {title}
            </div>
            <div className="font-semibold text-[20px] xl:text-[22px] leading-[30px] truncate flex items-center gap-2" style={{ fontFamily: 'Inter', letterSpacing: '-2%', color }}>
                {isLoading ? (
                    <span className="inline-flex items-center text-gray-400 text-sm font-normal">
                        <Loader2 className="w-4 h-4 animate-spin mr-1 text-[#4F46E5]" /> Loading...
                    </span>
                ) : (
                    value
                )}
            </div>
        </div>
    </div>
);

const QuickActionCard = ({ title, icon: Icon, href }: { title: string, icon: React.ElementType, href: string }) => (
    <Link href={href} className="bg-[#FFFFFF] rounded-2xl p-[20px] flex items-center justify-between w-full min-h-[80px] shadow-sm border border-gray-50 hover:border-[#4F46E5] transition-all duration-300 group">
        <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-pink-50 flex items-center justify-center text-[#4F46E5] group-hover:bg-[#4F46E5] group-hover:text-white transition-colors duration-300">
                <Icon size={20} />
            </div>
            <span className="font-medium text-[16px] text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">{title}</span>
        </div>
        <ChevronRight size={18} className="text-[#64748B] group-hover:translate-x-1 transition-transform" />
    </Link>
);

const AccountingDashboardContent = () => {
    const { isInitialized } = useAuthContext();
    const { filterState } = useDashboardContext();
    const [isLoading, setIsLoading] = useState(true);
    const [data, setData] = useState<AccountingDashboardReportResponse | null>(null);
    const [error, setError] = useState<string | null>(null);

    const fetchReport = useCallback(async () => {
        if (!isInitialized) return;
        setIsLoading(true);
        setError(null);
        try {
            const period = mapFilterToPeriod(filterState.globalFilter);
            const params: { period: string; startDate?: string; endDate?: string } = { period };
            if (period === 'custom' && filterState.customDateRange) {
                params.startDate = filterState.customDateRange.startDate;
                params.endDate = filterState.customDateRange.endDate;
            }
            const res = await getAccountingDashboardReport(params);
            setData(res);
        } catch (err: unknown) {
            console.error('[Accounting Dashboard] API Error:', err);
            setError(err instanceof Error ? err.message : 'Failed to load accounting dashboard data');
            setData(null);
        } finally {
            setIsLoading(false);
        }
    }, [isInitialized, filterState]);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const alerts = parseAlerts(data);

    return (
        <DashboardLayout>
            <DashboardHeader />

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 w-full">
                <div className="flex items-center gap-3">
                    <h2 className="text-xl lg:text-2xl font-bold text-[#1E293B]" style={{
                        fontFamily: 'DM Sans',
                        fontWeight: 700,
                        letterSpacing: '-2%'
                    }}>Accountant Dashboard</h2>
                    {isLoading && <Loader2 className="w-5 h-5 animate-spin text-[#4F46E5]" />}
                </div>
                <GlobalFilters />
            </div>

            <CardGrid>
                {/* Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 w-full mb-6">
                    <SummaryCard
                        title="Total Assets"
                        value={formatCurrency(data?.totalAssets)}
                        iconSrc="/rupee-circle-green.svg"
                        isLoading={isLoading}
                    />
                    <SummaryCard
                        title="Total Liabilities"
                        value={formatCurrency(data?.totalLiabilities)}
                        iconSrc="/rupee-circle-red.svg"
                        isLoading={isLoading}
                    />
                    <SummaryCard
                        title="Net Profit (YTD)"
                        value={formatCurrency(data?.netProfit)}
                        iconSrc="/Rupeewitharrow_green.svg"
                        color={data?.netProfit && typeof data.netProfit === 'number' && data.netProfit < 0 ? "#EF4444" : "#10B981"}
                        isLoading={isLoading}
                    />
                    <SummaryCard
                        title="Period Status"
                        value={data?.periodStatus || "Open"}
                        iconSrc="/Calendar.svg"
                        isLoading={isLoading}
                    />
                </div>

                {/* Alerts / Notifications */}
                <div className="w-full mb-8">
                    {error ? (
                        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-white">
                                    <AlertCircle size={20} />
                                </div>
                                <div>
                                    <h4 className="font-bold text-red-900 text-[15px] font-['DM_Sans']">Error loading dashboard</h4>
                                    <p className="text-red-700 text-[13px] font-['DM_Sans'] mt-0.5">{error}</p>
                                </div>
                            </div>
                            <button
                                onClick={fetchReport}
                                className="px-4 py-2 bg-red-600 text-white rounded-full text-xs font-semibold hover:bg-red-700 transition-colors flex items-center gap-1.5"
                            >
                                <RefreshCw size={14} /> Retry
                            </button>
                        </div>
                    ) : alerts.length > 0 ? (
                        <div className="space-y-3">
                            {alerts.map((alert, idx) => (
                                <div key={idx} className="bg-[#EEF2FF] border border-[#C7D2FE] rounded-2xl p-5 flex items-center gap-4 shadow-sm">
                                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#4F46E5] flex items-center justify-center text-white">
                                        <AlertCircle size={20} />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-[#3730A3] text-[15px] font-['DM_Sans']">{alert.title}</h4>
                                        <p className="text-[#4338CA] text-[13px] font-['DM_Sans'] mt-0.5">{alert.message}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white">
                                <CheckCircle2 size={20} />
                            </div>
                            <div>
                                <h4 className="font-bold text-emerald-900 text-[15px] font-['DM_Sans']">Status Normal</h4>
                                <p className="text-emerald-700 text-[13px] font-['DM_Sans'] mt-0.5">No critical alerts for the selected period. Financial records are up to date.</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Quick Actions */}
                <div className="w-full">
                    <h3 className="text-lg font-bold text-[#1E293B] mb-4 font-['DM_Sans'] tracking-[-0.02em]">Quick Actions</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <QuickActionCard title="Manual Journal" icon={PlusCircle} href="/dashboard/accounting/journals" />
                        <QuickActionCard title="Chart of Accounts" icon={List} href="/dashboard/accounting/chart-of-accounts" />
                        <QuickActionCard title="View Reports" icon={BarChart3} href="/dashboard/accounting/reports" />
                    </div>
                </div>
            </CardGrid>
        </DashboardLayout>
    );
};

const AccountingDashboard = () => {
    return (
        <DashboardProvider>
            <AccountingDashboardContent />
        </DashboardProvider>
    );
};

export default AccountingDashboard;
