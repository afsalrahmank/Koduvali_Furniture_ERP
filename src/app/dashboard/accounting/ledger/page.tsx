'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
    ChevronRight,
    Landmark,
    TrendingUp,
    TrendingDown,
    Scale,
    Layers,
    Loader2,
    AlertCircle,
    Search,
    X,
    Users,
    Truck,
} from 'lucide-react';
import DashboardLayout, { CardGrid } from '../../components/DashboardLayout';
import DashboardHeader from '../../components/DashboardHeader';
import { DashboardProvider } from '../../context/DashboardContext';
import { type LedgerAccount } from '../chart-of-accounts/services/chartOfAccountsApi';
import { loadAllLedgers, searchLedgers, countMatches, type PartyLedger } from './partyLedgers';

// ─── Section config ────────────────────────────────────────────────────────────

type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';

const SECTION_CONFIG: Record<AccountType, {
    label: string;
    description: string;
    icon: React.ReactNode;
    badgeClass: string;
    iconBg: string;
    textClass: string;
    colorClass: string;
    textColorClass: string;
}> = {
    ASSET: {
        label: 'Assets',
        description: 'Cash, bank and other asset accounts',
        icon: <Landmark size={18} className="text-[#4F46E5]" />,
        badgeClass: 'bg-blue-50 text-blue-600',
        iconBg: 'bg-[#4F46E5]/10',
        textClass: 'text-blue-600',
        colorClass: 'bg-blue-50',
        textColorClass: 'text-blue-500',
    },
    LIABILITY: {
        label: 'Liabilities',
        description: 'Payables, loans and other liability accounts',
        icon: <Scale size={18} className="text-[#4F46E5]" />,
        badgeClass: 'bg-orange-50 text-orange-600',
        iconBg: 'bg-[#4F46E5]/10',
        textClass: 'text-orange-600',
        colorClass: 'bg-orange-50',
        textColorClass: 'text-orange-500',
    },
    EQUITY: {
        label: 'Equity',
        description: 'Owner equity and retained earnings',
        icon: <Layers size={18} className="text-[#4F46E5]" />,
        badgeClass: 'bg-purple-50 text-purple-600',
        iconBg: 'bg-[#4F46E5]/10',
        textClass: 'text-purple-600',
        colorClass: 'bg-purple-50',
        textColorClass: 'text-purple-500',
    },
    INCOME: {
        label: 'Income',
        description: 'Revenue and income accounts',
        icon: <TrendingUp size={18} className="text-[#4F46E5]" />,
        badgeClass: 'bg-green-50 text-green-600',
        iconBg: 'bg-[#4F46E5]/10',
        textClass: 'text-green-600',
        colorClass: 'bg-green-50',
        textColorClass: 'text-green-500',
    },
    EXPENSE: {
        label: 'Expenses',
        description: 'Operating and other expense accounts',
        icon: <TrendingDown size={18} className="text-[#4F46E5]" />,
        badgeClass: 'bg-rose-50 text-rose-600',
        iconBg: 'bg-[#4F46E5]/10',
        textClass: 'text-rose-600',
        colorClass: 'bg-rose-50',
        textColorClass: 'text-rose-500',
    },
};

const TYPE_ORDER: AccountType[] = ['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE'];

// ─── Helpers ───────────────────────────────────────────────────────────────────

