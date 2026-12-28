import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface TrialBalanceRow {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';
  accountSubType: string;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
}

export interface GetTrialBalanceParams {
  startDate?: string;
  endDate?: string;
  accountId?: string;
}

export async function getTrialBalance(
  params?: GetTrialBalanceParams
): Promise<TrialBalanceRow[]> {
  try {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);
    if (params?.accountId) queryParams.append('accountId', params.accountId);

    const query = queryParams.toString();
    const url = `${API_BASE_URL}/accounting/reports/trial-balance${query ? `?${query}` : ''}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `Failed to fetch trial balance: ${response.statusText}`
      );
    }

    const data: TrialBalanceRow[] = await response.json();
    console.log('[TrialBalance] API response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching trial balance:', error);
    throw error;
  }
}
