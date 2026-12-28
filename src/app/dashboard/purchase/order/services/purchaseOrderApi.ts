import { authenticatedFetch } from '@/lib/auth';
import { PaymentBreakdown } from '../../new/types/purchaseTypes';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

// Types for fetching purchase orders
export interface FetchPurchaseOrdersParams {
  status?: string;
  vendorId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export interface PurchaseOrderApiItem {
  id: string;
  purchaseOrderNumber?: string;
  orderNumber?: string;
  orderDate: string;
  orderTime: string;
  status: string;
  paymentStatus: string;
  totalAmount: number | string;
  paidAmount: number | string;
  vendorId: string;
  vendorCode?: string;
  vendorName?: string;
  vendorContact?: string;
  reference?: string;
  purchaseDate?: string;
  purchaseTime?: string;
  types?: string[];
  isTaxInclusive?: boolean;
  showBeforeTax?: boolean;
  showAfterTax?: boolean;
  beforeTaxDiscount1Percent?: number | string;
  beforeTaxDiscount1Amount?: number | string;
  beforeTaxDiscount2Percent?: number | string;
  beforeTaxDiscount2Amount?: number | string;
  beforeTaxAdjustment?: number | string;
  beforeTaxAddition?: number | string;
  gstPercent?: number | string;
  estimatePercent?: number | string;
  afterTaxDiscount1Percent?: number | string;
  afterTaxDiscount1Amount?: number | string;
  afterTaxDiscount2Percent?: number | string;
  afterTaxDiscount2Amount?: number | string;
  freightAmount?: number | string;
  vendor?: {
    id: string;
    vendorCode: string;
    vendorName?: string;
    companyName?: string;
    contactNumber?: string;
    phone?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface PurchaseOrderWithItems extends PurchaseOrderApiItem {
  items: PurchaseOrderItem[];
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
  reference?: string;
  vendorNote?: string;
  purchaseNote?: string;
  purchaseDate?: string;
  purchaseTime?: string;
  isTaxInclusive?: boolean;
  showBeforeTax?: boolean;
  showAfterTax?: boolean;
  beforeTaxDiscount1Percent?: number;
  beforeTaxDiscount1Amount?: number;
  beforeTaxDiscount2Percent?: number;
  beforeTaxDiscount2Amount?: number;
  beforeTaxAdjustment?: number;
  beforeTaxAddition?: number;
  gstPercent?: number;
  estimatePercent?: number;
  afterTaxDiscount1Percent?: number;
  afterTaxDiscount1Amount?: number;
  afterTaxDiscount2Percent?: number;
  afterTaxDiscount2Amount?: number;
  afterTaxAdjustment?: number;
  afterTaxAddition?: number;
  freightAmount?: number;
  paymentMethods?: string[];
  paymentBreakdown?: PaymentBreakdown[];
  isFullyPaid?: boolean;
  storeId?: string;
  types?: string[];
  createdBy?: string;
  updatedBy?: string;
  vendorCode?: string;
  vendorName?: string;
}

export interface FetchPurchaseOrdersResponse {
  data: PurchaseOrderApiItem[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Fetches all purchase orders
 * @param params - Optional filter parameters
 * @returns Promise with purchase orders response
 */
export async function fetchPurchaseOrders(
  params?: FetchPurchaseOrdersParams
): Promise<FetchPurchaseOrdersResponse> {
  try {
    const queryParams = new URLSearchParams();

    if (params?.status) queryParams.append('status', params.status);
    if (params?.vendorId) queryParams.append('vendorId', params.vendorId);
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);
    if (params?.search) queryParams.append('search', params.search);

    const queryString = queryParams.toString();
    const url = `${API_BASE_URL}/purchase/orders${queryString ? `?${queryString}` : ''}`;

    console.log('Fetching purchase orders:', url);

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch purchase orders: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('GET fetchPurchaseOrders Response:', data);

    // Handle both array and object response formats
    if (Array.isArray(data)) {
      return { data };
    }

    return data;
  } catch (error) {
    console.error('Error fetching purchase orders:', error);
    throw error;
  }
}

export interface PurchaseOrderItem {
  productId?: string;
  barcode?: string;
  itemName: string;
  hsnCode?: string;
  unit?: string;
  quantity: number;
  freeQuantity?: number;
  rate: number;
  discountAmount?: number;
  discountPercent?: number;
  adjustment?: number;
  taxPercent?: number;
  estimatePercent?: number;
  purchaseCost: number;
  billedCost?: number;
  mrp?: number;
  salePrice?: number;
  manufactureDate?: string;
  expiryDate?: string;
  category?: string;
  sequenceNumber?: number;
  productCode?: string;
  purchaseAmount?: number;
  billedAmount?: number;
  saleAmount?: number;
}

export interface CreatePurchaseOrderRequest {
  vendorId: string;
  vendorCode: string;
  orderDate: string;
  orderTime: string;
  purchaseDate: string;
  types?: string[];
  isTaxInclusive: boolean;
  showBeforeTax?: boolean;
  showAfterTax?: boolean;
  beforeTaxDiscount1Percent?: number;
  beforeTaxDiscount1Amount?: number;
  beforeTaxDiscount2Percent?: number;
  beforeTaxDiscount2Amount?: number;
  beforeTaxAdjustment?: number;
  beforeTaxAddition?: number;
  gstPercent?: number;
  estimatePercent?: number;
  afterTaxDiscount1Percent?: number;
  afterTaxDiscount1Amount?: number;
  afterTaxDiscount2Percent?: number;
  afterTaxDiscount2Amount?: number;
  afterTaxAdjustment?: number;
  afterTaxAddition?: number;
  freightAmount?: number;
  paymentMethods?: string[];
  paymentBreakdown?: Array<{
    method: string;
    amount: number;
    transactionId?: string;
    receivedBy?: string;
  }>;
  isFullyPaid?: boolean;
  paidAmount?: number;
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
  reference?: string;
  vendorNote?: string;
  saveAsDraft?: boolean;
  items: PurchaseOrderItem[];
  storeId: string;
  createdBy: string;
  status?: string;
  paymentStatus?: string;
  updatedBy?: string;
}

export interface CreatePurchaseOrderResponse {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  [key: string]: unknown;
}

/**
 * Creates a new purchase order
 * @param orderData - The purchase order data to create
 * @returns Promise with created order response
 */
export async function createPurchaseOrder(
  orderData: CreatePurchaseOrderRequest
): Promise<CreatePurchaseOrderResponse> {
  try {
    const url = `${API_BASE_URL}/purchase/orders`;

    console.log('Creating purchase order request:', {
      url,
      itemsCount: orderData.items?.length,
      vendorId: orderData.vendorId,
    });

    const response = await authenticatedFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderData),
    });

    console.log('Purchase order response status:', response.status);

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 404) {
        throw new Error('Vendor not found.');
      }

      let errorMessage = `Failed to create purchase order: ${response.statusText}`;
      try {
        const error = await response.json();
        console.error('Purchase order error response:', error);
        if (error.message) {
          errorMessage = Array.isArray(error.message)
            ? error.message.join(', ')
            : error.message;
        } else if (error.error) {
          errorMessage = Array.isArray(error.error)
            ? error.error.join(', ')
            : error.error;
        }
      } catch {
        const text = await response.text().catch(() => '');
        if (text) {
          errorMessage = `Failed to create purchase order: ${text}`;
        }
      }

      throw new Error(errorMessage);
    }

