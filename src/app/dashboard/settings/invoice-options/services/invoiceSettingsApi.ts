import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

export interface SalesInvoiceItemColumnVisibility {
  columnOrder: {
    [key: string]: string;
  };
  columnVisibility: {
    [key: string]: boolean;
  };
}

export interface InvoiceFormat {
  invoiceFormatMode: "auto" | "manual";
  invoiceFormatPrefix: string;
  invoiceFormatStart: string;
  invoiceFormatMinDigits: string;
  invoiceFormatSuffix: string;
}

export interface InvoiceSettingsRequest {
  invoiceEnableType: boolean;
  invoiceDefaultType: string;
  customTypeNames: {
    [key: string]: string;
  };
  invoiceEnableReference: boolean;
  invoiceEnableSalesman: boolean;
  invoiceTaxInclusive: boolean;
  invoiceShowBeforeTax: boolean;
  invoiceEnableBeforeTaxDiscount1: boolean;
  invoiceEnableBeforeTaxDiscount2: boolean;
  invoiceEnableBeforeTaxAdjustment: boolean;
  invoiceEnableBeforeTaxAddition: boolean;
  invoiceGstType: 'state' | 'central';
  showGstType: boolean;
  invoiceGstPercent: number;
  showGstPercent: boolean;
  invoiceEstimatePercent: number;
  invoiceShowAfterTax: boolean;
  invoiceEnableAfterTaxDiscount1: boolean;
  invoiceEnableAfterTaxDiscount2: boolean;
  invoiceEnableAfterTaxAdjustment: boolean;
  invoiceEnableAfterTaxAddition: boolean;
  invoiceEnableFreightAmount: boolean;
  invoiceEnableSaleNote: boolean;
  invoiceEnableReturnOption: boolean;
  invoiceEnableInstantPurchase: boolean;
  invoiceEnableReturnRef: boolean;
  invoiceEnableBeforeTaxDiscountAndAdjustment: boolean;
  invoiceEnableAfterTaxDiscountAndAdjustment: boolean;
  invoiceMarginPercent: number;
  salesInvoiceItemColumnVisibility: SalesInvoiceItemColumnVisibility;
  paymentMethodEnableUPI: boolean;
  paymentMethodEnableCard: boolean;
  paymentMethodEnableCash: boolean;
  paymentMethodEnableCheque: boolean;
  paymentMethodEnableBNPL: boolean;
  paymentMethodCustomMethods: string[];
  invoiceTemplate: string;
  invoicePrimaryColor: string;
  invoicePaperType: 'regular' | 'thermal';
  invoiceExtraSpaceTop: number;
  invoiceEndingNote: string;
  invoicePrintTableColumns: {
    [key: string]: boolean;
  };
  saleInvoicePrintCompanyName?: string;
  saleInvoiceShowCompanyName?: boolean;
  saleInvoicePrintCompanyLogo?: string;
  saleInvoiceShowCompanyLogo?: boolean;
  saleInvoicePrintCompanyAddress?: string;
  saleInvoiceShowCompanyAddress?: boolean;
  saleInvoicePrintCompanyEmail?: string;
  saleInvoiceShowCompanyEmail?: boolean;
  saleInvoicePrintCompanyPhone?: string;
  saleInvoiceShowCompanyPhone?: boolean;
  saleInvoicePrintCompanyGstNumber?: string;
  saleInvoiceShowCompanyGstNumber?: boolean;
  salesInvoiceFormat?: InvoiceFormat;
}

export interface InvoiceSettingsResponse {
  success: boolean;
  message?: string;
  data?: InvoiceSettingsRequest;
  [key: string]: unknown;
}

/**
 * Saves invoice settings
 * @param settings - The invoice settings data to save
 * @returns Promise with saved settings response
 */
export async function saveInvoiceSettings(
  settings: InvoiceSettingsRequest
): Promise<InvoiceSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/settings/sale-invoice`;

    console.log('=== PUT REQUEST TO /settings/sale-invoice ===');
    console.log('URL:', url);
    console.log('Method: PUT');
    console.log('Request Body:', JSON.stringify(settings, null, 2));
    console.log('==============================================');

    const response = await authenticatedFetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(settings),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 400) {
        const error = await response.json();
        throw new Error(Array.isArray(error.message) ? error.message.join(', ') : error.message);
      }
      throw new Error(`Failed to save invoice settings: ${response.statusText}`);
    }

    const text = await response.text();
    const data: InvoiceSettingsResponse = text ? JSON.parse(text) : { success: true };

    return data;
  } catch (error) {
    console.error('Error saving invoice settings:', error);
    throw error;
  }
}

/**
 * Fetches current invoice settings
 * @returns Promise with current invoice settings
 */
export async function getInvoiceSettings(): Promise<InvoiceSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/settings/sale-invoice`;

    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized. Please login again.');
      }
      if (response.status === 404) {
        // Return default settings if not found
        return {
          success: true,
          data: getDefaultInvoiceSettings(),
        };
      }
      throw new Error(`Failed to fetch invoice settings: ${response.statusText}`);
    }

    const text = await response.text();
    const data: InvoiceSettingsResponse = text ? JSON.parse(text) : { success: true };

    return data;
  } catch (error) {
    console.error('Error fetching invoice settings:', error);
    throw error;
  }
}

/**
 * Returns default invoice settings
 */
export function getDefaultInvoiceSettings(): InvoiceSettingsRequest {
  return {
    invoiceEnableType: false,
    invoiceDefaultType: 'general',
    customTypeNames: {},
    invoiceEnableReference: false,
    invoiceEnableSalesman: false,
    invoiceTaxInclusive: false,
    invoiceShowBeforeTax: true,
    invoiceEnableBeforeTaxDiscount1: false,
    invoiceEnableBeforeTaxDiscount2: false,
    invoiceEnableBeforeTaxAdjustment: false,
    invoiceEnableBeforeTaxAddition: false,
    invoiceGstType: 'state',
    showGstType: true,
    invoiceGstPercent: 0,
    showGstPercent: true,
    invoiceEstimatePercent: 0,
    invoiceShowAfterTax: true,
    invoiceEnableAfterTaxDiscount1: false,
    invoiceEnableAfterTaxDiscount2: false,
    invoiceEnableAfterTaxAdjustment: false,
    invoiceEnableAfterTaxAddition: false,
    invoiceEnableFreightAmount: false,
    invoiceEnableSaleNote: false,
    invoiceEnableReturnOption: false,
    invoiceEnableInstantPurchase: false,
    invoiceEnableReturnRef: false,
    invoiceEnableBeforeTaxDiscountAndAdjustment: false,
    invoiceEnableAfterTaxDiscountAndAdjustment: false,
    invoiceMarginPercent: 0,
    salesInvoiceItemColumnVisibility: {
      columnOrder: {},
      columnVisibility: {},
    },
    paymentMethodEnableUPI: false,
    paymentMethodEnableCard: false,
    paymentMethodEnableCash: false,
    paymentMethodEnableCheque: false,
    paymentMethodEnableBNPL: false,
    paymentMethodCustomMethods: [],
    invoiceTemplate: 'template1',
    invoicePrimaryColor: '#4F46E5',
    invoicePaperType: 'regular',
    invoiceExtraSpaceTop: 0,
    invoiceEndingNote: '',
    invoicePrintTableColumns: {},
    salesInvoiceFormat: {
      invoiceFormatMode: 'auto',
      invoiceFormatPrefix: '',
      invoiceFormatStart: '1',
      invoiceFormatMinDigits: '4',
      invoiceFormatSuffix: '',
    },
  };
}




