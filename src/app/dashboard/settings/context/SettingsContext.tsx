"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  ReactNode,
  useMemo,
} from "react";
import { useAuthContext } from "@/context/AuthContext";
import {
  getGeneralSettings,
  BackendGeneralSettings,
  AllSettingsResponse,
} from "../general/services/generalSettingsApi";

interface InvoiceSettings {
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
}

interface PrintSettings {
  printCompanyName?: string | null;
  printCompanyLogo?: string | null;
  printCompanyAddress?: string | null;
  printCompanyEmail?: string | null;
  printCompanyPhone?: string | null;
  printCompanyGstNumber?: string | null;
  printPaperSize?: string;
  printOrientation?: "portrait" | "landscape";
  printCompanyNameTextSize?:
  | "very_small"
  | "small"
  | "medium"
  | "large"
  | "very_large";
  printInvoiceTextSize?:
  | "very_small"
  | "small"
  | "medium"
  | "large"
  | "very_large";
  printRepeatHeader?: boolean;
  printRegularPrinterDefault?: boolean;
  bankDetails?: {
    name?: string;
    accHolderName?: string;
    accNo?: string;
    ifscCode?: string;
  };
}

interface PaymentMethodSettings {
  paymentMethodEnableUPI?: boolean;
  paymentMethodEnableCard?: boolean;
  paymentMethodEnableCash?: boolean;
  paymentMethodEnableCheque?: boolean;
  paymentMethodEnableBNPL?: boolean;
  paymentMethodCustomMethods?: string[] | null;
}

interface SaleOrderSettings {
  salesOrderEnableType?: boolean;
  salesOrderDefaultType?: string | null;
  salesOrderCustomTypeNames?: Record<string, string> | null;
  salesOrderEnableReference?: boolean;
  salesOrderEnableSalesman?: boolean;
  salesOrderTaxInclusive?: boolean;
  salesOrderShowBeforeTax?: boolean;
  salesOrderEnableBeforeTaxDiscount1?: boolean;
  salesOrderEnableBeforeTaxDiscount2?: boolean;
  salesOrderEnableBeforeTaxAdjustment?: boolean;
  salesOrderEnableBeforeTaxAddition?: boolean;
  salesOrderGstType?: "state" | "central";
  salesOrderGstPercent?: string;
  salesOrderEstimatePercent?: string;
  salesOrderShowAfterTax?: boolean;
  salesOrderEnableAfterTaxDiscount1?: boolean;
  salesOrderEnableAfterTaxDiscount2?: boolean;
  salesOrderEnableAfterTaxAdjustment?: boolean;
  salesOrderEnableAfterTaxAddition?: boolean;
  salesOrderEnableFreightAmount?: boolean;
  salesOrderEnableSaleNote?: boolean;
}

interface SaleQuotationSettings {
  salesQuotationEnableType?: boolean;
  salesQuotationDefaultType?: string | null;
  salesQuotationCustomTypeNames?: Record<string, string> | null;
  salesQuotationEnableReference?: boolean;
  salesQuotationEnableSalesman?: boolean;
  salesQuotationTaxInclusive?: boolean;
  salesQuotationShowBeforeTax?: boolean;
  salesQuotationEnableBeforeTaxDiscount1?: boolean;
  salesQuotationEnableBeforeTaxDiscount2?: boolean;
  salesQuotationEnableBeforeTaxAdjustment?: boolean;
  salesQuotationEnableBeforeTaxAddition?: boolean;
  salesQuotationGstType?: "state" | "central";
  salesQuotationGstPercent?: string;
  salesQuotationEstimatePercent?: string;
  salesQuotationShowAfterTax?: boolean;
  salesQuotationEnableAfterTaxDiscount1?: boolean;
  salesQuotationEnableAfterTaxDiscount2?: boolean;
  salesQuotationEnableAfterTaxAdjustment?: boolean;
  salesQuotationEnableAfterTaxAddition?: boolean;
  salesQuotationEnableFreightAmount?: boolean;
  salesQuotationEnableSaleNote?: boolean;
}

interface SettingsContextType {
  allSettings: AllSettingsResponse | null;
  generalSettings: BackendGeneralSettings | null;
  invoiceSettings: InvoiceSettings | null;
  saleOrderSettings: SaleOrderSettings | null;
  quotationSettings: SaleQuotationSettings | null;
  printSettings: PrintSettings | null;
  paymentMethodSettings: PaymentMethodSettings | null;
  isLoading: boolean;
  error: string | null;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(
  undefined
);

export const useSettingsContext = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error(
      "useSettingsContext must be used within a SettingsProvider"
    );
  }
  return context;
};

