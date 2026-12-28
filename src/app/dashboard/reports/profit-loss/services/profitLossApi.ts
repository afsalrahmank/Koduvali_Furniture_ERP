import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface ProfitLossParams {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  type?: string;
  counterCode?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ProfitLossParticulars {
  sale: number;
  saleReturn: number;
  purchase: number;
  purchaseReturn: number;
  taxPayable: number;
  taxReceivable: number;
  openingStock: number;
  closingStock: number;
}

export interface ProfitLossResponse {
  currency: string;
  period: {
    start: string;
    end: string;
  };
  particulars: ProfitLossParticulars;
  grossProfit: number;
  otherIncome: number;
  indirectExpenses: number;
  netProfit: number;
  profitMargin: number;
}

/**
 * Fetches profit and loss report data from the API
 * @param params - Query parameters for filtering
 * @returns Promise with profit and loss data
 */
export async function getProfitLossReport(params: ProfitLossParams): Promise<ProfitLossResponse> {
  try {
    const normalizedParams: ProfitLossParams = {
      ...params,
      sortBy: params.sortBy ?? 'date',
      sortOrder: params.sortOrder ?? 'desc',
    };

    const queryParams = new URLSearchParams();
    Object.entries(normalizedParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value.toString());
      }
    });

    const url = `${API_BASE_URL}/reports/profit-loss?${queryParams.toString()}`;
    
    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to fetch profit and loss report: ${response.statusText}`);
    }

    const resJson = await response.json();
    console.log('========================================');
    console.log('PROFIT LOSS REPORT API RAW RESPONSE:');
    console.log(resJson);
    console.log('========================================');
    const data: ProfitLossResponse = resJson && resJson.data ? resJson.data : resJson;
    console.log('PROFIT LOSS REPORT PROCESSED DATA:');
    console.log(data);
    console.log('========================================');
    return data;
  } catch (error) {
    console.error('Error fetching profit and loss report:', error);
    throw error;
  }
}
