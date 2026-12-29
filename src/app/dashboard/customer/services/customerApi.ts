import { CreateCustomerRequest } from '../create/types';
import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

/**
 * Customer response type from API
 */
export interface CustomerResponse {
  id: string;
  customerCode: string;
  customerName: string;
  phoneNumber: string;
  phoneNumber2?: string;
  email?: string;
  gstin?: string;
  tradeName?: string;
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
  categories?: string[];
  types?: string[];
  openingBalanceAmount?: number;
  openingBalanceType?: 'debit' | 'credit';
  openingBalanceDate?: string;
  openingBalanceNote?: string;
  accountNumber?: string;
  bankName?: string;
  branch?: string;
  ifscCode?: string;
  upiId?: string;
  accountPhoneNumber?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Fetches a customer by ID using GET /customer/{id}
 */
export async function getCustomerById(id: string): Promise<CustomerResponse> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/customers/${id}`, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 404) {
        throw new Error('Customer not found.');
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || `Failed to fetch customer: ${response.statusText}`);
    }

    const data: CustomerResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching customer:', error);
    throw error;
  }
}

/**
 * Updates a customer using PUT /customer/{id}
 */
export async function updateCustomer(id: string, data: CreateCustomerRequest): Promise<CustomerResponse> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/customers/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'accept': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 404) {
        throw new Error('Customer not found.');
      }
      if (response.status === 409) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Customer code or phone number already exists');
      }
      if (response.status === 400) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Invalid customer data provided');
      }

      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || `Failed to update customer: ${response.statusText}`);
    }

    const result: CustomerResponse = await response.json();
    return result;
  } catch (error) {
    console.error('Error updating customer:', error);
    throw error;
  }
}

