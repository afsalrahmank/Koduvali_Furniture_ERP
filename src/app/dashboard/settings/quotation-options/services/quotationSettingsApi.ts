import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://aibillo-backend-1.onrender.com"
).replace(/\/+$/, "");

export interface SalesInvoiceItemColumnVisibility {
  columnOrder: {
    [key: string]: string;
  };
  columnVisibility: {
    [key: string]: boolean;
  };
}

// API response interface matching actual GET API structure
export interface SaleQuotationSettingsApiResponse {
  salesQuotationEnableType?: boolean;
  salesQuotationDefaultType?: string;
  salesQuotationCustomTypeNames?: {
    [key: string]: string;
  } | null;
  salesQuotationEnableReference?: boolean;
  salesQuotationEnableSalesman?: boolean;
  salesQuotationTaxInclusive?: boolean;
  salesQuotationShowBeforeTax?: boolean;
  salesQuotationEnableBeforeTaxDiscount1?: boolean;
  salesQuotationEnableBeforeTaxDiscount2?: boolean;
  salesQuotationEnableBeforeTaxAdjustment?: boolean;
  salesQuotationEnableBeforeTaxAddition?: boolean;
  salesQuotationGstType?: "state" | "central";
  salesQuotationShowGstType?: boolean;
  salesQuotationGstPercent?: string | number;
  salesQuotationShowGstPercent?: boolean;
  salesQuotationEstimatePercent?: string | number;
  salesQuotationShowAfterTax?: boolean;
  salesQuotationEnableAfterTaxDiscount1?: boolean;
  salesQuotationEnableAfterTaxDiscount2?: boolean;
  salesQuotationEnableAfterTaxAdjustment?: boolean;
  salesQuotationEnableAfterTaxAddition?: boolean;
  salesQuotationEnableFreightAmount?: boolean;
  salesQuotationEnableSaleNote?: boolean;
  salesQuotationItemColumnVisibility?: SalesInvoiceItemColumnVisibility | null;
  salesQuotationPaymentMethodEnableUPI?: boolean;
  salesQuotationPaymentMethodEnableCard?: boolean;
  salesQuotationPaymentMethodEnableCash?: boolean;
  salesQuotationPaymentMethodEnableCheque?: boolean;
  salesQuotationPaymentMethodEnableBNPL?: boolean;
  salesQuotationPaymentMethodCustomMethods?: string[] | null;
  salesQuotationTemplate?: string | null;
  salesQuotationPrimaryColor?: string | null;
  salesQuotationPaperType?: "regular" | "thermal" | null;
  salesQuotationExtraSpaceTop?: number;
  salesQuotationEndingNote?: string | null;
  salesQuotationPrintTableColumns?: {
    [key: string]: boolean;
  } | null;
  saleQuotationPrintCompanyName?: string | null;
  saleQuotationShowCompanyName?: boolean;
  saleQuotationPrintCompanyLogo?: string | null;
  saleQuotationShowCompanyLogo?: boolean;
  saleQuotationPrintCompanyAddress?: string | null;
  saleQuotationShowCompanyAddress?: boolean;
  saleQuotationPrintCompanyEmail?: string | null;
  saleQuotationShowCompanyEmail?: boolean;
  saleQuotationPrintCompanyPhone?: string | null;
  saleQuotationShowCompanyPhone?: boolean;
  saleQuotationPrintCompanyGstNumber?: string | null;
  saleQuotationShowCompanyGstNumber?: boolean;
}

// Sale quotation settings request interface matching UI state
export interface SaleQuotationSettingsRequest {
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
  salesQuotationShowGstType: boolean;
  salesQuotationShowGstPercent: boolean;
  salesQuotationGstType: "state" | "central";
  salesQuotationGstPercent: number;
  salesQuotationEstimatePercent: number;
  salesQuotationShowAfterTax: boolean;
  salesQuotationEnableAfterTaxDiscount1: boolean;
  salesQuotationEnableAfterTaxDiscount2: boolean;
  salesQuotationEnableAfterTaxAdjustment: boolean;
  salesQuotationEnableAfterTaxAddition: boolean;
  salesQuotationEnableFreightAmount: boolean;
  salesQuotationEnableSaleNote: boolean;
  salesQuotationItemColumnVisibility?: SalesInvoiceItemColumnVisibility;
  salesQuotationPaymentMethodEnableUPI?: boolean;
  salesQuotationPaymentMethodEnableCard?: boolean;
  salesQuotationPaymentMethodEnableCash?: boolean;
  salesQuotationPaymentMethodEnableCheque?: boolean;
  salesQuotationPaymentMethodEnableBNPL?: boolean;
  salesQuotationPaymentMethodCustomMethods?: string[];
  salesQuotationTemplate?: string;
  salesQuotationPrimaryColor?: string;
  salesQuotationPaperType?: "regular" | "thermal";
  salesQuotationExtraSpaceTop?: number;
  salesQuotationEndingNote?: string;
  salesQuotationPrintTableColumns?: {
    [key: string]: boolean;
  };
  saleQuotationPrintCompanyName?: string;
  saleQuotationShowCompanyName?: boolean;
  saleQuotationPrintCompanyLogo?: string;
  saleQuotationShowCompanyLogo?: boolean;
  saleQuotationPrintCompanyAddress?: string;
  saleQuotationShowCompanyAddress?: boolean;
  saleQuotationPrintCompanyEmail?: string;
  saleQuotationShowCompanyEmail?: boolean;
  saleQuotationPrintCompanyPhone?: string;
  saleQuotationShowCompanyPhone?: boolean;
  saleQuotationPrintCompanyGstNumber?: string;
  saleQuotationShowCompanyGstNumber?: boolean;
}

