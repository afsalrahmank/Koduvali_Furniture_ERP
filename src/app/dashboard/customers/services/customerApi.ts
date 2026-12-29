import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

export interface Customer {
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
  numberOfPurchases?: number;
  totalPurchaseAmount?: number;
  lastPurchaseAmount?: number;
  lastPurchaseDate?: string | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface CustomersApiResponseWithPagination {
  data: Customer[];
  pagination?: PaginationMeta;
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface GetCustomersParams {
  search?: string;
  isActive?: boolean;
  category?: string;
  type?: string;
  page?: number;
  limit?: number;
}

/**
 * Fetches customers with optional filters and pagination
 * @param params - Optional query parameters for filtering and pagination
 * @returns Promise with customers data and pagination metadata
 */
export async function getCustomers(
  params?: GetCustomersParams
): Promise<CustomersApiResponseWithPagination> {
  try {
    // Build query parameters
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.isActive !== undefined) queryParams.append('isActive', String(params.isActive));
    if (params?.category) queryParams.append('category', params.category);
    if (params?.type) queryParams.append('type', params.type);
    if (params?.page) queryParams.append('page', String(params.page));
    if (params?.limit) queryParams.append('limit', String(params.limit));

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

    const data = await response.json();

    // Handle both paginated and non-paginated responses
    if (Array.isArray(data)) {
      // Non-paginated response - wrap it
      return {
        data,
        pagination: {
          page: 1,
          limit: data.length,
          total: data.length,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    }

    // Paginated response - check if pagination is nested or at root level
    if (data.pagination) {
      // Pagination is nested in pagination object
      return {
        data: data.data || [],
        pagination: {
          ...data.pagination,
          hasNextPage:
            data.pagination.hasNextPage ??
            data.pagination.page < data.pagination.totalPages,
          hasPreviousPage:
            data.pagination.hasPreviousPage ?? data.pagination.page > 1,
        },
      };
    }

    // Pagination data is at root level
    if (data.page !== undefined && data.totalPages !== undefined) {
      return {
        data: data.data || [],
        pagination: {
          page: data.page,
          limit: data.limit || params?.limit || 10,
          total: data.total || 0,
          totalPages: data.totalPages,
          hasNextPage: data.hasNextPage ?? data.page < data.totalPages,
          hasPreviousPage: data.hasPreviousPage ?? data.page > 1,
        },
      };
    }

    // If response has data but no pagination, create default pagination
    const customers = data.data || data || [];
    return {
      data: Array.isArray(customers) ? customers : [],
      pagination: {
        page: params?.page || 1,
        limit: params?.limit || customers.length || 50,
        total: customers.length,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };
  } catch (error) {
    console.error('Error fetching customers:', error);
    throw error;
  }
}

/**
 * Deletes a customer by ID
 */
export async function deleteCustomer(id: string): Promise<void> {
  try {
    const url = `${API_BASE_URL}/customers/${id}`;

    const response = await authenticatedFetch(url, {
      method: "DELETE",
      headers: {
        accept: "application/json",
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData?.message ||
        `Failed to delete customer: ${response.statusText}`
      );
    }
  } catch (error) {
    console.error(`Error deleting customer ${id}:`, error);
    throw error;
  }
}

/**
 * Creates a new customer
 */
export async function createCustomer(customerData: Partial<Customer>): Promise<Customer> {
  try {
    const url = `${API_BASE_URL}/customers`;

    const response = await authenticatedFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'accept': 'application/json',
      },
      body: JSON.stringify(customerData),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 409) {
        throw new Error('Customer code or phone already exists.');
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || `Failed to create customer: ${response.statusText}`);
    }

    const data: Customer = await response.json();
    return data;
  } catch (error) {
    console.error('Error creating customer:', error);
    throw error;
  }
}

