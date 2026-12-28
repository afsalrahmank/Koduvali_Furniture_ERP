import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface PurchaseItemWiseReportParams {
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
  individualList?: boolean;
}

export interface PurchaseItemWiseDashboard {
  paidAmount: number;
  unpaidAmount: number;
  total: number;
  cash: { count: number; amount: number };
  card: { count: number; amount: number };
  upi: { count: number; amount: number };
  check: { count: number; amount: number };
}

export interface PurchaseItemWiseRow {
  dateTime?: string;
  purchaseOrderNumber?: string;
  vendorName?: string;
  vendorCode?: string;
  vendorGstin?: string;
  itemName: string;
  barcode: string;
  qtyPurchased?: number;
  purchasePrice?: number;
  discount?: number;
  taxableAmount?: number;
  taxAmount?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  totalAmount?: number;
}

export interface PurchaseItemWiseReportResponse {
  currency: string;
  dashboard: PurchaseItemWiseDashboard;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  data: PurchaseItemWiseRow[];
}

/**
 * Fetches purchase item-wise report data from the API with individualList=true
 * @param params - Query parameters for filtering and pagination
 * @returns Promise with purchase item-wise report data
 */
export async function getPurchaseItemWiseReport(params: PurchaseItemWiseReportParams): Promise<PurchaseItemWiseReportResponse> {
  try {
    const queryParams = new URLSearchParams();

    const normalizedParams: PurchaseItemWiseReportParams = {
      ...params,
      sortBy: params.sortBy ?? 'date',
      sortOrder: params.sortOrder ?? 'desc',
    };

    // Add individualList=true by default
    const paramsWithIndividualList: PurchaseItemWiseReportParams = {
      ...normalizedParams,
      individualList: true,
    };

    Object.entries(paramsWithIndividualList).forEach(([key, value]) => {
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
      throw new Error(errorData.message || `Failed to fetch purchase item-wise report: ${response.statusText}`);
    }

    const data: PurchaseItemWiseReportResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching purchase item-wise report:', error);
    throw error;
  }
}