export interface SaleQuotationSettingsResponse {
  success: boolean;
  message?: string;
  data?: SaleQuotationSettingsRequest | SaleQuotationSettingsApiResponse;
  [key: string]: unknown;
}

/**
 * Maps API response format to UI format
 */
export function mapApiToUi(
  apiData: SaleQuotationSettingsApiResponse
): SaleQuotationSettingsRequest {
  // Convert string percentages to numbers
  const gstPercent =
    typeof apiData.salesQuotationGstPercent === "string"
      ? parseFloat(apiData.salesQuotationGstPercent) || 0
      : apiData.salesQuotationGstPercent ?? 0;

  const estimatePercent =
    typeof apiData.salesQuotationEstimatePercent === "string"
      ? parseFloat(apiData.salesQuotationEstimatePercent) || 0
      : apiData.salesQuotationEstimatePercent ?? 0;

  return {
    salesQuotationEnableType: apiData.salesQuotationEnableType ?? false,
    salesQuotationDefaultType: apiData.salesQuotationDefaultType ?? "general",
    salesQuotationCustomTypeNames: apiData.salesQuotationCustomTypeNames ?? {},
    salesQuotationEnableReference: apiData.salesQuotationEnableReference ?? false,
    salesQuotationEnableSalesman: apiData.salesQuotationEnableSalesman ?? false,
    salesQuotationTaxInclusive: apiData.salesQuotationTaxInclusive ?? false,
    salesQuotationShowBeforeTax: apiData.salesQuotationShowBeforeTax ?? true,
    salesQuotationEnableBeforeTaxDiscount1:
      apiData.salesQuotationEnableBeforeTaxDiscount1 ?? false,
    salesQuotationEnableBeforeTaxDiscount2:
      apiData.salesQuotationEnableBeforeTaxDiscount2 ?? false,
    salesQuotationEnableBeforeTaxAdjustment:
      apiData.salesQuotationEnableBeforeTaxAdjustment ?? false,
    salesQuotationEnableBeforeTaxAddition:
      apiData.salesQuotationEnableBeforeTaxAddition ?? false,
    salesQuotationShowGstType: apiData.salesQuotationShowGstType ?? true,
    salesQuotationShowGstPercent: apiData.salesQuotationShowGstPercent ?? true,
    salesQuotationGstType: apiData.salesQuotationGstType ?? "state",
    salesQuotationGstPercent: gstPercent,
    salesQuotationEstimatePercent: estimatePercent,
    salesQuotationShowAfterTax: apiData.salesQuotationShowAfterTax ?? true,
    salesQuotationEnableAfterTaxDiscount1:
      apiData.salesQuotationEnableAfterTaxDiscount1 ?? false,
    salesQuotationEnableAfterTaxDiscount2:
      apiData.salesQuotationEnableAfterTaxDiscount2 ?? false,
    salesQuotationEnableAfterTaxAdjustment:
      apiData.salesQuotationEnableAfterTaxAdjustment ?? false,
    salesQuotationEnableAfterTaxAddition:
      apiData.salesQuotationEnableAfterTaxAddition ?? false,
    salesQuotationEnableFreightAmount:
      apiData.salesQuotationEnableFreightAmount ?? false,
    salesQuotationEnableSaleNote: apiData.salesQuotationEnableSaleNote ?? false,
    salesQuotationItemColumnVisibility:
      apiData.salesQuotationItemColumnVisibility ?? undefined,
    salesQuotationPaymentMethodEnableUPI: apiData.salesQuotationPaymentMethodEnableUPI ?? false,
    salesQuotationPaymentMethodEnableCard: apiData.salesQuotationPaymentMethodEnableCard ?? false,
    salesQuotationPaymentMethodEnableCash: apiData.salesQuotationPaymentMethodEnableCash ?? false,
    salesQuotationPaymentMethodEnableCheque: apiData.salesQuotationPaymentMethodEnableCheque ?? false,
    salesQuotationPaymentMethodEnableBNPL: apiData.salesQuotationPaymentMethodEnableBNPL ?? false,
    salesQuotationPaymentMethodCustomMethods: apiData.salesQuotationPaymentMethodCustomMethods ?? [],
    salesQuotationTemplate: apiData.salesQuotationTemplate ?? undefined,
    salesQuotationPrimaryColor: apiData.salesQuotationPrimaryColor ?? undefined,
    salesQuotationPaperType: apiData.salesQuotationPaperType ?? undefined,
    salesQuotationExtraSpaceTop: apiData.salesQuotationExtraSpaceTop ?? 0,
    salesQuotationEndingNote: apiData.salesQuotationEndingNote ?? undefined,
    salesQuotationPrintTableColumns: apiData.salesQuotationPrintTableColumns ?? undefined,
    saleQuotationPrintCompanyName: apiData.saleQuotationPrintCompanyName ?? undefined,
    saleQuotationShowCompanyName: apiData.saleQuotationShowCompanyName ?? false,
    saleQuotationPrintCompanyLogo: apiData.saleQuotationPrintCompanyLogo ?? undefined,
    saleQuotationShowCompanyLogo: apiData.saleQuotationShowCompanyLogo ?? false,
    saleQuotationPrintCompanyAddress: apiData.saleQuotationPrintCompanyAddress ?? undefined,
    saleQuotationShowCompanyAddress: apiData.saleQuotationShowCompanyAddress ?? false,
    saleQuotationPrintCompanyEmail: apiData.saleQuotationPrintCompanyEmail ?? undefined,
    saleQuotationShowCompanyEmail: apiData.saleQuotationShowCompanyEmail ?? false,
    saleQuotationPrintCompanyPhone: apiData.saleQuotationPrintCompanyPhone ?? undefined,
    saleQuotationShowCompanyPhone: apiData.saleQuotationShowCompanyPhone ?? false,
    saleQuotationPrintCompanyGstNumber: apiData.saleQuotationPrintCompanyGstNumber ?? undefined,
    saleQuotationShowCompanyGstNumber: apiData.saleQuotationShowCompanyGstNumber ?? false,
  };
}

