// ─── Shared dummy data for the Ledger section ─────────────────────────────────

export type LedgerSection = 'cash' | 'party' | 'general';

export interface LedgerAccount {
    id: string;
    name: string;
    code: string;
    group: string;
    section: LedgerSection;
    openingBalance: number;
    openingType: 'Dr' | 'Cr';
    colorClass: string;      // bg color for the icon circle
    textColorClass: string;  // text color for the initials
}

export interface LedgerTransaction {
    id: string;
    date: string;
    details: string;
    ref: string;
    debit: number;
    credit: number;
}

// ─── Accounts ─────────────────────────────────────────────────────────────────

export const LEDGER_ACCOUNTS: LedgerAccount[] = [
    // Cash Book
    {
        id: 'cash-in-hand',
        name: 'Cash in Hand',
        code: 'A-001',
        group: 'Asset',
        section: 'cash',
        openingBalance: 10000,
        openingType: 'Dr',
        colorClass: 'bg-blue-50',
        textColorClass: 'text-blue-500',
    },
    {
        id: 'main-bank',
        name: 'Main Bank Account',
        code: 'A-002',
        group: 'Asset',
        section: 'cash',
        openingBalance: 250000,
        openingType: 'Dr',
        colorClass: 'bg-indigo-50',
        textColorClass: 'text-indigo-500',
    },
    {
        id: 'petty-cash',
        name: 'Petty Cash',
        code: 'A-003',
        group: 'Asset',
        section: 'cash',
        openingBalance: 5000,
        openingType: 'Dr',
        colorClass: 'bg-cyan-50',
        textColorClass: 'text-cyan-500',
    },

    // Party Ledgers
    {
        id: 'raj-traders',
        name: 'Raj Traders',
        code: 'CUS-001',
        group: 'Customer',
        section: 'party',
        openingBalance: 45000,
        openingType: 'Dr',
        colorClass: 'bg-emerald-50',
        textColorClass: 'text-emerald-500',
    },
    {
        id: 'sharma-enterprises',
        name: 'Sharma Enterprises',
        code: 'VEN-001',
        group: 'Vendor',
        section: 'party',
        openingBalance: 120000,
        openingType: 'Cr',
        colorClass: 'bg-amber-50',
        textColorClass: 'text-amber-500',
    },
    {
        id: 'kumar-co',
        name: 'Kumar & Co.',
        code: 'CUS-002',
        group: 'Customer',
        section: 'party',
        openingBalance: 28000,
        openingType: 'Dr',
        colorClass: 'bg-teal-50',
        textColorClass: 'text-teal-500',
    },
    {
        id: 'delhi-suppliers',
        name: 'Delhi Suppliers',
        code: 'VEN-002',
        group: 'Vendor',
        section: 'party',
        openingBalance: 75000,
        openingType: 'Cr',
        colorClass: 'bg-orange-50',
        textColorClass: 'text-orange-500',
    },

    // General Ledger
    {
        id: 'sales-revenue',
        name: 'Sales Revenue',
        code: 'I-001',
        group: 'Income',
        section: 'general',
        openingBalance: 0,
        openingType: 'Cr',
        colorClass: 'bg-green-50',
        textColorClass: 'text-green-500',
    },
    {
        id: 'cogs',
        name: 'Cost of Goods Sold',
        code: 'X-001',
        group: 'Expense',
        section: 'general',
        openingBalance: 0,
        openingType: 'Dr',
        colorClass: 'bg-rose-50',
        textColorClass: 'text-rose-500',
    },
    {
        id: 'rent-expense',
        name: 'Rent Expense',
        code: 'X-002',
        group: 'Expense',
        section: 'general',
        openingBalance: 0,
        openingType: 'Dr',
        colorClass: 'bg-pink-50',
        textColorClass: 'text-pink-500',
    },
    {
        id: 'salary',
        name: 'Salary',
        code: 'X-003',
        group: 'Expense',
        section: 'general',
        openingBalance: 0,
        openingType: 'Dr',
        colorClass: 'bg-purple-50',
        textColorClass: 'text-purple-500',
    },
    {
        id: 'gst-payable',
        name: 'GST Payable',
        code: 'L-001',
        group: 'Liability',
        section: 'general',
        openingBalance: 15000,
        openingType: 'Cr',
        colorClass: 'bg-yellow-50',
        textColorClass: 'text-yellow-600',
    },
    {
        id: 'accounts-payable',
        name: 'Accounts Payable',
        code: 'L-002',
        group: 'Liability',
        section: 'general',
        openingBalance: 120000,
        openingType: 'Cr',
        colorClass: 'bg-red-50',
        textColorClass: 'text-red-500',
    },
];

