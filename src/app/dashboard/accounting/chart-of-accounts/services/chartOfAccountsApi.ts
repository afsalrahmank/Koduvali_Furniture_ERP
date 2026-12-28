import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface LedgerAccount {
  id: string;
  storeId: string;
  code: string;
  name: string;
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';
  subType: string;
  isSystem: boolean;
  isActive: boolean;
  openingBalance: number | string;
  openingBalanceType: 'DEBIT' | 'CREDIT' | null;
  parentId: string | null;
  description: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  isGroup?: boolean;
  partyType?: 'customer' | 'vendor' | null;
  partyId?: string | null;
  partyChildCount?: number;
  children?: LedgerAccount[];
  createdAt?: string;
  updatedAt?: string;
}

export interface GetAccountsParams {
  type?: string;
  includeInactive?: boolean;
  includeParties?: boolean;
}

export interface CreateAccountPayload {
  code: string;
  name: string;
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';
  subType: string;
  openingBalance: number;
  openingBalanceType: 'DEBIT' | 'CREDIT';
  parentId?: string;
  description?: string;
}

export async function createLedgerAccount(payload: CreateAccountPayload): Promise<LedgerAccount> {
  try {
    const url = `${API_BASE_URL}/accounting/accounts`;

    const response = await authenticatedFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to create account: ${response.statusText}`);
    }

    const data: LedgerAccount = await response.json();
    return data;
  } catch (error) {
    console.error('Error creating ledger account:', error);
    throw error;
  }
}

export interface UpdateAccountPayload {
  name?: string;
  subType?: string;
  isActive?: boolean;
  openingBalance?: number;
  openingBalanceType?: 'DEBIT' | 'CREDIT';
  description?: string;
  parentId?: string | null;
}

export async function getLedgerAccountById(id: string): Promise<LedgerAccount> {
  try {
    const url = `${API_BASE_URL}/accounting/accounts/${id}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to fetch account: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching ledger account:', error);
    throw error;
  }
}

export async function updateLedgerAccount(id: string, payload: UpdateAccountPayload): Promise<LedgerAccount> {
  try {
    const url = `${API_BASE_URL}/accounting/accounts/${id}`;

    const response = await authenticatedFetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to update account: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error updating ledger account:', error);
    throw error;
  }
}

export async function getLedgerAccounts(params?: GetAccountsParams): Promise<LedgerAccount[]> {
  try {
    const queryParams = new URLSearchParams();
    if (params?.type) queryParams.append('type', params.type);
    if (params?.includeInactive !== undefined)
      queryParams.append('includeInactive', String(params.includeInactive));
    if (params?.includeParties !== undefined)
      queryParams.append('includeParties', String(params.includeParties));

    const query = queryParams.toString();
    const url = `${API_BASE_URL}/accounting/accounts${query ? `?${query}` : ''}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to fetch accounts: ${response.statusText}`);
    }

    const data: LedgerAccount[] = await response.json();
    console.log('[getLedgerAccounts] API Response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching ledger accounts:', error);
    throw error;
  }
}

export async function getLedgerAccountTree(params?: GetAccountsParams): Promise<LedgerAccount[]> {
  try {
    const queryParams = new URLSearchParams();
    if (params?.type) queryParams.append('type', params.type);
    if (params?.includeInactive !== undefined)
      queryParams.append('includeInactive', String(params.includeInactive));
    if (params?.includeParties !== undefined)
      queryParams.append('includeParties', String(params.includeParties));

    const query = queryParams.toString();
    const url = `${API_BASE_URL}/accounting/accounts/tree${query ? `?${query}` : ''}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to fetch account tree: ${response.statusText}`);
    }

    const data: LedgerAccount[] = await response.json();
    console.log('[getLedgerAccountTree] API Response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching ledger account tree:', error);
    throw error;
  }
}
