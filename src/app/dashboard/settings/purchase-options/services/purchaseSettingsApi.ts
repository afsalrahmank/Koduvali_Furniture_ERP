import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL = (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://aibillo-backend-1.onrender.com"
).replace(/\/+$/, "");

export interface PurchaseInvoiceItemColumnVisibility {
    columnOrder: {
        [key: string]: string;
    };
    columnVisibility: {
        [key: string]: boolean;
    };
}

// API response interface matching actual GET API structure
export interface PurchaseInvoiceSettingsApiResponse {
    purchaseInvoiceEnableType?: boolean;
    purchaseInvoiceDefaultType?: string;
    purchaseInvoiceCustomTypeNames?: {
        [key: string]: string;
    } | null;
    purchaseInvoiceEnableDateChange?: boolean;
    purchaseInvoiceEnableTimeChange?: boolean;
    purchaseInvoiceEnableReference?: boolean;
    purchaseInvoiceEnableSalesman?: boolean;
    purchaseInvoiceTaxInclusive?: boolean;
    purchaseInvoiceShowBeforeTax?: boolean;
    purchaseInvoiceEnableBeforeTaxDiscount1?: boolean;
    purchaseInvoiceEnableBeforeTaxDiscount2?: boolean;
    purchaseInvoiceEnableBeforeTaxAdjustment?: boolean;
    purchaseInvoiceEnableBeforeTaxAddition?: boolean;
    purchaseInvoiceGstType?: "state" | "central";
    purchaseInvoiceShowGstType?: boolean;
    purchaseInvoiceGstPercent?: string | number;
    purchaseInvoiceShowGstPercent?: boolean;
    purchaseInvoiceEstimatePercent?: string | number;
    purchaseInvoiceShowAfterTax?: boolean;
    purchaseInvoiceEnableAfterTaxDiscount1?: boolean;
    purchaseInvoiceEnableAfterTaxDiscount2?: boolean;
    purchaseInvoiceEnableAfterTaxAdjustment?: boolean;
    purchaseInvoiceEnableAfterTaxAddition?: boolean;
    purchaseInvoiceEnableFreightAmount?: boolean;
    purchaseInvoiceEnablePurchaseNote?: boolean;
    purchaseInvoiceEnableReturnOption?: boolean;
    purchaseInvoiceEnableReturnRef?: boolean;
    purchaseInvoiceEnableUnknownItem?: boolean;
    purchaseInvoiceItemColumnVisibility?: PurchaseInvoiceItemColumnVisibility | null;
    purchaseInvoicePaymentMethodEnableUPI?: boolean;
    purchaseInvoicePaymentMethodEnableCard?: boolean;
    purchaseInvoicePaymentMethodEnableCash?: boolean;
    purchaseInvoicePaymentMethodEnableCheque?: boolean;
    purchaseInvoicePaymentMethodEnableBNPL?: boolean;
    purchaseInvoicePaymentMethodCustomMethods?: string[] | null;
    salesOrderPaymentMethodEnableUPI?: boolean;
    salesOrderPaymentMethodEnableCard?: boolean;
    salesOrderPaymentMethodEnableCash?: boolean;
    salesOrderPaymentMethodEnableCheque?: boolean;
    salesOrderPaymentMethodEnableBNPL?: boolean;
    salesOrderPaymentMethodCustomMethods?: string[] | null;
    purchaseInvoiceTemplate?: string | null;
    purchaseInvoicePrimaryColor?: string | null;
    purchaseInvoicePaperType?: "regular" | "thermal" | null;
    purchaseInvoiceExtraSpaceTop?: number;
    purchaseInvoiceEndingNote?: string | null;
    purchaseInvoicePrintTableColumns?: {
        [key: string]: boolean;
    } | null;
    purchaseInvoicePrintCompanyName?: string | null;
    purchaseInvoiceShowCompanyName?: boolean;
    purchaseInvoicePrintCompanyLogo?: string | null;
    purchaseInvoiceShowCompanyLogo?: boolean;
    purchaseInvoicePrintCompanyAddress?: string | null;
    purchaseInvoiceShowCompanyAddress?: boolean;
    purchaseInvoicePrintCompanyEmail?: string | null;
    purchaseInvoiceShowCompanyEmail?: boolean;
    purchaseInvoicePrintCompanyPhone?: string | null;
    purchaseInvoiceShowCompanyPhone?: boolean;
    purchaseInvoicePrintCompanyGstNumber?: string | null;
    purchaseInvoiceShowCompanyGstNumber?: boolean;
}

