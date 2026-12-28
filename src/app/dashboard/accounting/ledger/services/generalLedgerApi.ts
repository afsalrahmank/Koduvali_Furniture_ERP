import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface GeneralLedgerLine {
  journalEntryId: string;
  entryNumber: string;
  entryDate: string;
  narration: string;
  lineNarration: string | null;
  sourceType: string | null;
  sourceNumber: string | null;
  debitAmount: number;
  creditAmount: number;
  runningBalance: number;
  runningBalanceType: 'DEBIT' | 'CREDIT';
}

export interface GeneralLedgerReport {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  accountSubType?: string | null;
  openingBalance: number;
  openingBalanceType?: 'DEBIT' | 'CREDIT' | string;
  totalDebit?: number;
  totalCredit?: number;
  closingBalance: number;
  closingBalanceType?: 'DEBIT' | 'CREDIT' | string;
  lines?: GeneralLedgerLine[];
  entries?: GeneralLedgerLine[];
}

export interface GetGeneralLedgerParams {
  accountId: string;
  startDate?: string;
  endDate?: string;
}

export async function getGeneralLedger(
  params: GetGeneralLedgerParams
): Promise<GeneralLedgerReport> {
  try {
    const queryParams = new URLSearchParams();
    queryParams.append('accountId', params.accountId);
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);

    const url = `${API_BASE_URL}/accounting/reports/general-ledger?${queryParams.toString()}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `Failed to fetch general ledger: ${response.statusText}`
      );
    }

    const data = await response.json();
    console.log('[GeneralLedger] API response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching general ledger:', error);
    throw error;
  }
}
