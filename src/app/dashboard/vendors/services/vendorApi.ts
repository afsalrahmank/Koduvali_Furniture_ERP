import { authenticatedFetch } from '@/lib/auth';

export interface VendorApiItem {
  id: string;
  vendorCode: string;
  vendorName: string;
  contactNumber: string;
  email?: string;
  vendorDetails?: {
    vendorName?: string;
    contactNumber?: string;
    email?: string;
    city?: string;
    state?: string;
  };
  gstin?: string;
  cardNumber?: string;
  tradeName?: string;
  address?: string;
  buildingNumber?: string;
  place?: string;
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  pinCode?: string;
  contactPerson1Name?: string;
  contactPerson1Phone?: string;
  contactPerson2Name?: string;
  contactPerson2Phone?: string;
  contactPerson3Name?: string;
  contactPerson3Phone?: string;
  departments?: string[];
  categories?: string[];
  types?: string[];
  openingBalanceAmount?: number | string;
  openingBalanceType?: 'credit' | 'debit';
  openingBalanceDate?: string;
  openingBalanceDateNote?: string; // Corrected to match some patterns if needed, though example said openingBalanceNote
  openingBalanceNote?: string;
  agentName?: string;
  agentPhone1?: string;
  agentPhone2?: string;
  area?: string;
  accountNumber?: string;
  bankName?: string;
  branch?: string;
  ifscCode?: string;
  upiId?: string;
  accountPhoneNumber?: string;
  noOfPurchases?: number;
  pendingAmount?: number;
  totalPurAmount?: number;
  isActive?: boolean;
  storeId?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  createdOn?: string; // From user example
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

// Pagination Interfaces
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface VendorsApiResponseWithPagination {
  data: VendorApiItem[];
  pagination?: PaginationMeta;
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface GetVendorsParams {
  search?: string;
  page?: number;
  limit?: number;
}

export async function fetchVendors(params?: GetVendorsParams | string): Promise<VendorsApiResponseWithPagination> {
  const queryParams = new URLSearchParams();

  // Handle both object params and legacy string param
  if (typeof params === 'string') {
    if (params.trim()) queryParams.set('search', params.trim());
  } else if (params) {
    if (params.search?.trim()) queryParams.set('search', params.search.trim());
    if (params.page) queryParams.set('page', String(params.page));
    if (params.limit) queryParams.set('limit', String(params.limit));
  }

  const url = `${API_BASE_URL}/inventory/vendors${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

  const response = await authenticatedFetch(url, {
    method: 'GET',
    headers: {
      accept: 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    const data = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(data?.message || 'Failed to fetch vendors');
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
        limit: data.limit || (typeof params === 'object' ? params.limit : 10) || 10,
        total: data.total || 0,
        totalPages: data.totalPages,
        hasNextPage: data.hasNextPage ?? data.page < data.totalPages,
        hasPreviousPage: data.hasPreviousPage ?? data.page > 1,
      },
    };
  }

  // If response has data but no pagination, create default pagination
  const vendors = data.data || data || [];
  return {
    data: Array.isArray(vendors) ? vendors : [],
    pagination: {
      page: (typeof params === 'object' ? params.page : 1) || 1,
      limit: (typeof params === 'object' ? params.limit : 50) || vendors.length || 50,
      total: vendors.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };
}

export async function createVendor(vendorData: Partial<VendorApiItem>): Promise<VendorApiItem> {
  const url = `${API_BASE_URL}/inventory/vendors`;

  const response = await authenticatedFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(vendorData),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    const data = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(data?.message || 'Failed to create vendor');
  }

  const data = await response.json();
  return data as VendorApiItem;
}

export async function getVendorById(id: string): Promise<VendorApiItem> {
  const url = `${API_BASE_URL}/inventory/vendors/${id}`;

  const response = await authenticatedFetch(url, {
    method: 'GET',
    headers: {
      accept: 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    const data = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(data?.message || 'Failed to fetch vendor details');
  }

  const data = await response.json();
  return data as VendorApiItem;
}

export async function updateVendor(id: string, vendorData: Partial<VendorApiItem>): Promise<VendorApiItem> {
  const url = `${API_BASE_URL}/inventory/vendors/${id}`;

  const response = await authenticatedFetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(vendorData),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    const data = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(data?.message || 'Failed to update vendor');
  }

  const data = await response.json();
  return data as VendorApiItem;
}

export async function deleteVendor(id: string): Promise<{ success: boolean; message: string }> {
  const url = `${API_BASE_URL}/inventory/vendors/${id}`;

  const response = await authenticatedFetch(url, {
    method: 'DELETE',
    headers: {
      accept: 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    const data = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(data?.message || 'Failed to delete vendor');
  }

  const data = await response.json();
  return data;
}
