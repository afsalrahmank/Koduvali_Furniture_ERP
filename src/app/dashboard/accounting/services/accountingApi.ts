import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface LedgerAccount {
    id: string;
    storeId: string;
    code?: string;
    name?: string;
    accountName?: string;
    accountCode?: string;
    type?: string;
    subType?: string;
    isSystem?: boolean;
    isActive?: boolean;
    openingBalance?: number;
    openingBalanceType?: string;
    parentId?: string | null;
    description?: string;
    createdBy?: string;
    updatedBy?: string;
}

export interface ApiResponse<T> {
    data: T;
    message: string;
    success: boolean;
}

export const accountingApi = {
    async getAccounts(params?: { search?: string; type?: string; includeInactive?: boolean }): Promise<LedgerAccount[]> {
        const queryParams = new URLSearchParams();
        if (params?.search) queryParams.append('search', params.search);
        if (params?.type) queryParams.append('type', params.type);
        if (params?.includeInactive !== undefined) queryParams.append('includeInactive', String(params.includeInactive));

        const response = await authenticatedFetch(`${API_BASE_URL}/accounting/accounts?${queryParams.toString()}`, {
            method: 'GET',
            headers: {
                'accept': 'application/json',
            },
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Failed to fetch accounts: ${response.statusText}`);
        }

        const data = await response.json();
        // Handle both possible response formats: wrapped in data or direct array
        return Array.isArray(data) ? data : data.data || [];
    }
};
