"use client";

import React, { useState, useEffect, Suspense, useRef, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import DashboardLayout from "@/app/dashboard/components/DashboardLayout";
import DashboardHeader from "@/app/dashboard/components/DashboardHeader";
import {
  SaleHeader,
  ActionButtons,
  SaleItemsTable,
  SaleSummary,
  FooterActions,
} from "../../new/components";
import {
  SaleFormData,
  SaleItem,
  Unit,
  SaleType,
} from "../../new/types/saleTypes";
import {
  recalculateItem,
  CalculationResult,
} from "../../new/utils/calculations";
import { calculateBillAmount } from "../../new/utils/calculation-logic";
import { printSaleInvoice } from "../../new/utils/printInvoice";
import { createProduct } from "../../new/services/createProductApi";
import {
  createSalesQuotation,
  fetchSalesQuotationById,
  updateSalesQuotation,
} from "../services/salesQuotationApi";
import type { SalesQuotationApiResponse } from "../services/salesQuotationApi";
import { authenticatedFetch } from "@/lib/auth";
import { useAuthContext } from "@/context/AuthContext";
import {
  getSaleQuotationSettings,
  mapApiToUi,
  SaleQuotationSettingsRequest,
  SaleQuotationSettingsApiResponse,
} from "@/app/dashboard/settings/quotation-options/services/quotationSettingsApi";
import { Loader2, ArrowLeft } from "lucide-react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

// Extended interfaces for API response with additional fields
interface ExtendedSalesQuotationApiResponse extends Omit<SalesQuotationApiResponse, "items"> {
  types?: string[];
  paymentMethods?: string[];
  salesmanId?: string;
  salesmanCode?: string;
  salesmanName?: string;
  salesman?: {
    id?: string;
    employeeCode?: string;
    name?: string;
  };
  isTaxInclusive?: boolean;
  showBeforeTax?: boolean;
  showAfterTax?: boolean;
  beforeTaxDiscount1Percent?: string | number;
  beforeTaxDiscount1Amount?: string | number;
  beforeTaxDiscount2Percent?: string | number;
  beforeTaxDiscount2Amount?: string | number;
  beforeTaxAdjustment?: string | number;
  beforeTaxAddition?: string | number;
  gstPercent?: string | number;
  estimatePercent?: string | number;
  afterTaxDiscount1Percent?: string | number;
  afterTaxDiscount1Amount?: string | number;
  afterTaxDiscount2Percent?: string | number;
  afterTaxDiscount2Amount?: string | number;
  afterTaxAdjustment?: string | number;
  afterTaxAddition?: string | number;
  freightAmount?: string | number;
  paymentBreakdown?: Array<{
    method: string;
    amount: string | number;
    transactionId?: string;
    checkNumber?: string;
    bnplTransactionId?: string;
    bnplPaymentDate?: string;
    receivedBy?: string;
    notes?: string;
    paymentDate?: string;
  }>;
  isFullyPaid?: boolean;
  quotationNote?: string;
  storeId?: string;
  createdBy?: string;
  reference?: string;
  customerGstin?: string;
  customer?: {
    gstin?: string;
    [key: string]: unknown;
  };
  paidAmount?: string | number;
  balanceAmount?: string | number;
  items?: ExtendedSalesQuotationItem[];
  quotationDate?: string; // Add if missing in base but needed
}

interface ExtendedSalesQuotationItem {
  id?: string;
  productId?: string;
  product?: {
    productCode?: string;
    productName?: string;
    itemName?: string;
    category?: string;
    doctorsName?: string;
    doctors_name?: string;
    barcode?: string;
    serviceAttributes?: {
      requiresPrescription?: boolean | string;
      doctorsName?: string;
      [key: string]: unknown;
    };
    service_attributes?: {
      requires_prescription?: boolean | string;
      doctorsName?: string;
      [key: string]: unknown;
    };
  };
  itemName?: string;
  barcode?: string;
  hsnCode?: string;
  unit?: string;
  qty?: string | number;
  quantity?: string | number;
  freeQuantity?: string | number;
  rate?: string | number;
  saleRate?: string | number;
  quotationRate?: string | number;
  salePrice?: string | number;
  saleAmount?: string | number;
  totalAmount?: string | number;
  mrp?: string | number;
  billCost?: string | number;
  purchaseCost?: string | number;
  billedCost?: string | number;
  discountAmount?: string | number;
  discountPercent?: string | number;
  adjustment?: string | number;
  rateAfterDiscountAdjustment?: string | number;
  taxPercent?: string | number;
  taxPct?: string | number;
  taxAmount?: string | number;
  estimatePercent?: string | number;
  estimateAmount?: string | number;
  purchaseAmount?: string | number;
  billedAmount?: string | number;
  batch?: string;
  manufactureDate?: string;
  expiryDate?: string;
  category?: string;
  sequenceNumber?: string | number;
}

const dummyCustomers = [
  { id: "12345", name: "John Doe", mobile: "9876543210" },
  { id: "67890", name: "Jane Smith", mobile: "9999999999" },
  { id: "11111", name: "Peter Jones", mobile: "8888888888" },
];

// Extract the main component logic into a separate component
function NewSaleQuotationContent() {
  const { isInitialized } = useAuthContext();
  const searchParams = useSearchParams();
  const router = useRouter();
  const quotationId = searchParams?.get("id");

  // Local state for quotation settings
  const [quotationSettingsData, setQuotationSettingsData] =
    useState<SaleQuotationSettingsRequest | null>(null);
  const [isLoadingSettings, setIsLoadingSettings] = useState(false);

  const [saleType, setSaleType] = useState("GENERAL");
  const [gstType, setGstType] = useState<"inState" | "outState">("inState");
  const [customerFound, setCustomerFound] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // If no quotationId, start in edit mode (creating new quotation)
  // If quotationId exists, start in view mode (viewing existing quotation)
  const [isEditMode, setIsEditMode] = useState(!quotationId);
  const [isSaving, setIsSaving] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    type: "success" | "error";
  }>({
    open: false,
    message: "",
    type: "success",
  });
  const [userProfile, setUserProfile] = useState<{
    fullName?: string;
    email?: string;
    phone?: string;
    store?: {
      storeName?: string;
      storeCode?: string;
      storeLocation?: string;
      country?: string;
    };
  }>({});

  const [formData, setFormData] = useState<SaleFormData>({
    customerId: "",
    customerCode: "",
    customerPhone: "",
    customerName: "",
    reference: "",
    orderDate: new Date().toLocaleDateString('en-CA'),
    orderTime: new Date().toISOString(),
    purchaseDate: new Date().toLocaleDateString('en-CA'),
    purchaseTime: new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }),
    salesmanId: "",
    salesmanCode: "",
    salesmanName: "",
    types: ["general"],
    isTaxInclusive: false,
    showBeforeTax: true,
    showAfterTax: true,
    beforeTaxDiscount1Percent: 0,
    beforeTaxDiscount1Amount: 0,
    beforeTaxDiscount2Percent: 0,
    beforeTaxDiscount2Amount: 0,
    beforeTaxAdjustment: 0,
    beforeTaxAddition: 0,
    gstPercent: 0,
    estimatePercent: 0,
    afterTaxDiscount1Percent: 0,
    afterTaxDiscount1Amount: 0,
    afterTaxDiscount2Percent: 0,
    afterTaxDiscount2Amount: 0,
    afterTaxAdjustment: 0,
    afterTaxAddition: 0,
    freightAmount: 0,
    paymentMethods: ["cash"],
    paymentBreakdown: [],
    isFullyPaid: false,
    paidAmount: 0,
    customerNote: "",
    items: [],
    storeId: "",
    createdBy: "",
  });

  const [totals, setTotals] = useState({
    subTotal: 0,
    baseTotal: 0,
    baseTotalWithoutTax: 0,
    beforeTaxTotal: 0,
    afterTaxTotal: 0,
    totalBillAmount: 0,
    distributedTotal: 0,
  });

  // Track if we've already applied initial settings
  const hasAppliedInitialSettings = useRef(false);

  // Fetch quotation settings from API
  useEffect(() => {
    if (!isInitialized) {
      return;
    }

    const fetchQuotationSettings = async () => {
      try {
        setIsLoadingSettings(true);
        const response = await getSaleQuotationSettings();

        if (response.success && response.data) {
          // Map API response to UI format
          const apiData = response.data as SaleQuotationSettingsApiResponse;
          const uiData = mapApiToUi(apiData);
          setQuotationSettingsData(uiData);
        }
      } catch (error) {
        console.error("Error fetching quotation settings:", error);
        // Continue with default values if fetch fails
      } finally {
        setIsLoadingSettings(false);
      }
    };

    fetchQuotationSettings();
  }, [isInitialized]);

  // Apply quotation settings defaults when settings load
  useEffect(() => {
    if (!isInitialized || isLoadingSettings || !quotationSettingsData) {
      return;
    }

    // Only apply defaults once on initial load
    if (hasAppliedInitialSettings.current) {
      return;
    }

    // Don't apply defaults if we're loading an existing quotation
    // The quotation data will override defaults when loaded
    if (quotationId) {
      return;
    }

    setFormData((prev) => {
      // Only apply defaults if formData hasn't been modified yet (initial load)
      // Check if formData still has default values
      const isInitialState =
        prev.isTaxInclusive === false &&
        prev.gstPercent === 0 &&
        prev.estimatePercent === 0 &&
        prev.types.length === 1 &&
        prev.types[0] === "general";

      if (!isInitialState) {
        hasAppliedInitialSettings.current = true; // Mark as applied if it's not initial state
        return prev; // Don't override if user has already interacted
      }

      const updates: Partial<SaleFormData> = {};

      // Apply tax inclusive default
      if (quotationSettingsData.salesQuotationTaxInclusive !== undefined) {
        updates.isTaxInclusive =
          quotationSettingsData.salesQuotationTaxInclusive;
      }

      // Apply show before/after tax defaults
      if (quotationSettingsData.salesQuotationShowBeforeTax !== undefined) {
        updates.showBeforeTax =
          quotationSettingsData.salesQuotationShowBeforeTax;
      }
      if (quotationSettingsData.salesQuotationShowAfterTax !== undefined) {
        updates.showAfterTax = quotationSettingsData.salesQuotationShowAfterTax;
      }

      // Apply GST and estimate percent defaults
      if (quotationSettingsData.salesQuotationGstPercent !== undefined) {
        const gstPercent =
          parseFloat(String(quotationSettingsData.salesQuotationGstPercent)) ||
          0;
        updates.gstPercent = gstPercent;
      }
      if (quotationSettingsData.salesQuotationEstimatePercent !== undefined) {
        const estimatePercent =
          parseFloat(
            String(quotationSettingsData.salesQuotationEstimatePercent)
          ) || 0;
        updates.estimatePercent = estimatePercent;
      }

      // Apply default type
      if (quotationSettingsData.salesQuotationDefaultType) {
        const defaultType =
          quotationSettingsData.salesQuotationDefaultType.toLowerCase();
        // Cast to SaleType, default to 'general' if not valid
        updates.types = [defaultType as SaleType];
        setSaleType(defaultType.toUpperCase());
      } else if (
        quotationSettingsData.salesQuotationEnableType &&
        quotationSettingsData.salesQuotationCustomTypeNames
      ) {
        // If types are enabled but no default, use first custom type or "general"
        const customTypes = Object.keys(
          quotationSettingsData.salesQuotationCustomTypeNames
        );
        if (customTypes.length > 0) {
          const firstType = customTypes[0].toLowerCase();
          updates.types = [firstType as SaleType];
          setSaleType(firstType.toUpperCase());
        }
      }

      // Mark that we've applied initial settings
      hasAppliedInitialSettings.current = true;

      return { ...prev, ...updates };
    });
  }, [isInitialized, isLoadingSettings, quotationSettingsData, quotationId]);

  // Map quotationSettingsData to invoiceSettings structure for SaleHeader compatibility
  const headerSettings = useMemo(() => {
    if (!quotationSettingsData) return null;
    return {
      invoiceEnableType: quotationSettingsData.salesQuotationEnableType,
      invoiceDefaultType: quotationSettingsData.salesQuotationDefaultType,
      customTypeNames: quotationSettingsData.salesQuotationCustomTypeNames,
      invoiceEnableReference:
        quotationSettingsData.salesQuotationEnableReference,
      invoiceEnableSalesman: quotationSettingsData.salesQuotationEnableSalesman,
    };
  }, [quotationSettingsData]);

  // Map quotationSettingsData to invoiceSettings structure for SaleSummary compatibility
  const summaryInvoiceSettings = useMemo(() => {
    if (!quotationSettingsData) return null;
    const mapped = {
      invoiceShowBeforeTax: quotationSettingsData.salesQuotationShowBeforeTax,
      invoiceShowAfterTax: quotationSettingsData.salesQuotationShowAfterTax,
      invoiceEnableBeforeTaxDiscount1:
        quotationSettingsData.salesQuotationEnableBeforeTaxDiscount1,
      invoiceEnableBeforeTaxDiscount2:
        quotationSettingsData.salesQuotationEnableBeforeTaxDiscount2,
      invoiceEnableBeforeTaxAdjustment:
        quotationSettingsData.salesQuotationEnableBeforeTaxAdjustment,
      invoiceEnableBeforeTaxAddition:
        quotationSettingsData.salesQuotationEnableBeforeTaxAddition,
      invoiceEnableAfterTaxDiscount1:
        quotationSettingsData.salesQuotationEnableAfterTaxDiscount1,
      invoiceEnableAfterTaxDiscount2:
        quotationSettingsData.salesQuotationEnableAfterTaxDiscount2,
      invoiceEnableAfterTaxAdjustment:
        quotationSettingsData.salesQuotationEnableAfterTaxAdjustment,
      invoiceEnableAfterTaxAddition:
        quotationSettingsData.salesQuotationEnableAfterTaxAddition,
      invoiceEnableFreightAmount:
        quotationSettingsData.salesQuotationEnableFreightAmount,
    };
    return mapped;
  }, [quotationSettingsData]);

  // Helper function to build an empty item
  const buildEmptyItem = (sequenceNumber: number): SaleItem => ({
    productId: "",
    productCode: "",
    itemName: "",
    barcode: "",
    hsnCode: "",
    unit: "NOS" as Unit,
    quantity: 0,
    freeQuantity: 0,
    rate: 0,
    sRate: 0,
    discountAmount: 0,
    discountPercent: 0,
    adjustment: 0,
    rateAfterDiscAdj: 0,
    taxPercent: 0,
    taxAmount: 0,
    estimatePercent: 0,
    estimateAmount: 0,
    purchaseCost: 0,
    billedCost: 0,
    mrp: 0,
    salePrice: 0,
    purchaseAmount: 0,
    billedAmount: 0,
    saleAmount: 0,
    category: "",
    sequenceNumber,
  });

  // Fetch quotation data when id is present
  useEffect(() => {
    if (!isInitialized) return;
    if (!quotationId) return;

    const loadQuotation = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const quotation = (await fetchSalesQuotationById(
          quotationId
        )) as unknown as ExtendedSalesQuotationApiResponse;

        // Transform API response to SaleFormData
        const transformedItems: SaleItem[] = (quotation.items || []).map(
          (item: ExtendedSalesQuotationItem, index: number) => {
            const apiItem: ExtendedSalesQuotationItem = item;
            return {
              productId: apiItem.productId || "",
              productCode: (apiItem.product?.productCode as string) || "",
              itemName: apiItem.itemName || "",
              barcode: apiItem.barcode || "",
              hsnCode: apiItem.hsnCode || "",
              unit: (apiItem.unit as Unit) || "NOS",
              quantity: parseFloat(String(apiItem.quantity || 0)),
              freeQuantity: parseFloat(String(apiItem.freeQuantity || 0)),
              rate: parseFloat(String(apiItem.rate || 0)),
              sRate: parseFloat(
                String(
                  apiItem.quotationRate || apiItem.saleRate || apiItem.rate || 0
                )
              ),
              discountAmount: parseFloat(String(apiItem.discountAmount || 0)),
              discountPercent: parseFloat(String(apiItem.discountPercent || 0)),
              adjustment: parseFloat(String(apiItem.adjustment || 0)),
              rateAfterDiscAdj: parseFloat(
                String(apiItem.rateAfterDiscountAdjustment || apiItem.rate || 0)
              ),
              taxPercent: parseFloat(String(apiItem.taxPercent || 0)),
              taxAmount: parseFloat(String(apiItem.taxAmount || 0)),
              estimatePercent: parseFloat(String(apiItem.estimatePercent || 0)),
              estimateAmount: parseFloat(String(apiItem.estimateAmount || 0)),
              purchaseCost: parseFloat(
                String(apiItem.purchaseCost || apiItem.billCost || 0)
              ),
              billedCost: parseFloat(
                String(apiItem.billedCost || apiItem.billCost || 0)
              ),
              mrp: parseFloat(String(apiItem.mrp || 0)),
              salePrice: parseFloat(
                String(
                  apiItem.salePrice ||
                  apiItem.saleRate ||
                  apiItem.quotationRate ||
                  0
                )
              ),
              purchaseAmount: parseFloat(String(apiItem.purchaseAmount || 0)),
              billedAmount: parseFloat(String(apiItem.billedAmount || 0)),
              saleAmount: parseFloat(String(apiItem.saleAmount || 0)),
              batch: apiItem.batch,
              manufactureDate: apiItem.manufactureDate,
              expiryDate: apiItem.expiryDate,
              category:
                (apiItem.product?.category as string) || apiItem.category || "",
              sequenceNumber: parseFloat(
                String(apiItem.sequenceNumber || index + 1)
              ),
            };
          }
        );

        // Format dates
        const qDate = quotation.quotationDate
          ? new Date(quotation.quotationDate as string)
          : new Date();
        const quotationTimeFormatted = quotation.quotationTime
          ? new Date(quotation.quotationTime as string)
          : qDate;

        // Normalize types
        const allowedTypes: SaleFormData["types"] = ["general", "local"];
        const normalizedTypes = (quotation.types as string[] | undefined)
          ?.map((t) => (t || "").toLowerCase())
          ?.filter((t): t is SaleFormData["types"][number] =>
            allowedTypes.includes(t as SaleFormData["types"][number])
          ) || ["general"];

        // Normalize payment methods
        const allowedPaymentMethods: SaleFormData["paymentMethods"] = [
          "upi",
          "cash",
          "card",
          "cheque",
          "bnpl",
          "both",
        ];
        const normalizedPaymentMethods = (
          quotation.paymentMethods as string[] | undefined
        )
          ?.map((m) => (m || "").toLowerCase())
          ?.filter((m): m is SaleFormData["paymentMethods"][number] =>
            allowedPaymentMethods.includes(
              m as SaleFormData["paymentMethods"][number]
            )
          ) || ["cash"];

        // Add empty item at the end
        const itemsWithEmpty = [...transformedItems];
        if (
          itemsWithEmpty.length === 0 ||
          itemsWithEmpty[itemsWithEmpty.length - 1].itemName
        ) {
          itemsWithEmpty.push(buildEmptyItem(itemsWithEmpty.length + 1));
        }

        // Set form data
        setFormData({
          customerId: (quotation.customerId as string) || "",
          customerCode: (quotation.customerCode as string) || "",
          customerName: (quotation.customerName as string) || "",
          customerPhone: (quotation.customerPhone as string) || "",
          reference: (quotation.reference as string) || "",
          orderDate: qDate.toLocaleDateString('en-CA'),
          orderTime: quotationTimeFormatted.toISOString(),
          purchaseDate: qDate.toLocaleDateString('en-CA'),
          purchaseTime: quotationTimeFormatted.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
          }),
          salesmanId: quotation.salesmanId || quotation.salesman?.id || "",
          salesmanCode:
            quotation.salesmanCode || quotation.salesman?.employeeCode || "",
          salesmanName:
            quotation.salesmanName || quotation.salesman?.name || "",
          types: normalizedTypes,
          isTaxInclusive: quotation.isTaxInclusive ?? false,
          showBeforeTax: quotation.showBeforeTax ?? true,
          showAfterTax: quotation.showAfterTax ?? true,
          beforeTaxDiscount1Percent: parseFloat(
            String(quotation.beforeTaxDiscount1Percent || 0)
          ),
          beforeTaxDiscount1Amount: parseFloat(
            String(quotation.beforeTaxDiscount1Amount || 0)
          ),
          beforeTaxDiscount2Percent: parseFloat(
            String(quotation.beforeTaxDiscount2Percent || 0)
          ),
          beforeTaxDiscount2Amount: parseFloat(
            String(quotation.beforeTaxDiscount2Amount || 0)
          ),
          beforeTaxAdjustment: parseFloat(
            String(quotation.beforeTaxAdjustment || 0)
          ),
          beforeTaxAddition: parseFloat(
            String(quotation.beforeTaxAddition || 0)
          ),
          gstPercent: parseFloat(String(quotation.gstPercent || 0)),
          estimatePercent: parseFloat(String(quotation.estimatePercent || 0)),
          afterTaxDiscount1Percent: parseFloat(
            String(quotation.afterTaxDiscount1Percent || 0)
          ),
          afterTaxDiscount1Amount: parseFloat(
            String(quotation.afterTaxDiscount1Amount || 0)
          ),
          afterTaxDiscount2Percent: parseFloat(
            String(quotation.afterTaxDiscount2Percent || 0)
          ),
          afterTaxDiscount2Amount: parseFloat(
            String(quotation.afterTaxDiscount2Amount || 0)
          ),
          afterTaxAdjustment: parseFloat(
            String(quotation.afterTaxAdjustment || 0)
          ),
          afterTaxAddition: parseFloat(String(quotation.afterTaxAddition || 0)),
          freightAmount: parseFloat(String(quotation.freightAmount || 0)),
          paymentMethods: normalizedPaymentMethods,
          paymentBreakdown: (quotation.paymentBreakdown || []).map((pb) => ({
            method: pb.method as SaleFormData["paymentBreakdown"][0]["method"],
            amount: parseFloat(String(pb.amount || 0)),
            transactionId: pb.transactionId,
            checkNumber: pb.checkNumber,
            bnplTransactionId: pb.bnplTransactionId,
            bnplPaymentDate: pb.bnplPaymentDate,
            receivedBy: pb.receivedBy,
            notes: pb.notes,
            paymentDate: pb.paymentDate,
          })),
          isFullyPaid: quotation.isFullyPaid || false,
          paidAmount: parseFloat(String(quotation.paidAmount || 0)),
          customerNote: quotation.quotationNote || "",
          items: itemsWithEmpty,
          storeId: quotation.storeId || "",
          createdBy: quotation.createdBy || "",
        });

        // Set sale type based on types array
        if (normalizedTypes.length > 0) {
          setSaleType(normalizedTypes[0] === "local" ? "LOCAL" : "GENERAL");
        }

        // Set customer found status
        if (quotation.customerName) {
          setCustomerFound(true);
        }
      } catch (err) {
        console.error("Error fetching sales quotation:", err);
        setError(
          err instanceof Error ? err.message : "Failed to load quotation"
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadQuotation();
  }, [quotationId, isInitialized]);

  // Auto-hide snackbar after a short delay
  useEffect(() => {
    if (!snackbar.open) return;
    const timer = setTimeout(
      () => setSnackbar((prev) => ({ ...prev, open: false })),
      3000
    );
    return () => clearTimeout(timer);
  }, [snackbar.open]);

  useEffect(() => {
    // Step 1: Run basic recalculations on each item (item-level only, no bill-level adjustments)
    // This calculates pRate, rateAfterDiscAdj, taxAmount, estimateAmount, etc.
    const itemsWithRecalculatedFields = formData.items.map((item) =>
      recalculateItem(item, formData.isTaxInclusive)
    );

    // Step 2: Calculate bill totals using the new calculation-logic.ts
    // This follows the exact formulas from calculation-logic.md
    const billCalculation = calculateBillAmount(
      itemsWithRecalculatedFields,
      formData.isTaxInclusive,
      formData.beforeTaxDiscount1Percent,
      formData.beforeTaxDiscount2Percent,
      formData.beforeTaxAdjustment,
      formData.beforeTaxAddition,
      formData.gstPercent,
      formData.afterTaxDiscount1Percent,
      formData.afterTaxDiscount2Percent,
      formData.afterTaxAdjustment,
      formData.afterTaxAddition
    );

    // Step 3: Add freight amount to total bill amount (freight is not in calculation-logic.md)
    const totalBillAmountWithFreight =
      billCalculation.totalBillAmount + formData.freightAmount;

    // Step 4: Map to CalculationResult format for compatibility
    // Calculate subTotal as sum of item totals (for display)
    const subTotal = billCalculation.items.reduce(
      (sum, itemResult) => sum + itemResult.itemTotal,
      0
    );

    // Calculate afterTaxTotal (taxIncludedTotal before final after-tax adjustments)
    // This is the taxIncludedTotal from the calculation
    const afterTaxTotal = billCalculation.taxIncludedTotal;

    const newTotals: CalculationResult = {
      subTotal,
      baseTotal: billCalculation.baseTotal,
      baseTotalWithoutTax: billCalculation.baseTotalWithoutTax || 0,
      beforeTaxTotal: billCalculation.beforeTaxTotal,
      afterTaxTotal,
      totalBillAmount: totalBillAmountWithFreight,
      distributedTotal: totalBillAmountWithFreight,
    };

    setTotals(newTotals);

    // Step 5: Update items with sRate from the new calculation
    // Note: sRate from calculation-logic doesn't include freight, so we need to adjust it
    // The sRate should be proportional to the final total including freight
    const itemsWithSRate = itemsWithRecalculatedFields.map((item, index) => {
      const itemResult = billCalculation.items[index];
      if (!itemResult) return { ...item, sRate: item.sRate || 0 };

      // Adjust sRate to include freight proportionally
      // sRate = (tba * proportion) / qty, where tba includes freight
      const quantity = item.quantity || 0;
      const proportion = itemResult.itemProportion;
      const adjustedSRate =
        quantity === 0
          ? 0
          : (totalBillAmountWithFreight * proportion) / quantity;

      return {
        ...item,
        sRate: adjustedSRate,
      };
    });

    // Update items in state only if they have changed (to prevent infinite loops)
    if (JSON.stringify(formData.items) !== JSON.stringify(itemsWithSRate)) {
      setFormData((prev) => ({ ...prev, items: itemsWithSRate }));
    }
  }, [
    formData.items,
    formData.isTaxInclusive,
    formData.beforeTaxDiscount1Percent,
    formData.beforeTaxDiscount2Percent,
    formData.beforeTaxAdjustment,
    formData.beforeTaxAddition,
    formData.gstPercent,
    formData.afterTaxDiscount1Percent,
    formData.afterTaxDiscount2Percent,
    formData.afterTaxAdjustment,
    formData.afterTaxAddition,
    formData.freightAmount,
  ]);

  // Fetch user profile on page load
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const response = await authenticatedFetch(
          `${API_BASE_URL}/auth/profile`,
          {
            method: "GET",
            headers: {
              accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          console.error(
            "Failed to fetch user profile:",
            response.status,
            response.statusText
          );
          return;
        }

        const profileData = await response.json();
        console.log("User Profile Data:", profileData);

        // Store profile data in state
        setUserProfile({
          fullName: profileData.fullName,
          email: profileData.email,
          phone: profileData.phone,
          store: profileData.store
            ? {
              storeName: profileData.store.storeName,
              storeCode: profileData.store.storeCode,
              storeLocation: profileData.store.storeLocation,
              country: profileData.store.country,
            }
            : undefined,
        });
      } catch (error) {
        console.error("Error fetching user profile:", error);
      }
    };

    fetchUserProfile();
  }, []);

  const handleCancel = () => {
    if (isEditMode) {
      // Return to read-only mode
      setIsEditMode(false);
    } else {
      // Navigate back
      window.history.back();
    }
  };

  const handleEdit = () => {
    setIsEditMode(true);
  };

  const handlePrint = () => {
    const template = "template1";

    // Filter out empty items
    const activeItems = formData.items.filter(
      (item) =>
        item.itemName && item.itemName.trim() !== "" && item.quantity > 0
    );

    // Map items for printing
    const printItems = activeItems.map((item) => ({
      itemName: item.itemName,
      quantity: item.quantity,
      rate: item.salePrice,
      amount: item.saleAmount || item.salePrice * item.quantity,
      hsnCode: item.hsnCode,
      taxPercent: item.taxPercent,
      mrp: item.mrp,
      discountAmount: item.discountAmount,
    }));

    // Get the first selected payment method for display
    const paymentMethodDisplay =
      formData.paymentMethods.length > 0
        ? formData.paymentMethods[0].toUpperCase()
        : "Cash";

    // Get quotation number from URL or use a placeholder
    const quotationNumber = quotationId || "DRAFT";

    // Map quotation data into invoice print props
    const invoiceProps = {
      primaryColor: "#4F46E5",
      paperSize: "A4",
      orientation: "portrait" as const,
      invoiceTextSize: "medium",
      visibleColumns: ["itemName", "qty", "rate", "totalAmount"],
      // Company information from user profile
      companyName: userProfile?.store?.storeName || "Company Name",
      companyAddress: userProfile?.store?.storeLocation || "",
      companyPhone: userProfile?.phone || "",
      companyEmail: userProfile?.email || "",
      companyGstin: undefined, // Not available in profile response
      invoiceNumber: quotationNumber,
      invoiceDate: formData.purchaseDate,
      customerName: formData.customerName,
      customerPhone: formData.customerPhone,
      salesmanName: formData.salesmanName || "Staff",
      items: printItems,
      subTotal: totals.subTotal,
      adjustment: totals.subTotal - totals.totalBillAmount, // Discount amount
      total: totals.totalBillAmount,
      paymentMade: formData.paidAmount,
      balanceDue: totals.totalBillAmount - formData.paidAmount,
      paymentMode: paymentMethodDisplay,
      remarks: formData.customerNote || "NA",
    };

    printSaleInvoice(template, invoiceProps);
  };

  const handleSave = async ({ isdraft = false }: { isdraft: boolean }) => {
    if (isSaving) return; // Prevent duplicate submissions

    const isItemFilled = (item: SaleFormData["items"][number]) => {
      const hasText =
        item.itemName?.trim() ||
        item.productCode?.trim() ||
        item.productId?.trim() ||
        item.barcode?.trim();
      const hasNumbers =
        (item.quantity || 0) > 0 ||
        (item.rate || 0) > 0 ||
        (item.salePrice || 0) > 0;
      return Boolean(hasText || hasNumbers);
    };

    // Keep UI with empty row but ignore blank rows during submission
    const activeItems = formData.items.filter(isItemFilled);

    try {
      setIsSaving(true);
      // Validate required fields
      if (!formData.customerId) {
        setSnackbar({
          open: true,
          message: "Please select a customer",
          type: "error",
        });
        setIsSaving(false);
        return;
      }

      if (activeItems.length === 0) {
        setSnackbar({
          open: true,
          message: "Please add at least one item",
          type: "error",
        });
        setIsSaving(false);
        return;
      }

      // Find all items marked as new products
      const newItems = activeItems.filter((item) => item.isNewProduct);

      let workingItems = [...activeItems];

      // Create all new products first
      if (newItems.length > 0) {
        const productCreationPromises = newItems.map(async (item) => {
          try {
            // Ensure purchasePrice is at most equal to salePrice
            const purchasePriceForApi = Math.min(
              item.purchaseCost || item.salePrice,
              item.salePrice
            );

            const productData = {
              productCode: item.productCode || item.productId, // Use provided code or TEMP ID
              itemName: item.itemName,
              mrp: item.mrp,
              salePrice: item.salePrice,
              purchasePrice: purchasePriceForApi,
              status: "active",
              isService: false,
              isTaxable: true,
              isReturnable: true,
              isExchangeable: true,
              qty: item.quantity,
              minQty: item.minQuantity || 0,
            };

            console.log("Creating product:", productData);
            const createdProduct = await createProduct(productData);

            // Return mapping of old TEMP ID to new product data
            return {
              tempId: item.productId,
              newProductId: createdProduct.id, // Use the UUID id, not productCode
              newProductData: createdProduct,
            };
          } catch (error) {
            console.error(`Failed to create product ${item.itemName}:`, error);
            throw error;
          }
        });

        // Wait for all products to be created
        const createdProducts = await Promise.all(productCreationPromises);

        // Update formData items with new product IDs and remove isNewProduct flag
        const updatedItems = formData.items.map((item) => {
          const createdProduct = createdProducts.find(
            (p) => p.tempId === item.productId
          );
          if (createdProduct) {
            return {
              ...item,
              productId: createdProduct.newProductId,
              productCode:
                createdProduct.newProductData.productCode || item.productCode,
              barcode: createdProduct.newProductData.barcode || item.barcode,
              isNewProduct: false, // Clear the flag after creation
            };
          }
          return item;
        });

        workingItems = updatedItems.filter(isItemFilled);

        // Persist updates back to form state while keeping any UI-only empty rows intact
        setFormData((prev) => ({
          ...prev,
          items: prev.items.map((item) => {
            const createdProduct = createdProducts.find(
              (p) => p.tempId === item.productId
            );
            if (createdProduct) {
              return {
                ...item,
                productId: createdProduct.newProductId,
                productCode:
                  createdProduct.newProductData.productCode || item.productCode,
                barcode: createdProduct.newProductData.barcode || item.barcode,
                isNewProduct: false,
              };
            }
            return item;
          }),
        }));
      }

      // Convert payment methods to lowercase for API
      const paymentBreakdown = formData.paymentBreakdown
        .filter((pb) => pb.method) // Filter out entries without a method
        .map((pb) => ({
          ...pb,
          method: pb.method.toLowerCase(),
        }));

      const quotationData = {
        types: formData.types,
        customerId: formData.customerId,
        customerCode: formData.customerCode,
        customerName: formData.customerName || undefined,
        customerPhone: formData.customerPhone || undefined,
        reference: formData.reference || undefined,
        quotationDate: formData.purchaseDate,
        salesmanId: formData.salesmanId || undefined,
        salesmanCode: formData.salesmanCode || undefined,
        salesmanName: formData.salesmanName || undefined,
        isTaxInclusive: formData.isTaxInclusive,
        showBeforeTax: formData.showBeforeTax,
        showAfterTax: formData.showAfterTax,
        beforeTaxDiscount1Percent: formData.beforeTaxDiscount1Percent || 0,
        beforeTaxDiscount1Amount: formData.beforeTaxDiscount1Amount || 0,
        beforeTaxDiscount2Percent: formData.beforeTaxDiscount2Percent || 0,
        beforeTaxDiscount2Amount: formData.beforeTaxDiscount2Amount || 0,
        beforeTaxAdjustment: formData.beforeTaxAdjustment || 0,
        beforeTaxAddition: formData.beforeTaxAddition || 0,
        gstPercent: formData.gstPercent || 0,
        estimatePercent: formData.estimatePercent || 0,
        afterTaxDiscount1Percent: formData.afterTaxDiscount1Percent || 0,
        afterTaxDiscount1Amount: formData.afterTaxDiscount1Amount || 0,
        afterTaxDiscount2Percent: formData.afterTaxDiscount2Percent || 0,
        afterTaxDiscount2Amount: formData.afterTaxDiscount2Amount || 0,
        afterTaxAdjustment: formData.afterTaxAdjustment || 0,
        afterTaxAddition: formData.afterTaxAddition || 0,
        freightAmount: formData.freightAmount || 0,
        paymentMethods: formData.paymentMethods,
        paymentBreakdown: paymentBreakdown,
        isFullyPaid: formData.isFullyPaid,
        paidAmount: formData.paidAmount,
        quotationNote: formData.customerNote || undefined,
        saveAsDraft: isdraft,
        items: workingItems.map((item) => {
          const itemData: {
            productId: string;
            itemName: string;
            barcode?: string;
            hsnCode?: string;
            unit: string;
            quantity: number;
            rate: number;
            quotationRate?: number;
            mrp?: number;
            billCost?: number;
            discountAmount?: number;
            discountPercent?: number;
            adjustment?: number;
            taxPercent?: number;
            estimatePercent?: number;
            manufactureDate?: string;
            expiryDate?: string;
          } = {
            productId: item.productId,
            itemName: item.itemName,
            barcode: item.barcode,
            hsnCode: item.hsnCode,
            unit: item.unit,
            quantity: item.quantity,
            rate: item.rate,
            quotationRate: item.sRate,
            mrp: item.mrp,
            billCost: item.billedCost,
            discountAmount: item.discountAmount,
            discountPercent: item.discountPercent,
            adjustment: item.adjustment,
            taxPercent: item.taxPercent || 0,
            estimatePercent: item.estimatePercent || 0,
          };

          // Only include dates if they have valid values
          if (item.manufactureDate && item.manufactureDate.trim()) {
            itemData.manufactureDate = item.manufactureDate;
          }
          if (item.expiryDate && item.expiryDate.trim()) {
            itemData.expiryDate = item.expiryDate;
          }

          return itemData;
        }),
      };

      // Check if we're updating an existing quotation or creating a new one
      if (quotationId && isEditMode) {
        // Update existing quotation
        console.log("Updating sales quotation:", quotationData);
        const updatedQuotation = (await updateSalesQuotation(
          quotationId,
          quotationData
        )) as unknown as ExtendedSalesQuotationApiResponse;

        console.log("Sales quotation updated successfully:", updatedQuotation);

        const quotationNumber =
          updatedQuotation.quotationNumber ||
          updatedQuotation.quoteNumber ||
          updatedQuotation.id;

        setSnackbar({
          open: true,
          message: `Sales quotation ${quotationNumber} ${isdraft ? "saved as draft" : "updated"
            } successfully`,
          type: "success",
        });

        // If saving as draft, route to quotation list after short delay
        if (isdraft) {
          setTimeout(() => {
            router.push("/dashboard/sale/quotation");
          }, 1000);
          return;
        }

        // For save and print, continue with print flow
        // Decide which template to use (quotation doesn't have optical service, so always template1)
        const template = "template1";

        // Map the entered items data for printing
        const printItems = workingItems.map((item) => ({
          itemName: item.itemName,
          quantity: item.quantity,
          rate: item.salePrice,
          amount: item.saleAmount || item.salePrice * item.quantity,
          hsnCode: item.hsnCode,
          taxPercent: item.taxPercent,
          mrp: item.mrp,
          discountAmount: item.discountAmount,
        }));

        // Get the first selected payment method for display
        const paymentMethodDisplay =
          formData.paymentMethods.length > 0
            ? formData.paymentMethods[0].toUpperCase()
            : "Cash";

        // Map quotation data into invoice print props
        const invoiceProps = {
          primaryColor: "#4F46E5",
          paperSize: "A4",
          orientation: "portrait" as const,
          invoiceTextSize: "medium",
          visibleColumns: ["itemName", "qty", "rate", "totalAmount"],
          // Company information from user profile
          companyName: userProfile?.store?.storeName || "Company Name",
          companyAddress: userProfile?.store?.storeLocation || "",
          companyPhone: userProfile?.phone || "",
          companyEmail: userProfile?.email || "",
          companyGstin: undefined, // Not available in profile response
          invoiceNumber: quotationNumber as string,
          invoiceDate: (updatedQuotation.quotationDate || formData.purchaseDate) as string,
          customerName: updatedQuotation.customerName as string,
          customerPhone: formData.customerPhone,
          customerGstin: (updatedQuotation.customer?.gstin || updatedQuotation.customerGstin || "") as string,
          salesmanName: formData.salesmanName || "Staff",
          items: printItems,
          subTotal: totals.subTotal,
          adjustment: totals.subTotal - totals.totalBillAmount, // Discount amount
          total: totals.totalBillAmount,
          paymentMade: Number(updatedQuotation.paidAmount || 0),
          balanceDue: Number(updatedQuotation.balanceAmount || 0),
          paymentMode: paymentMethodDisplay,
          remarks: formData.customerNote || "NA",
        };

        // Open print window and route to quotation list after printing
        printSaleInvoice(template, invoiceProps, () => {
          // After print dialog closes, route to quotation list
          router.push("/dashboard/sale/quotation");
        });
        return;
      }

      // Create new quotation
      console.log("Creating sales quotation:", quotationData);
      const createdQuotation = (await createSalesQuotation(
        quotationData
      )) as unknown as ExtendedSalesQuotationApiResponse;

      console.log("Sales quotation created successfully:", createdQuotation);

      const quotationNumber =
        createdQuotation.quotationNumber ||
        createdQuotation.quoteNumber ||
        createdQuotation.id;

      setSnackbar({
        open: true,
        message: `Sales quotation ${quotationNumber} ${isdraft ? "saved as draft" : "created"
          } successfully`,
        type: "success",
      });

      // If saving as draft, route to quotation list after short delay
      if (isdraft) {
        setTimeout(() => {
          router.push("/dashboard/sale/quotation");
        }, 1000);
        return;
      }

      // For save and print, continue with print flow
      const template = "template1";

      // Map the entered items data for printing
      const printItems = workingItems.map((item) => ({
        itemName: item.itemName,
        quantity: item.quantity,
        rate: item.salePrice,
        amount: item.saleAmount || item.salePrice * item.quantity,
        hsnCode: item.hsnCode,
        taxPercent: item.taxPercent,
        mrp: item.mrp,
        discountAmount: item.discountAmount,
      }));

      // Get the first selected payment method for display
      const paymentMethodDisplay =
        formData.paymentMethods.length > 0
          ? formData.paymentMethods[0].toUpperCase()
          : "Cash";

      // Map quotation data into invoice print props
      const invoiceProps = {
        primaryColor: "#4F46E5",
        paperSize: "A4",
        orientation: "portrait" as const,
        invoiceTextSize: "medium",
        visibleColumns: ["itemName", "qty", "rate", "totalAmount"],
        // Company information from user profile
        companyName: userProfile?.store?.storeName || "Company Name",
        companyAddress: userProfile?.store?.storeLocation || "",
        companyPhone: userProfile?.phone || "",
        companyEmail: userProfile?.email || "",
        companyGstin: undefined, // Not available in profile response
        invoiceNumber: quotationNumber as string,
        invoiceDate: (createdQuotation.quotationDate || formData.purchaseDate) as string,
        customerName: createdQuotation.customerName as string,
        customerPhone: formData.customerPhone,
        customerGstin: (createdQuotation.customer?.gstin || createdQuotation.customerGstin || "") as string,
        salesmanName: formData.salesmanName || "Staff",
        items: printItems,
        subTotal: totals.subTotal,
        adjustment: totals.subTotal - totals.totalBillAmount, // Discount amount
        total: totals.totalBillAmount,
        paymentMade: Number(createdQuotation.paidAmount || 0),
        balanceDue: Number(createdQuotation.balanceAmount || 0),
        paymentMode: paymentMethodDisplay,
        remarks: formData.customerNote || "NA",
      };

      // Open print window and route to quotation list after printing
      printSaleInvoice(template, invoiceProps, () => {
        // After print dialog closes, route to quotation list
        router.push("/dashboard/sale/quotation");
      });
    } catch (error) {
      console.error("Error in save and print:", error);
      setSnackbar({
        open: true,
        message: `Failed to save quotation: ${error instanceof Error ? error.message : "Unknown error"
          }`,
        type: "error",
      });
      setIsSaving(false);
    }
  };

  const handleItemChange = (
    rowIndex: number,
    field: keyof SaleItem,
    value: string | number | Unit
  ) => {
    const updatedItems = formData.items.map((item, index) =>
      index === rowIndex ? { ...item, [field]: value } : item
    );
    setFormData((prev) => ({ ...prev, items: updatedItems }));
  };

  const handleCustomerSearch = (query: string) => {
    if (query.length > 2) {
      const foundCustomer = dummyCustomers.find(
        (c) => c.id === query || c.mobile === query
      );
      if (foundCustomer) {
        setFormData((prev) => ({
          ...prev,
          customerId: query,
          customerName: foundCustomer.name,
          customerPhone: foundCustomer.mobile,
        }));
        setCustomerFound(true);
      } else {
        setFormData((prev) => ({
          ...prev,
          customerId: query,
          customerName: "",
          customerPhone: "",
        }));
        setCustomerFound(false);
      }
    } else {
      setFormData((prev) => ({ ...prev, customerId: query, customerName: "" }));
      setCustomerFound(true);
    }
  };

  const handleCustomerChange = (
    customerId: string,
    customerName: string,
    customerCode: string,
    phoneNumber?: string
  ) => {
    // phoneNumber parameter is available for future use
    void phoneNumber;
    setFormData((prev) => ({
      ...prev,
      customerId: customerId,
      customerCode: customerCode,
      customerName: customerName,
      customerPhone: phoneNumber,
    }));
    setCustomerFound(true);
  };

  // Show loading state when initializing or loading settings
  if (!isInitialized || isLoadingSettings) {
    return (
      <DashboardLayout>
        <DashboardHeader />
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-[#4F46E5]" />
            <p className="text-[#64748B] text-sm">Loading...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Show loading state when loading existing quotation
  if (isLoading) {
    return (
      <DashboardLayout>
        <DashboardHeader />
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-[#4F46E5]" />
            <p className="text-[#64748B] text-sm">Loading quotation...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Show error state
  if (error) {
    return (
      <DashboardLayout>
        <DashboardHeader />
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-4">
            <p className="text-red-600 text-sm">{error}</p>
            <button
              onClick={() => window.history.back()}
              className="px-4 py-2 bg-[#4F46E5] text-white rounded-lg hover:bg-[#4338CA]"
            >
              Go Back
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardHeader />

      <div className="flex flex-col gap-6 pb-8">
        <div className="sticky top-0 z-10 bg-white pb-4 -mt-6 pt-6">
          <div className="flex flex-col">
            <div className="flex items-center justify-between mt-4">
              <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px]">
                Sale Quotation
              </h1>
              <button
                onClick={() => router.push("/dashboard/sale/quotation")}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                aria-label="Go back to sale quotations"
              >
                <ArrowLeft size={18} />
                Go back
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
          <div className="flex flex-col gap-6">
            <SaleHeader
              type={saleType}
              onTypeChange={(type) => {
                setSaleType(type);
                const lowerType = type.toLowerCase();
                setFormData((prev) => ({
                  ...prev,
                  types: [lowerType as SaleType],
                }));
              }}
              customerId={formData.customerCode}
              onCustomerIdChange={handleCustomerSearch}
              customerName={formData.customerName || ""}
              onCustomerNameChange={(value) =>
                setFormData({ ...formData, customerName: value })
              }
              customerFound={customerFound}
              onCustomerChange={handleCustomerChange}
              reference={formData.reference}
              onReferenceChange={(value) => {
                setFormData((prev) => ({ ...prev, reference: value }));
              }}
              invoiceSettings={headerSettings}
              disabled={!isEditMode}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
          <div className="flex flex-col gap-6">
            <SaleItemsTable
              items={formData.items}
              onItemsChange={(updatedItems) =>
                setFormData({ ...formData, items: updatedItems })
              }
              onItemChange={handleItemChange}
              isTaxInclusive={formData.isTaxInclusive}
              disabled={!isEditMode}
            />
            <ActionButtons />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
          <div className="flex flex-col gap-[78px]">
            <div className="flex justify-end">
              <div className="w-[483px]">
                <SaleSummary
                  isTaxInclusive={formData.isTaxInclusive}
                  onTaxInclusiveChange={(value) =>
                    setFormData({ ...formData, isTaxInclusive: value })
                  }
                  beforeTaxDiscount1Percent={formData.beforeTaxDiscount1Percent}
                  beforeTaxDiscount1Amount={formData.beforeTaxDiscount1Amount}
                  onBeforeTaxDiscount1Change={(percent, amount) =>
                    setFormData({
                      ...formData,
                      beforeTaxDiscount1Percent: percent,
                      beforeTaxDiscount1Amount: amount,
                    })
                  }
                  beforeTaxDiscount2Percent={formData.beforeTaxDiscount2Percent}
                  beforeTaxDiscount2Amount={formData.beforeTaxDiscount2Amount}
                  onBeforeTaxDiscount2Change={(percent, amount) =>
                    setFormData({
                      ...formData,
                      beforeTaxDiscount2Percent: percent,
                      beforeTaxDiscount2Amount: amount,
                    })
                  }
                  beforeTaxAdjustment={formData.beforeTaxAdjustment}
                  onBeforeTaxAdjustmentChange={(value) =>
                    setFormData({ ...formData, beforeTaxAdjustment: value })
                  }
                  beforeTaxAddition={formData.beforeTaxAddition}
                  onBeforeTaxAdditionChange={(value) =>
                    setFormData({ ...formData, beforeTaxAddition: value })
                  }
                  afterTaxDiscount1Percent={formData.afterTaxDiscount1Percent}
                  afterTaxDiscount1Amount={formData.afterTaxDiscount1Amount}
                  onAfterTaxDiscount1Change={(percent, amount) =>
                    setFormData({
                      ...formData,
                      afterTaxDiscount1Percent: percent,
                      afterTaxDiscount1Amount: amount,
                    })
                  }
                  afterTaxDiscount2Percent={formData.afterTaxDiscount2Percent}
                  afterTaxDiscount2Amount={formData.afterTaxDiscount2Amount}
                  onAfterTaxDiscount2Change={(percent, amount) =>
                    setFormData({
                      ...formData,
                      afterTaxDiscount2Percent: percent,
                      afterTaxDiscount2Amount: amount,
                    })
                  }
                  afterTaxAdjustment={formData.afterTaxAdjustment}
                  onAfterTaxAdjustmentChange={(value) =>
                    setFormData({ ...formData, afterTaxAdjustment: value })
                  }
                  afterTaxAddition={formData.afterTaxAddition}
                  onAfterTaxAdditionChange={(value) =>
                    setFormData({ ...formData, afterTaxAddition: value })
                  }
                  gstPercent={formData.gstPercent}
                  onGstPercentChange={(value) =>
                    setFormData({ ...formData, gstPercent: value })
                  }
                  gstType={gstType}
                  onGstTypeChange={setGstType}
                  freightAmount={formData.freightAmount}
                  onFreightAmountChange={(value) =>
                    setFormData({ ...formData, freightAmount: value })
                  }
                  subTotal={totals.subTotal}
                  baseTotal={totals.baseTotal}
                  baseTotalWithoutTax={totals.baseTotalWithoutTax}
                  beforeTaxTotal={totals.beforeTaxTotal}
                  afterTaxTotal={totals.afterTaxTotal}
                  totalBillAmount={totals.totalBillAmount}
                  invoiceSettings={summaryInvoiceSettings}
                  disabled={!isEditMode}
                />
              </div>
            </div>

            <FooterActions
              onCancel={handleCancel}
              onSaveDraft={() => handleSave({ isdraft: true })}
              onSaveAndPrint={() => handleSave({ isdraft: false })}
              onEdit={handleEdit}
              onPrint={handlePrint}
              mode={isEditMode ? "edit" : "readonly"}
              isLoading={isSaving}
            />
          </div>
        </div>
      </div>

      {/* Snackbar */}
      {snackbar.open && (
        <div
          className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg text-white transition-opacity duration-300 ${snackbar.type === "success" ? "bg-green-600" : "bg-red-600"
            }`}
          role="status"
        >
          {snackbar.message}
        </div>
      )}
    </DashboardLayout>
  );
}

// Main page component with Suspense boundary
export default function SaleQuotationPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout>
          <DashboardHeader />
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-[#4F46E5]" />
              <p className="text-[#64748B] text-sm">Loading...</p>
            </div>
          </div>
        </DashboardLayout>
      }
    >
      <NewSaleQuotationContent />
    </Suspense>
  );
}
