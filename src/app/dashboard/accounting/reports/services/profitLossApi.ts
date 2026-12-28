import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface PLLineItem {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountSubType: string;
  amount: number;
}

export interface ProfitLossReport {
  revenue: PLLineItem[];
  cogs: PLLineItem[];
  contraRevenue: PLLineItem[];
  contraCogs: PLLineItem[];
  expenses: PLLineItem[];
  totalRevenue: number;
  totalCogs: number;
  totalContraRevenue: number;
  totalContraCogs: number;
  grossProfit: number;
  totalExpenses: number;
  netProfit: number;
}

export interface GetProfitLossParams {
  startDate?: string;
  endDate?: string;
  accountId?: string;
}

export async function getProfitLoss(
  params?: GetProfitLossParams
): Promise<ProfitLossReport> {
  try {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);
    if (params?.accountId) queryParams.append('accountId', params.accountId);

    const query = queryParams.toString();
    const url = `${API_BASE_URL}/accounting/reports/profit-and-loss${query ? `?${query}` : ''}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `Failed to fetch profit & loss: ${response.statusText}`
      );
    }

    const data = await response.json();
    console.log('[ProfitLoss] API response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching profit & loss:', error);
    throw error;
  }
}