// Purchase settings request interface matching UI state
export interface PurchaseInvoiceSettingsRequest {
    purchaseInvoiceEnableType: boolean;
    purchaseInvoiceDefaultType: string;
    purchaseInvoiceCustomTypeNames: {
        [key: string]: string;
    };
    purchaseInvoiceEnableDateChange: boolean;
    purchaseInvoiceEnableTimeChange: boolean;
    purchaseInvoiceEnableReference: boolean;
    purchaseInvoiceEnableSalesman: boolean;
    purchaseInvoiceTaxInclusive: boolean;
    purchaseInvoiceShowBeforeTax: boolean;
    purchaseInvoiceEnableBeforeTaxDiscount1: boolean;
    purchaseInvoiceEnableBeforeTaxDiscount2: boolean;
    purchaseInvoiceEnableBeforeTaxAdjustment: boolean;
    purchaseInvoiceEnableBeforeTaxAddition: boolean;
    purchaseInvoiceShowGstType: boolean;
    purchaseInvoiceShowGstPercent: boolean;
    purchaseInvoiceGstType: "state" | "central";
    purchaseInvoiceGstPercent: number;
    purchaseInvoiceEstimatePercent: number;
    purchaseInvoiceShowAfterTax: boolean;
    purchaseInvoiceEnableAfterTaxDiscount1: boolean;
    purchaseInvoiceEnableAfterTaxDiscount2: boolean;
    purchaseInvoiceEnableAfterTaxAdjustment: boolean;
    purchaseInvoiceEnableAfterTaxAddition: boolean;
    purchaseInvoiceEnableFreightAmount: boolean;
    purchaseInvoiceEnablePurchaseNote: boolean;
    purchaseInvoiceEnableReturnOption: boolean;
    purchaseInvoiceEnableReturnRef: boolean;
    purchaseInvoiceEnableUnknownItem: boolean;
    purchaseInvoiceItemColumnVisibility?: PurchaseInvoiceItemColumnVisibility;
    purchaseInvoicePaymentMethodEnableUPI?: boolean;
    purchaseInvoicePaymentMethodEnableCard?: boolean;
    purchaseInvoicePaymentMethodEnableCash?: boolean;
    purchaseInvoicePaymentMethodEnableCheque?: boolean;
    purchaseInvoicePaymentMethodEnableBNPL?: boolean;
    purchaseInvoicePaymentMethodCustomMethods?: string[];
    salesOrderPaymentMethodEnableUPI?: boolean;
    salesOrderPaymentMethodEnableCard?: boolean;
    salesOrderPaymentMethodEnableCash?: boolean;
    salesOrderPaymentMethodEnableCheque?: boolean;
    salesOrderPaymentMethodEnableBNPL?: boolean;
    salesOrderPaymentMethodCustomMethods?: string[];
    purchaseInvoiceTemplate?: string;
    purchaseInvoicePrimaryColor?: string;
    purchaseInvoicePaperType?: "regular" | "thermal";
    purchaseInvoiceExtraSpaceTop?: number;
    purchaseInvoiceEndingNote?: string;
    purchaseInvoicePrintTableColumns?: {
        [key: string]: boolean;
    };
    purchaseInvoicePrintCompanyName?: string;
    purchaseInvoiceShowCompanyName?: boolean;
    purchaseInvoicePrintCompanyLogo?: string;
    purchaseInvoiceShowCompanyLogo?: boolean;
    purchaseInvoicePrintCompanyAddress?: string;
    purchaseInvoiceShowCompanyAddress?: boolean;
    purchaseInvoicePrintCompanyEmail?: string;
    purchaseInvoiceShowCompanyEmail?: boolean;
    purchaseInvoicePrintCompanyPhone?: string;
    purchaseInvoiceShowCompanyPhone?: boolean;
    purchaseInvoicePrintCompanyGstNumber?: string;
    purchaseInvoiceShowCompanyGstNumber?: boolean;
}

