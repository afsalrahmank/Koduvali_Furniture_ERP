import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface JournalEntryLine {
  id: string;
  journalEntryId: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  debitAmount: string;
  creditAmount: string;
  narration: string | null;
  sortOrder: number;
}

export interface JournalEntry {
  id: string;
  storeId: string;
  entryNumber: string;
  entryDate: string;
  narration: string;
  entryType: 'AUTO' | 'MANUAL';
  status: 'POSTED' | 'DRAFT' | 'VOID';
  sourceType: string | null;
  sourceId: string | null;
  sourceNumber: string | null;
  totalDebit: string;
  totalCredit: string;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
  lines: JournalEntryLine[];
}

export interface GetJournalEntriesParams {
  startDate?: string;
  endDate?: string;
  entryType?: string;
  status?: string;
  sourceType?: string;
  accountId?: string;
  search?: string;
}

export interface CreateJournalLine {
  accountId: string;
  debitAmount: number;
  creditAmount: number;
  narration?: string;
}

export interface CreateJournalEntryPayload {
  entryDate: string;
  narration: string;
  lines: CreateJournalLine[];
}

export async function createJournalEntry(
  payload: CreateJournalEntryPayload
): Promise<JournalEntry> {
  try {
    const url = `${API_BASE_URL}/accounting/journal-entries`;

    const response = await authenticatedFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `Failed to create journal entry: ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating journal entry:', error);
    throw error;
  }
}

export async function getJournalEntries(
  params?: GetJournalEntriesParams
): Promise<JournalEntry[]> {
  try {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);
    if (params?.entryType) queryParams.append('entryType', params.entryType);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.sourceType) queryParams.append('sourceType', params.sourceType);
    if (params?.accountId) queryParams.append('accountId', params.accountId);
    if (params?.search) queryParams.append('search', params.search);

    const query = queryParams.toString();
    const url = `${API_BASE_URL}/accounting/journal-entries${query ? `?${query}` : ''}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `Failed to fetch journal entries: ${response.statusText}`
      );
    }

    const data: JournalEntry[] = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching journal entries:', error);
    throw error;
  }
}

export async function postJournalEntry(id: string): Promise<JournalEntry> {
  try {
    const url = `${API_BASE_URL}/accounting/journal-entries/${id}/post`;
    
    const response = await authenticatedFetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `Failed to post journal entry: ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error('Error posting journal entry:', error);
    throw error;
  }
}

export async function voidJournalEntry(id: string): Promise<JournalEntry> {
  try {
    const url = `${API_BASE_URL}/accounting/journal-entries/${id}/void`;

    const response = await authenticatedFetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `Failed to void journal entry: ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error('Error voiding journal entry:', error);
    throw error;
  }
}


export async function getJournalEntryById(id: string): Promise<JournalEntry> {
  try {
    const url = `${API_BASE_URL}/accounting/journal-entries/${id}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to fetch journal entry: ${response.statusText}`);
    }

    const data: JournalEntry = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching journal entry:', error);
    throw error;
  }
}

export interface UpdateJournalEntryPayload {
  entryDate: string;
  narration: string;
  lines: (CreateJournalLine & { id?: string })[];
}

export async function updateJournalEntry(
  id: string,
  payload: UpdateJournalEntryPayload
): Promise<JournalEntry> {
  // Validation as requested by USER
  if (!payload.entryDate || isNaN(Date.parse(payload.entryDate))) {
    throw new Error('entryDate must be a valid ISO 8601 date string');
  }
  if (typeof payload.narration !== 'string' || !payload.narration.trim()) {
    throw new Error('narration should not be empty and must be a string');
  }
  if (!Array.isArray(payload.lines)) {
    throw new Error('lines must be an array on updating');
  }
  if (payload.lines.length < 2) {
    throw new Error('A journal entry must have at least 2 lines');
  }

  try {
    const url = `${API_BASE_URL}/accounting/journal-entries/${id}`;
    
    const body = {
      entryDate: new Date(payload.entryDate).toISOString(),
      narration: payload.narration,
      lines: payload.lines.map(l => ({
        accountId: l.accountId,
        debitAmount: l.debitAmount,
        creditAmount: l.creditAmount,
        ...(l.narration && { narration: l.narration }),
      })),
    };

    const response = await authenticatedFetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `Failed to update journal entry: ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error('Error updating journal entry:', error);
    throw error;
  }
}

export async function deleteJournalEntry(id: string): Promise<void> {
  try {
    const url = `${API_BASE_URL}/accounting/journal-entries/${id}`;
    const response = await authenticatedFetch(url, {
      method: 'DELETE',
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `Failed to delete journal entry: ${response.statusText}`
      );
    }
  } catch (error) {
    console.error('Error deleting journal entry:', error);
    throw error;
  }
}
export interface JournalActivityLog {
  journalEntryId: string;
  storeId: string;
  action: string;
  description: string;
  performedBy: string;
  performedByName: string;
  createdAt?: string;
}

export async function getJournalActivityLogs(id: string): Promise<JournalActivityLog[]> {
  try {
    const url = `${API_BASE_URL}/accounting/journal-entries/${id}/activity-logs`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error('Unauthorized. Please login again.');
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Failed to fetch activity logs: ${response.statusText}`);
    }

    const data: JournalActivityLog[] = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching journal activity logs:', error);
    throw error;
  }
}
