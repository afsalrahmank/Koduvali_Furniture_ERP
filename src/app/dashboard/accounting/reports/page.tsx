'use client';

import React from 'react';
import Link from 'next/link';
import { Scale, TrendingUp, LayoutList, ChevronRight, FileText, BookOpen, ListTree, PieChart, RefreshCcw } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardHeader from '../../components/DashboardHeader';
import { DashboardProvider } from '../../context/DashboardContext';

// ─── Categories ────────────────────────────────────────────────────────────────

const CATEGORIES = [
    {
        title: 'Financial Statements',
        reports: ['trial-balance', 'profit-loss', 'balance-sheet']
    },
    {
        title: 'Journals',
        reports: ['journal-entries', 'detailed-journal-entries']
    },
    {
        title: 'Ledgers',
        reports: ['general-ledger', 'detailed-general-ledger', 'account-transactions']
    },
    {
        title: 'Account Summaries',
        reports: ['account-type-summary', 'account-type-transactions']
    }
];

const REPORTS_MAP = {
    'trial-balance': {
        href: '/dashboard/accounting/reports/trial-balance',
        icon: <Scale size={20} className="text-[#4F46E5]" />,
        label: 'Trial Balance',
        description: 'Check if total debits equal total credits across all accounts.',
        badge: 'Verification'
    },
    'profit-loss': {
        href: '/dashboard/accounting/reports/profit-loss',
        icon: <TrendingUp size={20} className="text-[#4F46E5]" />,
        label: 'Profit & Loss',
        description: 'Summary of revenue and expenses for the selected period.',
        badge: 'Income'
    },
    'balance-sheet': {
        href: '/dashboard/accounting/reports/balance-sheet',
        icon: <LayoutList size={20} className="text-[#4F46E5]" />,
        label: 'Balance Sheet',
        description: 'Snapshot of assets, liabilities, and equity at a specific date.',
        badge: 'Financial Position'
    },
    'journal-entries': {
        href: '/dashboard/accounting/reports/journal-entries',
        icon: <FileText size={20} className="text-[#4F46E5]" />,
        label: 'Journal Entry',
        description: 'List of all posted journal entries with summaries.',
        badge: 'Journals'
    },
    'detailed-journal-entries': {
        href: '/dashboard/accounting/reports/detailed-journal-entries',
        icon: <BookOpen size={20} className="text-[#4F46E5]" />,
        label: 'Detailed Journal Entry',
        description: 'Every journal entry with all its specific account lines.',
        badge: 'Deep Dive'
    },
    'general-ledger': {
        href: '/dashboard/accounting/reports/general-ledger',
        icon: <ListTree size={20} className="text-[#4F46E5]" />,
        label: 'General Ledger',
        description: 'Transaction-by-transaction view for a single account.',
        badge: 'Ledger'
    },
    'detailed-general-ledger': {
        href: '/dashboard/accounting/reports/detailed-general-ledger',
        icon: <BookOpen size={20} className="text-[#4F46E5]" />,
        label: 'Detailed General Ledger',
        description: 'All journal entries grouped by individual accounts.',
        badge: 'Ledger'
    },
    'account-transactions': {
        href: '/dashboard/accounting/reports/account-transactions',
        icon: <RefreshCcw size={20} className="text-[#4F46E5]" />,
        label: 'Account Transactions',
        description: 'Flat list of all debit and credit lines sorted by date.',
        badge: 'Transactions'
    },
    'account-type-summary': {
        href: '/dashboard/accounting/reports/account-type-summary',
        icon: <PieChart size={20} className="text-[#4F46E5]" />,
        label: 'Account Type Summary',
        description: 'Aggregated debits/credits grouped by account types.',
        badge: 'Summary'
    },
    'account-type-transactions': {
        href: '/dashboard/accounting/reports/account-type-transactions',
        icon: <ListTree size={20} className="text-[#4F46E5]" />,
        label: 'Account Type Transactions',
        description: 'Journal lines grouped by account sub-types.',
        badge: 'Summary'
    }
};

// ─── Page ──────────────────────────────────────────────────────────────────────
const AccountingReportsPage = () => {
    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />

                {/* ── Page Header ── */}
                <div className="mb-8">
                    <h2 className="text-xl lg:text-2xl font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                        Accounting Reports
                    </h2>
                    <p className="text-sm text-[#64748B] mt-1 font-['DM_Sans']">
                        Comprehensive financial reporting for your business operations
                    </p>
                </div>

                <div className="flex flex-col gap-10 pb-10">
                    {CATEGORIES.map((category) => (
                        <div key={category.title} className="flex flex-col gap-5">
                            <h3 className="text-lg font-bold text-[#1E293B] font-['DM_Sans'] px-1 border-l-4 border-[#4F46E5] pl-3">
                                {category.title}
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                {category.reports.map((id) => {
                                    const report = REPORTS_MAP[id as keyof typeof REPORTS_MAP];
                                    return (
                                        <Link key={id} href={report.href} className="group">
                                            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 h-full flex flex-col gap-4 hover:shadow-md hover:border-[#4F46E5]/20 transition-all cursor-pointer">
                                                {/* Header */}
                                                <div className="flex items-center justify-between">
                                                    <div className="w-10 h-10 rounded-xl bg-[#4F46E5]/5 flex items-center justify-center">
                                                        {report.icon}
                                                    </div>
                                                    <span className="text-[10px] font-bold text-[#94A3B8] bg-gray-50 rounded-full px-2.5 py-1">
                                                        {report.badge}
                                                    </span>
                                                </div>

                                                {/* Content */}
                                                <div className="flex flex-col gap-1.5 flex-1">
                                                    <h4 className="text-[15px] font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.01em] group-hover:text-[#4F46E5] transition-colors">
                                                        {report.label}
                                                    </h4>
                                                    <p className="text-[13px] text-[#94A3B8] font-['DM_Sans'] leading-snug">
                                                        {report.description}
                                                    </p>
                                                </div>

                                                {/* footer */}
                                                <div className="flex items-center gap-1 text-[13px] font-semibold text-[#4F46E5] font-['DM_Sans'] group-hover:gap-2 transition-all">
                                                    Generate Report
                                                    <ChevronRight size={14} />
                                                </div>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default AccountingReportsPage;
