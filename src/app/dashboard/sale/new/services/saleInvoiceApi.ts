import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

export interface SaleInvoiceRequest {
  gstType?: 'GST' | 'IGST';
  returnNumber?: string;
  types?: string[];
  customerId: string;
  customerCode: string;
  customerName?: string;
  customerPhone?: string;
  billType?: "b2b" | "b2c";
  customerGstin?: string;
  vehicleNumber?: string;
  reference?: string;
  invoiceDate: string;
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
  saleNote?: string;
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
  totalAmount?: number;
}

export interface SaleInvoiceResponse {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  customerPhone?: string;
  invoiceDate: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: string;
  items: SaleInvoiceRequest["items"];
  createdAt: string;
  updatedAt: string;
}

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
  gstType?: 'GST' | 'IGST';
  returnNumber?: string;
  returnAmountApplied?: string | number;
  items?: Array<{
    id?: string;
    productId?: string;
    product?: {
      productCode?: string;
      productName?: string;
      [key: string]: unknown;
    };
    itemName?: string;
    quantity?: string | number;
    rate?: string | number;
    saleRate?: string | number;
    [key: string]: unknown;
  }>;
  createdAt: string;
  updatedAt: string;
  [key: string]: unknown;
}

/**
 * Create a new sales invoice
 */
export async function createSaleInvoice(
  invoiceData: SaleInvoiceRequest
): Promise<SaleInvoiceResponse> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/sales-invoices`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(invoiceData),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message ||
        `Failed to create sales invoice: ${response.status}`
      );
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error creating sales invoice:", error);
    throw error;
  }
}

/**
 * Fetch a sale invoice by invoice number
 * @param invoiceNumber - The invoice number to search for
 * @returns Promise with the sale invoice response
 */
export async function fetchSaleInvoiceByInvoiceNumber(
  invoiceNumber: string
): Promise<SaleInvoiceApiResponse> {
  try {
    const queryParams = new URLSearchParams();
    queryParams.append("search", invoiceNumber);
    queryParams.append("limit", "1");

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

    // Handle paginated response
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
