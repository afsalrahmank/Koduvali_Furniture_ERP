import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://aibillo-backend-1.onrender.com"
).replace(/\/+$/, "");


export interface PurchaseReturnItem {
  productId: string;
  itemName: string;
  barcode?: string;
  hsnCode?: string;
  unit?: string;
  quantity: number;
  freeQuantity?: number;
  rate: number;
  purchaseRate: number;
  discountAmount?: number;
  discountPercent?: number;
  adjustment?: number;
  rateAfterDiscountAdjustment: number;
  taxPercent?: number;
  estimatePercent?: number;
  purchaseCost?: number;
  billedCost: number;
  mrp?: number;
  salePrice?: number;
  profitAmount?: number;
  purchaseAmount: number;
  billedAmount: number;
  saleAmount: number;
  returnQuantity: number;
  reason?: string;
  category?: string;
  sequenceNumber?: number;
  id?: string;
  productCode?: string;
  product?: {
    purchasePrice?: string | number;
    gstRate?: string | number;
    [key: string]: unknown;
  };
}

export interface PurchaseReturnRequest {
  originalPurchaseInvoiceId: string;
  originalPurchaseInvoiceNumber: string;
  vendorId: string;
  vendorCode: string;
  vendorName: string;
  vendorPhone: string;
  returnDate: string;
  returnTime: string;
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
  isTaxInclusive: boolean;
  showBeforeTax: boolean;
  showAfterTax: boolean;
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
  returnType: "refund" | "replacement";
  paymentMethods?: string[];
  paymentBreakdown?: Array<{
    method: string;
    amount: number;
    transactionId?: string;
    receivedBy?: string;
    checkNumber?: string;
    checkDate?: string;
  }>;
  isFullyPaid: boolean;
  paidAmount: number;
  returnNote?: string;
  items: PurchaseReturnItem[];
  storeId: string;
  createdBy: string;
  saveAsDraft?: boolean;
  updatedBy?: string;
}




export interface PurchaseReturnListItem {
  id: string;
  returnNumber: string;
  returnDate: string;
  returnTime: string;
  createdAt: string;
  vendorId: string;
  vendorCode: string;
  vendorName: string;
  vendorPhone: string;
  originalPurchaseInvoiceId: string;
  originalPurchaseInvoiceNumber: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: string;
  paymentMethods?: string[];
  paymentBreakdown?: Array<{
    method: string;
    amount: number;
    transactionId?: string;
    checkNumber?: string;
    checkDate?: string;
    [key: string]: unknown;
  }>;
  vendor?: {
    vendorName?: string;
    contactNumber?: string;
    [key: string]: unknown;
  };
}


export interface PurchaseReturnsResponse {
  data: PurchaseReturnListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  summary: {
    totalReturnValue: number;
    amountRefunded: number;
    balanceDueFromVendor: number;
  };
}

export interface PurchaseReturnResponse {
  id: string;
  returnNumber: string;
  status: string;
  [key: string]: unknown;
}

export interface VendorResponse {
  vendorDetails: {
    id: string;
    vendorName: string;
    contactNumber?: string;
    vendorCode?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface PurchaseReturnDetails extends PurchaseReturnListItem {
  items: PurchaseReturnItem[];
  [key: string]: unknown;
}

export interface PurchaseInvoiceApiResponse {
  id: string;
  invoiceNumber: string;
  vendorId: string;
  vendorCode: string;
  vendorName: string;
  vendorPhone?: string;
  invoiceDate: string;
  invoiceTime?: string;
  totalAmount: string | number;
  paidAmount: string | number;
  balanceAmount: string | number;
  status: string;
  vendor?: {
    vendorName?: string;
    contactNumber?: string;
    [key: string]: unknown;
  };
  items?: Array<{
    id?: string;
    productId?: string;
    product?: {
      id?: string;
      productCode?: string;
      productName?: string;
      purchasePrice?: string | number;
      gstRate?: string | number;
      [key: string]: unknown;
    };
    itemName?: string;
    barcode?: string;
    quantity?: string | number;
    rate?: string | number;
    purchaseRate?: string | number;
    hsnCode?: string;
    unit?: string;
    mrp?: string | number;
    billedCost?: string | number;
    discountAmount?: string | number;
    discountPercent?: string | number;
    adjustment?: string | number;
    taxPercent?: string | number;
    manufactureDate?: string | null;
    expiryDate?: string | null;
    proId?: string;
    proCode?: string;
    proName?: string;
    alreadyReturnedQuantity?: number;
    remainingReturnableQuantity?: number;
    [key: string]: unknown;
  }>;
  createdAt: string;
  updatedAt: string;
  [key: string]: unknown;
}


export async function createPurchaseReturn(
  payload: PurchaseReturnRequest
): Promise<PurchaseReturnResponse> {
  const url = `${API_BASE_URL}/purchase/returns`;
  try {
    const response = await authenticatedFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || "Failed to create purchase return");
    }

    const data = await response.json();
    return data;

  } catch (err) {

    console.error("Error creating purchase return:", err);
    throw err;
  }
}

