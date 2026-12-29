import { DEMO_MODE } from '@/lib/demo/config';
import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || "";

export interface PurchaseInvoiceApiResponse {
  id: string;
  invoiceNumber: string;
  status: string;
  paymentStatus: string;
  types: string[];
  vendorId: string;
  vendor?: {
    vendorName: string;
    contactNumber?: string;
  };
  vendorCode: string;
  reference?: string;
  invoiceDate: string;
  invoiceTime: string;
  purchaseDate: string;
  salesmanId?: string;
  salesman?: {
    id?: string;
    salesmanCode?: string;
    salesmanName?: string;
    [key: string]: unknown;
  };
  salesmanCode?: string;
  salesmanName?: string;
  isTaxInclusive: boolean;
  showBeforeTax: boolean;
  showAfterTax: boolean;
  beforeTaxSubTotal: string | number;
  beforeTaxDiscount1Percent: string | number;
  beforeTaxDiscount1Amount: string | number;
  beforeTaxDiscount2Percent: string | number;
  beforeTaxDiscount2Amount: string | number;
  beforeTaxAdjustment: string | number;
  beforeTaxAddition: string | number;
  gstPercent: string | number;
  cgstAmount: string | number;
  sgstAmount: string | number;
  igstAmount: string | number;
  estimatePercent: string | number;
  estimateAmount: string | number;
  afterTaxDiscount1Percent: string | number;
  afterTaxDiscount1Amount: string | number;
  afterTaxDiscount2Percent: string | number;
  afterTaxDiscount2Amount: string | number;
  afterTaxAdjustment: string | number;
  afterTaxAddition: string | number;
  freightAmount: string | number;
  totalAmount: string | number;
  returnNumber?: string;
  returnAmountApplied: string | number;
  netAmount: string | number;
  paymentMethods: string[];
  paymentBreakdown: Array<{
    method: string;
    amount: string | number;
    [key: string]: unknown;
  }>;
  isFullyPaid: boolean;
  paidAmount: string | number;
  balanceAmount: string | number;
  purchaseNote: string;
  isActive: boolean;
  storeId: string;
  createdBy: string;
  updatedBy?: string;
  items?: Array<{
    id?: string;
    purchaseInvoiceId?: string;
    purchaseInvoice?: string;
    productId?: string;
    product?: Record<string, unknown>;
    itemName?: string;
    barcode?: string;
    hsnCode?: string;
    unit?: string;
    quantity?: string | number;
    freeQuantity?: string | number;
    minQty?: string | number;
    rate?: string | number;
    purchaseRate?: string | number;
    mrp?: string | number;
    salePrice?: string | number;
    discountAmount?: string | number;
    discountPercent?: string | number;
    adjustment?: string | number;
    rateAfterDiscountAdjustment?: string | number;
    taxPercent?: string | number;
    taxAmount?: string | number;
    purchaseCost?: string | number;
    billedCost?: string | number;
    purchaseAmount?: string | number;
    billedAmount?: string | number;
    saleAmount?: string | number;
    profitAmount?: string | number;
    estimatePercent?: string | number;
    estimateAmount?: string | number;
    batch?: string;
    subBatch?: string;
    manufactureDate?: string;
    expiryDate?: string;
    sequenceNumber?: number;
    isActive?: boolean;
    storeId?: string;
    createdBy?: string;
    updatedBy?: string;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: unknown;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface UpdatePurchaseInvoiceItem {
  productId: string;
  itemName: string;
  barcode?: string;
  hsnCode?: string;
  unit: string;
  quantity: number;
  freeQuantity?: number;
  minQty?: number;
  rate: number;
  purchaseRate?: number;
  discountAmount?: number;
  discountPercent?: number;
  adjustment?: number;
  taxPercent?: number;
  estimatePercent?: number;
  purchaseCost?: number;
  billedCost?: number;
  mrp?: number | null;
  salePrice?: number;
  manufactureDate?: string;
  expiryDate?: string;
  batch?: string;
  subBatch?: string;
  category?: string;
  sequenceNumber?: number;
}

export interface UpdatePurchaseInvoiceRequest {
  returnNumber?: string;
  types?: string[];
  vendorId: string;
  vendorCode: string;
  reference?: string;
  invoiceDate: string;
  purchaseDate: string;
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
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
    checkNumber?: string;
    receivedBy?: string;
    notes?: string;
    paymentDate?: string;
  }>;
  isFullyPaid?: boolean;
  paidAmount?: number;
  purchaseNote?: string;
  saveAsDraft?: boolean;
  counterCode?: string;
  items: UpdatePurchaseInvoiceItem[];
  storeId?: string;
  createdBy?: string;
  status?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface PurchaseInvoiceSummary {

  totalPurchaseAmount: number;
  totalPaidAmount: number;
  totalBalanceAmount: number;
  totalNetAmount: number;
}

export interface PurchaseInvoiceApiResponseWithPagination {
  data: PurchaseInvoiceApiResponse[];
  pagination: PaginationMeta;
  summary?: PurchaseInvoiceSummary;
}


interface FetchPurchaseInvoicesParams {
  status?: string;
  paymentStatus?: string;
  vendorId?: string;
  /** Which date the period filter and order use. Demo only: the live API always uses the invoice date. */
  dateField?: 'purchaseDate' | 'createdAt';
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export async function fetchPurchaseInvoices(
  params?: FetchPurchaseInvoicesParams
): Promise<PurchaseInvoiceApiResponseWithPagination> {
  const queryParams = new URLSearchParams();
  if (params?.status) queryParams.append('status', params.status);
  if (params?.paymentStatus) queryParams.append('paymentStatus', params.paymentStatus);
  if (params?.vendorId) queryParams.append('vendorId', params.vendorId);
  if (DEMO_MODE && params?.dateField) queryParams.append('dateField', params.dateField);
  if (params?.startDate) queryParams.append('startDate', params.startDate);
  if (params?.endDate) queryParams.append('endDate', params.endDate);
  if (params?.search) queryParams.append('search', params.search);
  if (params?.page) queryParams.append('page', String(params.page));
  if (params?.limit) queryParams.append('limit', String(params.limit));
  if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
  if (params?.sortOrder) queryParams.append('sortOrder', params.sortOrder);

  const url = `${API_BASE_URL}/purchase-invoices${queryParams.toString() ? '?' + queryParams.toString() : ''}`;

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
    const errorData = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(errorData.message || `Failed to fetch purchase invoices: ${response.statusText}`);
  }

  const data = await response.json();
  
  // Handle case where API might return a summary at top level along with data and pagination
  // Normalize everything to { data, pagination, summary? }

  // Handle non-paginated array response
  if (Array.isArray(data)) {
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

  // Handle Flattened paginated response
  if (!data.pagination && data.data) {
    return {
      data: data.data,
      pagination: {
        page: data.page ?? 1,
        limit: data.limit ?? data.data.length,
        total: data.total ?? data.data.length,
        totalPages: data.totalPages ?? 1,
        hasNextPage: data.hasNextPage ?? (data.page < data.totalPages),
        hasPreviousPage: data.hasPreviousPage ?? (data.page > 1),
      },
      summary: data.summary,
    };
  }

  // ALready properly structured
  return data;


}

/**
 * Fetches a single purchase invoice by ID
 * @param invoiceId - The ID of the purchase invoice to fetch
 * @returns Promise with the purchase invoice response
 */
export async function fetchPurchaseInvoiceById(
  invoiceId: string
): Promise<PurchaseInvoiceApiResponse> {
  const url = `${API_BASE_URL}/purchase-invoices/${invoiceId}`;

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
      throw new Error('Purchase invoice not found.');
    }
    const errorData = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(errorData.message || `Failed to fetch purchase invoice: ${response.statusText}`);
  }

  const data: PurchaseInvoiceApiResponse = await response.json();
  return data;
}

export async function updatePurchaseInvoice(
  invoiceId: string,
  invoiceData: UpdatePurchaseInvoiceRequest
): Promise<PurchaseInvoiceApiResponse> {
  const url = `${API_BASE_URL}/purchase-invoices/${invoiceId}`;

  const response = await authenticatedFetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(invoiceData),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized. Please sign in again.');
    }
    if (response.status === 404) {
      throw new Error('Purchase invoice not found.');
    }

    let errorMessage = `Failed to update purchase invoice: ${response.statusText}`;
    try {
      const errorData = (await response.json()) as {
        message?: string | string[];
        error?: string | string[];
      };
      if (errorData?.message) {
        errorMessage = Array.isArray(errorData.message) ? errorData.message.join(', ') : errorData.message;
      } else if (errorData?.error) {
        errorMessage = Array.isArray(errorData.error) ? errorData.error.join(', ') : errorData.error;
      }
    } catch {
      // ignore parse errors and fall back to default message
    }

    throw new Error(errorMessage);
  }

  const data: PurchaseInvoiceApiResponse = await response.json();
  return data;
}