    const data: CreatePurchaseOrderResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error creating purchase order:', error);
    throw error;
  }
}

/**
 * Fetches a single purchase order by ID
 * @param orderId - The ID of the purchase order to fetch
 * @returns Promise with the purchase order response
 */
export async function fetchPurchaseOrderById(
  orderId: string
): Promise<PurchaseOrderWithItems> {
  const url = `${API_BASE_URL}/purchase/orders/${orderId}`;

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
    if (response.status === 404) {
      throw new Error('Purchase order not found.');
    }
    const errorData = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(errorData.message || `Failed to fetch purchase order: ${response.statusText}`);
  }

  const data = await response.json();
  console.log('GET fetchPurchaseOrderById Response:', data);
  return data;
}

/**
 * Updates an existing purchase order
 * @param orderId - The ID of the purchase order to update
 * @param orderData - The updated purchase order data
 * @returns Promise with updated order response
 */
export async function updatePurchaseOrder(
  orderId: string,
  orderData: CreatePurchaseOrderRequest
): Promise<CreatePurchaseOrderResponse> {
  try {
    const url = `${API_BASE_URL}/purchase/orders/${orderId}`;

    console.log('Updating purchase order request:', {
      url,
      itemsCount: orderData.items?.length,
      vendorId: orderData.vendorId,
    });

    const response = await authenticatedFetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderData),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 404) {
        throw new Error('Purchase order not found.');
      }

      let errorMessage = `Failed to update purchase order: ${response.statusText}`;
      try {
        const error = await response.json();
        if (error.message) {
          errorMessage = Array.isArray(error.message) ? error.message.join(', ') : error.message;
        }
      } catch {
        // ignore
      }
      throw new Error(errorMessage);
    }

    const data: CreatePurchaseOrderResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error updating purchase order:', error);
    throw error;
  }
}

/**
 * Deletes a purchase order by ID
 * @param orderId - The ID of the purchase order to delete
 * @returns Promise that resolves when deletion is complete
 */
export async function deletePurchaseOrder(orderId: string): Promise<void> {
  try {
    const url = `${API_BASE_URL}/purchase/orders/${orderId}`;

    console.log('Deleting purchase order:', orderId);

    const response = await authenticatedFetch(url, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 404) {
        throw new Error('Purchase order not found.');
      }
      if (response.status === 400) {
        const error = await response.json().catch(() => ({})) as { message?: string };
        throw new Error(error.message || 'Cannot delete non-draft purchase order.');
      }

      let errorMessage = `Failed to delete purchase order: ${response.statusText}`;
      try {
        const error = await response.json();
        if (error.message) {
          errorMessage = Array.isArray(error.message) ? error.message.join(', ') : error.message;
        }
      } catch {
        // ignore
      }
      throw new Error(errorMessage);
    }

    console.log('Purchase order deleted successfully');
  } catch (error) {
    console.error('Error deleting purchase order:', error);
    throw error;
  }
}

/**
 * Converts a purchase order to a purchase invoice
 * @param orderId - The ID of the purchase order to convert
 * @returns Promise that resolves when successful
 */
export async function convertPurchaseOrderToInvoice(orderId: string): Promise<{ id: string; invoiceNumber: string }> {
  const url = `${API_BASE_URL}/purchase/orders/${orderId}/convert-to-invoice`;

  const response = await authenticatedFetch(url, {
    method: "POST",
    headers: {
      accept: "application/json",
    },
  });

  if (!response.ok) {
    if (response.status === 400) {
      const error = await response.json().catch(() => ({})) as { message?: string };
      throw new Error(error.message || "Order already converted or invalid state.");
    }
    if (response.status === 401) {
      throw new Error("Unauthorized. Please sign in again.");
    }
    if (response.status === 404) {
      throw new Error("Purchase order not found.");
    }

    const errorData = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(
      errorData.message || `Failed to convert purchase order: ${response.statusText}`
    );
  }

  return response.json();
}
