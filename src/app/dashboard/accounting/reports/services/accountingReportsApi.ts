import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface ReportQueryParams {
    period?: string;
    startDate?: string;
    endDate?: string;
    accountId?: string;
    contactId?: string;
    customerId?: string;
    vendorId?: string;
    sourceType?: string;
    search?: string;
    detailed?: boolean;
}

// ─── API Helper ──────────────────────────────────────────────────────────────

async function fetchReport(endpoint: string, params: ReportQueryParams) {
    const queryParams = new URLSearchParams();
    if (params.period) queryParams.append('period', params.period);
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);
    if (params.accountId) queryParams.append('accountId', params.accountId);
    if (params.contactId) queryParams.append('contactId', params.contactId);
    if (params.customerId) queryParams.append('customerId', params.customerId);
    if (params.vendorId) queryParams.append('vendorId', params.vendorId);
    if (params.sourceType) queryParams.append('sourceType', params.sourceType);
    if (params.search) queryParams.append('search', params.search);
    if (params.detailed !== undefined) queryParams.append('detailed', String(params.detailed));

    const query = queryParams.toString();
    const url = `${API_BASE_URL}${endpoint}${query ? `?${query}` : ''}`;

    const response = await authenticatedFetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to fetch report: ${response.statusText}`);
    }

    const resJson = await response.json();
    return resJson?.data !== undefined ? resJson.data : resJson;
}

// ─── API Methods ─────────────────────────────────────────────────────────────

export interface CriticalAlertItem {
    id?: string;
    title?: string;
    message: string;
    severity?: string;
    type?: string;
}

export interface AccountingDashboardReportResponse {
    totalAssets?: number;
    totalLiabilities?: number;
    netProfit?: number;
    periodStatus?: string;
    criticalAlerts?: CriticalAlertItem[] | string[] | string | number;
    criticalAlertsCount?: number;
    pendingReconciliationCount?: number;
    [key: string]: unknown;
}

export const getAccountingDashboardReport = (params: ReportQueryParams): Promise<AccountingDashboardReportResponse> =>
    fetchReport('/accounting/reports/dashboard', params);

export const getJournalEntriesReport = (params: ReportQueryParams): Promise<JournalEntriesReport> =>
    fetchReport('/accounting/reports/journal-entries', params);

export const getDetailedJournalEntriesReport = (params: ReportQueryParams): Promise<DetailedJournalEntriesReport> =>
    fetchReport('/accounting/reports/detailed-journal-entries', params);

export interface AccountTransactionListRow {
    date: string;
    account: string;
    accountId: string;
    transactionDetails?: string;
    transactionType: string;
    transactionNumber: string;
    journalEntryNumber: string;
    journalEntryId: string;
    debit: number | null;
    credit: number | null;
    amount: number;
    amountType: string;
}

export interface AccountTransactionsReportResponse {
    startDate: string;
    endDate: string;
    basis: string;
    rows: AccountTransactionListRow[];
    totalDebit: number;
    totalCredit: number;
}

export const getAccountTransactionsReport = (params: ReportQueryParams): Promise<AccountTransactionsReportResponse> =>
    fetchReport('/accounting/reports/account-transactions', params);

export const getTrialBalanceReport = (params: ReportQueryParams): Promise<TrialBalanceRow[]> =>
    fetchReport('/accounting/reports/trial-balance', params);

export const getGeneralLedgerReport = (params: ReportQueryParams): Promise<GeneralLedgerReport> =>
    fetchReport('/accounting/reports/general-ledger', params);

export const getProfitLossReport = (params: ReportQueryParams): Promise<ProfitLossReport> =>
    fetchReport('/accounting/reports/profit-and-loss', params);

export const getDetailedGeneralLedgerReport = (params: ReportQueryParams): Promise<DetailedGeneralLedgerReport> =>
    fetchReport('/accounting/reports/detailed-general-ledger', params);

export const getAccountTypeTransactionsReport = (params: ReportQueryParams): Promise<AccountTypeTransactionsReportResponse> =>
    fetchReport('/accounting/reports/account-type-transactions', params);

export const getAccountTypeSummaryReport = (params: ReportQueryParams): Promise<AccountTypeSummaryReportResponse> =>
    fetchReport('/accounting/reports/account-type-summary', params);

export const getBalanceSheetReport = (params: ReportQueryParams): Promise<BalanceSheetReport> =>
    fetchReport('/accounting/reports/balance-sheet', params);

// ─── Interfaces ──────────────────────────────────────────────────────────────

export interface JournalEntryRow {
    journalEntryId: string;
    entryNumber: string;
    entryDate: string;
    entryType: string;
    sourceType?: string;
    transactionType?: string;
    sourceNumber?: string;
    contactName: string;
    narration: string;
    totalDebit: number;
    totalCredit: number;
    status?: string;
    id?: string;
    referenceNo?: string;
    debit?: number;
    credit?: number;
    [key: string]: unknown;
}

export interface JournalEntriesReport {
    startDate: string;
    endDate: string;
    basis: string;
    rows: JournalEntryRow[];
    totalDebit: number;
    totalCredit: number;
}

export interface DetailedJournalEntryRow {
    journalEntryId: string;
    entryNumber: string;
    entryDate: string;
    entryType: string;
    sourceType?: string;
    transactionType?: string;
    sourceNumber?: string;
    contactName: string;
    narration: string;
    lines: Array<{
        accountCode: string;
        accountName: string;
        narration: string;
        debit: number | null;
        credit: number | null;
    }>;
    totalDebit: number;
    totalCredit: number;
}

export interface DetailedJournalEntriesReport {
    startDate: string;
    endDate: string;
    basis: string;
    groups: DetailedJournalEntryRow[];
    grandTotalDebit: number;
    grandTotalCredit: number;
}

export interface AccountTransactionRow {
    id: string;
    date: string;
    entryNumber: string;
    type: string;
    contact?: string;
    contactName?: string;
    accountName: string;
    narration: string;
    debit: number;
    credit: number;
    balance: number;
    runningBalance?: number;
}

export interface GeneralLedgerReport {
    accountId?: string;
    accountCode: string;
    accountName: string;
    accountType?: string;
    openingBalance: number;
    openingBalanceType?: string;
    closingBalance: number;
    closingBalanceType?: string;
    entries: AccountTransactionRow[];
}

export type GeneralLedgerRow = GeneralLedgerReport;

export interface ExportRow {
    [key: string]: unknown;
}

export interface DetailedGeneralLedgerTransactionRow {
    date: string;
    account?: string;
    transactionDetails: string;
    transactionType: string;
    transactionNumber: string;
    referenceNumber: string;
    debit: number | null;
    credit: number | null;
    amount: number;
    amountType: string; // 'Dr' or 'Cr'
}

export interface DetailedGeneralLedgerGroup {
    accountId: string;
    accountCode: string;
    accountName: string;
    accountType: string;
    subType: string;
    openingBalance: number;
    openingBalanceType: string;
    closingBalance: number;
    closingBalanceType: string;
    rows: DetailedGeneralLedgerTransactionRow[];
}

export interface DetailedGeneralLedgerReport {
    startDate: string;
    endDate: string;
    basis: string;
    groups: DetailedGeneralLedgerGroup[];
}

export type DetailedGeneralLedgerRow = DetailedGeneralLedgerTransactionRow;

export interface AccountTypeSummaryLine {
    subType: string;
    subTypeLabel: string;
    debit: number;
    credit: number;
}

export interface AccountTypeSummaryGroup {
    accountType: string;
    accountTypeLabel: string;
    lines: AccountTypeSummaryLine[];
    totalDebit: number;
    totalCredit: number;
}

export interface AccountTypeSummaryReportResponse {
    startDate: string;
    endDate: string;
    basis: string;
    groups: AccountTypeSummaryGroup[];
}

export interface AccountTypeTransactionGroup {
    subType: string;
    subTypeLabel: string;
    accountType: string;
    openingBalance: number;
    openingBalanceType: string;
    closingBalance: number;
    closingBalanceType: string;
    rows: DetailedGeneralLedgerTransactionRow[];
}

export interface AccountTypeTransactionsReportResponse {
    startDate: string;
    endDate: string;
    basis: string;
    groups: AccountTypeTransactionGroup[];
}

export interface TrialBalanceRow {
    accountId: string;
    accountCode: string;
    accountName: string;
    accountType: string;
    openingDebit: number;
    openingCredit: number;
    periodDebit: number;
    periodCredit: number;
    closingDebit: number;
    closingCredit: number;
}

export interface ProfitLossLineItem {
    accountId?: string;
    accountCode?: string;
    accountName?: string;
    accountSubType?: string;
    amount: number;
    percentage?: number;
}

export interface ProfitLossReport {
    startDate?: string;
    endDate?: string;
    revenue?: ProfitLossLineItem[];
    cogs?: ProfitLossLineItem[];
    contraRevenue?: ProfitLossLineItem[];
    contraCogs?: ProfitLossLineItem[];
    expenses?: ProfitLossLineItem[];
    totalRevenue?: number;
    totalCogs?: number;
    totalContraRevenue?: number;
    totalContraCogs?: number;
    grossProfit?: number;
    totalExpenses?: number;
    netProfit?: number;
}

export interface BSAccount {
    accountCode: string;
    accountName: string;
    amount: number;
}

export interface BalanceSheetReport {
    asOfDate: string;
    assets: BSAccount[];
    totalAssets: number;
    liabilities: BSAccount[];
    totalLiabilities: number;
    equity: BSAccount[];
    totalEquity: number;
    isBalanced: boolean;
}
