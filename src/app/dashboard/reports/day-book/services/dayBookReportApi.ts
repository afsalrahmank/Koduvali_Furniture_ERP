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

export interface DayBookSplit {
  accountId: string;
  in: number;
  out: number;
}

/** Cash or one bank account, with its balance at the start of a day */
export interface DayBookAccount {
  id: string;
  name: string;
  opening: number;
  /** The opening balance typed for this account and its "as on" date */
  typedAmount: number;
  typedDate: string;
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
  /** Only on money moved between accounts */
  id?: string;
  /** How the money divides between cash and each bank account */
  splits?: DayBookSplit[];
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

/** Accounts with their opening balance on a day, or null when the API has no such list. */
export async function getDayBookAccounts(startDate: string): Promise<DayBookAccount[] | null> {
  const res = await authenticatedFetch(`${API_BASE_URL}/reports/day-book/accounts?startDate=${startDate}`, { method: 'GET' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Could not load the cash and bank accounts');
  return res.json();
}

async function send(path: string, method: 'POST' | 'DELETE', failed: string, body?: unknown): Promise<void> {
  const res = await authenticatedFetch(`${API_BASE_URL}/reports/day-book/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || failed);
  }
}

export const saveOpeningBalances = (date: string, balances: { accountId: string; amount: number }[]) =>
  send('accounts', 'POST', 'Could not save the opening balance', { date, balances });

export const moveMoney = (body: { fromAccountId: string; toAccountId: string; amount: number; date: string; note?: string }) =>
  send('transfers', 'POST', 'Could not move the money', body);

export const deleteTransfer = (id: string) => send(`transfers/${id}`, 'DELETE', 'Could not remove the entry');
