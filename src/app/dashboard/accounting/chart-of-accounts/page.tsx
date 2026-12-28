"use client";

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
    Search,
    PlusCircle,
    Funnel,
    SquareArrowOutUpRight,
    Loader2,
    Eye,
    ChevronRight,
    ChevronDown,
    ChevronUp,
    Pencil,
    Plus,
} from 'lucide-react';
import DashboardLayout, { CardGrid } from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import { DashboardProvider } from "../../context/DashboardContext";
import { AccountModal } from "./components/AccountModal";
import { getLedgerAccounts, LedgerAccount } from "./services/chartOfAccountsApi";
import { useAuthContext } from "@/context/AuthContext";
import {
    ExportModal,
    FilterSelect,
    type ExportParams,
} from "@/app/dashboard/reports/components";
import {
    generateCSV,
    generateXLS,
    generatePDF,
    type ExportData,
} from "@/app/dashboard/reports/utils/exportUtils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface FilterState {
    type: string;
    subType: string;
    nature: string;
    status: string;
}

const EMPTY_FILTERS: FilterState = {
    type: '',
    subType: '',
    nature: '',
    status: '',
};

const ACCOUNT_TYPES = [
    { label: 'Asset', value: 'ASSET' },
    { label: 'Liability', value: 'LIABILITY' },
    { label: 'Equity', value: 'EQUITY' },
    { label: 'Income', value: 'INCOME' },
    { label: 'Expense', value: 'EXPENSE' },
];

const SUB_TYPES: Record<string, string[]> = {
    ASSET: ['Other Asset', 'Other Current Asset', 'Cash', 'Bank', 'Fixed Asset', 'Accounts Receivable', 'Stock', 'Payment Clearing Account', 'Intangible Asset', 'Non Current Asset', 'Deferred Tax Asset'],
    LIABILITY: ['Other Current Liability', 'Credit Card', 'Non Current Liability', 'Other Liability', 'Accounts Payable', 'Overseas Tax Payable', 'Deferred Tax Liability'],
    EQUITY: ['Equity'],
    INCOME: ['Income', 'Other Income'],
    EXPENSE: ['Expense', 'Cost Of Goods Sold', 'Other Expense'],
};

