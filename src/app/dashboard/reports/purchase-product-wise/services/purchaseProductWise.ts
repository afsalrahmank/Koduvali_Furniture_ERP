import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface PurchaseProductWiseReportParams {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  type?: string;
  counterCode?: string;
  customer?: string;
  paymentMethod?: string;
  transactionType?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PurchaseProductWiseDashboard {
  paidAmount: number;
  unpaidAmount: number;
  total: number;
  cash: { count: number; amount: number };
  card: { count: number; amount: number };
  upi: { count: number; amount: number };
  check: { count: number; amount: number };
}

export interface PurchaseProductWiseRow {
  itemName: string;
  barcode: string;
  qtyPurchased?: number;
  purchasePrice?: number;
  taxAmount?: number;
  totalAmount?: number;
}

export interface PurchaseProductWiseReportResponse {
  currency: string;
  dashboard: PurchaseProductWiseDashboard;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  data: PurchaseProductWiseRow[];
}

/**
 * Fetches purchase product-wise report data from the API
 * @param params - Query parameters for filtering and pagination
 * @returns Promise with purchase product-wise report data
 */
export async function getPurchaseProductWiseReport(params: PurchaseProductWiseReportParams): Promise<PurchaseProductWiseReportResponse> {
  try {
    const normalizedParams: PurchaseProductWiseReportParams = {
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

    const url = `${API_BASE_URL}/reports/purchase-item-wise?${queryParams.toString()}`;
    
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
      throw new Error(errorData.message || `Failed to fetch purchase product-wise report: ${response.statusText}`);
    }

    const data: PurchaseProductWiseReportResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching purchase product-wise report:', error);
    throw error;
  }
}