export interface PurchaseInvoiceSettingsResponse extends Partial<PurchaseInvoiceSettingsApiResponse> {
    success?: boolean;
    message?: string;
    data?: PurchaseInvoiceSettingsRequest | PurchaseInvoiceSettingsApiResponse;
    [key: string]: unknown;
}

export type PurchaseSettingsResponse = PurchaseInvoiceSettingsResponse;

/**
 * Maps API response format to UI format
 */
export function mapApiToUi(
    apiData: PurchaseInvoiceSettingsApiResponse
): PurchaseInvoiceSettingsRequest {
    // Convert string percentages to numbers
    const gstPercent =
        typeof apiData.purchaseInvoiceGstPercent === "string"
            ? parseFloat(apiData.purchaseInvoiceGstPercent) || 0
            : apiData.purchaseInvoiceGstPercent ?? 0;

    const estimatePercent =
        typeof apiData.purchaseInvoiceEstimatePercent === "string"
            ? parseFloat(apiData.purchaseInvoiceEstimatePercent) || 0
            : apiData.purchaseInvoiceEstimatePercent ?? 0;

    return {
        purchaseInvoiceEnableType: apiData.purchaseInvoiceEnableType ?? false,
        purchaseInvoiceDefaultType: apiData.purchaseInvoiceDefaultType ?? "general",
        purchaseInvoiceCustomTypeNames: apiData.purchaseInvoiceCustomTypeNames ?? {},
        purchaseInvoiceEnableDateChange: apiData.purchaseInvoiceEnableDateChange ?? false,
        purchaseInvoiceEnableTimeChange: apiData.purchaseInvoiceEnableTimeChange ?? false,
        purchaseInvoiceEnableReference: apiData.purchaseInvoiceEnableReference ?? false,
        purchaseInvoiceEnableSalesman: apiData.purchaseInvoiceEnableSalesman ?? false,
        purchaseInvoiceTaxInclusive: apiData.purchaseInvoiceTaxInclusive ?? false,
        purchaseInvoiceShowBeforeTax: apiData.purchaseInvoiceShowBeforeTax ?? true,
        purchaseInvoiceEnableBeforeTaxDiscount1:
            apiData.purchaseInvoiceEnableBeforeTaxDiscount1 ?? false,
        purchaseInvoiceEnableBeforeTaxDiscount2:
            apiData.purchaseInvoiceEnableBeforeTaxDiscount2 ?? false,
        purchaseInvoiceEnableBeforeTaxAdjustment:
            apiData.purchaseInvoiceEnableBeforeTaxAdjustment ?? false,
        purchaseInvoiceEnableBeforeTaxAddition:
            apiData.purchaseInvoiceEnableBeforeTaxAddition ?? false,
        purchaseInvoiceShowGstType: apiData.purchaseInvoiceShowGstType ?? true,
        purchaseInvoiceShowGstPercent: apiData.purchaseInvoiceShowGstPercent ?? true,
        purchaseInvoiceGstType: apiData.purchaseInvoiceGstType ?? "state",
        purchaseInvoiceGstPercent: gstPercent,
        purchaseInvoiceEstimatePercent: estimatePercent,
        purchaseInvoiceShowAfterTax: apiData.purchaseInvoiceShowAfterTax ?? true,
        purchaseInvoiceEnableAfterTaxDiscount1:
            apiData.purchaseInvoiceEnableAfterTaxDiscount1 ?? false,
        purchaseInvoiceEnableAfterTaxDiscount2:
            apiData.purchaseInvoiceEnableAfterTaxDiscount2 ?? false,
        purchaseInvoiceEnableAfterTaxAdjustment:
            apiData.purchaseInvoiceEnableAfterTaxAdjustment ?? false,
        purchaseInvoiceEnableAfterTaxAddition:
            apiData.purchaseInvoiceEnableAfterTaxAddition ?? false,
        purchaseInvoiceEnableFreightAmount:
            apiData.purchaseInvoiceEnableFreightAmount ?? false,
        purchaseInvoiceEnablePurchaseNote: apiData.purchaseInvoiceEnablePurchaseNote ?? false,
        purchaseInvoiceEnableReturnOption: apiData.purchaseInvoiceEnableReturnOption ?? false,
        purchaseInvoiceEnableReturnRef: apiData.purchaseInvoiceEnableReturnRef ?? false,
        purchaseInvoiceEnableUnknownItem: apiData.purchaseInvoiceEnableUnknownItem ?? false,
        purchaseInvoiceItemColumnVisibility:
            apiData.purchaseInvoiceItemColumnVisibility ?? undefined,
        purchaseInvoicePaymentMethodEnableUPI: apiData.purchaseInvoicePaymentMethodEnableUPI ?? false,
        purchaseInvoicePaymentMethodEnableCard: apiData.purchaseInvoicePaymentMethodEnableCard ?? false,
        purchaseInvoicePaymentMethodEnableCash: apiData.purchaseInvoicePaymentMethodEnableCash ?? false,
        purchaseInvoicePaymentMethodEnableCheque: apiData.purchaseInvoicePaymentMethodEnableCheque ?? false,
        purchaseInvoicePaymentMethodEnableBNPL: apiData.purchaseInvoicePaymentMethodEnableBNPL ?? false,
        purchaseInvoicePaymentMethodCustomMethods: apiData.purchaseInvoicePaymentMethodCustomMethods ?? [],
        salesOrderPaymentMethodEnableUPI: apiData.salesOrderPaymentMethodEnableUPI ?? false,
        salesOrderPaymentMethodEnableCard: apiData.salesOrderPaymentMethodEnableCard ?? false,
        salesOrderPaymentMethodEnableCash: apiData.salesOrderPaymentMethodEnableCash ?? false,
        salesOrderPaymentMethodEnableCheque: apiData.salesOrderPaymentMethodEnableCheque ?? false,
        salesOrderPaymentMethodEnableBNPL: apiData.salesOrderPaymentMethodEnableBNPL ?? false,
        salesOrderPaymentMethodCustomMethods: apiData.salesOrderPaymentMethodCustomMethods ?? [],
        purchaseInvoiceTemplate: apiData.purchaseInvoiceTemplate ?? undefined,
        purchaseInvoicePrimaryColor: apiData.purchaseInvoicePrimaryColor ?? undefined,
        purchaseInvoicePaperType: apiData.purchaseInvoicePaperType ?? undefined,
        purchaseInvoiceExtraSpaceTop: apiData.purchaseInvoiceExtraSpaceTop ?? 0,
        purchaseInvoiceEndingNote: apiData.purchaseInvoiceEndingNote ?? undefined,
        purchaseInvoicePrintTableColumns: apiData.purchaseInvoicePrintTableColumns ?? undefined,
        purchaseInvoicePrintCompanyName: apiData.purchaseInvoicePrintCompanyName ?? undefined,
        purchaseInvoiceShowCompanyName: apiData.purchaseInvoiceShowCompanyName ?? false,
        purchaseInvoicePrintCompanyLogo: apiData.purchaseInvoicePrintCompanyLogo ?? undefined,
        purchaseInvoiceShowCompanyLogo: apiData.purchaseInvoiceShowCompanyLogo ?? false,
        purchaseInvoicePrintCompanyAddress: apiData.purchaseInvoicePrintCompanyAddress ?? undefined,
        purchaseInvoiceShowCompanyAddress: apiData.purchaseInvoiceShowCompanyAddress ?? false,
        purchaseInvoicePrintCompanyEmail: apiData.purchaseInvoicePrintCompanyEmail ?? undefined,
        purchaseInvoiceShowCompanyEmail: apiData.purchaseInvoiceShowCompanyEmail ?? false,
        purchaseInvoicePrintCompanyPhone: apiData.purchaseInvoicePrintCompanyPhone ?? undefined,
        purchaseInvoiceShowCompanyPhone: apiData.purchaseInvoiceShowCompanyPhone ?? false,
        purchaseInvoicePrintCompanyGstNumber: apiData.purchaseInvoicePrintCompanyGstNumber ?? undefined,
        purchaseInvoiceShowCompanyGstNumber: apiData.purchaseInvoiceShowCompanyGstNumber ?? false,
    };
}

