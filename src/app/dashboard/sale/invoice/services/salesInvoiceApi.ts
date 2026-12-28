import { authenticatedFetch } from "@/lib/auth";
import type {
  SaleInvoiceApiResponse,
  SaleInvoiceRequest,
  SaleInvoiceResponse,
} from "../../new/services/saleInvoiceApi";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "https://aibillo-backend-1.onrender.com";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface InvoiceSummary {
  totalAmount: number;
  totalNetAmount: number;
  totalPaidAmount: number;
  totalBalanceAmount: number;
}

export interface SalesInvoiceApiResponseWithPagination {
  data: SaleInvoiceApiResponse[];
  pagination?: PaginationMeta;
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  summary?: InvoiceSummary;
}

export interface FetchSalesInvoicesParams {
  status?: string;
  paymentStatus?: string;
  customerId?: string;
  paymentMethod?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

/**
 * Fetches sales invoices with optional filters and pagination
 * @param params - Optional query parameters for filtering and pagination
 * @returns Promise with sales invoices data and pagination metadata
 */
export async function fetchSalesInvoices(
  params?: FetchSalesInvoicesParams
): Promise<SalesInvoiceApiResponseWithPagination> {
  const queryParams = new URLSearchParams();
  if (params?.status) queryParams.append("status", params.status);
  if (params?.paymentStatus)
    queryParams.append("paymentStatus", params.paymentStatus);
  if (params?.customerId) queryParams.append("customerId", params.customerId);
  if (params?.paymentMethod) queryParams.append("paymentMethod", params.paymentMethod);
  if (params?.startDate) queryParams.append("startDate", params.startDate);
  if (params?.endDate) queryParams.append("endDate", params.endDate);
  if (params?.search) queryParams.append("search", params.search);
  if (params?.page) queryParams.append("page", String(params.page));
  if (params?.limit) queryParams.append("limit", String(params.limit));

  const url = `${API_BASE_URL}/sales-invoices${
    queryParams.toString() ? "?" + queryParams.toString() : ""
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
        `Failed to fetch sales invoices: ${response.statusText}`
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

  // Pagination data is at root level (as per invoice.md structure)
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
      summary: data.summary,
    };
  }

  // If response has data but no pagination, create default pagination
  const invoices = data.data || data || [];
  return {
    data: Array.isArray(invoices) ? invoices : [],
    pagination: {
      page: params?.page || 1,
      limit: params?.limit || invoices.length || 50,
      total: invoices.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };
}

/**
 * Fetches a single sales invoice by ID
 * @param invoiceId - The ID of the sales invoice to fetch
 * @returns Promise with the sales invoice response
 */
export async function fetchSaleInvoiceById(
  invoiceId: string
): Promise<SaleInvoiceApiResponse> {
  const url = `${API_BASE_URL}/sales-invoices/${invoiceId}`;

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
      throw new Error("Sales invoice not found.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to fetch sales invoice: ${response.statusText}`
    );
  }

  const data: SaleInvoiceApiResponse = await response.json();
  return data;
}

/**
 * Updates an existing sales invoice
 * @param invoiceId - The ID of the sales invoice to update
 * @param invoiceData - The invoice data to update
 * @returns Promise with the updated sales invoice response
 */
export async function updateSaleInvoice(
  invoiceId: string,
  invoiceData: SaleInvoiceRequest
): Promise<SaleInvoiceResponse> {
  const url = `${API_BASE_URL}/sales-invoices/${invoiceId}`;

  const response = await authenticatedFetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify(invoiceData),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please sign in again.");
    }
    if (response.status === 404) {
      throw new Error("Sales invoice not found.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to update sales invoice: ${response.statusText}`
    );
  }

  const data: SaleInvoiceResponse = await response.json();
  return data;
}

/**
 * Deletes a sales invoice (soft delete)
 * @param invoiceId - The ID of the sales invoice to delete
 * @returns Promise that resolves on success
 */
export async function deleteSaleInvoice(invoiceId: string): Promise<void> {
  const url = `${API_BASE_URL}/sales-invoices/${invoiceId}`;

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
      throw new Error("Sales invoice not found.");
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to delete sales invoice: ${response.statusText}`
    );
  }
}
