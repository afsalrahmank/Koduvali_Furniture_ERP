import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface OrderNumberSettingsRequest {
  prefix: string;
  suffix: string;
  totalLength: number;
  startNumber: number;
  padWith: string;
}

export interface OrderNumberSettingsResponse {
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
 * Fetches current order number settings
 * @returns Promise with order number settings
 */
export async function getOrderNumberSettings(): Promise<OrderNumberSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/sales/order-number-settings`;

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
      throw new Error(`Failed to fetch order number settings: ${response.statusText}`);
    }

    const data: OrderNumberSettingsResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching order number settings:', error);
    throw error;
  }
}

/**
 * Creates new order number settings
 * @param settings - The order number settings data to create
 * @returns Promise with created settings response
 */
export async function createOrderNumberSettings(
  settings: OrderNumberSettingsRequest
): Promise<OrderNumberSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/sales/order-number-settings`;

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
      throw new Error(`Failed to create order number settings: ${response.statusText}`);
    }

    const data: OrderNumberSettingsResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error creating order number settings:', error);
    throw error;
  }
}

/**
 * Updates order number settings
 * @param settings - The order number settings data to save
 * @returns Promise with saved settings response
 */
export async function updateOrderNumberSettings(
  settings: OrderNumberSettingsRequest
): Promise<OrderNumberSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/sales/order-number-settings`;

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
      throw new Error(`Failed to update order number settings: ${response.statusText}`);
    }

    const data: OrderNumberSettingsResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error updating order number settings:', error);
    throw error;
  }
}