/**
 * Maps UI format to API request format
 */
export function mapUiToApi(uiData: PurchaseInvoiceSettingsRequest): Partial<PurchaseInvoiceSettingsApiResponse> {
    const gstPercent = Math.max(
        0,
        Math.min(100, Number(uiData.purchaseInvoiceGstPercent) || 0)
    );
    const estimatePercent = Math.max(
        0,
        Math.min(100, Number(uiData.purchaseInvoiceEstimatePercent) || 0)
    );

    return {
        purchaseInvoiceEnableType: uiData.purchaseInvoiceEnableType,
        purchaseInvoiceDefaultType: uiData.purchaseInvoiceDefaultType,
        purchaseInvoiceCustomTypeNames: uiData.purchaseInvoiceCustomTypeNames,
        purchaseInvoiceEnableDateChange: uiData.purchaseInvoiceEnableDateChange,
        purchaseInvoiceEnableTimeChange: uiData.purchaseInvoiceEnableTimeChange,
        purchaseInvoiceEnableReference: uiData.purchaseInvoiceEnableReference,
        purchaseInvoiceEnableSalesman: uiData.purchaseInvoiceEnableSalesman,
        purchaseInvoiceTaxInclusive: uiData.purchaseInvoiceTaxInclusive,
        purchaseInvoiceShowBeforeTax: uiData.purchaseInvoiceShowBeforeTax,
        purchaseInvoiceEnableBeforeTaxDiscount1:
            uiData.purchaseInvoiceEnableBeforeTaxDiscount1,
        purchaseInvoiceEnableBeforeTaxDiscount2:
            uiData.purchaseInvoiceEnableBeforeTaxDiscount2,
        purchaseInvoiceEnableBeforeTaxAdjustment:
            uiData.purchaseInvoiceEnableBeforeTaxAdjustment,
        purchaseInvoiceEnableBeforeTaxAddition:
            uiData.purchaseInvoiceEnableBeforeTaxAddition,
        purchaseInvoiceShowGstType: uiData.purchaseInvoiceShowGstType,
        purchaseInvoiceShowGstPercent: uiData.purchaseInvoiceShowGstPercent,
        purchaseInvoiceGstType: uiData.purchaseInvoiceGstType,
        purchaseInvoiceGstPercent: gstPercent,
        purchaseInvoiceEstimatePercent: estimatePercent,
        purchaseInvoiceShowAfterTax: uiData.purchaseInvoiceShowAfterTax,
        purchaseInvoiceEnableAfterTaxDiscount1:
            uiData.purchaseInvoiceEnableAfterTaxDiscount1,
        purchaseInvoiceEnableAfterTaxDiscount2:
            uiData.purchaseInvoiceEnableAfterTaxDiscount2,
        purchaseInvoiceEnableAfterTaxAdjustment:
            uiData.purchaseInvoiceEnableAfterTaxAdjustment,
        purchaseInvoiceEnableAfterTaxAddition:
            uiData.purchaseInvoiceEnableAfterTaxAddition,
        purchaseInvoiceEnableFreightAmount: uiData.purchaseInvoiceEnableFreightAmount,
        purchaseInvoiceEnablePurchaseNote: uiData.purchaseInvoiceEnablePurchaseNote,
        purchaseInvoiceEnableReturnOption: uiData.purchaseInvoiceEnableReturnOption,
        purchaseInvoiceEnableReturnRef: uiData.purchaseInvoiceEnableReturnRef,
        purchaseInvoiceEnableUnknownItem: uiData.purchaseInvoiceEnableUnknownItem,
        purchaseInvoiceItemColumnVisibility: uiData.purchaseInvoiceItemColumnVisibility,
        purchaseInvoicePaymentMethodEnableUPI: uiData.purchaseInvoicePaymentMethodEnableUPI,
        purchaseInvoicePaymentMethodEnableCard: uiData.purchaseInvoicePaymentMethodEnableCard,
        purchaseInvoicePaymentMethodEnableCash: uiData.purchaseInvoicePaymentMethodEnableCash,
        purchaseInvoicePaymentMethodEnableCheque: uiData.purchaseInvoicePaymentMethodEnableCheque,
        purchaseInvoicePaymentMethodEnableBNPL: uiData.purchaseInvoicePaymentMethodEnableBNPL,
        purchaseInvoicePaymentMethodCustomMethods: uiData.purchaseInvoicePaymentMethodCustomMethods,
        salesOrderPaymentMethodEnableUPI: uiData.salesOrderPaymentMethodEnableUPI,
        salesOrderPaymentMethodEnableCard: uiData.salesOrderPaymentMethodEnableCard,
        salesOrderPaymentMethodEnableCash: uiData.salesOrderPaymentMethodEnableCash,
        salesOrderPaymentMethodEnableCheque: uiData.salesOrderPaymentMethodEnableCheque,
        salesOrderPaymentMethodEnableBNPL: uiData.salesOrderPaymentMethodEnableBNPL,
        salesOrderPaymentMethodCustomMethods: uiData.salesOrderPaymentMethodCustomMethods,
        purchaseInvoiceTemplate: uiData.purchaseInvoiceTemplate,
        purchaseInvoicePrimaryColor: uiData.purchaseInvoicePrimaryColor,
        purchaseInvoicePaperType: uiData.purchaseInvoicePaperType,
        purchaseInvoiceExtraSpaceTop: uiData.purchaseInvoiceExtraSpaceTop,
        purchaseInvoiceEndingNote: uiData.purchaseInvoiceEndingNote,
        purchaseInvoicePrintTableColumns: uiData.purchaseInvoicePrintTableColumns,
        purchaseInvoicePrintCompanyName: uiData.purchaseInvoicePrintCompanyName,
        purchaseInvoiceShowCompanyName: uiData.purchaseInvoiceShowCompanyName,
        purchaseInvoicePrintCompanyLogo: uiData.purchaseInvoicePrintCompanyLogo,
        purchaseInvoiceShowCompanyLogo: uiData.purchaseInvoiceShowCompanyLogo,
        purchaseInvoicePrintCompanyAddress: uiData.purchaseInvoicePrintCompanyAddress,
        purchaseInvoiceShowCompanyAddress: uiData.purchaseInvoiceShowCompanyAddress,
        purchaseInvoicePrintCompanyEmail: uiData.purchaseInvoicePrintCompanyEmail,
        purchaseInvoiceShowCompanyEmail: uiData.purchaseInvoiceShowCompanyEmail,
        purchaseInvoicePrintCompanyPhone: uiData.purchaseInvoicePrintCompanyPhone,
        purchaseInvoiceShowCompanyPhone: uiData.purchaseInvoiceShowCompanyPhone,
        purchaseInvoicePrintCompanyGstNumber: uiData.purchaseInvoicePrintCompanyGstNumber,
        purchaseInvoiceShowCompanyGstNumber: uiData.purchaseInvoiceShowCompanyGstNumber,
    };
}

