import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://aibillo-backend-1.onrender.com"
).replace(/\/+$/, "");

// Invoice settings interface matching the invoice object in API
export interface InvoiceSettings {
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
  showGstType?: boolean;
  invoiceGstType: "state" | "central";
  showGstPercent?: boolean;
  invoiceGstPercent: string;
  invoiceEstimatePercent: string;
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
}

// Print settings interface matching the print object in API
export interface PrintSettings {
  printCompanyName: string;
  printCompanyLogo: string;
  printCompanyAddress: string;
  printCompanyEmail: string;
  printCompanyPhone: string;
  printCompanyGstNumber: string;
  printPaperSize: string;
  printOrientation: "portrait" | "landscape";
  printCompanyNameTextSize:
  | "very_small"
  | "small"
  | "medium"
  | "large"
  | "very_large";
  printInvoiceTextSize:
  | "very_small"
  | "small"
  | "medium"
  | "large"
  | "very_large";
  printRepeatHeader: boolean;
  printRegularPrinterDefault: boolean;
  bankDetails?: {
    name?: string;
    accHolderName?: string;
    accNo?: string;
    ifscCode?: string;
  };
}

// Payment method settings interface matching the paymentMethods object in API
export interface PaymentMethodSettings {
  paymentMethodEnableUPI: boolean;
  paymentMethodEnableCard: boolean;
  paymentMethodEnableCash: boolean;
  paymentMethodEnableCheque: boolean;
  paymentMethodEnableBNPL: boolean;
  paymentMethodCustomMethods: string[];
}

// Sale order settings interface matching the salesOrder object in API
export interface SaleOrderSettings {
  salesOrderEnableType: boolean;
  salesOrderDefaultType: string;
  salesOrderCustomTypeNames: {
    [key: string]: string;
  };
  salesOrderEnableReference: boolean;
  salesOrderEnableSalesman: boolean;
  salesOrderTaxInclusive: boolean;
  salesOrderShowBeforeTax: boolean;
  salesOrderEnableBeforeTaxDiscount1: boolean;
  salesOrderEnableBeforeTaxDiscount2: boolean;
  salesOrderEnableBeforeTaxAdjustment: boolean;
  salesOrderEnableBeforeTaxAddition: boolean;
  salesOrderGstType: "state" | "central";
  salesOrderGstPercent: string;
  salesOrderEstimatePercent: string;
  salesOrderShowAfterTax: boolean;
  salesOrderEnableAfterTaxDiscount1: boolean;
  salesOrderEnableAfterTaxDiscount2: boolean;
  salesOrderEnableAfterTaxAdjustment: boolean;
  salesOrderEnableAfterTaxAddition: boolean;
  salesOrderEnableFreightAmount: boolean;
  salesOrderEnableSaleNote: boolean;
}

// Sale quotation settings interface matching the salesQuotation object in API
export interface SaleQuotationSettings {
  salesQuotationEnableType: boolean;
  salesQuotationDefaultType: string;
  salesQuotationCustomTypeNames: {
    [key: string]: string;
  };
  salesQuotationEnableReference: boolean;
  salesQuotationEnableSalesman: boolean;
  salesQuotationTaxInclusive: boolean;
  salesQuotationShowBeforeTax: boolean;
  salesQuotationEnableBeforeTaxDiscount1: boolean;
  salesQuotationEnableBeforeTaxDiscount2: boolean;
  salesQuotationEnableBeforeTaxAdjustment: boolean;
  salesQuotationEnableBeforeTaxAddition: boolean;
  salesQuotationGstType: "state" | "central";
  salesQuotationGstPercent: string;
  salesQuotationEstimatePercent: string;
  salesQuotationShowAfterTax: boolean;
  salesQuotationEnableAfterTaxDiscount1: boolean;
  salesQuotationEnableAfterTaxDiscount2: boolean;
  salesQuotationEnableAfterTaxAdjustment: boolean;
  salesQuotationEnableAfterTaxAddition: boolean;
  salesQuotationEnableFreightAmount: boolean;
  salesQuotationEnableSaleNote: boolean;
}

// All settings request interface with nested structure
export interface AllSettingsRequest {
  invoice?: InvoiceSettings;
  salesOrder?: SaleOrderSettings;
  salesQuotation?: SaleQuotationSettings;
  print?: PrintSettings;
  paymentMethods?: PaymentMethodSettings;
}

export interface AllSettingsResponse {
  success: boolean;
  message?: string;
  data?: AllSettingsRequest;
  [key: string]: unknown;
}

/**
 * Saves all settings to /settings/all endpoint
 * @param settings - The nested settings data to save
 * @returns Promise with saved settings response
 */
export async function saveAllSettings(
  settings: AllSettingsRequest
): Promise<AllSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/settings/all`;

    const response = await authenticatedFetch(url, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(settings),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      if (response.status === 400) {
        const error = await response.json();
        throw new Error(
          Array.isArray(error.message)
            ? error.message.join(", ")
            : error.message
        );
      }
      throw new Error(`Failed to save settings: ${response.statusText}`);
    }

    const text = await response.text();
    const data: AllSettingsResponse = text ? JSON.parse(text) : { success: true };

    return data;
  } catch (error) {
    console.error("Error saving all settings:", error);
    throw error;
  }
}

/**
 * Fetches all settings from /settings/all endpoint
 * @returns Promise with all settings response
 */
export async function getAllSettings(): Promise<AllSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/settings`;

    const response = await authenticatedFetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      if (response.status === 404) {
        // Return default settings if not found
        return {
          success: true,
          data: getDefaultAllSettings(),
        };
      }
      throw new Error(`Failed to fetch settings: ${response.statusText}`);
    }

    const text = await response.text();
    const data: AllSettingsResponse = text ? JSON.parse(text) : { success: true };

    return data;
  } catch (error) {
    console.error("Error fetching all settings:", error);
    throw error;
  }
}

/**
 * Returns default all settings
 */
export function getDefaultAllSettings(): AllSettingsRequest {
  return {
    invoice: {
      invoiceEnableType: false,
      invoiceDefaultType: "general",
      customTypeNames: {},
      invoiceEnableReference: false,
      invoiceEnableSalesman: false,
      invoiceTaxInclusive: false,
      invoiceShowBeforeTax: true,
      invoiceEnableBeforeTaxDiscount1: false,
      invoiceEnableBeforeTaxDiscount2: false,
      invoiceEnableBeforeTaxAdjustment: false,
      invoiceEnableBeforeTaxAddition: false,
      showGstType: true,
      invoiceGstType: "state",
      showGstPercent: true,
      invoiceGstPercent: "0.00",
      invoiceEstimatePercent: "0.00",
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
    },
    print: {
      printCompanyName: "",
      printCompanyLogo: "",
      printCompanyAddress: "",
      printCompanyEmail: "",
      printCompanyPhone: "",
      printCompanyGstNumber: "",
      printPaperSize: "A4",
      printOrientation: "portrait",
      printCompanyNameTextSize: "medium",
      printInvoiceTextSize: "medium",
      printRepeatHeader: true,
      printRegularPrinterDefault: false,
    },
    paymentMethods: {
      paymentMethodEnableUPI: false,
      paymentMethodEnableCard: false,
      paymentMethodEnableCash: false,
      paymentMethodEnableCheque: false,
      paymentMethodEnableBNPL: false,
      paymentMethodCustomMethods: [],
    },
  };
}