/**
 * Maps UI format to API request format
 */
export function mapUiToApi(uiData: SaleQuotationSettingsRequest): Partial<SaleQuotationSettingsApiResponse> {
  const gstPercent = Math.max(
    0,
    Math.min(100, Number(uiData.salesQuotationGstPercent) || 0)
  );
  const estimatePercent = Math.max(
    0,
    Math.min(100, Number(uiData.salesQuotationEstimatePercent) || 0)
  );

  return {
    salesQuotationEnableType: uiData.salesQuotationEnableType,
    salesQuotationDefaultType: uiData.salesQuotationDefaultType,
    salesQuotationCustomTypeNames: uiData.salesQuotationCustomTypeNames,
    salesQuotationEnableReference: uiData.salesQuotationEnableReference,
    salesQuotationEnableSalesman: uiData.salesQuotationEnableSalesman,
    salesQuotationTaxInclusive: uiData.salesQuotationTaxInclusive,
    salesQuotationShowBeforeTax: uiData.salesQuotationShowBeforeTax,
    salesQuotationEnableBeforeTaxDiscount1:
      uiData.salesQuotationEnableBeforeTaxDiscount1,
    salesQuotationEnableBeforeTaxDiscount2:
      uiData.salesQuotationEnableBeforeTaxDiscount2,
    salesQuotationEnableBeforeTaxAdjustment:
      uiData.salesQuotationEnableBeforeTaxAdjustment,
    salesQuotationEnableBeforeTaxAddition:
      uiData.salesQuotationEnableBeforeTaxAddition,
    salesQuotationShowGstType: uiData.salesQuotationShowGstType,
    salesQuotationShowGstPercent: uiData.salesQuotationShowGstPercent,
    salesQuotationGstType: uiData.salesQuotationGstType,
    salesQuotationGstPercent: gstPercent,
    salesQuotationEstimatePercent: estimatePercent,
    salesQuotationShowAfterTax: uiData.salesQuotationShowAfterTax,
    salesQuotationEnableAfterTaxDiscount1:
      uiData.salesQuotationEnableAfterTaxDiscount1,
    salesQuotationEnableAfterTaxDiscount2:
      uiData.salesQuotationEnableAfterTaxDiscount2,
    salesQuotationEnableAfterTaxAdjustment:
      uiData.salesQuotationEnableAfterTaxAdjustment,
    salesQuotationEnableAfterTaxAddition:
      uiData.salesQuotationEnableAfterTaxAddition,
    salesQuotationEnableFreightAmount: uiData.salesQuotationEnableFreightAmount,
    salesQuotationEnableSaleNote: uiData.salesQuotationEnableSaleNote,
    salesQuotationItemColumnVisibility: uiData.salesQuotationItemColumnVisibility,
    salesQuotationPaymentMethodEnableUPI: uiData.salesQuotationPaymentMethodEnableUPI,
    salesQuotationPaymentMethodEnableCard: uiData.salesQuotationPaymentMethodEnableCard,
    salesQuotationPaymentMethodEnableCash: uiData.salesQuotationPaymentMethodEnableCash,
    salesQuotationPaymentMethodEnableCheque: uiData.salesQuotationPaymentMethodEnableCheque,
    salesQuotationPaymentMethodEnableBNPL: uiData.salesQuotationPaymentMethodEnableBNPL,
    salesQuotationPaymentMethodCustomMethods: uiData.salesQuotationPaymentMethodCustomMethods,
    salesQuotationTemplate: uiData.salesQuotationTemplate,
    salesQuotationPrimaryColor: uiData.salesQuotationPrimaryColor,
    salesQuotationPaperType: uiData.salesQuotationPaperType,
    salesQuotationExtraSpaceTop: uiData.salesQuotationExtraSpaceTop,
    salesQuotationEndingNote: uiData.salesQuotationEndingNote,
    salesQuotationPrintTableColumns: uiData.salesQuotationPrintTableColumns,
    saleQuotationPrintCompanyName: uiData.saleQuotationPrintCompanyName,
    saleQuotationShowCompanyName: uiData.saleQuotationShowCompanyName,
    saleQuotationPrintCompanyLogo: uiData.saleQuotationPrintCompanyLogo,
    saleQuotationShowCompanyLogo: uiData.saleQuotationShowCompanyLogo,
    saleQuotationPrintCompanyAddress: uiData.saleQuotationPrintCompanyAddress,
    saleQuotationShowCompanyAddress: uiData.saleQuotationShowCompanyAddress,
    saleQuotationPrintCompanyEmail: uiData.saleQuotationPrintCompanyEmail,
    saleQuotationShowCompanyEmail: uiData.saleQuotationShowCompanyEmail,
    saleQuotationPrintCompanyPhone: uiData.saleQuotationPrintCompanyPhone,
    saleQuotationShowCompanyPhone: uiData.saleQuotationShowCompanyPhone,
    saleQuotationPrintCompanyGstNumber: uiData.saleQuotationPrintCompanyGstNumber,
    saleQuotationShowCompanyGstNumber: uiData.saleQuotationShowCompanyGstNumber,
  };
}

