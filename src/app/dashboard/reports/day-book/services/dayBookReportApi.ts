import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface DayBookReportParams {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  type?: string;
  counterCode?: string;
  paymentMethod?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface DayBookReportSummary {
  totalMoneyIn: number;
  totalMoneyOut: number;
  balance: number;
}

export interface DayBookReportRow {
  name: string;
  invoiceNumber: string;
  typeOf: string;
  total: number;
  moneyIn: number;
  moneyOut: number;
  dateTime: string;
  paymentMethods?: string[];
}

export interface DayBookReportResponse {
  currency: string;
  data: DayBookReportRow[];
  summary: DayBookReportSummary;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface FilterType {
  key: string;
  displayName: string;
}

export interface FilterTypesResponse {
  types: FilterType[];
}

/**
 * Fetches day book report data from the API
 * @param params - Query parameters for filtering and pagination
 * @returns Promise with day book report data
 */
export async function getDayBookReport(params: DayBookReportParams): Promise<DayBookReportResponse> {
  try {
    const normalizedParams: DayBookReportParams = {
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

    const url = `${API_BASE_URL}/reports/day-book?${queryParams.toString()}`;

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
      throw new Error(errorData.message || `Failed to fetch day book report: ${response.statusText}`);
    }

    const data: DayBookReportResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching day book report:', error);
    throw error;
  }
}

/**
 * Fetches available filter types from the API
 * @returns Promise with available filter types
 */
export async function getFilterTypes(): Promise<FilterTypesResponse> {
  try {
    const url = `${API_BASE_URL}/reports/filter-types`;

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
      throw new Error(errorData.message || `Failed to fetch filter types: ${response.statusText}`);
    }

    const data: FilterTypesResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching filter types:', error);
    throw error;
  }
}