// ─── Transactions per account ──────────────────────────────────────────────────

export const LEDGER_TRANSACTIONS: Record<string, LedgerTransaction[]> = {
    'cash-in-hand': [
        { id: '1', date: '01 Feb 2026', details: 'Opening Balance b/f', ref: '-', debit: 10000, credit: 0 },
        { id: '2', date: '03 Feb 2026', details: 'Cash received from Raj Traders', ref: 'REC-001', debit: 15000, credit: 0 },
        { id: '3', date: '07 Feb 2026', details: 'Petty cash transferred', ref: 'TXN-004', debit: 0, credit: 2000 },
        { id: '4', date: '12 Feb 2026', details: 'Office supplies purchase', ref: 'EXP-012', debit: 0, credit: 3500 },
        { id: '5', date: '18 Feb 2026', details: 'Cash sales collected', ref: 'INV-1019', debit: 8000, credit: 0 },
        { id: '6', date: '22 Feb 2026', details: 'Electricity bill paid', ref: 'BILL-007', debit: 0, credit: 1800 },
    ],
    'main-bank': [
        { id: '1', date: '01 Feb 2026', details: 'Opening Balance b/f', ref: '-', debit: 250000, credit: 0 },
        { id: '2', date: '04 Feb 2026', details: 'Received from Kumar & Co.', ref: 'REC-002', debit: 28000, credit: 0 },
        { id: '3', date: '08 Feb 2026', details: 'Payment to Sharma Enterprises', ref: 'PAY-003', debit: 0, credit: 45000 },
        { id: '4', date: '14 Feb 2026', details: 'Salary disbursement', ref: 'SAL-FEB', debit: 0, credit: 80000 },
        { id: '5', date: '20 Feb 2026', details: 'Invoice INV-1023 payment received', ref: 'INV-1023', debit: 45000, credit: 0 },
        { id: '6', date: '24 Feb 2026', details: 'Rent paid for March 2026', ref: 'RENT-MAR', debit: 0, credit: 25000 },
    ],
    'petty-cash': [
        { id: '1', date: '01 Feb 2026', details: 'Opening Balance b/f', ref: '-', debit: 5000, credit: 0 },
        { id: '2', date: '05 Feb 2026', details: 'Petty cash received from main bank', ref: 'TXN-004', debit: 2000, credit: 0 },
        { id: '3', date: '09 Feb 2026', details: 'Tea & refreshments', ref: 'PCE-001', debit: 0, credit: 450 },
        { id: '4', date: '15 Feb 2026', details: 'Courier charges', ref: 'PCE-002', debit: 0, credit: 320 },
        { id: '5', date: '21 Feb 2026', details: 'Stationery purchased', ref: 'PCE-003', debit: 0, credit: 780 },
    ],
    'raj-traders': [
        { id: '1', date: '01 Feb 2026', details: 'Opening Balance b/f', ref: '-', debit: 45000, credit: 0 },
        { id: '2', date: '05 Feb 2026', details: 'Sales Invoice raised', ref: 'INV-1021', debit: 12000, credit: 0 },
        { id: '3', date: '10 Feb 2026', details: 'Payment received', ref: 'REC-001', debit: 0, credit: 15000 },
        { id: '4', date: '17 Feb 2026', details: 'Sales Invoice raised', ref: 'INV-1025', debit: 18500, credit: 0 },
        { id: '5', date: '23 Feb 2026', details: 'Partial payment received', ref: 'REC-009', debit: 0, credit: 10000 },
    ],
    'sharma-enterprises': [
        { id: '1', date: '01 Feb 2026', details: 'Opening Balance b/f', ref: '-', debit: 0, credit: 120000 },
        { id: '2', date: '06 Feb 2026', details: 'Purchase Invoice received', ref: 'PUR-0085', debit: 0, credit: 35000 },
        { id: '3', date: '08 Feb 2026', details: 'Payment made', ref: 'PAY-003', debit: 45000, credit: 0 },
        { id: '4', date: '16 Feb 2026', details: 'Purchase Invoice received', ref: 'PUR-0091', debit: 0, credit: 22000 },
    ],
    'kumar-co': [
        { id: '1', date: '01 Feb 2026', details: 'Opening Balance b/f', ref: '-', debit: 28000, credit: 0 },
        { id: '2', date: '04 Feb 2026', details: 'Payment received', ref: 'REC-002', debit: 0, credit: 28000 },
        { id: '3', date: '11 Feb 2026', details: 'Sales Invoice raised', ref: 'INV-1022', debit: 16000, credit: 0 },
        { id: '4', date: '19 Feb 2026', details: 'Sales Invoice raised', ref: 'INV-1028', debit: 9500, credit: 0 },
    ],
    'delhi-suppliers': [
        { id: '1', date: '01 Feb 2026', details: 'Opening Balance b/f', ref: '-', debit: 0, credit: 75000 },
        { id: '2', date: '07 Feb 2026', details: 'Purchase Invoice received', ref: 'PUR-0088', debit: 0, credit: 18000 },
        { id: '3', date: '13 Feb 2026', details: 'Payment made', ref: 'PAY-005', debit: 30000, credit: 0 },
        { id: '4', date: '20 Feb 2026', details: 'Purchase Invoice received', ref: 'PUR-0094', debit: 0, credit: 12000 },
    ],
    'sales-revenue': [
        { id: '1', date: '03 Feb 2026', details: 'INV-1021 – Raj Traders', ref: 'INV-1021', debit: 0, credit: 12000 },
        { id: '2', date: '11 Feb 2026', details: 'INV-1022 – Kumar & Co.', ref: 'INV-1022', debit: 0, credit: 16000 },
        { id: '3', date: '18 Feb 2026', details: 'INV-1025 – Raj Traders', ref: 'INV-1025', debit: 0, credit: 18500 },
        { id: '4', date: '24 Feb 2026', details: 'INV-1023 payment posted', ref: 'INV-1023', debit: 0, credit: 45000 },
    ],
    'cogs': [
        { id: '1', date: '03 Feb 2026', details: 'COGS for INV-1021', ref: 'INV-1021', debit: 7200, credit: 0 },
        { id: '2', date: '11 Feb 2026', details: 'COGS for INV-1022', ref: 'INV-1022', debit: 9600, credit: 0 },
        { id: '3', date: '18 Feb 2026', details: 'COGS for INV-1025', ref: 'INV-1025', debit: 11100, credit: 0 },
    ],
    'rent-expense': [
        { id: '1', date: '01 Feb 2026', details: 'Rent paid – February 2026', ref: 'RENT-FEB', debit: 25000, credit: 0 },
        { id: '2', date: '24 Feb 2026', details: 'Rent paid – March 2026', ref: 'RENT-MAR', debit: 25000, credit: 0 },
    ],
    'salary': [
        { id: '1', date: '14 Feb 2026', details: 'Salary – January 2026 disbursed', ref: 'SAL-JAN', debit: 320000, credit: 0 },
    ],
    'gst-payable': [
        { id: '1', date: '01 Feb 2026', details: 'Opening Balance b/f', ref: '-', debit: 0, credit: 15000 },
        { id: '2', date: '03 Feb 2026', details: 'GST on INV-1021', ref: 'INV-1021', debit: 0, credit: 2160 },
        { id: '3', date: '11 Feb 2026', details: 'GST on INV-1022', ref: 'INV-1022', debit: 0, credit: 2880 },
        { id: '4', date: '18 Feb 2026', details: 'GST payment to govt.', ref: 'GST-PAY', debit: 15000, credit: 0 },
    ],
    'accounts-payable': [
        { id: '1', date: '01 Feb 2026', details: 'Opening Balance b/f', ref: '-', debit: 0, credit: 120000 },
        { id: '2', date: '06 Feb 2026', details: 'PUR-0085 – Sharma Enterprises', ref: 'PUR-0085', debit: 0, credit: 35000 },
        { id: '3', date: '07 Feb 2026', details: 'PUR-0088 – Delhi Suppliers', ref: 'PUR-0088', debit: 0, credit: 18000 },
        { id: '4', date: '08 Feb 2026', details: 'Payment to Sharma Enterprises', ref: 'PAY-003', debit: 45000, credit: 0 },
        { id: '5', date: '13 Feb 2026', details: 'Payment to Delhi Suppliers', ref: 'PAY-005', debit: 30000, credit: 0 },
    ],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

export const fmt = (n: number) =>
    n === 0 ? '-' : '₹ ' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmtAmt = (n: number) =>
    '₹ ' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const SECTION_META: Record<LedgerSection, { label: string; description: string }> = {
    cash: {
        label: 'Cash Book',
        description: 'Cash and bank account ledgers',
    },
    party: {
        label: 'Party Ledgers',
        description: 'Customer and vendor account ledgers',
    },
    general: {
        label: 'General Ledger Accounts',
        description: 'Income, expense and other account ledgers',
    },
};