/**
 * Fetches purchase invoice settings from /settings/purchase/invoice endpoint
 */
export async function getPurchaseSettings(): Promise<PurchaseInvoiceSettingsResponse> {
    try {
        const url = `${API_BASE_URL}/settings/purchase/invoice`;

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
                `Failed to fetch purchase invoice settings: ${response.statusText}`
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
        const data: PurchaseInvoiceSettingsResponse = isWrapped
            ? (rawData as PurchaseInvoiceSettingsResponse)
            : { success: true, data: rawData as PurchaseInvoiceSettingsApiResponse };

        return data;
    } catch (error) {
        console.error("Error fetching purchase invoice settings:", error);
        throw error;
    }
}

/**
 * Saves purchase invoice settings to /settings/purchase-invoice endpoint
 */
export async function savePurchaseInvoiceSettings(
    settings: PurchaseInvoiceSettingsRequest
): Promise<PurchaseInvoiceSettingsResponse> {
    try {
        const url = `${API_BASE_URL}/settings/purchase-invoice`;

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
                `Failed to save purchase invoice settings: ${response.statusText}`
            );
        }

        const text = await response.text();
        const data: PurchaseInvoiceSettingsResponse = text ? JSON.parse(text) : { success: true };
        return data;
    } catch (error) {
        console.error("Error saving purchase invoice settings:", error);
        throw error;
    }
}
