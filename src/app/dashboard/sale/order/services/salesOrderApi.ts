import { authenticatedFetch } from '@/lib/auth';
import type { SalesOrderApiResponse } from '../../return/services/saleOrderApi';
import { fetchSalesOrderById as fetchSalesOrderByIdFromReturn } from '../../return/services/saleOrderApi';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface SalesOrderApiResponseWithPagination {
  data: SalesOrderApiResponse[];
  pagination?: PaginationMeta;
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface FetchSalesOrdersParams {
  status?: string;
  customerID?: string; // Note: API uses customerID (capital ID), not customerId
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

/**
 * Fetches sales orders with optional filters and pagination
 * @param params - Optional query parameters for filtering and pagination
 * @returns Promise with sales orders data and pagination metadata
 */
export async function fetchSalesOrders(
  params?: FetchSalesOrdersParams
): Promise<SalesOrderApiResponseWithPagination> {
  const queryParams = new URLSearchParams();
  if (params?.status) queryParams.append('status', params.status);
  if (params?.customerID) queryParams.append('customerID', params.customerID);
  if (params?.startDate) queryParams.append('startDate', params.startDate);
  if (params?.endDate) queryParams.append('endDate', params.endDate);
  if (params?.search) queryParams.append('search', params.search);
  if (params?.page) queryParams.append('page', String(params.page));
  if (params?.limit) queryParams.append('limit', String(params.limit));

  const url = `${API_BASE_URL}/sales-orders${queryParams.toString() ? '?' + queryParams.toString() : ''}`;

  const response = await authenticatedFetch(url, {
    method: 'GET',
    headers: {
      'accept': 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch sales orders: ${response.statusText}`);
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
        hasNextPage: data.pagination.hasNextPage ?? (data.pagination.page < data.pagination.totalPages),
        hasPreviousPage: data.pagination.hasPreviousPage ?? (data.pagination.page > 1),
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
        hasNextPage: data.hasNextPage ?? (data.page < data.totalPages),
        hasPreviousPage: data.hasPreviousPage ?? (data.page > 1),
      },
    };
  }

  // If response has data but no pagination, create default pagination
  const orders = data.data || data || [];
  return {
    data: Array.isArray(orders) ? orders : [],
    pagination: {
      page: params?.page || 1,
      limit: params?.limit || orders.length || 50,
      total: orders.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };
}

export interface SaleOrderRequest {
  types: string[];
  customerId: string;
  customerCode: string;
  customerName?: string;
  customerPhone?: string;
  reference?: string;
  orderDate: string;
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
  isTaxInclusive: boolean;
  showBeforeTax: boolean;
  showAfterTax: boolean;
  beforeTaxDiscount1Percent: number;
  beforeTaxDiscount2Percent: number;
  beforeTaxAdjustment: number;
  beforeTaxAddition: number;
  gstPercent: number;
  estimatePercent: number;
  afterTaxDiscount1Percent: number;
  afterTaxDiscount2Amount: number;
  afterTaxDiscount2Percent: number;
  afterTaxAdjustment: number;
  afterTaxAddition: number;
  freightAmount: number;
  orderNote?: string;
  saveAsDraft?: boolean;
  items: {
    productId: string;
    itemName: string;
    barcode?: string;
    hsnCode?: string;
    unit: string;
    quantity: number;
    rate: number;
    saleRate?: number;
    mrp?: number;
    billCost?: number;
    discountAmount?: number;
    discountPercent?: number;
    adjustment?: number;
    taxPercent?: number;
    estimatePercent?: number;
    manufactureDate?: string;
    expiryDate?: string;
  }[];
}

export interface SaleOrderResponse {
  id: string;
  orderNumber: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  customerPhone?: string;
  orderDate: string;
  totalAmount: number;
  status: string;
  items: SaleOrderRequest['items'];
  createdAt: string;
  updatedAt: string;
}

/**
 * Fetches a single sales order by ID
 * @param orderId - The ID of the sales order to fetch
 * @returns Promise with the sales order response
 */
export async function fetchSalesOrderById(
  orderId: string
): Promise<SalesOrderApiResponse> {
  return fetchSalesOrderByIdFromReturn(orderId);
}

/**
 * Create a new sales order
 */
export async function createSaleOrder(
  orderData: SaleOrderRequest
): Promise<SaleOrderResponse> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/sales-orders`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message ||
          `Failed to create sales order: ${response.status}`
      );
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error creating sales order:', error);
    throw error;
  }
}

/**
 * Updates an existing sales order
 * @param orderId - The ID of the sales order to update
 * @param orderData - The order data to update
 * @returns Promise with the updated sales order response
 */
export async function updateSalesOrder(
  orderId: string,
  orderData: SaleOrderRequest
): Promise<SaleOrderResponse> {
  const url = `${API_BASE_URL}/sales-orders/${orderId}`;

  const response = await authenticatedFetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(orderData),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    if (response.status === 404) {
      throw new Error('Sales order not found.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to update sales order: ${response.statusText}`
    );
  }

  const data: SaleOrderResponse = await response.json();
  return data;
}

/**
 * Converts a sales order to an invoice
 * @param orderId - The ID of the sales order to convert
 * @returns Promise with the created invoice response (includes invoice ID)
 */
export async function convertOrderToInvoice(
  orderId: string
): Promise<{ id: string; invoiceNumber?: string }> {
  const url = `${API_BASE_URL}/sales-orders/${orderId}/convert-to-invoice`;

  const response = await authenticatedFetch(url, {
    method: 'POST',
    headers: {
      accept: 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    if (response.status === 404) {
      throw new Error('Sales order not found.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to convert order to invoice: ${response.statusText}`
    );
  }

  const data = await response.json();
  return data;
}

