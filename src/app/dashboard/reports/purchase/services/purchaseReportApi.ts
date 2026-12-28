import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface PurchaseReportParams {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  type?: string;
  counterCode?: string;
  vendor?: string;
  paymentMethod?: string;
  transactionType?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PurchaseReportSummary {
  paidAmount: number;
  unpaidAmount: number;
  total: number;
  cash: { count: number; amount: number };
  card: { count: number; amount: number };
  upi: { count: number; amount: number };
  check: { count: number; amount: number };
}

export interface PurchaseReportRow {
  dateTime: string;
  invoiceNumber: string;
  vendorName: string;
  vendorCode: string;
  transaction: 'purchase' | 'purchase_invoice' | 'purchase_return' | 'vendor_credit_note' | string;
  paymentType: string;
  amount: number;
  balanceDue: number;
  status: 'paid' | 'unpaid' | 'partial';
}

export interface PurchaseReportResponse {
  currency: string;
  dashboard: PurchaseReportSummary;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  data: PurchaseReportRow[];
}

/**
 * Fetches purchase report data from the API
 * @param params - Query parameters for filtering and pagination
 * @returns Promise with purchase report data
 */
export async function getPurchaseReport(params: PurchaseReportParams): Promise<PurchaseReportResponse> {
  try {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value.toString());
      }
    });

    const url = `${API_BASE_URL}/reports/purchase?${queryParams.toString()}`;
    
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
      throw new Error(errorData.message || `Failed to fetch purchase report: ${response.statusText}`);
    }

    const data: PurchaseReportResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching purchase report:', error);
    throw error;
  }
}