export interface AccountTreeNode {
    account: LedgerAccount;
    level: number;
    children: AccountTreeNode[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getStatusClasses = (isActive: boolean): string => {
    return isActive
        ? 'bg-[rgba(16,185,129,0.1)] border-[#10B981] text-[#10B981]'
        : 'bg-[rgba(156,163,175,0.1)] border-[#9CA3AF] text-[#6B7280]';
};

const getTypeClasses = (type: string): string => {
    switch (type) {
        case 'ASSET': return 'bg-blue-50 border-blue-200 text-blue-600';
        case 'LIABILITY': return 'bg-orange-50 border-orange-200 text-orange-600';
        case 'INCOME': return 'bg-green-50 border-green-200 text-green-600';
        case 'EXPENSE': return 'bg-red-50 border-red-200 text-red-600';
        default: return 'bg-gray-50 border-gray-200 text-gray-600';
    }
};

const formatAmount = (amount: number): string => {
    return `₹ ${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
};

const hasActiveFilters = (f: FilterState): boolean =>
    !!(f.type || f.subType || f.nature || f.status);

// Columns: Code, Account Name, Type, Sub Group, Nature, Balance, Status, Action
const GRID_TEMPLATE = "grid-cols-[0.9fr_1.9fr_0.9fr_1.2fr_0.7fr_1fr_0.8fr_0.8fr]";

// ─── Tree Construction ────────────────────────────────────────────────────────

function buildAccountTree(allAccounts: LedgerAccount[]): AccountTreeNode[] {
    const accountMap = new Map<string, LedgerAccount>();
    allAccounts.forEach((acc) => accountMap.set(acc.id, acc));

    const childToParentMap = new Map<string, string>();

    // 1. Explicit parentId that points to an existing account
    allAccounts.forEach((acc) => {
        if (acc.parentId && accountMap.has(acc.parentId)) {
            childToParentMap.set(acc.id, acc.parentId);
        }
    });

    // 2. Explicit .children in account payload
    allAccounts.forEach((acc) => {
        if (acc.children && Array.isArray(acc.children)) {
            acc.children.forEach((c) => {
                if (accountMap.has(c.id) && !childToParentMap.has(c.id)) {
                    childToParentMap.set(c.id, acc.id);
                }
            });
        }
    });

    // 3. Fallback code prefix matching (e.g. 1010-0001 under 1010)
    allAccounts.forEach((acc) => {
        if (!childToParentMap.has(acc.id) && acc.code) {
            const potentialParents = allAccounts.filter(
                (p) =>
                    p.id !== acc.id &&
                    p.code &&
                    (acc.code.startsWith(`${p.code}-`) || acc.code.startsWith(`${p.code}.`))
            );
            if (potentialParents.length > 0) {
                potentialParents.sort((a, b) => (b.code?.length ?? 0) - (a.code?.length ?? 0));
                childToParentMap.set(acc.id, potentialParents[0].id);
            }
        }
    });

    // Group children by parent ID
    const childrenMap = new Map<string, LedgerAccount[]>();
    allAccounts.forEach((acc) => {
        const parentId = childToParentMap.get(acc.id);
        if (parentId) {
            const list = childrenMap.get(parentId) || [];
            list.push(acc);
            childrenMap.set(parentId, list);
        }
    });

    const createNode = (acc: LedgerAccount, level: number): AccountTreeNode => {
        const children = (childrenMap.get(acc.id) || []).map((child) =>
            createNode(child, level + 1)
        );
        return {
            account: acc,
            level,
            children,
        };
    };

    // Root accounts are accounts with no detected parent
    const rootAccounts = allAccounts.filter((acc) => !childToParentMap.has(acc.id));
    return rootAccounts.map((acc) => createNode(acc, 0));
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

const ChartOfAccountsPage = () => {
    const { isInitialized } = useAuthContext();
    const router = useRouter();

    // Search and Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [tempFilters, setTempFilters] = useState<FilterState>(EMPTY_FILTERS);
    const [activeFilters, setActiveFilters] = useState<FilterState>(EMPTY_FILTERS);

    // Data
    const [accounts, setAccounts] = useState<LedgerAccount[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Expand / Collapse state for Main Ledgers
    const [expandedAccountIds, setExpandedAccountIds] = useState<Set<string>>(new Set());

    // Modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editAccountId, setEditAccountId] = useState<string | undefined>(undefined);
    const [defaultParentId, setDefaultParentId] = useState<string | undefined>(undefined);
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    const isFilterActive = hasActiveFilters(activeFilters);

    // ── Fetch ──────────────────────────────────────────────────────────────────

    const fetchAccounts = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await getLedgerAccounts();
            setAccounts(data);
        } catch (err) {
            console.error('Failed to fetch accounts:', err);
            setError('Failed to load accounts. Please try again.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isInitialized) return;
        fetchAccounts();
    }, [isInitialized, fetchAccounts]);

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearchQuery(searchInput);
        }, 350);
        return () => clearTimeout(timer);
    }, [searchInput]);

    // Filter checker
    const matchesAccountFilter = useCallback(
        (acc: LedgerAccount) => {
            const q = searchQuery.toLowerCase().trim();
            const matchesSearch =
                !q ||
                acc.name.toLowerCase().includes(q) ||
                acc.code.toLowerCase().includes(q) ||
                (acc.subType ?? '').toLowerCase().includes(q);

            if (!matchesSearch) return false;

            if (activeFilters.type && acc.type !== activeFilters.type) return false;
            if (
                activeFilters.subType &&
                acc.subType !== activeFilters.subType.toLowerCase().replace(/ /g, '_')
            )
                return false;
            if (activeFilters.nature && acc.openingBalanceType !== activeFilters.nature)
                return false;
            if (activeFilters.status !== '') {
                const isActive = activeFilters.status === 'active';
                if (acc.isActive !== isActive) return false;
            }

            return true;
        },
        [searchQuery, activeFilters]
    );

    // Build tree and filter
    const { filteredTree, autoExpandedIds, hasAnySubledgers } = useMemo(() => {
        const tree = buildAccountTree(accounts);
        const autoIds = new Set<string>();
        let anySub = false;

        const checkSubledgers = (nodes: AccountTreeNode[]) => {
            for (const n of nodes) {
                if (n.children.length > 0) {
                    anySub = true;
                    checkSubledgers(n.children);
                }
            }
        };
        checkSubledgers(tree);

        const filterNode = (node: AccountTreeNode): AccountTreeNode | null => {
            const filteredChildren: AccountTreeNode[] = [];
            let childMatched = false;

            for (const child of node.children) {
                const fc = filterNode(child);
                if (fc) {
                    filteredChildren.push(fc);
                    childMatched = true;
                }
            }

            const selfMatched = matchesAccountFilter(node.account);

            if (selfMatched || childMatched) {
                if (childMatched) {
                    autoIds.add(node.account.id);
                }
                return {
                    ...node,
                    children: selfMatched && !childMatched ? node.children : filteredChildren,
                };
            }

            return null;
        };

        const filtered: AccountTreeNode[] = [];
        for (const root of tree) {
            const res = filterNode(root);
            if (res) filtered.push(res);
        }

        return {
            filteredTree: filtered,
            autoExpandedIds: autoIds,
            hasAnySubledgers: anySub,
        };
    }, [accounts, matchesAccountFilter]);

    // Automatically expand parent ledgers when searching/filtering matches their children
    useEffect(() => {
        if (searchQuery.trim() || isFilterActive) {
            if (autoExpandedIds.size > 0) {
                setExpandedAccountIds((prev) => new Set([...prev, ...autoExpandedIds]));
            }
        }
    }, [searchQuery, isFilterActive, autoExpandedIds]);

    // ── Handlers ───────────────────────────────────────────────────────────────

    const toggleExpand = (id: string, e?: React.MouseEvent) => {
        e?.stopPropagation();
        setExpandedAccountIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const handleExpandAll = () => {
        const allParentIds = new Set<string>();
        const collect = (nodes: AccountTreeNode[]) => {
            for (const n of nodes) {
                if (n.children.length > 0) {
                    allParentIds.add(n.account.id);
                    collect(n.children);
                }
            }
        };
        collect(filteredTree);
        setExpandedAccountIds(allParentIds);
    };

    const handleCollapseAll = () => {
        setExpandedAccountIds(new Set());
    };

    const handleApplyFilters = () => {
        setActiveFilters({ ...tempFilters });
        setShowFilters(false);
    };

    const handleClearFilters = () => {
        setTempFilters(EMPTY_FILTERS);
        setActiveFilters(EMPTY_FILTERS);
    };

    const handleOpenCreate = () => {
        setEditAccountId(undefined);
        setDefaultParentId(undefined);
        setIsModalOpen(true);
    };

    const handleOpenCreateSub = (parentId: string, e?: React.MouseEvent) => {
        e?.stopPropagation();
        setEditAccountId(undefined);
        setDefaultParentId(parentId);
        setIsModalOpen(true);
    };

    const handleOpenEdit = (id: string, e?: React.MouseEvent) => {
        e?.stopPropagation();
        setEditAccountId(id);
        setDefaultParentId(undefined);
        setIsModalOpen(true);
    };

    const handleAccountSaved = () => {
        fetchAccounts();
    };

    // Flatten tree in hierarchical order for export
    const flattenTree = useCallback((nodes: AccountTreeNode[]): LedgerAccount[] => {
        const result: LedgerAccount[] = [];
        const traverse = (list: AccountTreeNode[]) => {
            for (const n of list) {
                result.push(n.account);
                if (n.children.length > 0) {
                    traverse(n.children);
                }
            }
        };
        traverse(nodes);
        return result;
    }, []);

    const handleExport = async (params: ExportParams) => {
        try {
            setExportLoading(true);
            const storeInfo =
                typeof window !== 'undefined'
                    ? JSON.parse(localStorage.getItem('store') || '{}')
                    : {};
            const storeName = storeInfo.storeName || 'Koduvali Furniture';

            const exportList = flattenTree(filteredTree);

            const exportData: ExportData = {
                storeName,
                dateRange: 'All Accounts',
                summary: [
                    { label: 'Total Accounts', value: String(exportList.length) },
                ],
                columns: [
                    { key: 'code', label: 'Code' },
                    { key: 'name', label: 'Account Name' },
                    { key: 'type', label: 'Type' },
                    { key: 'subType', label: 'Sub Group' },
                    { key: 'nature', label: 'Nature' },
                    { key: 'openingBalance', label: 'Opening Balance' },
                    { key: 'status', label: 'Status' },
                ],
                rows: exportList.map((acc) => {
                    const isDebit =
                        acc.openingBalanceType === 'DEBIT' ||
                        (!acc.openingBalanceType &&
                            (acc.type === 'ASSET' || acc.type === 'EXPENSE'));
                    const isSub = Boolean(acc.parentId);
                    return {
                        code: acc.code,
                        name: isSub ? `  ↳ ${acc.name}` : acc.name,
                        type: acc.type.charAt(0) + acc.type.slice(1).toLowerCase(),
                        subType:
                            acc.subType?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ?? '-',
                        nature: isDebit ? 'DR' : 'CR',
                        openingBalance: formatAmount(Number(acc.openingBalance) || 0),
                        status: acc.isActive ? 'Active' : 'Inactive',
                    };
                }),
            };

            const filename = `Chart_of_Accounts_${new Date().toISOString().split('T')[0]}`;
            if (params.fileType === 'pdf') {
                generatePDF(exportData, filename, 'Chart of Accounts Report');
            } else if (params.fileType === 'xls') {
                generateXLS(exportData, filename);
            } else {
                generateCSV(exportData, filename);
            }
            setShowExportModal(false);
        } catch (err) {
            console.error('Export error:', err);
        } finally {
            setExportLoading(false);
        }
    };

    // Calculate if all parents are currently expanded
    const allParentIds = useMemo(() => {
        const ids = new Set<string>();
        const collect = (nodes: AccountTreeNode[]) => {
            for (const n of nodes) {
                if (n.children.length > 0) {
                    ids.add(n.account.id);
                    collect(n.children);
                }
            }
        };
        collect(filteredTree);
        return ids;
    }, [filteredTree]);

    const isAllExpanded = allParentIds.size > 0 && Array.from(allParentIds).every((id) => expandedAccountIds.has(id));

    // ── Render Node ────────────────────────────────────────────────────────────

    const renderAccountNode = (node: AccountTreeNode) => {
        const hasChildren = node.children.length > 0;
        const isExpanded = expandedAccountIds.has(node.account.id);
        const isSubledger = node.level > 0;
        const acc = node.account;
        const isDebit =
            acc.openingBalanceType === 'DEBIT' ||
            (!acc.openingBalanceType && (acc.type === 'ASSET' || acc.type === 'EXPENSE'));

        return (
            <React.Fragment key={acc.id}>
                <div
                    className={`border-b border-[#F3F4F6] py-3.5 group cursor-pointer transition-colors ${
                        isSubledger
                            ? 'bg-slate-50/40 hover:bg-slate-100/70 rounded-xl px-2 my-0.5'
                            : 'hover:bg-gray-50/80 rounded-xl px-2'
                    }`}
                    onClick={() => {
                        if (hasChildren) {
                            toggleExpand(acc.id);
                        } else {
                            handleOpenEdit(acc.id);
                        }
                    }}
                >
                    <div className={`grid w-full items-center gap-6 text-[14px] ${GRID_TEMPLATE}`}>
                        {/* Code (Ledger Number) */}
                        <div
                            className="flex items-center gap-1.5 text-[#64748B] font-['Inter'] font-medium text-xs min-w-0"
                            style={{ paddingLeft: `${node.level * 20}px` }}
                        >
                            {hasChildren ? (
                                <button
                                    type="button"
                                    onClick={(e) => toggleExpand(acc.id, e)}
                                    className="w-5 h-5 flex items-center justify-center rounded hover:bg-gray-200/70 text-[#64748B] hover:text-[#0F172A] transition-all flex-shrink-0"
                                    title={isExpanded ? "Collapse subledgers" : "Show subledgers"}
                                    aria-label={isExpanded ? "Collapse" : "Expand"}
                                >
                                    <ChevronRight
                                        size={15}
                                        className={`transition-transform duration-200 ${
                                            isExpanded ? 'rotate-90 text-[#1E293B]' : 'text-gray-500'
                                        }`}
                                    />
                                </button>
                            ) : isSubledger ? (
                                <span className="w-5 h-5 flex items-center justify-center text-gray-400 flex-shrink-0 font-mono text-xs select-none">
                                    ↳
                                </span>
                            ) : (
                                <span className="w-5 h-5 flex-shrink-0" />
                            )}

                            <span className="truncate">{acc.code}</span>
                        </div>

                        {/* Account Name */}
                        <div
                            className="flex items-center gap-2 min-w-0"
                            style={{ paddingLeft: `${node.level * 16}px` }}
                        >
                            <span
                                className={`font-['Inter'] font-bold leading-6 text-[#1E293B] group-hover:text-[#4F46E5] transition-colors truncate ${
                                    isSubledger ? 'text-[13.5px] font-semibold' : 'text-[14px]'
                                }`}
                            >
                                {acc.name}
                            </span>
                            {hasChildren && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600 border border-gray-200 flex-shrink-0">
                                    {node.children.length} {node.children.length === 1 ? 'sub' : 'subs'}
                                </span>
                            )}
                            {isSubledger && (
                                <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[9.5px] font-medium bg-gray-100 text-gray-500 flex-shrink-0">
                                    Subledger
                                </span>
                            )}
                        </div>

                        {/* Type */}
                        <div className="flex items-center justify-start">
                            <span
                                className={`inline-flex items-center justify-center px-3 h-6 rounded-full border-[0.4px] font-['DM_Sans'] font-medium text-[11px] whitespace-nowrap ${getTypeClasses(
                                    acc.type
                                )}`}
                            >
                                {acc.type.charAt(0) + acc.type.slice(1).toLowerCase()}
                            </span>
                        </div>

                        {/* Sub Group */}
                        <div className="flex items-center justify-start text-[#64748B] font-['Inter'] truncate text-sm">
                            {acc.subType?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ?? '-'}
                        </div>

                        {/* Nature */}
                        <div className="flex items-center justify-center text-center font-medium font-['Inter'] text-xs">
                            <span className={isDebit ? 'text-blue-600 font-semibold' : 'text-red-500 font-semibold'}>
                                {isDebit ? 'DR' : 'CR'}
                            </span>
                        </div>

                        {/* Balance */}
                        <div className="flex items-center justify-center text-center font-bold text-[#1E293B] font-['Inter'] text-sm">
                            {formatAmount(Number(acc.openingBalance) || 0)}
                        </div>

                        {/* Status */}
                        <div className="flex items-center justify-center">
                            <span
                                className={`inline-flex items-center justify-center px-3 h-6 rounded-full border font-['DM_Sans'] font-medium text-[11px] ${getStatusClasses(
                                    acc.isActive
                                )}`}
                            >
                                {acc.isActive ? 'Active' : 'Inactive'}
                            </span>
                        </div>

                        {/* Action */}
                        <div
                            className="flex items-center justify-end gap-1"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Quick Add Subledger button for Main Ledgers */}
                            {node.level === 0 && (
                                <button
                                    type="button"
                                    onClick={(e) => handleOpenCreateSub(acc.id, e)}
                                    className="p-1.5 text-[#64748B] hover:text-[#0284C7] hover:bg-sky-50 rounded-lg transition-colors"
                                    title={`Add subledger under ${acc.name}`}
                                    aria-label="Add subledger"
                                >
                                    <Plus size={15} />
                                </button>
                            )}

                            {/* Edit Button */}
                            <button
                                type="button"
                                onClick={(e) => handleOpenEdit(acc.id, e)}
                                className="p-1.5 text-[#64748B] hover:text-[#4F46E5] hover:bg-rose-50 rounded-lg transition-colors"
                                title="Edit Account"
                                aria-label="Edit"
                            >
                                <Pencil size={15} />
                            </button>

                            {/* View Details Button */}
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    router.push(`/dashboard/accounting/chart-of-accounts/${acc.id}`);
                                }}
                                className="p-1.5 text-[#64748B] hover:text-[#10B981] hover:bg-teal-50 rounded-lg transition-colors"
                                title="View Details"
                                aria-label="View"
                            >
                                <Eye size={16} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Render nested subledgers only when main ledger is expanded */}
                {hasChildren && isExpanded && (
                    <div className="flex flex-col">
                        {node.children.map((childNode) => renderAccountNode(childNode))}
                    </div>
                )}
            </React.Fragment>
        );
    };

    // ── Render Page ────────────────────────────────────────────────────────────

    return (
        <DashboardProvider>
            <DashboardLayout>
                <DashboardHeader />

                {/* ── Page Header ── */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 w-full">
                    <div>
                        <h2 className="text-xl lg:text-2xl font-bold text-[#1E293B] font-['DM_Sans'] tracking-[-0.02em]">
                            Chart of Accounts
                        </h2>
                        <p className="text-sm text-[#64748B] mt-1 font-['DM_Sans']">
                            View and manage all your main ledgers and subledgers
                        </p>
                    </div>
                    <button
                        onClick={handleOpenCreate}
                        className="flex items-center gap-2 px-6 py-2.5 bg-[#4F46E5] text-white rounded-xl text-sm font-bold hover:bg-[#4338CA] transition-all shadow-sm hover:shadow-md hover:scale-105 active:scale-95 whitespace-nowrap"
                    >
                        <PlusCircle size={18} />
                        Add New Account
                    </button>
                </div>

                <CardGrid>
                    {/* ── Main Container ── */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-50 w-full">

                        {/* ── Search + Filter/Export Row ── */}
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
                            {/* Search */}
                            <div className="relative flex-1">
                                <div className="absolute inset-0 rounded-[12px] bg-[rgba(148,163,184,0.1)] pointer-events-none" />
                                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" size={16} />
                                <input
                                    type="search"
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Search by account name, code or subgroup..."
                                    className="relative h-[37px] w-full rounded-[12px] border-none bg-transparent pl-12 pr-4 text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
                                />
                            </div>

                            {/* Buttons */}
                            <div className="flex gap-2.5 flex-shrink-0 items-center">
                                {hasAnySubledgers && (
                                    <button
                                        type="button"
                                        onClick={isAllExpanded ? handleCollapseAll : handleExpandAll}
                                        className="inline-flex h-[36px] items-center justify-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 text-xs font-semibold text-[#64748B] hover:bg-gray-50 transition-colors shadow-2xs"
                                        title={isAllExpanded ? "Collapse All Subledgers" : "Expand All Subledgers"}
                                    >
                                        {isAllExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                        {isAllExpanded ? 'Collapse All' : 'Expand All'}
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setShowFilters((prev) => !prev)}
                                    className={`inline-flex h-[36px] w-[115px] items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors ${
                                        isFilterActive || showFilters
                                            ? 'border-[#4F46E5] bg-[rgba(79,70,229,0.1)] text-[#4F46E5]'
                                            : 'border-[#1E293B] border-opacity-60 bg-[rgba(30,41,59,0.05)] text-[#1E293B]'
                                    }`}
                                >
                                    <Funnel size={16} />
                                    Filters
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowExportModal(true)}
                                    className="inline-flex h-[36px] w-[115px] items-center justify-center gap-2 rounded-xl border border-[#4F46E5] border-opacity-60 bg-[rgba(79,70,229,0.05)] px-5 text-sm font-semibold text-[#4F46E5]"
                                >
                                    <SquareArrowOutUpRight size={16} />
                                    Export
                                </button>
                            </div>
                        </div>

                        {/* ── Expandable Filter Panel ── */}
                        <div
                            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${
                                showFilters ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                            }`}
                        >
                            <div className={`flex flex-col gap-6 pb-6 min-h-0 ${showFilters ? '' : 'overflow-hidden'}`}>
                                <div
                                    className={`h-px w-full border-b border-[#E9EDF7] transition-opacity duration-500 ${
                                        showFilters ? 'opacity-100' : 'opacity-0'
                                    }`}
                                />
                                <div className="flex flex-wrap items-end gap-4">
                                    {/* Account Type */}
                                    <FilterSelect
                                        label="Type"
                                        value={tempFilters.type}
                                        options={[
                                            { label: "All Types", value: "" },
                                            ...ACCOUNT_TYPES,
                                        ]}
                                        onChange={(value: string) =>
                                            setTempFilters((p) => ({ ...p, type: value, subType: '' }))
                                        }
                                        className="flex-1 min-w-[180px] max-w-[220px]"
                                    />

                                    {/* Sub Type */}
                                    <FilterSelect
                                        label="Sub Type"
                                        value={tempFilters.subType}
                                        options={[
                                            { label: "All Sub Types", value: "" },
                                            ...(tempFilters.type
                                                ? SUB_TYPES[tempFilters.type].map((st) => ({
                                                      label: st,
                                                      value: st,
                                                  }))
                                                : []),
                                        ]}
                                        onChange={(value: string) =>
                                            setTempFilters((p) => ({ ...p, subType: value }))
                                        }
                                        className="flex-1 min-w-[180px] max-w-[220px]"
                                    />

                                    {/* Nature */}
                                    <FilterSelect
                                        label="Nature"
                                        value={tempFilters.nature}
                                        options={[
                                            { label: "All Nature", value: "" },
                                            { label: "Debit (DR)", value: "DEBIT" },
                                            { label: "Credit (CR)", value: "CREDIT" },
                                        ]}
                                        onChange={(value: string) =>
                                            setTempFilters((p) => ({ ...p, nature: value }))
                                        }
                                        className="flex-1 min-w-[180px] max-w-[220px]"
                                    />

                                    {/* Status */}
                                    <FilterSelect
                                        label="Status"
                                        value={tempFilters.status}
                                        options={[
                                            { label: "All Statuses", value: "" },
                                            { label: "Active", value: "active" },
                                            { label: "Inactive", value: "inactive" },
                                        ]}
                                        onChange={(value: string) =>
                                            setTempFilters((p) => ({ ...p, status: value }))
                                        }
                                        className="flex-1 min-w-[180px] max-w-[220px]"
                                    />

                                    {/* Action Buttons */}
                                    <div className="flex gap-3 flex-shrink-0">
                                        <button
                                            type="button"
                                            onClick={handleClearFilters}
                                            className="inline-flex h-10 items-center justify-center rounded-full border border-gray-300 bg-white px-8 text-sm font-semibold text-[#64748B] transition-all hover:bg-gray-50"
                                        >
                                            Clear
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleApplyFilters}
                                            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#4F46E5] px-8 text-sm font-semibold text-white whitespace-nowrap transition-all hover:bg-[#4338CA]"
                                        >
                                            Apply
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ── Grid-based Table ── */}
                        <div className="flex flex-col gap-4 overflow-x-auto">
                            {isLoading ? (
                                <div className="flex items-center justify-center py-16 gap-3 text-[#94A3B8] text-sm font-['Inter']">
                                    <Loader2 size={18} className="animate-spin text-[#4F46E5]" />
                                    Loading accounts…
                                </div>
                            ) : error ? (
                                <div className="flex flex-col items-center justify-center py-16 gap-3">
                                    <p className="text-red-500 text-sm font-['Inter']">{error}</p>
                                    <button
                                        onClick={fetchAccounts}
                                        className="px-5 py-2 bg-[#4F46E5] text-white text-sm font-bold rounded-xl hover:bg-[#4338CA] transition-all"
                                    >
                                        Retry
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {/* Header */}
                                    <div
                                        className={`grid w-full items-center gap-6 text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em] leading-[16px] px-2 ${GRID_TEMPLATE}`}
                                    >
                                        <div className="flex items-center justify-start text-left">Code</div>
                                        <div className="flex items-center justify-start text-left">Account Name</div>
                                        <div className="flex items-center justify-start text-left">Type</div>
                                        <div className="flex items-center justify-start text-left">Sub Group</div>
                                        <div className="flex items-center justify-center text-center">Nature</div>
                                        <div className="flex items-center justify-center text-center">Balance</div>
                                        <div className="flex items-center justify-center text-center">Status</div>
                                        <div className="flex items-center justify-end text-right">Action</div>
                                    </div>

                                    {/* Divider */}
                                    <div className="h-px w-full border-b border-[#E9EDF7]" />

                                    {/* Body */}
                                    <div className="flex flex-col gap-2">
                                        {filteredTree.length === 0 ? (
                                            <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
                                                No accounts found.
                                            </div>
                                        ) : (
                                            filteredTree.map((node) => renderAccountNode(node))
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </CardGrid>

                <ExportModal
                    isOpen={showExportModal}
                    onClose={() => setShowExportModal(false)}
                    onExport={handleExport}
                    loading={exportLoading}
                    showDateFilters={false}
                />

                <AccountModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    editAccountId={editAccountId}
                    defaultParentId={defaultParentId}
                    accounts={accounts}
                    onCreated={handleAccountSaved}
                    onUpdated={handleAccountSaved}
                />
            </DashboardLayout>
        </DashboardProvider>
    );
};

export default ChartOfAccountsPage;
