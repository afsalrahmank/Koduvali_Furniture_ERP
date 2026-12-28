import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "https://aibillo-backend-1.onrender.com";

export interface SalesQuotationRequest {
  types?: string[];
  customerId: string;
  customerCode: string;
  customerName?: string;
  customerPhone?: string;
  reference?: string;
  quotationDate: string;
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
  isTaxInclusive: boolean;
  showBeforeTax: boolean;
  showAfterTax: boolean;
  beforeTaxDiscount1Percent: number;
  beforeTaxDiscount1Amount?: number;
  beforeTaxDiscount2Percent: number;
  beforeTaxDiscount2Amount?: number;
  beforeTaxAdjustment: number;
  beforeTaxAddition: number;
  gstPercent: number;
  estimatePercent: number;
  afterTaxDiscount1Percent: number;
  afterTaxDiscount1Amount?: number;
  afterTaxDiscount2Percent: number;
  afterTaxDiscount2Amount: number;
  afterTaxAdjustment: number;
  afterTaxAddition: number;
  freightAmount: number;
  paymentMethods: string[];
  paymentBreakdown: {
    method: string;
    amount: number;
    transactionId?: string;
    checkNumber?: string;
    bnplTransactionId?: string;
    bnplPaymentDate?: string;
    receivedBy?: string;
    notes?: string;
    paymentDate?: string;
  }[];
  isFullyPaid: boolean;
  paidAmount: number;
  quotationNote?: string;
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

export interface SalesQuotationResponse {
  id: string;
  quotationNumber?: string;
  quoteNumber?: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  customerPhone?: string;
  quotationDate: string;
  totalAmount: number | string;
  paidAmount?: number | string;
  balanceAmount?: number | string;
  status: string;
  items: SalesQuotationRequest["items"];
  createdAt: string;
  updatedAt: string;
}

export interface SalesQuotationApiResponse {
  id: string;
  quotationNumber?: string;
  quoteNumber?: string;
  customerId: string;
  customerCode?: string;
  customerName: string;
  customerPhone?: string;
  customer?: {
    id?: string;
    customerCode?: string;
    customerName?: string;
    phoneNumber?: string;
    [key: string]: unknown;
  };
  quotationDate?: string;
  quotationTime?: string;
  totalAmount: string | number;
  status?: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: unknown;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface SalesQuotationApiResponseWithPagination {
  data: SalesQuotationApiResponse[];
  pagination?: PaginationMeta;
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface FetchSalesQuotationsParams {
  status?: string;
  customerId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

/**
 * Fetches sales quotations with optional filters and pagination
 * @param params - Optional query parameters for filtering and pagination
 * @returns Promise with sales quotations data and pagination metadata
 */
export async function fetchSalesQuotations(
  params?: FetchSalesQuotationsParams
): Promise<SalesQuotationApiResponseWithPagination> {
  const queryParams = new URLSearchParams();
  if (params?.status) queryParams.append("status", params.status);
  if (params?.customerId) queryParams.append("customerId", params.customerId);
  if (params?.startDate) queryParams.append("startDate", params.startDate);
  if (params?.endDate) queryParams.append("endDate", params.endDate);
  if (params?.search) queryParams.append("search", params.search);
  if (params?.page) queryParams.append("page", String(params.page));
  if (params?.limit) queryParams.append("limit", String(params.limit));

  const url = `${API_BASE_URL}/sales-quotations${queryParams.toString() ? "?" + queryParams.toString() : ""
    }`;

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
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
      `Failed to fetch sales quotations: ${response.statusText}`
    );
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
  const quotations = data.data || data || [];
  return {
    data: Array.isArray(quotations) ? quotations : [],
    pagination: {
      page: params?.page || 1,
      limit: params?.limit || quotations.length || 50,
      total: quotations.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };
}

/**
 * Fetches a single sales quotation by ID
 * @param quotationId - The ID of the sales quotation to fetch
 * @returns Promise with the sales quotation response
 */
export async function fetchSalesQuotationById(
  quotationId: string
): Promise<SalesQuotationApiResponse> {
  const url = `${API_BASE_URL}/sales-quotations/${quotationId}`;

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
      throw new Error("Sales quotation not found.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
      `Failed to fetch sales quotation: ${response.statusText}`
    );
  }

  const data: SalesQuotationApiResponse = await response.json();
  return data;
}

/**
 * Create a new sales quotation
 */
export async function createSalesQuotation(
  quotationData: SalesQuotationRequest
): Promise<SalesQuotationResponse> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/sales-quotations`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(quotationData),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message ||
        `Failed to create sales quotation: ${response.status}`
      );
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error creating sales quotation:", error);
    throw error;
  }
}

/**
 * Updates an existing sales quotation
 * @param quotationId - The ID of the sales quotation to update
 * @param quotationData - The quotation data to update
 * @returns Promise with the updated sales quotation response
 */
export async function updateSalesQuotation(
  quotationId: string,
  quotationData: SalesQuotationRequest
): Promise<SalesQuotationResponse> {
  const url = `${API_BASE_URL}/sales-quotations/${quotationId}`;

  const response = await authenticatedFetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify(quotationData),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please sign in again.");
    }
    if (response.status === 404) {
      throw new Error("Sales quotation not found.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
      `Failed to update sales quotation: ${response.statusText}`
    );
  }

  const data: SalesQuotationResponse = await response.json();
  return data;
}

/**
 * Converts a sales quotation to an invoice
 * @param quotationId - The ID of the sales quotation to convert
 * @returns Promise with the created invoice response (includes invoice ID)
 */
export async function convertQuotationToInvoice(
  quotationId: string
): Promise<{ id: string; invoiceNumber?: string }> {
  const url = `${API_BASE_URL}/sales-quotations/${quotationId}/convert-to-invoice`;

  const response = await authenticatedFetch(url, {
    method: "POST",
    headers: {
      accept: "application/json",
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please sign in again.");
    }
    if (response.status === 404) {
      throw new Error("Sales quotation not found.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
      `Failed to convert quotation to invoice: ${response.statusText}`
    );
  }

  const data = await response.json();
  return data;
}

/**
 * Deletes a sales quotation (soft delete)
 * @param quotationId - The ID of the sales quotation to delete
 * @returns Promise that resolves when deletion is successful
 */
export async function deleteSalesQuotation(quotationId: string): Promise<void> {
  const url = `${API_BASE_URL}/sales-quotations/${quotationId}`;

  const response = await authenticatedFetch(url, {
    method: "DELETE",
    headers: {
      accept: "application/json",
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please sign in again.");
    }
    if (response.status === 404) {
      throw new Error("Sales quotation not found.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
      `Failed to delete sales quotation: ${response.statusText}`
    );
  }
}