interface SettingsProviderProps {
  children: ReactNode;
}

export const SettingsProvider: React.FC<SettingsProviderProps> = ({
  children,
}) => {
  const { isInitialized } = useAuthContext();
  const [allSettings, setAllSettings] = useState<AllSettingsResponse | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await getGeneralSettings();
      if (response?.data) {
        setAllSettings(response.data);
      } else {
        setAllSettings(null);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load settings";
      setError(message);
      setAllSettings(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    await fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (!isInitialized) {
      return;
    }
    fetchSettings();
  }, [isInitialized, fetchSettings]);

  // Extract general settings for backward compatibility
  const generalSettings = useMemo<BackendGeneralSettings | null>(() => {
    if (!allSettings) return null;
    return {
      financialYearStart: allSettings.financialYearStart,
      financialYearEnd: allSettings.financialYearEnd,
      currency: allSettings.currency,
      stopSaleOnNegativeStock: allSettings.stopSaleOnNegativeStock,
      bankAccountId: allSettings.bankAccountId,
    };
  }, [allSettings]);

  // Extract invoice settings
  const invoiceSettings = useMemo<InvoiceSettings | null>(() => {
    if (!allSettings) return null;
    return {
      invoiceEnableType: allSettings.invoiceEnableType,
      invoiceDefaultType: allSettings.invoiceDefaultType,
      customTypeNames: allSettings.customTypeNames,
      invoiceEnableReference: allSettings.invoiceEnableReference,
      invoiceEnableSalesman: allSettings.invoiceEnableSalesman,
      invoiceTaxInclusive: allSettings.invoiceTaxInclusive,
      invoiceShowBeforeTax: allSettings.invoiceShowBeforeTax,
      invoiceEnableBeforeTaxDiscount1:
        allSettings.invoiceEnableBeforeTaxDiscount1,
      invoiceEnableBeforeTaxDiscount2:
        allSettings.invoiceEnableBeforeTaxDiscount2,
      invoiceEnableBeforeTaxAdjustment:
        allSettings.invoiceEnableBeforeTaxAdjustment,
      invoiceEnableBeforeTaxAddition:
        allSettings.invoiceEnableBeforeTaxAddition,
      showGstType: allSettings.showGstType,
      invoiceGstType: allSettings.invoiceGstType,
      showGstPercent: allSettings.showGstPercent,
      invoiceGstPercent: allSettings.invoiceGstPercent,
      invoiceEstimatePercent: allSettings.invoiceEstimatePercent,
      invoiceShowAfterTax: allSettings.invoiceShowAfterTax,
      invoiceEnableAfterTaxDiscount1:
        allSettings.invoiceEnableAfterTaxDiscount1,
      invoiceEnableAfterTaxDiscount2:
        allSettings.invoiceEnableAfterTaxDiscount2,
      invoiceEnableAfterTaxAdjustment:
        allSettings.invoiceEnableAfterTaxAdjustment,
      invoiceEnableAfterTaxAddition: allSettings.invoiceEnableAfterTaxAddition,
      invoiceEnableFreightAmount: allSettings.invoiceEnableFreightAmount,
      invoiceEnableSaleNote: allSettings.invoiceEnableSaleNote,
      invoiceEnableReturnOption: allSettings.invoiceEnableReturnOption,
      invoiceEnableInstantPurchase: allSettings.invoiceEnableInstantPurchase,
      invoiceEnableReturnRef: allSettings.invoiceEnableReturnRef,
      invoiceTemplate: allSettings.invoiceTemplate as string | undefined,
      invoicePrimaryColor: allSettings.invoicePrimaryColor as string | undefined,
      invoicePaperType: allSettings.invoicePaperType as 'regular' | 'thermal' | undefined,
      invoiceExtraSpaceTop: allSettings.invoiceExtraSpaceTop as number | undefined,
      invoiceEndingNote: allSettings.invoiceEndingNote as string | undefined,
      invoicePrintTableColumns: allSettings.invoicePrintTableColumns as Record<string, boolean> | undefined,
      salesInvoiceItemColumnVisibility: allSettings.salesInvoiceItemColumnVisibility as {
        columnOrder: Record<string, string>;
        columnVisibility: Record<string, boolean>;
      } | undefined,
      saleInvoicePrintCompanyName: allSettings.saleInvoicePrintCompanyName as string | undefined,
      saleInvoiceShowCompanyName: allSettings.saleInvoiceShowCompanyName as boolean | undefined,
      saleInvoicePrintCompanyLogo: allSettings.saleInvoicePrintCompanyLogo as string | undefined,
      saleInvoiceShowCompanyLogo: allSettings.saleInvoiceShowCompanyLogo as boolean | undefined,
      saleInvoicePrintCompanyAddress: allSettings.saleInvoicePrintCompanyAddress as string | undefined,
      saleInvoiceShowCompanyAddress: allSettings.saleInvoiceShowCompanyAddress as boolean | undefined,
      saleInvoicePrintCompanyEmail: allSettings.saleInvoicePrintCompanyEmail as string | undefined,
      saleInvoiceShowCompanyEmail: allSettings.saleInvoiceShowCompanyEmail as boolean | undefined,
      saleInvoicePrintCompanyPhone: allSettings.saleInvoicePrintCompanyPhone as string | undefined,
      saleInvoiceShowCompanyPhone: allSettings.saleInvoiceShowCompanyPhone as boolean | undefined,
      saleInvoicePrintCompanyGstNumber: allSettings.saleInvoicePrintCompanyGstNumber as string | undefined,
      saleInvoiceShowCompanyGstNumber: allSettings.saleInvoiceShowCompanyGstNumber as boolean | undefined,
    };
  }, [allSettings]);

  // Extract print settings
  const printSettings = useMemo<PrintSettings | null>(() => {
    if (!allSettings) return null;
    return {
      printCompanyName: allSettings.printCompanyName,
      printCompanyLogo: allSettings.printCompanyLogo,
      printCompanyAddress: allSettings.printCompanyAddress,
      printCompanyEmail: allSettings.printCompanyEmail,
      printCompanyPhone: allSettings.printCompanyPhone,
      printCompanyGstNumber: allSettings.printCompanyGstNumber,
      printPaperSize: allSettings.printPaperSize,
      printOrientation: allSettings.printOrientation,
      printCompanyNameTextSize: allSettings.printCompanyNameTextSize,
      printInvoiceTextSize: allSettings.printInvoiceTextSize,
      printRepeatHeader: allSettings.printRepeatHeader,
      printRegularPrinterDefault: allSettings.printRegularPrinterDefault,
      bankDetails: allSettings.bankDetails,
    };
  }, [allSettings]);

  // Extract sale order settings
  const saleOrderSettings = useMemo<SaleOrderSettings | null>(() => {
    if (!allSettings) return null;
    return {
      salesOrderEnableType: allSettings.salesOrderEnableType as
        | boolean
        | undefined,
      salesOrderDefaultType: allSettings.salesOrderDefaultType as
        | string
        | null
        | undefined,
      salesOrderCustomTypeNames: allSettings.salesOrderCustomTypeNames as
        | Record<string, string>
        | null
        | undefined,
      salesOrderEnableReference: allSettings.salesOrderEnableReference as
        | boolean
        | undefined,
      salesOrderEnableSalesman: allSettings.salesOrderEnableSalesman as
        | boolean
        | undefined,
      salesOrderTaxInclusive: allSettings.salesOrderTaxInclusive as
        | boolean
        | undefined,
      salesOrderShowBeforeTax: allSettings.salesOrderShowBeforeTax as
        | boolean
        | undefined,
      salesOrderEnableBeforeTaxDiscount1:
        allSettings.salesOrderEnableBeforeTaxDiscount1 as boolean | undefined,
      salesOrderEnableBeforeTaxDiscount2:
        allSettings.salesOrderEnableBeforeTaxDiscount2 as boolean | undefined,
      salesOrderEnableBeforeTaxAdjustment:
        allSettings.salesOrderEnableBeforeTaxAdjustment as boolean | undefined,
      salesOrderEnableBeforeTaxAddition:
        allSettings.salesOrderEnableBeforeTaxAddition as boolean | undefined,
      salesOrderGstType: allSettings.salesOrderGstType as
        | "state"
        | "central"
        | undefined,
      salesOrderGstPercent: allSettings.salesOrderGstPercent as
        | string
        | undefined,
      salesOrderEstimatePercent: allSettings.salesOrderEstimatePercent as
        | string
        | undefined,
      salesOrderShowAfterTax: allSettings.salesOrderShowAfterTax as
        | boolean
        | undefined,
      salesOrderEnableAfterTaxDiscount1:
        allSettings.salesOrderEnableAfterTaxDiscount1 as boolean | undefined,
      salesOrderEnableAfterTaxDiscount2:
        allSettings.salesOrderEnableAfterTaxDiscount2 as boolean | undefined,
      salesOrderEnableAfterTaxAdjustment:
        allSettings.salesOrderEnableAfterTaxAdjustment as boolean | undefined,
      salesOrderEnableAfterTaxAddition:
        allSettings.salesOrderEnableAfterTaxAddition as boolean | undefined,
      salesOrderEnableFreightAmount:
        allSettings.salesOrderEnableFreightAmount as boolean | undefined,
      salesOrderEnableSaleNote: allSettings.salesOrderEnableSaleNote as
        | boolean
        | undefined,
    };
  }, [allSettings]);

  // Extract sale quotation settings
  const quotationSettings = useMemo<SaleQuotationSettings | null>(() => {
    if (!allSettings) return null;
    return {
      salesQuotationEnableType: allSettings.salesQuotationEnableType as
        | boolean
        | undefined,
      salesQuotationDefaultType: allSettings.salesQuotationDefaultType as
        | string
        | null
        | undefined,
      salesQuotationCustomTypeNames:
        allSettings.salesQuotationCustomTypeNames as
        | Record<string, string>
        | null
        | undefined,
      salesQuotationEnableReference:
        allSettings.salesQuotationEnableReference as boolean | undefined,
      salesQuotationEnableSalesman: allSettings.salesQuotationEnableSalesman as
        | boolean
        | undefined,
      salesQuotationTaxInclusive: allSettings.salesQuotationTaxInclusive as
        | boolean
        | undefined,
      salesQuotationShowBeforeTax: allSettings.salesQuotationShowBeforeTax as
        | boolean
        | undefined,
      salesQuotationEnableBeforeTaxDiscount1:
        allSettings.salesQuotationEnableBeforeTaxDiscount1 as
        | boolean
        | undefined,
      salesQuotationEnableBeforeTaxDiscount2:
        allSettings.salesQuotationEnableBeforeTaxDiscount2 as
        | boolean
        | undefined,
      salesQuotationEnableBeforeTaxAdjustment:
        allSettings.salesQuotationEnableBeforeTaxAdjustment as
        | boolean
        | undefined,
      salesQuotationEnableBeforeTaxAddition:
        allSettings.salesQuotationEnableBeforeTaxAddition as
        | boolean
        | undefined,
      salesQuotationGstType: allSettings.salesQuotationGstType as
        | "state"
        | "central"
        | undefined,
      salesQuotationGstPercent: allSettings.salesQuotationGstPercent as
        | string
        | undefined,
      salesQuotationEstimatePercent:
        allSettings.salesQuotationEstimatePercent as string | undefined,
      salesQuotationShowAfterTax: allSettings.salesQuotationShowAfterTax as
        | boolean
        | undefined,
      salesQuotationEnableAfterTaxDiscount1:
        allSettings.salesQuotationEnableAfterTaxDiscount1 as
        | boolean
        | undefined,
      salesQuotationEnableAfterTaxDiscount2:
        allSettings.salesQuotationEnableAfterTaxDiscount2 as
        | boolean
        | undefined,
      salesQuotationEnableAfterTaxAdjustment:
        allSettings.salesQuotationEnableAfterTaxAdjustment as
        | boolean
        | undefined,
      salesQuotationEnableAfterTaxAddition:
        allSettings.salesQuotationEnableAfterTaxAddition as boolean | undefined,
      salesQuotationEnableFreightAmount:
        allSettings.salesQuotationEnableFreightAmount as boolean | undefined,
      salesQuotationEnableSaleNote: allSettings.salesQuotationEnableSaleNote as
        | boolean
        | undefined,
    };
  }, [allSettings]);

  // Extract payment method settings
  const paymentMethodSettings = useMemo<PaymentMethodSettings | null>(() => {
    if (!allSettings) return null;
    return {
      paymentMethodEnableUPI: allSettings.paymentMethodEnableUPI,
      paymentMethodEnableCard: allSettings.paymentMethodEnableCard,
      paymentMethodEnableCash: allSettings.paymentMethodEnableCash,
      paymentMethodEnableCheque: allSettings.paymentMethodEnableCheque,
      paymentMethodEnableBNPL: allSettings.paymentMethodEnableBNPL,
      paymentMethodCustomMethods: allSettings.paymentMethodCustomMethods,
    };
  }, [allSettings]);

  const value: SettingsContextType = {
    allSettings,
    generalSettings,
    invoiceSettings,
    saleOrderSettings,
    quotationSettings,
    printSettings,
    paymentMethodSettings,
    isLoading,
    error,
    refreshSettings,
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};
