import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "https://aibillo-backend-1.onrender.com";

export interface CreateSaleReturnItem {
  productId: string;
  itemName: string;
  barcode?: string;
  hsnCode?: string | null;
  unit: string;
  quantity: number;
  rate: number;
  mrp?: number;
  billCost?: number;
  discountAmount?: number;
  discountPercent?: number;
  adjustment?: number;
  taxPercent?: number;
  manufactureDate?: string | null;
  expiryDate?: string | null;
}

export interface CreateSaleReturnRequest {
  salesInvoiceId: string;
  types: string[];
  customerId: string;
  customerCode: string;
  customerName: string;
  customerPhone: string;
  returnDate: string;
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
  afterTaxDiscount2Percent: number;
  afterTaxAdjustment: number;
  afterTaxAddition: number;
  freightAmount: number;
  paymentMethods: string[];
  paymentBreakdown: Array<{
    method: string;
    amount: number;
    [key: string]: unknown;
  }>;
  isFullyPaid: boolean;
  paidAmount: number;
  saveAsDraft?: boolean;
  returnNote?: string;
  items: CreateSaleReturnItem[];
}

export interface CreateSaleReturnResponse {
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
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
  isTaxInclusive: boolean;
  showBeforeTax: boolean;
  showAfterTax: boolean;
  beforeTaxSubTotal: number;
  beforeTaxDiscount1Percent: number;
  beforeTaxDiscount1Amount: number;
  beforeTaxDiscount2Percent: number;
  beforeTaxDiscount2Amount: number;
  beforeTaxAdjustment: number;
  beforeTaxAddition: number;
  gstPercent: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  estimatePercent: number;
  estimateAmount: number;
  afterTaxDiscount1Percent: number;
  afterTaxDiscount1Amount: number;
  afterTaxDiscount2Percent: number;
  afterTaxDiscount2Amount: number;
  afterTaxAdjustment: number;
  afterTaxAddition: number;
  freightAmount: number;
  totalAmount: number;
  paymentMethods: string[];
  paymentBreakdown: Array<{
    method: string;
    amount: number;
    [key: string]: unknown;
  }>;
  isFullyPaid: boolean;
  paidAmount: number;
  returnNote?: string;
  appliedAmount: number;
  isFullyApplied: boolean;
  appliedToInvoiceId?: string;
  isActive: boolean;
  storeId: string;
  createdBy: string;
  updatedBy?: string;
  [key: string]: unknown;
}

/**
 * Create a new sale return
 * @param returnData - The sale return data to create
 * @returns Promise with created return response
 */
export async function createSaleReturn(
  returnData: CreateSaleReturnRequest
): Promise<CreateSaleReturnResponse> {
  try {
    const url = `${API_BASE_URL}/sales-returns`;

    console.log("Creating sale return request:", {
      url,
      salesInvoiceId: returnData.salesInvoiceId,
      itemsCount: returnData.items?.length,
      customerId: returnData.customerId,
    });

    const response = await authenticatedFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(returnData),
    });

    console.log("Sale return response status:", response.status);

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      if (response.status === 404) {
        throw new Error("Sales invoice not found.");
      }

      let errorMessage = `Failed to create sale return: ${response.statusText}`;
      try {
        const error = await response.json();
        console.error("Sale return error response:", error);
        if (error.message) {
          errorMessage = Array.isArray(error.message)
            ? error.message.join(", ")
            : error.message;
        } else if (error.error) {
          errorMessage = Array.isArray(error.error)
            ? error.error.join(", ")
            : error.error;
        }
      } catch {
        const text = await response.text().catch(() => "");
        if (text) {
          errorMessage = `Failed to create sale return: ${text}`;
        }
      }

      throw new Error(errorMessage);
    }

    const data: CreateSaleReturnResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Error creating sale return:", error);
    throw error;
  }
}
