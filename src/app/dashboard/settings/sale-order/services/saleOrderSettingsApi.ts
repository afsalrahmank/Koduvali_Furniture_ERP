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
export interface SaleOrderSettingsApiResponse {
  salesOrderEnableType?: boolean;
  salesOrderDefaultType?: string;
  salesOrderCustomTypeNames?: {
    [key: string]: string;
  } | null;
  salesOrderEnableReference?: boolean;
  salesOrderEnableSalesman?: boolean;
  salesOrderTaxInclusive?: boolean;
  salesOrderShowBeforeTax?: boolean;
  salesOrderEnableBeforeTaxDiscount1?: boolean;
  salesOrderEnableBeforeTaxDiscount2?: boolean;
  salesOrderEnableBeforeTaxAdjustment?: boolean;
  salesOrderEnableBeforeTaxAddition?: boolean;
  salesOrderShowGstType?: boolean;
  salesOrderShowGstPercent?: boolean;
  salesOrderGstType?: "state" | "central";
  salesOrderGstPercent?: string | number;
  salesOrderEstimatePercent?: string | number;
  salesOrderShowAfterTax?: boolean;
  salesOrderEnableAfterTaxDiscount1?: boolean;
  salesOrderEnableAfterTaxDiscount2?: boolean;
  salesOrderEnableAfterTaxAdjustment?: boolean;
  salesOrderEnableAfterTaxAddition?: boolean;
  salesOrderEnableFreightAmount?: boolean;
  salesOrderEnableSaleNote?: boolean;
  salesOrderEnableReturnOption?: boolean;
  salesOrderEnableInstantPurchase?: boolean;
  salesOrderEnableReturnRef?: boolean;
  salesOrderMarginPercent?: string | number;
  salesOrderShowSalesmanName?: boolean;
  salesOrderShowSalesmanCode?: boolean;
  salesOrderEnableBeforeTaxDiscountAndAdjustment?: boolean;
  salesOrderEnableAfterTaxDiscountAndAdjustment?: boolean;
  salesOrderItemColumnVisibility?: SalesInvoiceItemColumnVisibility | null;
  salesOrderPaymentMethodEnableUPI?: boolean;
  salesOrderPaymentMethodEnableCard?: boolean;
  salesOrderPaymentMethodEnableCash?: boolean;
  salesOrderPaymentMethodEnableCheque?: boolean;
  salesOrderPaymentMethodEnableBNPL?: boolean;
  salesOrderPaymentMethodCustomMethods?: string[] | null;
  salesOrderTemplate?: string | null;
  salesOrderPrimaryColor?: string | null;
  salesOrderPaperType?: "regular" | "thermal" | null;
  salesOrderExtraSpaceTop?: number;
  salesOrderEndingNote?: string | null;
  salesOrderPrintTableColumns?: {
    [key: string]: boolean;
  } | null;
  saleOrderPrintCompanyName?: string | null;
  saleOrderShowCompanyName?: boolean;
  saleOrderPrintCompanyLogo?: string | null;
  saleOrderShowCompanyLogo?: boolean;
  saleOrderPrintCompanyAddress?: string | null;
  saleOrderShowCompanyAddress?: boolean;
  saleOrderPrintCompanyEmail?: string | null;
  saleOrderShowCompanyEmail?: boolean;
  saleOrderPrintCompanyPhone?: string | null;
  saleOrderShowCompanyPhone?: boolean;
  saleOrderPrintCompanyGstNumber?: string | null;
  saleOrderShowCompanyGstNumber?: boolean;
}

