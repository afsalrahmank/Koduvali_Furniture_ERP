import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface QuotationNumberSettingsRequest {
  prefix: string;
  suffix: string;
  totalLength: number;
  startNumber: number;
  padWith: string;
}

export interface QuotationNumberSettingsResponse {
  id: string;
  storeId: string;
  prefix: string;
  suffix: string;
  totalLength: number;
  startNumber: string;
  currentNumber: string;
  padWith: string;
  isActive: boolean;
}

/**
 * Fetches current quotation number settings
 * @returns Promise with quotation number settings
 */
export async function getQuotationNumberSettings(): Promise<QuotationNumberSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/sales/quotation-number-settings`;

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
      if (response.status === 404) {
        // Return default settings if not found
        return {
          id: '',
          storeId: '',
          prefix: '',
          suffix: '',
          totalLength: 4,
          startNumber: '1',
          currentNumber: '1',
          padWith: '0',
          isActive: true,
        };
      }
      throw new Error(`Failed to fetch quotation number settings: ${response.statusText}`);
    }

    const text = await response.text();
    if (!text) {
      return {
        id: '',
        storeId: '',
        prefix: '',
        suffix: '',
        totalLength: 4,
        startNumber: '1',
        currentNumber: '1',
        padWith: '0',
        isActive: true,
      };
    }
    const data: QuotationNumberSettingsResponse = JSON.parse(text);
    return data;

  } catch (error) {
    console.error('Error fetching quotation number settings:', error);
    throw error;
  }
}

/**
 * Creates new quotation number settings
 * @param settings - The quotation number settings data to create
 * @returns Promise with created settings response
 */
export async function createQuotationNumberSettings(
  settings: QuotationNumberSettingsRequest
): Promise<QuotationNumberSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/sales/quotation-number-settings`;

    const response = await authenticatedFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(settings),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 400) {
        const error = await response.json();
        throw new Error(Array.isArray(error.message) ? error.message.join(', ') : error.message);
      }
      throw new Error(`Failed to create quotation number settings: ${response.statusText}`);
    }

    const text = await response.text();
    const data: QuotationNumberSettingsResponse = text ? JSON.parse(text) : {} as QuotationNumberSettingsResponse;
    return data;

  } catch (error) {
    console.error('Error creating quotation number settings:', error);
    throw error;
  }
}

/**
 * Updates quotation number settings
 * @param settings - The quotation number settings data to save
 * @returns Promise with saved settings response
 */
export async function updateQuotationNumberSettings(
  settings: QuotationNumberSettingsRequest
): Promise<QuotationNumberSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/sales/quotation-number-settings`;

    const response = await authenticatedFetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(settings),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 400) {
        const error = await response.json();
        throw new Error(Array.isArray(error.message) ? error.message.join(', ') : error.message);
      }
      throw new Error(`Failed to update quotation number settings: ${response.statusText}`);
    }

    const text = await response.text();
    const data: QuotationNumberSettingsResponse = text ? JSON.parse(text) : {} as QuotationNumberSettingsResponse;
    return data;

  } catch (error) {
    console.error('Error updating quotation number settings:', error);
    throw error;
  }
}

