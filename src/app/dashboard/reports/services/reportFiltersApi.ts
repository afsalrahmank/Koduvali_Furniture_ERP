import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface FilterType {
  key: string;
  displayName: string;
}

export interface FilterTypesResponse {
  types: FilterType[];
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