// Sale order settings request interface matching UI state
export interface SaleOrderSettingsRequest {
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
  salesOrderShowGstType: boolean;
  salesOrderShowGstPercent: boolean;
  salesOrderGstType: "state" | "central";
  salesOrderGstPercent: number;
  salesOrderEstimatePercent: number;
  salesOrderShowAfterTax: boolean;
  salesOrderEnableAfterTaxDiscount1: boolean;
  salesOrderEnableAfterTaxDiscount2: boolean;
  salesOrderEnableAfterTaxAdjustment: boolean;
  salesOrderEnableAfterTaxAddition: boolean;
  salesOrderEnableFreightAmount: boolean;
  salesOrderEnableSaleNote: boolean;
  salesOrderEnableReturnOption?: boolean;
  salesOrderEnableInstantPurchase?: boolean;
  salesOrderEnableReturnRef?: boolean;
  salesOrderMarginPercent?: number;
  salesOrderShowSalesmanName?: boolean;
  salesOrderShowSalesmanCode?: boolean;
  salesOrderEnableBeforeTaxDiscountAndAdjustment?: boolean;
  salesOrderEnableAfterTaxDiscountAndAdjustment?: boolean;
  salesOrderItemColumnVisibility?: SalesInvoiceItemColumnVisibility;
  salesOrderPaymentMethodEnableUPI?: boolean;
  salesOrderPaymentMethodEnableCard?: boolean;
  salesOrderPaymentMethodEnableCash?: boolean;
  salesOrderPaymentMethodEnableCheque?: boolean;
  salesOrderPaymentMethodEnableBNPL?: boolean;
  salesOrderPaymentMethodCustomMethods?: string[];
  salesOrderTemplate?: string;
  salesOrderPrimaryColor?: string;
  salesOrderPaperType?: "regular" | "thermal";
  salesOrderExtraSpaceTop?: number;
  salesOrderEndingNote?: string;
  salesOrderPrintTableColumns?: {
    [key: string]: boolean;
  };
  saleOrderPrintCompanyName?: string;
  saleOrderShowCompanyName?: boolean;
  saleOrderPrintCompanyLogo?: string;
  saleOrderShowCompanyLogo?: boolean;
  saleOrderPrintCompanyAddress?: string;
  saleOrderShowCompanyAddress?: boolean;
  saleOrderPrintCompanyEmail?: string;
  saleOrderShowCompanyEmail?: boolean;
  saleOrderPrintCompanyPhone?: string;
  saleOrderShowCompanyPhone?: boolean;
  saleOrderPrintCompanyGstNumber?: string;
  saleOrderShowCompanyGstNumber?: boolean;
}

export interface SaleOrderSettingsResponse {
  success: boolean;
  message?: string;
  data?: SaleOrderSettingsRequest | SaleOrderSettingsApiResponse;
  [key: string]: unknown;
}

/**
 * Maps API response format to UI format
 */