const fmtAmt = (n: number | string | undefined | null) => {
    const num = Number(n);
    if (n === undefined || n === null || isNaN(num)) return '₹ 0.00';
    return '₹ ' + Math.abs(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

function getInitials(name: string): string {
    return name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('');
}

function getBalanceTypeLabel(account: LedgerAccount): string {
    if (account.openingBalanceType === 'DEBIT') return 'Dr';
    if (account.openingBalanceType === 'CREDIT') return 'Cr';
    const type = account.type?.toUpperCase();
    if (type === 'ASSET' || type === 'EXPENSE') return 'Dr';
    return 'Cr';
}

// ─── Group badge ───────────────────────────────────────────────────────────────
function TypeBadge({ type }: { type: AccountType }) {
    const cfg = SECTION_CONFIG[type];
    return (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${cfg.badgeClass}`}>
            {type}
        </span>
    );
}

// ─── Single Account Card ───────────────────────────────────────────────────────
function LedgerCard({ account }: { account: LedgerAccount }) {
    const cfg = SECTION_CONFIG[account.type];
    const initials = getInitials(account.name);

    return (
        <Link href={`/dashboard/accounting/ledger/${account.id}`}>
            <div className={`bg-white rounded-[20px] p-5 shadow-sm border border-gray-50 flex items-center gap-4 cursor-pointer hover:shadow-md hover:border-gray-100 transition-all group h-[88px] ${!account.isActive ? 'opacity-50' : ''}`}>
                {/* Icon circle */}
                <div className={`w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center ${cfg.colorClass}`}>
                    <span className={`text-sm font-bold ${cfg.textColorClass}`}>{initials}</span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-bold text-[#1E293B] font-['DM_Sans'] truncate min-w-0">
                            {account.name}
                        </span>
                        <TypeBadge type={account.type} />
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-xs text-[#94A3B8] font-['DM_Sans']">{account.code}</span>
                        <span className="text-xs text-[#94A3B8]">·</span>
                        <span className="text-xs font-semibold text-[#64748B] font-['DM_Sans']">
                            {fmtAmt(account.openingBalance)} {getBalanceTypeLabel(account)}
                        </span>
                        {Boolean(account.partyChildCount && account.partyChildCount > 0) && (
                            <>
                                <span className="text-xs text-[#94A3B8]">·</span>
                                <span className="text-[10px] bg-gray-100 text-[#64748B] px-2 py-0.5 rounded-full font-medium">
                                    {account.partyChildCount} sub-ledgers
                                </span>
                            </>
                        )}
                    </div>
                </div>

                {/* Arrow */}
                <ChevronRight
                    size={16}
                    className="text-[#94A3B8] flex-shrink-0 group-hover:text-[#4F46E5] transition-colors"
                />
            </div>
        </Link>
    );
}

// ─── Section Block ─────────────────────────────────────────────────────────────
function AccountSection({ type, accounts }: { type: AccountType; accounts: LedgerAccount[] }) {
    const cfg = SECTION_CONFIG[type];

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-50 w-full">
            {/* Section header */}
            <div className="flex items-center gap-3 mb-5">
                <div className={`w-9 h-9 rounded-xl ${cfg.iconBg} flex items-center justify-center flex-shrink-0`}>
                    {cfg.icon}
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                        {cfg.label}
                    </h3>
                    <p className="text-xs text-[#94A3B8] font-['DM_Sans']">{cfg.description}</p>
                </div>
                <span className="text-xs font-bold text-[#94A3B8] bg-gray-50 rounded-full px-3 py-1 flex-shrink-0">
                    {accounts.length} {accounts.length === 1 ? 'account' : 'accounts'}
                </span>
            </div>

            {/* Cards grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {accounts.map((account) => (
                    <LedgerCard key={account.id} account={account} />
                ))}
            </div>
        </div>
    );
}

// ─── Party (customer / vendor) search results ──────────────────────────────────
const PARTY_LIMIT = 30;

function PartySection({
    kind,
    accounts,
    total,
    parentName,
}: {
    kind: 'customer' | 'vendor';
    accounts: PartyLedger[];
    total: number;
    parentName: (a: LedgerAccount) => string;
}) {
    const isCustomer = kind === 'customer';
    return (
        <div className="bg-white rounded-2xl p-6 border border-[#EEF0F4] w-full">
            <div className="flex items-center gap-3 mb-5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isCustomer ? 'bg-[#EEF2FF]' : 'bg-amber-50'}`}>
                    {isCustomer ? <Users size={18} className="text-[#4F46E5]" /> : <Truck size={18} className="text-amber-600" />}
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-[#1E293B] tracking-[-0.02em]">
                        {isCustomer ? 'Customer ledgers' : 'Vendor ledgers'}
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                        {total > accounts.length
                            ? `Showing ${accounts.length} of ${total} matches — type more to narrow down`
                            : 'Sub-ledgers matching your search'}
                    </p>
                </div>
                <span className="text-xs font-bold text-[#94A3B8] bg-gray-50 rounded-full px-3 py-1 flex-shrink-0">
                    {total} {total === 1 ? 'match' : 'matches'}
                </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {accounts.map((a) => (
                    <Link key={a.id} href={`/dashboard/accounting/ledger/${a.id}`}>
                        <div className="bg-white rounded-2xl p-4 border border-[#EEF0F4] flex items-center gap-3 hover:border-[#C7D2FE] hover:shadow-sm transition-all group">
                            <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold ${isCustomer ? 'bg-[#EEF2FF] text-[#4F46E5]' : 'bg-amber-50 text-amber-600'}`}>
                                {getInitials(a.displayName || '?').toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-sm font-bold text-[#1E293B] truncate">{a.displayName}</div>
                                <div className="text-xs text-[#94A3B8] truncate">
                                    {a.code}{a.alias ? ` · ${a.alias}` : ''} · {parentName(a)}
                                </div>
                            </div>
                            <ChevronRight size={16} className="text-[#94A3B8] flex-shrink-0 group-hover:text-[#4F46E5] transition-colors" />
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}

// ─── Page ──────────────────────────────────────────────────────────────────────
const LedgerPage = () => {
    const [accounts, setAccounts] = useState<LedgerAccount[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [customers, setCustomers] = useState<PartyLedger[]>([]);
    const [vendors, setVendors] = useState<PartyLedger[]>([]);
    const [byId, setById] = useState<Map<string, LedgerAccount>>(new Map());

    const fetchAccounts = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            // One fetch with party sub-ledgers so search also covers customers and vendors.
            const all = await loadAllLedgers();
            setAccounts(all.main);
            setCustomers(all.customers);
            setVendors(all.vendors);
            setById(all.byId);
        } catch (err) {
            console.error('[Ledger Page] API Fetch Error:', err);
            setError(err instanceof Error ? err.message : 'Failed to load accounts');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAccounts();
    }, [fetchAccounts]);

    // Filter accounts by search query
    const filteredAccounts = useMemo(() => {
        if (!searchQuery.trim()) return accounts;
        const q = searchQuery.toLowerCase().trim();
        return accounts.filter(
            (a) =>
                a.name.toLowerCase().includes(q) ||
                a.code.toLowerCase().includes(q) ||
                (a.subType && a.subType.toLowerCase().includes(q))
        );
    }, [accounts, searchQuery]);

    const partyResults = useMemo(() => {
        const q = searchQuery.trim();
        if (!q) return null;
        return {
            customers: searchLedgers(customers, q, PARTY_LIMIT),
            customerTotal: countMatches(customers, q),
            vendors: searchLedgers(vendors, q, PARTY_LIMIT),
            vendorTotal: countMatches(vendors, q),
        };
    }, [customers, vendors, searchQuery]);

    const parentName = useCallback(
        (a: LedgerAccount) => (a.parentId && byId.get(a.parentId)?.name) || (a.partyType === 'vendor' ? 'Vendor' : 'Customer'),
        [byId]
    );

    const noMatches =
        filteredAccounts.length === 0 &&
        (!partyResults || (partyResults.customerTotal === 0 && partyResults.vendorTotal === 0));

    // Group by type
    const grouped = useMemo(() => {
        return TYPE_ORDER.reduce<Record<AccountType, LedgerAccount[]>>(
            (acc, type) => {
                acc[type] = filteredAccounts.filter((a) => a.type === type);
                return acc;
            },
            { ASSET: [], LIABILITY: [], EQUITY: [], INCOME: [], EXPENSE: [] }
        );
    }, [filteredAccounts]);

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />

                {/* Page header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 w-full">
                    <div>
                        <div className="flex items-center gap-3">
                            <h2 className="text-xl lg:text-2xl font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                                Ledger
                            </h2>
                            {!loading && accounts.length > 0 && (
                                <span className="text-xs font-bold text-[#64748B] bg-gray-100 rounded-full px-2.5 py-0.5">
                                    {accounts.length} main {accounts.length === 1 ? 'ledger' : 'ledgers'}
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-[#64748B] mt-1 font-['DM_Sans']">
                            View and manage main ledger accounts grouped by account type
                        </p>
                    </div>

                    {/* Search bar */}
                    {!loading && accounts.length > 0 && (
                        <div className="relative w-full sm:w-96">
                            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search ledgers, customers or vendors by name / mobile / code…"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-8 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#4F46E5] transition-colors font-['DM_Sans'] shadow-sm"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                <CardGrid>
                    {/* Loading */}
                    {loading && (
                        <div className="flex items-center justify-center py-32 w-full">
                            <Loader2 size={32} className="animate-spin text-[#4F46E5]" />
                        </div>
                    )}

                    {/* Error */}
                    {!loading && error && (
                        <div className="flex flex-col items-center justify-center py-32 gap-3 w-full">
                            <AlertCircle size={36} className="text-red-400" />
                            <p className="text-[#64748B] font-['DM_Sans']">{error}</p>
                            <button
                                onClick={fetchAccounts}
                                className="text-sm text-[#4F46E5] font-semibold font-['DM_Sans'] hover:underline"
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {/* Sections */}
                    {!loading && !error && (
                        <div className="flex flex-col gap-6 w-full">
                            {/* Customer / vendor sub-ledgers matching the search */}
                            {partyResults && partyResults.customerTotal > 0 && (
                                <PartySection kind="customer" accounts={partyResults.customers} total={partyResults.customerTotal} parentName={parentName} />
                            )}
                            {partyResults && partyResults.vendorTotal > 0 && (
                                <PartySection kind="vendor" accounts={partyResults.vendors} total={partyResults.vendorTotal} parentName={parentName} />
                            )}

                            {/* Filter matched results */}
                            {TYPE_ORDER.filter((type) => grouped[type].length > 0).map((type) => (
                                <AccountSection key={type} type={type} accounts={grouped[type]} />
                            ))}

                            {/* No search match */}
                            {accounts.length > 0 && noMatches && (
                                <div className="flex flex-col items-center justify-center py-20 gap-3 w-full bg-white rounded-2xl p-6 border border-gray-50">
                                    <Search size={36} className="text-gray-300" />
                                    <p className="text-[#1E293B] font-semibold text-sm font-['DM_Sans']">
                                        No ledgers matching &quot;{searchQuery}&quot;
                                    </p>
                                    <button
                                        onClick={() => setSearchQuery('')}
                                        className="text-xs text-[#4F46E5] font-semibold hover:underline"
                                    >
                                        Clear Search
                                    </button>
                                </div>
                            )}

                            {/* No accounts found at all */}
                            {accounts.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-32 gap-3 w-full">
                                    <Layers size={40} className="text-gray-200" />
                                    <p className="text-[#94A3B8] font-['DM_Sans'] text-sm">No ledger accounts found.</p>
                                    <Link
                                        href="/dashboard/accounting/chart-of-accounts"
                                        className="text-sm text-[#4F46E5] font-semibold font-['DM_Sans'] hover:underline"
                                    >
                                        Go to Chart of Accounts →
                                    </Link>
                                </div>
                            )}
                        </div>
                    )}
                </CardGrid>
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default LedgerPage;

