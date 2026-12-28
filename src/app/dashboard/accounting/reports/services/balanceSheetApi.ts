import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface BSLineItem {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountSubType: string;
  amount: number;
}

export interface BalanceSheetReport {
  // Assets
  currentAssets: BSLineItem[];
  fixedAssets: BSLineItem[];
  taxAssets: BSLineItem[];
  otherAssets: BSLineItem[];
  totalAssets: number;
  // Liabilities
  currentLiabilities: BSLineItem[];
  taxLiabilities: BSLineItem[];
  longTermLiabilities: BSLineItem[];
  otherLiabilities: BSLineItem[];
  totalLiabilities: number;
  // Equity
  equity: BSLineItem[];
  totalEquity: number;
  // Totals
  totalLiabilitiesAndEquity: number;
  isBalanced: boolean;
}

export interface GetBalanceSheetParams {
  startDate?: string;
  endDate?: string;
  accountId?: string;
}

export async function getBalanceSheet(
  params?: GetBalanceSheetParams
): Promise<BalanceSheetReport> {
  try {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);
    if (params?.accountId) queryParams.append('accountId', params.accountId);

    const query = queryParams.toString();
    const url = `${API_BASE_URL}/accounting/reports/balance-sheet${query ? `?${query}` : ''}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `Failed to fetch balance sheet: ${response.statusText}`
      );
    }

    const data = await response.json();
    console.log('[BalanceSheet] API response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching balance sheet:', error);
    throw error;
  }
}