export function mapApiToUi(
  apiData: SaleOrderSettingsApiResponse
): SaleOrderSettingsRequest {
  // Convert string percentages to numbers
  const gstPercent =
    typeof apiData.salesOrderGstPercent === "string"
      ? parseFloat(apiData.salesOrderGstPercent) || 0
      : apiData.salesOrderGstPercent ?? 0;

  const estimatePercent =
    typeof apiData.salesOrderEstimatePercent === "string"
      ? parseFloat(apiData.salesOrderEstimatePercent) || 0
      : apiData.salesOrderEstimatePercent ?? 0;

  const marginPercent =
    typeof apiData.salesOrderMarginPercent === "string"
      ? parseFloat(apiData.salesOrderMarginPercent) || 0
      : apiData.salesOrderMarginPercent ?? 0;

  return {
    salesOrderEnableType: apiData.salesOrderEnableType ?? false,
    salesOrderDefaultType: apiData.salesOrderDefaultType ?? "general",
    salesOrderCustomTypeNames: apiData.salesOrderCustomTypeNames ?? {},
    salesOrderEnableReference: apiData.salesOrderEnableReference ?? false,
    salesOrderEnableSalesman: apiData.salesOrderEnableSalesman ?? false,
    salesOrderTaxInclusive: apiData.salesOrderTaxInclusive ?? false,
    salesOrderShowBeforeTax: apiData.salesOrderShowBeforeTax ?? true,
    salesOrderEnableBeforeTaxDiscount1:
      apiData.salesOrderEnableBeforeTaxDiscount1 ?? false,
    salesOrderEnableBeforeTaxDiscount2:
      apiData.salesOrderEnableBeforeTaxDiscount2 ?? false,
    salesOrderEnableBeforeTaxAdjustment:
      apiData.salesOrderEnableBeforeTaxAdjustment ?? false,
    salesOrderEnableBeforeTaxAddition:
      apiData.salesOrderEnableBeforeTaxAddition ?? false,
    salesOrderShowGstType: apiData.salesOrderShowGstType ?? true,
    salesOrderShowGstPercent: apiData.salesOrderShowGstPercent ?? true,
    salesOrderGstType: apiData.salesOrderGstType ?? "state",
    salesOrderGstPercent: gstPercent,
    salesOrderEstimatePercent: estimatePercent,
    salesOrderShowAfterTax: apiData.salesOrderShowAfterTax ?? true,
    salesOrderEnableAfterTaxDiscount1:
      apiData.salesOrderEnableAfterTaxDiscount1 ?? false,
    salesOrderEnableAfterTaxDiscount2:
      apiData.salesOrderEnableAfterTaxDiscount2 ?? false,
    salesOrderEnableAfterTaxAdjustment:
      apiData.salesOrderEnableAfterTaxAdjustment ?? false,
    salesOrderEnableAfterTaxAddition:
      apiData.salesOrderEnableAfterTaxAddition ?? false,
    salesOrderEnableFreightAmount:
      apiData.salesOrderEnableFreightAmount ?? false,
    salesOrderEnableSaleNote: apiData.salesOrderEnableSaleNote ?? false,
    salesOrderEnableReturnOption: apiData.salesOrderEnableReturnOption ?? false,
    salesOrderEnableInstantPurchase:
      apiData.salesOrderEnableInstantPurchase ?? false,
    salesOrderEnableReturnRef: apiData.salesOrderEnableReturnRef ?? false,
    salesOrderMarginPercent: marginPercent,
    salesOrderShowSalesmanName: apiData.salesOrderShowSalesmanName ?? false,
    salesOrderShowSalesmanCode: apiData.salesOrderShowSalesmanCode ?? false,
    salesOrderEnableBeforeTaxDiscountAndAdjustment:
      apiData.salesOrderEnableBeforeTaxDiscountAndAdjustment ?? false,
    salesOrderEnableAfterTaxDiscountAndAdjustment:
      apiData.salesOrderEnableAfterTaxDiscountAndAdjustment ?? false,
    salesOrderItemColumnVisibility:
      apiData.salesOrderItemColumnVisibility ?? undefined,
    salesOrderPaymentMethodEnableUPI: apiData.salesOrderPaymentMethodEnableUPI ?? false,
    salesOrderPaymentMethodEnableCard: apiData.salesOrderPaymentMethodEnableCard ?? false,
    salesOrderPaymentMethodEnableCash: apiData.salesOrderPaymentMethodEnableCash ?? false,
    salesOrderPaymentMethodEnableCheque: apiData.salesOrderPaymentMethodEnableCheque ?? false,
    salesOrderPaymentMethodEnableBNPL: apiData.salesOrderPaymentMethodEnableBNPL ?? false,
    salesOrderPaymentMethodCustomMethods: apiData.salesOrderPaymentMethodCustomMethods ?? [],
    salesOrderTemplate: apiData.salesOrderTemplate ?? undefined,
    salesOrderPrimaryColor: apiData.salesOrderPrimaryColor ?? undefined,
    salesOrderPaperType: apiData.salesOrderPaperType ?? undefined,
    salesOrderExtraSpaceTop: apiData.salesOrderExtraSpaceTop ?? 0,
    salesOrderEndingNote: apiData.salesOrderEndingNote ?? undefined,
    salesOrderPrintTableColumns: apiData.salesOrderPrintTableColumns ?? undefined,
    saleOrderPrintCompanyName: apiData.saleOrderPrintCompanyName ?? undefined,
    saleOrderShowCompanyName: apiData.saleOrderShowCompanyName ?? false,
    saleOrderPrintCompanyLogo: apiData.saleOrderPrintCompanyLogo ?? undefined,
    saleOrderShowCompanyLogo: apiData.saleOrderShowCompanyLogo ?? false,
    saleOrderPrintCompanyAddress: apiData.saleOrderPrintCompanyAddress ?? undefined,
    saleOrderShowCompanyAddress: apiData.saleOrderShowCompanyAddress ?? false,
    saleOrderPrintCompanyEmail: apiData.saleOrderPrintCompanyEmail ?? undefined,
    saleOrderShowCompanyEmail: apiData.saleOrderShowCompanyEmail ?? false,
    saleOrderPrintCompanyPhone: apiData.saleOrderPrintCompanyPhone ?? undefined,
    saleOrderShowCompanyPhone: apiData.saleOrderShowCompanyPhone ?? false,
    saleOrderPrintCompanyGstNumber: apiData.saleOrderPrintCompanyGstNumber ?? undefined,
    saleOrderShowCompanyGstNumber: apiData.saleOrderShowCompanyGstNumber ?? false,
  };
}

