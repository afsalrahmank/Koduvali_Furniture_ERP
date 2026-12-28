import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface InvoiceNumberSettingsRequest {
  prefix: string;
  suffix: string;
  totalLength: number;
  startNumber: number;
  padWith: string;
}

export interface InvoiceNumberSettingsResponse {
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
 * Fetches current invoice number settings
 * @returns Promise with invoice number settings
 */
export async function getInvoiceNumberSettings(): Promise<InvoiceNumberSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/sales/invoice-number-settings`;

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
      throw new Error(`Failed to fetch invoice number settings: ${response.statusText}`);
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
    const data: InvoiceNumberSettingsResponse = JSON.parse(text);

    return data;
  } catch (error) {
    console.error('Error fetching invoice number settings:', error);
    throw error;
  }
}

/**
 * Creates new invoice number settings
 * @param settings - The invoice number settings data to create
 * @returns Promise with created settings response
 */
export async function createInvoiceNumberSettings(
  settings: InvoiceNumberSettingsRequest
): Promise<InvoiceNumberSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/sales/invoice-number-settings`;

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
      throw new Error(`Failed to create invoice number settings: ${response.statusText}`);
    }

    const text = await response.text();
    const data: InvoiceNumberSettingsResponse = text ? JSON.parse(text) : {} as InvoiceNumberSettingsResponse;

    return data;
  } catch (error) {
    console.error('Error creating invoice number settings:', error);
    throw error;
  }
}

/**
 * Updates invoice number settings
 * @param settings - The invoice number settings data to save
 * @returns Promise with saved settings response
 */
export async function updateInvoiceNumberSettings(
  settings: InvoiceNumberSettingsRequest
): Promise<InvoiceNumberSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/sales/invoice-number-settings`;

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
      throw new Error(`Failed to update invoice number settings: ${response.statusText}`);
    }

    const text = await response.text();
    const data: InvoiceNumberSettingsResponse = text ? JSON.parse(text) : {} as InvoiceNumberSettingsResponse;

    return data;
  } catch (error) {
    console.error('Error updating invoice number settings:', error);
    throw error;
  }
}

