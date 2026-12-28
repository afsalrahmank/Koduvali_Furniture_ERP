import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface SaleItemWiseReportParams {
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

export interface SaleItemWiseDashboard {
  paidAmount: number;
  unpaidAmount: number;
  total: number;
  cash: { count: number; amount: number };
  card: { count: number; amount: number };
  upi: { count: number; amount: number };
  check: { count: number; amount: number };
}

export interface SaleItemWiseRow {
  dateTime: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  customerGstin?: string;
  itemName: string;
  barcode: string;
  hsnCode?: string;
  unit?: string;
  qty: number;
  mrp?: number;
  rate?: number;
  pRate?: number;
  salePrice: number;
  mrpTotal?: number;
  discount?: number;
  discountPercent?: number;
  adjustment?: number;
  addition?: number;
  taxableAmount?: number;
  taxPercent?: number;
  cgstPercent?: number;
  sgstPercent?: number;
  igstPercent?: number;
  taxAmount: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  totalAmount: number;
  profit: number;
  paymentMethod?: string;
}

export interface SaleItemWiseReportResponse {
  currency: string;
  dashboard: SaleItemWiseDashboard;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  data: SaleItemWiseRow[];
}

/**
 * Fetches sale item-wise report data from the API with individualList=true
 * @param params - Query parameters for filtering and pagination
 * @returns Promise with sale item-wise report data
 */
export async function getSaleItemWiseReport(params: SaleItemWiseReportParams): Promise<SaleItemWiseReportResponse> {
  try {
    const normalizedParams: SaleItemWiseReportParams = {
      ...params,
      sortBy: params.sortBy ?? 'date',
      sortOrder: params.sortOrder ?? 'desc',
    };

    const queryParams = new URLSearchParams();
    
    // Add individualList=true by default
    const paramsWithIndividualList = { ...normalizedParams, individualList: true };
    
    Object.entries(paramsWithIndividualList).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value.toString());
      }
    });

    const url = `${API_BASE_URL}/reports/sale-item-wise?${queryParams.toString()}`;
    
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
      throw new Error(errorData.message || `Failed to fetch sale item-wise report: ${response.statusText}`);
    }

    const data: SaleItemWiseReportResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching sale item-wise report:', error);
    throw error;
  }
}