/**
 * Maps UI format to API request format
 */
export function mapUiToApi(uiData: SaleOrderSettingsRequest): Partial<SaleOrderSettingsApiResponse> {
  const gstPercent = Math.max(
    0,
    Math.min(100, Number(uiData.salesOrderGstPercent) || 0)
  );
  const estimatePercent = Math.max(
    0,
    Math.min(100, Number(uiData.salesOrderEstimatePercent) || 0)
  );
  const marginPercent = Math.max(
    0,
    Math.min(100, Number(uiData.salesOrderMarginPercent) || 0)
  );

  return {
    salesOrderEnableType: uiData.salesOrderEnableType,
    salesOrderDefaultType: uiData.salesOrderDefaultType,
    salesOrderCustomTypeNames: uiData.salesOrderCustomTypeNames,
    salesOrderEnableReference: uiData.salesOrderEnableReference,
    salesOrderEnableSalesman: uiData.salesOrderEnableSalesman,
    salesOrderTaxInclusive: uiData.salesOrderTaxInclusive,
    salesOrderShowBeforeTax: uiData.salesOrderShowBeforeTax,
    salesOrderEnableBeforeTaxDiscount1:
      uiData.salesOrderEnableBeforeTaxDiscount1,
    salesOrderEnableBeforeTaxDiscount2:
      uiData.salesOrderEnableBeforeTaxDiscount2,
    salesOrderEnableBeforeTaxAdjustment:
      uiData.salesOrderEnableBeforeTaxAdjustment,
    salesOrderEnableBeforeTaxAddition:
      uiData.salesOrderEnableBeforeTaxAddition,
    salesOrderShowGstType: uiData.salesOrderShowGstType,
    salesOrderShowGstPercent: uiData.salesOrderShowGstPercent,
    salesOrderGstType: uiData.salesOrderGstType,
    salesOrderGstPercent: gstPercent,
    salesOrderEstimatePercent: estimatePercent,
    salesOrderShowAfterTax: uiData.salesOrderShowAfterTax,
    salesOrderEnableAfterTaxDiscount1:
      uiData.salesOrderEnableAfterTaxDiscount1,
    salesOrderEnableAfterTaxDiscount2:
      uiData.salesOrderEnableAfterTaxDiscount2,
    salesOrderEnableAfterTaxAdjustment:
      uiData.salesOrderEnableAfterTaxAdjustment,
    salesOrderEnableAfterTaxAddition:
      uiData.salesOrderEnableAfterTaxAddition,
    salesOrderEnableFreightAmount: uiData.salesOrderEnableFreightAmount,
    salesOrderEnableSaleNote: uiData.salesOrderEnableSaleNote,
    salesOrderEnableReturnOption: uiData.salesOrderEnableReturnOption,
    salesOrderEnableInstantPurchase: uiData.salesOrderEnableInstantPurchase,
    salesOrderEnableReturnRef: uiData.salesOrderEnableReturnRef,
    salesOrderMarginPercent: marginPercent,
    salesOrderShowSalesmanName: uiData.salesOrderShowSalesmanName,
    salesOrderShowSalesmanCode: uiData.salesOrderShowSalesmanCode,
    salesOrderEnableBeforeTaxDiscountAndAdjustment:
      uiData.salesOrderEnableBeforeTaxDiscountAndAdjustment,
    salesOrderEnableAfterTaxDiscountAndAdjustment:
      uiData.salesOrderEnableAfterTaxDiscountAndAdjustment,
    salesOrderItemColumnVisibility: uiData.salesOrderItemColumnVisibility,
    salesOrderPaymentMethodEnableUPI: uiData.salesOrderPaymentMethodEnableUPI,
    salesOrderPaymentMethodEnableCard: uiData.salesOrderPaymentMethodEnableCard,
    salesOrderPaymentMethodEnableCash: uiData.salesOrderPaymentMethodEnableCash,
    salesOrderPaymentMethodEnableCheque: uiData.salesOrderPaymentMethodEnableCheque,
    salesOrderPaymentMethodEnableBNPL: uiData.salesOrderPaymentMethodEnableBNPL,
    salesOrderPaymentMethodCustomMethods: uiData.salesOrderPaymentMethodCustomMethods,
    salesOrderTemplate: uiData.salesOrderTemplate,
    salesOrderPrimaryColor: uiData.salesOrderPrimaryColor,
    salesOrderPaperType: uiData.salesOrderPaperType,
    salesOrderExtraSpaceTop: uiData.salesOrderExtraSpaceTop,
    salesOrderEndingNote: uiData.salesOrderEndingNote,
    salesOrderPrintTableColumns: uiData.salesOrderPrintTableColumns,
    saleOrderPrintCompanyName: uiData.saleOrderPrintCompanyName,
    saleOrderShowCompanyName: uiData.saleOrderShowCompanyName,
    saleOrderPrintCompanyLogo: uiData.saleOrderPrintCompanyLogo,
    saleOrderShowCompanyLogo: uiData.saleOrderShowCompanyLogo,
    saleOrderPrintCompanyAddress: uiData.saleOrderPrintCompanyAddress,
    saleOrderShowCompanyAddress: uiData.saleOrderShowCompanyAddress,
    saleOrderPrintCompanyEmail: uiData.saleOrderPrintCompanyEmail,
    saleOrderShowCompanyEmail: uiData.saleOrderShowCompanyEmail,
    saleOrderPrintCompanyPhone: uiData.saleOrderPrintCompanyPhone,
    saleOrderShowCompanyPhone: uiData.saleOrderShowCompanyPhone,
    saleOrderPrintCompanyGstNumber: uiData.saleOrderPrintCompanyGstNumber,
    saleOrderShowCompanyGstNumber: uiData.saleOrderShowCompanyGstNumber,
  };
}

/**
 * Fetches sale order settings from /settings/sale/order endpoint
 */
export async function getSaleOrderSettings(): Promise<SaleOrderSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/settings/sale/order`;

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
        `Failed to fetch sale order settings: ${response.statusText}`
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
    const data: SaleOrderSettingsResponse = isWrapped
      ? (rawData as SaleOrderSettingsResponse)
      : { success: true, data: rawData as SaleOrderSettingsApiResponse };

    return data;
  } catch (error) {
    console.error("Error fetching sale order settings:", error);
    throw error;
  }
}

/**
 * Saves sale order settings to /settings/sales-order endpoint
 */
export async function saveSaleOrderSettings(
  settings: SaleOrderSettingsRequest
): Promise<SaleOrderSettingsResponse> {
  try {
    const url = `${API_BASE_URL}/settings/sales-order`;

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
        `Failed to save sale order settings: ${response.statusText}`
      );
    }

    const text = await response.text();
    const data: SaleOrderSettingsResponse = text ? JSON.parse(text) : { success: true };
    return data;
  } catch (error) {
    console.error("Error saving sale order settings:", error);
    throw error;
  }
}
