import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "https://aibillo-backend-1.onrender.com";

export interface SaleInvoiceApiResponse {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  customerPhone?: string;
  invoiceDate: string;
  invoiceTime?: string;
  totalAmount: string | number;
  paidAmount: string | number;
  balanceAmount: string | number;
  status: string;
  items?: Array<{
    id?: string;
    productId?: string;
    product?: {
      productCode?: string;
      productName?: string;
      [key: string]: unknown;
    };
    itemName?: string;
    barcode?: string;
    quantity?: string | number;
    rate?: string | number;
    saleRate?: string | number;
    hsnCode?: string;
    unit?: string;
    mrp?: string | number;
    billCost?: string | number;
    discountAmount?: string | number;
    discountPercent?: string | number;
    adjustment?: string | number;
    taxPercent?: string | number;
    manufactureDate?: string | null;
    expiryDate?: string | null;
    [key: string]: unknown;
  }>;
  createdAt: string;
  updatedAt: string;
  [key: string]: unknown;
}

/**
 * Search sale invoices by invoice number, customer name, or customer phone
 * @param searchQuery - The search query (invoice number, customer name, or phone)
 * @param limit - Maximum number of results to return (default: 10)
 * @returns Promise with array of matching sale invoices
 */
export async function searchSaleInvoices(
  searchQuery: string
): Promise<SaleInvoiceApiResponse[]> {
  try {
    if (!searchQuery.trim()) {
      return [];
    }

    const queryParams = new URLSearchParams();
    queryParams.append("search", searchQuery.trim());

    const url = `${API_BASE_URL}/sales-invoices?${queryParams.toString()}`;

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
          `Failed to search sale invoices: ${response.statusText}`
      );
    }

    const data = await response.json();

    // Handle both paginated and non-paginated responses
    const invoices = Array.isArray(data) ? data : data.data || [];

    return invoices as SaleInvoiceApiResponse[];
  } catch (error) {
    console.error("Error searching sale invoices:", error);
    throw error;
  }
}

/**
 * Fetch a sale invoice by invoice number (exact match)
 * @param invoiceNumber - The invoice number to search for
 * @returns Promise with the sale invoice response
 */
export async function fetchSaleInvoiceByInvoiceNumber(
  invoiceNumber: string
): Promise<SaleInvoiceApiResponse> {
  try {
    const queryParams = new URLSearchParams();
    queryParams.append("search", invoiceNumber);

    const url = `${API_BASE_URL}/sales-invoices?${queryParams.toString()}`;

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
          `Failed to fetch sale invoice: ${response.statusText}`
      );
    }

    const data = await response.json();

    // Handle both paginated and non-paginated responses
    const invoices = Array.isArray(data) ? data : data.data || [];

    // Find exact match by invoice number
    const invoice = invoices.find(
      (inv: SaleInvoiceApiResponse) => inv.invoiceNumber === invoiceNumber
    );

    if (!invoice) {
      throw new Error("Invoice not found.");
    }

    return invoice;
  } catch (error) {
    console.error("Error fetching sale invoice by invoice number:", error);
    throw error;
  }
}
