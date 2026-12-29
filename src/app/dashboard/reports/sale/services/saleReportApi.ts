import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface SalesReportParams {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  type?: string;
  counterCode?: string;
  customer?: string;
  paymentMethod?: string;
  transactionType?: string;
  billType?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SalesReportSummary {
  paidAmount: number;
  unpaidAmount: number;
  total: number;
  cash: { count: number; amount: number };
  card: { count: number; amount: number };
  upi: { count: number; amount: number };
  check: { count: number; amount: number };
  billTypes?: Record<'b2b' | 'b2c', { count: number; taxable: number; tax: number; total: number }>;
}

export interface SalesReportRow {
  dateTime: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  customerGstin?: string;
  customerState?: string;
  billType?: 'b2b' | 'b2c';
  vehicleNumber?: string;
  transaction: 'sales' | 'sales_invoice' | 'sales_return' | 'customer_credit_note' | string;
  paymentType: string;
  amount: number;
  balanceDue: number;
  status: 'paid' | 'unpaid' | 'partial';
  taxPercent?: number;
  taxAmount?: number;
  cgstPercent?: number;
  cgstAmount?: number;
  sgstPercent?: number;
  sgstAmount?: number;
  igstPercent?: number;
  igstAmount?: number;
  taxableAmount?: number;
}

export interface SalesReportResponse {
  currency: string;
  dashboard: SalesReportSummary;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  data: SalesReportRow[];
}

/**
 * Fetches sales report data from the API
 * @param params - Query parameters for filtering and pagination
 * @returns Promise with sales report data
 */
export async function getSalesReport(params: SalesReportParams): Promise<SalesReportResponse> {
  try {
    const normalizedParams: SalesReportParams = {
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

    const url = `${API_BASE_URL}/reports/sales?${queryParams.toString()}`;
    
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
      throw new Error(errorData.message || `Failed to fetch sales report: ${response.statusText}`);
    }

    const data: SalesReportResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching sales report:', error);
    throw error;
  }
}
