import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface BillWiseProfitParams {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  type?: string;
  counterCode?: string;
  transactionType?: 'all' | 'sales' | 'purchase' | 'quotation';
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface BillWiseProfitRow {
  dateTime: string;
  invoiceNumber: string;
  name: string;
  totalAmount: number;
  profit: number;
  type: 'sales' | 'purchase' | 'quotation';
}

export interface BillWiseProfitResponse {
  currency: string;
  dashboard: {
    totalSaleAmount: number;
    totalProfit: number;
  };
  data: BillWiseProfitRow[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

/**
 * Fetches bill-wise profit report data from the API
 * @param params - Query parameters for filtering and pagination
 * @returns Promise with bill-wise profit report data
 */
export async function getBillWiseProfitReport(params: BillWiseProfitParams): Promise<BillWiseProfitResponse> {
  try {
    const normalizedParams: BillWiseProfitParams = {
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

    const url = `${API_BASE_URL}/reports/bill-wise-profit?${queryParams.toString()}`;
    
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
      throw new Error(errorData.message || `Failed to fetch bill-wise profit report: ${response.statusText}`);
    }

    const data: BillWiseProfitResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching bill-wise profit report:', error);
    throw error;
  }
}
