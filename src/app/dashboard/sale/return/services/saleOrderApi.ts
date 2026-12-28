import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://aibillo-backend-1.onrender.com"
).replace(/\/+$/, "");

/**
 * Sales Order Item from API
 */
export interface SalesOrderItem {
  id: string;
  salesOrderId: string;
  salesOrder?: string;
  productId: string;
  product?: Record<string, unknown>;
  itemName: string;
  barcode: string;
  hsnCode?: string;
  unit?: string;
  quantity: number;
  rate: number;
  saleRate: number;
  mrp?: number;
  billCost?: number;
  discountAmount?: number;
  discountPercent?: number;
  adjustment?: number;
  rateAfterDiscountAdjustment?: number;
  taxPercent?: number;
  taxAmount?: number;
  totalAmount: number;
  profitAmount?: number;
  estimatePercent?: number;
  estimateAmount?: number;
  manufactureDate?: string;
  expiryDate?: string;
  sequenceNumber?: number;
  isActive?: boolean;
  storeId?: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Sales Order API Response
 */
export interface SalesOrderApiResponse {
  id: string;
  orderNumber: string;
  status: string;
  types: string[];
  customerId: string;
  customer?: Record<string, unknown>;
  customerCode?: string;
  customerName: string;
  customerPhone: string;
  reference?: string;
  orderDate: string;
  orderTime: string;
  salesmanId?: string;
  salesman?: Record<string, unknown>;
  salesmanCode?: string;
  salesmanName?: string;
  isTaxInclusive: boolean;
  showBeforeTax?: boolean;
  showAfterTax?: boolean;
  beforeTaxSubTotal: number;
  beforeTaxDiscount1Percent?: number;
  beforeTaxDiscount1Amount?: number;
  beforeTaxDiscount2Percent?: number;
  beforeTaxDiscount2Amount?: number;
  beforeTaxAdjustment?: number;
  beforeTaxAddition?: number;
  gstPercent?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  estimatePercent?: number;
  estimateAmount?: number;
  afterTaxDiscount1Percent?: number;
  afterTaxDiscount1Amount?: number;
  afterTaxDiscount2Percent?: number;
  afterTaxDiscount2Amount?: number;
  afterTaxAdjustment?: number;
  afterTaxAddition?: number;
  freightAmount?: number;
  totalAmount: number;
  orderNote?: string;
  convertedToInvoiceId?: string;
  convertedToInvoiceNumber?: string;
  isActive?: boolean;
  storeId?: string;
  createdBy?: string;
  updatedBy?: string;
  items: SalesOrderItem[];
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Fetches a sales order by ID
 * @param id - The ID of the sales order to fetch
 * @returns Promise with the sales order response
 */
export async function fetchSalesOrderById(
  id: string
): Promise<SalesOrderApiResponse> {
  const url = `${API_BASE_URL}/sales-orders/${id}`;

  const response = await authenticatedFetch(url, {
    method: "GET",
    headers: {
      accept: "application/json",
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please sign in again.");
    }
    if (response.status === 404) {
      throw new Error("Sales order not found.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch sales order: ${response.statusText}`
    );
  }

  const data: SalesOrderApiResponse = await response.json();
  return data;
}

/**
 * Searches for sales orders by query (order number, invoice number, or customer details)
 * This function attempts to fetch by ID first, then falls back to searching
 * @param query - Search query (can be order number, invoice number, or ID)
 * @returns Promise with the sales order response if found
 */
export async function searchSalesOrder(
  query: string
): Promise<SalesOrderApiResponse | null> {
  const trimmedQuery = query.trim();

  if (!trimmedQuery) {
    throw new Error("Please enter a search query");
  }

  // Check if query looks like a UUID (36 characters with hyphens)
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (uuidPattern.test(trimmedQuery)) {
    // Try to fetch by ID
    try {
      return await fetchSalesOrderById(trimmedQuery);
    } catch {
      // If not found by ID, continue to search
      console.log("Not found by ID, trying search...");
    }
  }

  // Try to search by order number or invoice number
  // Note: This assumes there's a search endpoint. If not, we'll need to handle differently
  try {
    const searchUrl = `${API_BASE_URL}/sales-orders?search=${encodeURIComponent(
      trimmedQuery
    )}`;
    const response = await authenticatedFetch(searchUrl, {
      method: "GET",
      headers: {
        accept: "application/json",
      },
    });

    if (response.ok) {
      const data = await response.json();
      // Handle array response
      if (Array.isArray(data) && data.length > 0) {
        // Find exact match by order number or invoice number
        const exactMatch = data.find(
          (order: SalesOrderApiResponse) =>
            order.orderNumber?.toLowerCase() === trimmedQuery.toLowerCase() ||
            order.convertedToInvoiceNumber?.toLowerCase() ===
              trimmedQuery.toLowerCase()
        );
        if (exactMatch) {
          return exactMatch;
        }
        // Return first result if no exact match
        return data[0];
      }
      // Handle paginated response
      if (data.data && Array.isArray(data.data) && data.data.length > 0) {
        const exactMatch = data.data.find(
          (order: SalesOrderApiResponse) =>
            order.orderNumber?.toLowerCase() === trimmedQuery.toLowerCase() ||
            order.convertedToInvoiceNumber?.toLowerCase() ===
              trimmedQuery.toLowerCase()
        );
        if (exactMatch) {
          return exactMatch;
        }
        return data.data[0];
      }
    } else if (response.status === 404) {
      // Search endpoint might not exist, return null
      return null;
    }
  } catch (error) {
    // If search endpoint doesn't exist or fails, return null
    // This is expected if the search endpoint is not available
    console.log("Search endpoint not available or error:", error);
    return null;
  }

  return null;
}
