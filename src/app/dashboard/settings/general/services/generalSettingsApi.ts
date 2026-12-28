import { authenticatedFetch } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

export interface GeneralSettingsPayload {
  country: string;
  currency: string;
  financialYearFrom: string; // ISO date string
  financialYearTo: string; // ISO date string
  stopSaleOnNegativeStock: boolean;
  bankAccountId?: string;
}

// Shape returned by backend /settings endpoint (only the fields we care about)
export interface BackendGeneralSettings {
  financialYearStart?: string; // ISO date string
  financialYearEnd?: string; // ISO date string
  currency?: string; // e.g. "INR"
  stopSaleOnNegativeStock?: boolean;
  bankAccountId?: string;
  [key: string]: unknown;
}

// Full settings response from /settings endpoint
export interface AllSettingsResponse {
  id?: string;
  storeId?: string;
  financialYearStart?: string;
  financialYearEnd?: string;
  currency?: string;
  stopSaleOnNegativeStock?: boolean;
  bankAccountId?: string;
  separateCashCounter?: boolean;
  // Print settings
  printCompanyName?: string | null;
  printCompanyLogo?: string | null;
  printCompanyAddress?: string | null;
  printCompanyEmail?: string | null;
  printCompanyPhone?: string | null;
  printCompanyGstNumber?: string | null;
  printPaperSize?: string;
  printOrientation?: "portrait" | "landscape";
  printCompanyNameTextSize?: "very_small" | "small" | "medium" | "large" | "very_large";
  printInvoiceTextSize?: "very_small" | "small" | "medium" | "large" | "very_large";
  printRepeatHeader?: boolean;
  printRegularPrinterDefault?: boolean;
  printEnableMultipleCopies?: boolean;
  printSalesInvoiceCopies?: number;
  printSalesOrderCopies?: number;
  printQuotationCopies?: number;
  printPurchaseInvoiceCopies?: number;
  printPurchaseOrderCopies?: number;
  bankDetails?: {
    name?: string;
    accHolderName?: string;
    accNo?: string;
    ifscCode?: string;
  };
  // Invoice settings
  invoiceShowSalesmanName?: boolean;
  invoiceShowSalesmanCode?: boolean;
  invoiceEnableType?: boolean;
  invoiceDefaultType?: string | null;
  customTypeNames?: Record<string, string> | null;
  invoiceEnableReference?: boolean;
  invoiceEnableSalesman?: boolean;
  invoiceTaxInclusive?: boolean;
  invoiceShowBeforeTax?: boolean;
  invoiceEnableBeforeTaxDiscount1?: boolean;
  invoiceEnableBeforeTaxDiscount2?: boolean;
  invoiceEnableBeforeTaxAdjustment?: boolean;
  invoiceEnableBeforeTaxAddition?: boolean;
  showGstType?: boolean;
  invoiceGstType?: "state" | "central";
  showGstPercent?: boolean;
  invoiceGstPercent?: string;
  invoiceEstimatePercent?: string;
  invoiceShowAfterTax?: boolean;
  invoiceEnableAfterTaxDiscount1?: boolean;
  invoiceEnableAfterTaxDiscount2?: boolean;
  invoiceEnableAfterTaxAdjustment?: boolean;
  invoiceEnableAfterTaxAddition?: boolean;
  invoiceEnableFreightAmount?: boolean;
  invoiceEnableSaleNote?: boolean;
  invoiceEnableReturnOption?: boolean;
  invoiceEnableInstantPurchase?: boolean;
  invoiceEnableReturnRef?: boolean;
  // Payment methods
  paymentMethodEnableUPI?: boolean;
  paymentMethodEnableCard?: boolean;
  paymentMethodEnableCash?: boolean;
  paymentMethodEnableCheque?: boolean;
  paymentMethodEnableBNPL?: boolean;
  paymentMethodCustomMethods?: string[] | null;
  // Invoice template settings
  invoiceTemplate?: string;
  invoicePrimaryColor?: string;
  invoicePaperType?: 'regular' | 'thermal';
  invoiceExtraSpaceTop?: number;
  invoiceEndingNote?: string;
  invoicePrintTableColumns?: Record<string, boolean>;
  salesInvoiceItemColumnVisibility?: {
    columnOrder: Record<string, string>;
    columnVisibility: Record<string, boolean>;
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
  // Other fields
  [key: string]: unknown;
}

export interface PasswordUpdatePayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ApiResponse<T = unknown> {
  success?: boolean;
  message?: string;
  data?: T;
  [key: string]: unknown;
}

// General settings endpoints
const SETTINGS_URL = `${API_BASE_URL}/settings`;
const GENERAL_SETTINGS_URL = `${API_BASE_URL}/settings/general`;

async function handleJsonResponse<T>(
  response: Response,
  defaultErrorMessage: string
): Promise<ApiResponse<T>> {
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }

    let errorMessage = defaultErrorMessage;

    try {
      const text = await response.text();
      if (text) {
        try {
          const json = JSON.parse(text);
          errorMessage =
            (json as { message?: string; error?: string }).message ??
            (json as { message?: string; error?: string }).error ??
            errorMessage;
        } catch {
          if (text.trim()) {
            errorMessage = text;
          }
        }
      }
    } catch {
      // swallow parse error and use default message
    }

    throw new Error(errorMessage);
  }

  try {
    const data = (await response.json()) as ApiResponse<T>;
    return data;
  } catch {
    // If no JSON body, just return a generic success response
    return { success: true } as ApiResponse<T>;
  }
}

export async function getGeneralSettings(): Promise<
  ApiResponse<AllSettingsResponse | undefined>
> {
  const response = await authenticatedFetch(SETTINGS_URL, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  // If backend has no settings yet, return a success with no data so UI can use defaults.
  if (response.status === 404) {
    return { success: true, data: undefined };
  }

  // /settings currently returns a bare JSON object, not wrapped in ApiResponse.
  try {
    const data = (await response.json()) as AllSettingsResponse;
    return { success: true, data };
  } catch {
    throw new Error("Failed to parse general settings response");
  }
}

export async function saveGeneralSettings(
  payload: GeneralSettingsPayload
): Promise<ApiResponse<GeneralSettingsPayload>> {
  // Map UI payload into backend shape
  const backendPayload = {
    financialYearStart: payload.financialYearFrom,
    financialYearEnd: payload.financialYearTo,
    currency: payload.currency,
    stopSaleOnNegativeStock: payload.stopSaleOnNegativeStock,
    bankAccountId: payload.bankAccountId,
  };

  const response = await authenticatedFetch(GENERAL_SETTINGS_URL, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(backendPayload),
  });

  return handleJsonResponse<GeneralSettingsPayload>(
    response,
    "Failed to save general settings"
  );
}

export async function updatePassword(
  payload: PasswordUpdatePayload
): Promise<ApiResponse<unknown>> {
  // Obtain the current user's ID from their profile
  const profileResponse = await authenticatedFetch(`${API_BASE_URL}/auth/profile`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      accept: "application/json",
    },
  });

  if (!profileResponse.ok) {
    throw new Error("Unable to identify current user. Please sign in again.");
  }

  const profileData = await profileResponse.json();
  const userId = profileData.id;

  if (!userId) {
    throw new Error("User ID not found in profile.");
  }

  // Update password using the verified endpoint: PUT /hrm/roles/users/{userId}/password
  const response = await authenticatedFetch(
    `${API_BASE_URL}/hrm/roles/users/${userId}/password`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({ password: payload.newPassword }),
    }
  );

  return handleJsonResponse<unknown>(response, "Failed to update password");
}
