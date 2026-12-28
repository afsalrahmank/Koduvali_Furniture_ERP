import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "https://aibillo-backend-1.onrender.com";

export interface SalesReturnItem {
  id: string;
  salesReturnId: string;
  productId: string;
  itemName: string;
  barcode: string;
  hsnCode: string | null;
  unit: string;
  quantity: string;
  rate: string;
  mrp: string;
  billCost: string;
  discountAmount: string;
  discountPercent: string;
  adjustment: string;
  rateAfterDiscountAdjustment: string;
  taxPercent: string;
  taxAmount: string;
  totalAmount: string;
  sRate?: string;
  manufactureDate: string | null;
  expiryDate: string | null;
  sequenceNumber: number;
  isActive: boolean;
  storeId: string;
  createdBy: string;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SalesReturnApiResponse {
  id: string;
  returnNumber: string;
  status: string;
  types: string[];
  salesInvoiceId: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  customerPhone: string;
  returnDate: string;
  salesmanId: string;
  salesmanCode: string;
  invoiceNumber: string;
  salesInvoiceNumber?: string;
  salesmanName: string;
  isTaxInclusive: boolean;
  showBeforeTax: boolean;
  showAfterTax: boolean;
  beforeTaxSubTotal: string;
  beforeTaxDiscount1Percent: string;
  beforeTaxDiscount1Amount: string;
  beforeTaxDiscount2Percent: string;
  beforeTaxDiscount2Amount: string;
  beforeTaxAdjustment: string;
  beforeTaxAddition: string;
  gstPercent: string;
  cgstAmount: string;
  sgstAmount: string;
  igstAmount: string;
  estimatePercent: string;
  estimateAmount: string;
  afterTaxDiscount1Percent: string;
  afterTaxDiscount1Amount: string;
  afterTaxDiscount2Percent: string;
  afterTaxDiscount2Amount: string;
  afterTaxAdjustment: string;
  afterTaxAddition: string;
  freightAmount: string;
  totalAmount: string;
  paymentMethods: string[];
  paymentBreakdown: Array<{
    method: string;
    amount: number;
    transactionId?: string;
    checkNumber?: string;
    checkDate?: string;
  }>;
  isFullyPaid: boolean;
  paidAmount: string;
  returnNote: string | null;
  appliedAmount: string;
  isFullyApplied: boolean;
  appliedToInvoiceId: string | null;
  isActive: boolean;
  storeId: string;
  createdBy: string;
  updatedBy: string | null;
  items: SalesReturnItem[];
  gstType?: string; // e.g. "IGST"
  customerGstin?: string;
  customer?: {
    gstin?: string;
    [key: string]: unknown;
  };
  createdAt: string;
  updatedAt: string;
}

export interface FetchSalesReturnsParams {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

/**
 * Fetches all sales returns from the API
 * @returns Promise with array of sales return objects
 */
export async function fetchSalesReturns(
  params: FetchSalesReturnsParams = {}
): Promise<SalesReturnApiResponse[]> {
  try {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        queryParams.append(key, value.toString());
      }
    });

    const queryString = queryParams.toString();
    const url = `${API_BASE_URL}/sales-returns${queryString ? `?${queryString}` : ""}`;

    const response = await authenticatedFetch(url, {
      method: "GET",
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
        `Failed to fetch sales returns: ${response.statusText}`
      );
    }

    const responseData = await response.json();

    // Handle paginated response structure: { data: [...], page, limit, total, ... }
    if (responseData.data && Array.isArray(responseData.data)) {
      return responseData.data;
    }

    // Fallback: if response is directly an array
    if (Array.isArray(responseData)) {
      return responseData;
    }

    // If neither, return empty array
    return [];
  } catch (error) {
    console.error("Error fetching sales returns:", error);
    throw error;
  }
}

/**
 * Fetches a single sales return by ID
 * @param id - The sales return ID (UUID) or return number
 * @returns Promise with the sales return object
 */
export async function fetchSalesReturnById(id: string): Promise<SalesReturnApiResponse> {
  try {
    const url = `${API_BASE_URL}/sales-returns/${id}`;

    const response = await authenticatedFetch(url, {
      method: "GET",
      headers: {
        accept: "application/json",
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      if (response.status === 404) {
        throw new Error("Sales return not found.");
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData?.message ||
        `Failed to fetch sales return: ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching sales return by ID:", error);
    throw error;
  }
}

/**
 * Updates a sales return by ID.
 * @param id - The sales return ID (UUID)
 * @param data - The update data (status, saveAsDraft)
 * @returns Promise with the update response
 */
export async function updateSalesReturn(
  id: string,
  data: { status: string; saveAsDraft: boolean }
): Promise<SalesReturnApiResponse> {
  try {
    const url = `${API_BASE_URL}/sales-returns/${id}`;

    const response = await authenticatedFetch(url, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData?.message ||
        `Failed to update sales return: ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating sales return:", error);
    throw error;
  }
}