/**
 * Fetches sale quotation settings from /settings/sale/quotation endpoint
 */
export async function getSaleQuotationSettings(): Promise<SaleQuotationSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/settings/sale/quotation`;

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
        return {
          success: true,
          data: undefined,
        };
      }
      throw new Error(
        `Failed to fetch sale quotation settings: ${response.statusText}`
      );
    }

    const text = await response.text();
    if (!text) {
      return { success: true, data: undefined };
    }

    const rawData = JSON.parse(text);

    // Handle both wrapped and direct response formats
    const isWrapped =
      rawData && typeof rawData === "object" && "success" in rawData;
    const data: SaleQuotationSettingsResponse = isWrapped
      ? (rawData as SaleQuotationSettingsResponse)
      : { success: true, data: rawData as SaleQuotationSettingsApiResponse };

    return data;
  } catch (error) {
    console.error("Error fetching sale quotation settings:", error);
    throw error;
  }
}

/**
 * Saves sale quotation settings to /settings/sales-quotation endpoint
 */
export async function saveSaleQuotationSettings(
  settings: SaleQuotationSettingsRequest
): Promise<SaleQuotationSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/settings/sales-quotation`;

    // Map UI format to API format before sending
    const apiFormat = mapUiToApi(settings);

    const response = await authenticatedFetch(url, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(apiFormat),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      if (response.status === 400) {
        const text = await response.text();
        const error = text ? JSON.parse(text) : { message: response.statusText };
        throw new Error(
          Array.isArray(error.message)
            ? error.message.join(", ")
            : error.message
        );
      }
      throw new Error(
        `Failed to save sale quotation settings: ${response.statusText}`
      );
    }

    const text = await response.text();
    const data: SaleQuotationSettingsResponse = text ? JSON.parse(text) : { success: true };
    return data;
  } catch (error) {
    console.error("Error saving sale quotation settings:", error);
    throw error;
  }
}
