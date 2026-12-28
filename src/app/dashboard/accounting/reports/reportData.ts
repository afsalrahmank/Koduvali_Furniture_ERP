// ─── Shared mock data for accounting financial reports ────────────────────────

export const fmtAmt = (n: number) =>
    '₹ ' + Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── Trial Balance ─────────────────────────────────────────────────────────────
// Rule: Total Debits must equal Total Credits

export interface TrialBalanceRow {
    id: string;
    code: string;
    name: string;
    group: 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense';
    debit: number;
    credit: number;
}

export const TRIAL_BALANCE_ROWS: TrialBalanceRow[] = [
    // Assets (Dr)
    { id: 'tb1',  code: 'A-001', name: 'Cash in Hand',           group: 'Asset',    debit: 25000,  credit: 0      },
    { id: 'tb2',  code: 'A-002', name: 'Main Bank Account',      group: 'Asset',    debit: 185000, credit: 0      },
    { id: 'tb3',  code: 'A-003', name: 'Petty Cash',             group: 'Asset',    debit: 5000,   credit: 0      },
    { id: 'tb4',  code: 'A-004', name: 'Accounts Receivable',    group: 'Asset',    debit: 75000,  credit: 0      },
    { id: 'tb5',  code: 'A-005', name: 'Inventory',              group: 'Asset',    debit: 280000, credit: 0      },
    { id: 'tb6',  code: 'A-006', name: 'Prepaid Expenses',       group: 'Asset',    debit: 10000,  credit: 0      },
    // Liabilities (Cr)
    { id: 'tb7',  code: 'L-001', name: 'Accounts Payable',       group: 'Liability',debit: 0,      credit: 85000  },
    { id: 'tb8',  code: 'L-002', name: 'GST Payable',            group: 'Liability',debit: 0,      credit: 15000  },
    { id: 'tb9',  code: 'L-003', name: 'Loan Payable',           group: 'Liability',debit: 0,      credit: 150000 },
    // Equity (Cr)
    { id: 'tb10', code: 'E-001', name: 'Owner Capital',          group: 'Equity',   debit: 0,      credit: 400000 },
    { id: 'tb11', code: 'E-002', name: 'Retained Earnings',      group: 'Equity',   debit: 0,      credit: 10000  },
    // Income (Cr)
    { id: 'tb12', code: 'I-001', name: 'Sales Revenue',          group: 'Income',   debit: 0,      credit: 90000  },
    // Expenses (Dr)
    { id: 'tb13', code: 'X-001', name: 'Cost of Goods Sold',     group: 'Expense',  debit: 54000,  credit: 0      },
    { id: 'tb14', code: 'X-002', name: 'Rent Expense',           group: 'Expense',  debit: 25000,  credit: 0      },
    { id: 'tb15', code: 'X-003', name: 'Salary',                 group: 'Expense',  debit: 80000,  credit: 0      },
    { id: 'tb16', code: 'X-004', name: 'Utilities Expense',      group: 'Expense',  debit: 6000,   credit: 0      },
    { id: 'tb17', code: 'X-005', name: 'Advertising Expense',    group: 'Expense',  debit: 5000,   credit: 0      },
];
// Total Dr = 25000+185000+5000+75000+280000+10000+54000+25000+80000+6000+5000 = 750,000
// Total Cr = 85000+15000+150000+400000+10000+90000 = 750,000  ✓

// ─── Profit & Loss ─────────────────────────────────────────────────────────────

export interface PLLine {
    id: string;
    name: string;
    amount: number;
    isBold?: boolean;
    isSection?: boolean;
    isIndented?: boolean;
}

export const PL_DATA = {
    revenue: [
        { id: 'r1', name: 'Sales Revenue', amount: 90000 },
    ],
    cogs: [
        { id: 'c1', name: 'Cost of Goods Sold', amount: 54000 },
    ],
    operatingExpenses: [
        { id: 'e1', name: 'Rent Expense',         amount: 25000 },
        { id: 'e2', name: 'Salary',               amount: 80000 },
        { id: 'e3', name: 'Utilities Expense',    amount: 6000  },
        { id: 'e4', name: 'Advertising Expense',  amount: 5000  },
    ],
};

export const PL_COMPUTED = {
    totalRevenue:    90000,
    totalCOGS:       54000,
    grossProfit:     36000,           // 90000 - 54000
    totalOpEx:       116000,          // 25000+80000+6000+5000
    netProfit:       -80000,          // 36000 - 116000
};

// ─── Balance Sheet ─────────────────────────────────────────────────────────────

export interface BSLine {
    id: string;
    name: string;
    amount: number;
}

export const BS_DATA = {
    currentAssets: [
        { id: 'ca1', name: 'Cash in Hand',        amount: 25000  },
        { id: 'ca2', name: 'Main Bank Account',   amount: 185000 },
        { id: 'ca3', name: 'Petty Cash',          amount: 5000   },
        { id: 'ca4', name: 'Accounts Receivable', amount: 75000  },
        { id: 'ca5', name: 'Prepaid Expenses',    amount: 10000  },
    ],
    nonCurrentAssets: [
        { id: 'na1', name: 'Inventory',           amount: 280000 },
    ],
    currentLiabilities: [
        { id: 'cl1', name: 'Accounts Payable',    amount: 85000  },
        { id: 'cl2', name: 'GST Payable',         amount: 15000  },
    ],
    nonCurrentLiabilities: [
        { id: 'nl1', name: 'Loan Payable',        amount: 150000 },
    ],
    equity: [
        { id: 'eq1', name: 'Owner Capital',       amount: 400000 },
        { id: 'eq2', name: 'Retained Earnings',   amount: 10000  },
        { id: 'eq3', name: 'Net Profit / (Loss)', amount: -80000 }, // current year P&L
    ],
};

export const BS_COMPUTED = {
    totalCurrentAssets:       300000, // 25000+185000+5000+75000+10000
    totalNonCurrentAssets:    280000,
    totalAssets:              580000,
    totalCurrentLiabilities:  100000, // 85000+15000
    totalNonCurrentLiabilities:150000,
    totalLiabilities:         250000,
    totalEquity:              330000, // 400000+10000-80000
    totalLiabilitiesAndEquity:580000, // ✓
};
