import { DEMO_MODE } from '@/lib/demo/config';
import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface BalanceSheetEntry {
    id?: string;
    _id?: string;
    entryId?: string;
    manualEntryId?: string;
    ledgerName: string;
    amount: number;
    side?: 'asset' | 'liability';
    category?: string;
    entryDate?: string;
    description?: string;
    isAutoCalculated?: boolean;
}





export interface BalanceSheetSection {
    displayName: string;
    entries: BalanceSheetEntry[];
    total: number;
}

export interface BalanceSheetResponse {
    currency: string;
    asOf: string;
    liabilities: {
        capital: BalanceSheetSection;
        currentLiability: BalanceSheetSection;
        loans: BalanceSheetSection;
        total: number;
    };
    assets: {
        currentAssets: BalanceSheetSection;
        fixedAssets: BalanceSheetSection;
        investments: BalanceSheetSection;
        loansAdvance: BalanceSheetSection;
        total: number;
    };
    balanceCheck: {
        liabilitiesTotal: number;
        assetsTotal: number;
        difference: number;
        isBalanced: boolean;
    };
}

export interface BalanceSheetParams {
    dateFilter?: string;
    startDate?: string;
    endDate?: string;
    type?: string;
    counterCode?: string;
    search?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

export interface CreateBalanceSheetEntryParams {
    ledgerName: string;
    side: 'asset' | 'liability';
    category: string;
    amount: number;
    entryDate: string;
    description?: string;
}


/**
 * Fetches balance sheet data from the API
 * @param params - Query parameters for filtering and pagination
 * @returns Promise with balance sheet data
 */
export async function getBalanceSheet(params: BalanceSheetParams): Promise<BalanceSheetResponse> {
    try {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                queryParams.append(key, value.toString());
            }
        });

        const url = `${API_BASE_URL}/reports/balance-sheet?${queryParams.toString()}`;
        console.log('Fetching Balance Sheet from:', url);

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
            throw new Error(errorData.message || `Failed to fetch balance sheet: ${response.statusText}`);
        }

        const data: BalanceSheetResponse = await response.json();

        // AS REQUESTED: Print response structure to console for mapping
        console.log('========================================');
        console.log('BALANCE SHEET API RESPONSE DATA:');
        console.log(JSON.stringify(data, null, 2));
        console.log('========================================');

        return data;
    } catch (error) {
        console.error('Error fetching balance sheet:', error);
        throw error;
    }
}

/**
 * Fetches manual balance sheet entries from the API
 * @param params - Filter parameters (side, category, asOfDate)
 * @returns Promise with the list of entries
 */
export async function getBalanceSheetEntries(params: {
    side?: string;
    category?: string;
    isActive?: boolean;
    asOfDate?: string;
}): Promise<BalanceSheetEntry[]> {
    if (!DEMO_MODE) return []; // the live API has no manual entries yet
    try {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                queryParams.append(key, value.toString());
            }
        });

        const url = `${API_BASE_URL}/balance-sheet/entries?${queryParams.toString()}`;
        console.log('Fetching manual entries from:', url);

        const response = await authenticatedFetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            if (response.status === 404) {
                // Backend does not maintain manual balance sheet entries; return empty array
                return [];
            }
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Failed to fetch manual entries: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.warn('Manual balance sheet entries not available, defaulting to empty list:', error);
        return [];
    }
}


/**
 * Creates a new balance sheet entry
 * @param params - The entry details
 * @returns Promise with the created entry
 */
export async function createBalanceSheetEntry(params: CreateBalanceSheetEntryParams): Promise<BalanceSheetEntry> {

    try {
        const url = `${API_BASE_URL}/balance-sheet/entries`;
        console.log('Creating Balance Sheet Entry at:', url);

        const response = await authenticatedFetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(params),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Failed to create entry: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating balance sheet entry:', error);
        throw error;
    }
}

/**
 * Updates an existing balance sheet entry
 * @param id - The entry ID
 * @param params - The updated entry details
 * @returns Promise with the updated entry
 */
export async function updateBalanceSheetEntry(id: string, params: CreateBalanceSheetEntryParams & { isActive?: boolean }): Promise<BalanceSheetEntry> {

    try {
        const url = `${API_BASE_URL}/balance-sheet/entries/${id}`;
        console.log('Updating Balance Sheet Entry at:', url, 'with body:', params);

        const response = await authenticatedFetch(url, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ ...params, isActive: params.isActive ?? true }),
        });


        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Failed to update entry: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating balance sheet entry:', error);
        throw error;
    }
}

/**
 * Deletes a balance sheet entry
 * @param id - The entry ID
 * @returns Promise with the deletion status
 */
export async function deleteBalanceSheetEntry(id: string): Promise<{ success: boolean; message?: string }> {

    try {
        const url = `${API_BASE_URL}/balance-sheet/entries/${id}`;
        console.log('Deleting Balance Sheet Entry at:', url);

        const response = await authenticatedFetch(url, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Failed to delete entry: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error deleting balance sheet entry:', error);
        throw error;
    }
}