/**
 * Fetches purchase returns with optional filters
 */
export async function fetchPurchaseReturns(params?: {
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  paymentStatus?: string;
  vendorId?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: string;
}): Promise<PurchaseReturnsResponse> {
  try {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          queryParams.append(key, String(value));
        }
      });
    }

    const url = `${API_BASE_URL}/purchase/returns?${queryParams.toString()}`;
    const response = await authenticatedFetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || "Failed to fetch purchase returns");
    }

    const data = await response.json();
    return data;

  } catch (err) {

    console.error("Error fetching purchase returns:", err);
    throw err;
  }
}

/**
 * Search purchase invoices
 */
export async function searchPurchaseInvoices(
  search?: string,
  limit: number = 10,
  barcode?: string
): Promise<PurchaseInvoiceApiResponse[]> {
  try {
    const queryParams = new URLSearchParams();
    if (search) queryParams.append("search", search);
    if (barcode) queryParams.append("barcode", barcode);
    queryParams.append("limit", String(limit));
    queryParams.append("status", "confirmed");

    const url = `${API_BASE_URL}/purchase-invoices/return-summary?${queryParams.toString()}`;

    const response = await authenticatedFetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || "Failed to search purchase invoices");
    }

    const data = await response.json();
    return Array.isArray(data) ? data : data.data || [];
  } catch (err) {

    console.error("Error searching purchase invoices:", err);
    throw err;
  }
}

/**
 * Fetch purchase invoice by invoice number
 */
export async function fetchPurchaseInvoiceByInvoiceNumber(
  invoiceNumber: string
): Promise<PurchaseInvoiceApiResponse> {
  try {
    const queryParams = new URLSearchParams();
    queryParams.append("search", invoiceNumber);
    queryParams.append("limit", "1");
    queryParams.append("status", "confirmed");

    const url = `${API_BASE_URL}/purchase-invoices/return-summary?${queryParams.toString()}`;

    const response = await authenticatedFetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || "Failed to fetch purchase invoice");
    }

    const data = await response.json();
    const invoices = Array.isArray(data) ? data : data.data || [];

    const invoice = invoices.find((inv: PurchaseInvoiceApiResponse) => inv.invoiceNumber === invoiceNumber);

    if (!invoice) {
      throw new Error("Purchase invoice not found");
    }

    return invoice;
  } catch (err) {
    console.error("Error fetching purchase invoice:", err);
    throw err;
  }
}

/**
 * Fetch vendor by ID
 */
export async function fetchVendorById(id: string): Promise<VendorResponse> {
  try {
    const url = `${API_BASE_URL}/inventory/vendors/${id}`;
    const response = await authenticatedFetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || "Failed to fetch vendor details");
    }

    const data = await response.json();
    return data;
  } catch (err) {
    console.error("Error fetching vendor:", err);
    throw err;
  }
}

/**
 * Delete purchase return
 */
export async function deletePurchaseReturn(id: string): Promise<boolean> {
  try {
    const url = `${API_BASE_URL}/purchase/returns/${id}`;
    const response = await authenticatedFetch(url, {
      method: "DELETE",
      headers: { accept: "application/json" },
    });

    if (!response.ok) {
      if (response.status === 400) {
        throw new Error("Cannot delete non-draft purchase return");
      }
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || "Failed to delete purchase return");
    }

    return true;
  } catch (err) {
    console.error("Error deleting purchase return:", err);
    throw err;
  }
}

/**
 * Fetch purchase return by ID
 */
export async function fetchPurchaseReturnById(id: string): Promise<PurchaseReturnDetails> {
  try {
    const url = `${API_BASE_URL}/purchase/returns/${id}`;
    const response = await authenticatedFetch(url, {
      method: "GET",
      headers: { accept: "application/json" },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || "Failed to fetch purchase return details");
    }

    const data = await response.json();
    return data;
  } catch (err) {
    console.error("Error fetching purchase return:", err);
    throw err;
  }
}

/**
 * Update purchase return
 */
export async function updatePurchaseReturn(
  id: string,
  payload: Partial<PurchaseReturnRequest>
): Promise<PurchaseReturnResponse> {
  const url = `${API_BASE_URL}/purchase/returns/${id}`;
  try {
    const response = await authenticatedFetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || "Failed to update purchase return");
    }

    const data = await response.json();
    return data;
  } catch (err) {
    console.error("Error updating purchase return:", err);
    throw err;
  }
}
