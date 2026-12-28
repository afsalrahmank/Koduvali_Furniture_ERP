import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface AllTransactionReportParams {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  type?: string;
  partyType?: string;
  counterCode?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface AllTransactionRow {
  dateTime: string;
  invoiceNumber: string;
  name: string;
  category: string;
  typeOf: string;
  total: number;
  receivePaid: number;
  balance: number;
  status: 'paid' | 'unpaid' | 'partial';
}

export interface AllTransactionReportResponse {
  data: AllTransactionRow[];
  summary: {
    totalAmount: number;
    totalReceivePaid: number;
    totalBalance: number;
  };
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
 * Fetches unified transaction report data from the API
 * @param params - Query parameters for filtering and pagination
 * @returns Promise with all transaction report data
 */
export async function getAllTransactionsReport(params: AllTransactionReportParams): Promise<AllTransactionReportResponse> {
  try {
    const normalizedParams: AllTransactionReportParams = {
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

    const url = `${API_BASE_URL}/reports/all-transactions?${queryParams.toString()}`;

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
      throw new Error(errorData.message || `Failed to fetch all transactions report: ${response.statusText}`);
    }

    const data: AllTransactionReportResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching all transactions report:', error);
    throw error;
  }
}
