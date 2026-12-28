import { authenticatedFetch } from '@/lib/auth';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface PaymentBreakdownItem {
  method: string;
  amount: number;
  transactionId?: string;
  receivedBy?: string;
}

export interface PurchaseInvoiceItem {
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

export interface CreatePurchaseInvoiceRequest {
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
  paymentBreakdown?: PaymentBreakdownItem[];
  isFullyPaid?: boolean;
  paidAmount?: number;
  purchaseNote?: string;
  saveAsDraft?: boolean;
  counterCode?: string;
  items: PurchaseInvoiceItem[];
  storeId?: string;
  createdBy?: string;
}

export interface CreatePurchaseInvoiceResponse {
  id: string;
  invoiceNumber: string;
  status: string;
  paymentStatus: string;
  [key: string]: unknown;
}

/**
 * Creates a new purchase invoice
 * @param invoiceData - The purchase invoice data to create
 * @returns Promise with created invoice response
 */
export async function createPurchaseInvoice(
  invoiceData: CreatePurchaseInvoiceRequest
): Promise<CreatePurchaseInvoiceResponse> {
  try {
    const url = `${API_BASE_URL}/purchase-invoices`;

    console.log('Creating purchase invoice request:', {
      url,
      saveAsDraft: invoiceData.saveAsDraft,
      itemsCount: invoiceData.items?.length,
      vendorId: invoiceData.vendorId,
    });

    const response = await authenticatedFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(invoiceData),
    });

    console.log('Purchase invoice response status:', response.status, response.statusText);

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 404) {
        throw new Error('Vendor not found.');
      }

      // Try to get error message from response body
      let errorMessage = `Failed to create purchase invoice: ${response.statusText}`;
      try {
        const error = await response.json();
        console.error('Purchase invoice error response:', error);
        if (error.message) {
          errorMessage = Array.isArray(error.message)
            ? error.message.join(', ')
            : error.message;
        } else if (error.error) {
          errorMessage = Array.isArray(error.error)
            ? error.error.join(', ')
            : error.error;
        } else if (typeof error === 'string') {
          errorMessage = error;
        }
      } catch (parseError) {
        // If JSON parsing fails, use the status text
        console.error('Failed to parse error response:', parseError);
        const text = await response.text().catch(() => '');
        console.error('Error response text:', text);
        if (text) {
          errorMessage = `Failed to create purchase invoice: ${text}`;
        }
      }

      throw new Error(errorMessage);
    }

    const data: CreatePurchaseInvoiceResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error creating purchase invoice:', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    throw error;
  }
}
