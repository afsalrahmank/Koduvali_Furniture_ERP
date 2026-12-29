import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

export interface CustomerApiItem {
  id: string;
  customerCode: string;
  customerName: string;
  phoneNumber: string;
  phoneNumber2?: string;
  gstin?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pinCode?: string;
  shippingAddress?: string | null;
  shippingCity?: string | null;
  shippingState?: string | null;
  shippingCountry?: string | null;
  shippingPinCode?: string | null;
  categories?: string[] | null;
  types?: string[] | null;
  openingBalanceAmount?: string;
  openingBalanceType?: 'debit' | 'credit';
  openingBalanceDate?: string;
  accountNumber?: string;
  bankName?: string;
  branch?: string;
  ifscCode?: string;
  upiId?: string;
  accountPhoneNumber?: string;
  isActive: boolean;
  storeId: string;
  createdBy: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FetchCustomersParams {
  search?: string;
  isActive?: boolean;
  category?: string;
  type?: string;
}

/**
 * Fetches customers from the API with optional filters
 */
export async function fetchCustomers(searchQuery?: string, params?: FetchCustomersParams): Promise<CustomerApiItem[]> {
  try {
    // Build query parameters
    const queryParams = new URLSearchParams();
    if (searchQuery) queryParams.append('search', searchQuery);
    if (params?.isActive !== undefined) queryParams.append('isActive', String(params.isActive));
    if (params?.category) queryParams.append('category', params.category);
    if (params?.type) queryParams.append('type', params.type);

    const url = `${API_BASE_URL}/customers${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || `Failed to fetch customers: ${response.statusText}`);
    }

    const data: CustomerApiItem[] = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching customers:', error);
    throw error;
  }
}

