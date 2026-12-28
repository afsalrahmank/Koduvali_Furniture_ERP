"use client";

import React, { useState, useEffect, Suspense, useRef, useMemo, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import DashboardLayout from "@/app/dashboard/components/DashboardLayout";
import DashboardHeader from "@/app/dashboard/components/DashboardHeader";
import {
  SaleHeader,
  ActionButtons,
  SaleItemsTable,
  SaleSummary,
  FooterActions,
  OpticalPrescription,
  ServiceModal,
} from "../../new/components";
import {
  SaleFormData,
  SaleItem,
  Unit,
  SaleType,
  OpticalPrescriptionData,
} from "../../new/types/saleTypes";
import { PaymentDetails, PaymentMethod, PaymentBreakdown } from "./components/PaymentDetails";
import {
  recalculateItem,
  CalculationResult,
} from "../../new/utils/calculations";
import { calculateBillAmount } from "../../new/utils/calculation-logic";
import { printSaleInvoice } from "../../new/utils/printInvoice";
import { createProduct } from "../../new/services/createProductApi";
import {
  createSaleOrder,
  fetchSalesOrderById,
  updateSalesOrder,
} from "../services/salesOrderApi";
import type { SalesOrderApiResponse, SalesOrderItem } from "../../return/services/saleOrderApi";
import { authenticatedFetch } from "@/lib/auth";
import { Loader2, ArrowLeft } from "lucide-react";
import { numberToWords } from "@/app/dashboard/settings/invoice-options/templates/utils/numberToWords";
import { useAuthContext } from "@/context/AuthContext";
import {
  getSaleOrderSettings,
  mapApiToUi,
  SaleOrderSettingsRequest,
  SaleOrderSettingsApiResponse,
} from "@/app/dashboard/settings/sale-order/services/saleOrderSettingsApi";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";

// Extended interfaces for API response with additional fields
interface ExtendedSalesOrderApiResponse extends Omit<SalesOrderApiResponse, "items"> {
  paymentMethods?: string[];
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
  paidAmount?: string | number;
  advanceAmount?: string | number;
  customerGstin?: string;
  customer?: {
    gstin?: string;
    [key: string]: unknown;
  };
  opticalPrescription?: OpticalPrescriptionData | string | null;
  balanceAmount?: string | number;
  items: ExtendedSalesOrderItem[];
  doctorsName?: string;
  doctors_name?: string;
  optical_prescription?: OpticalPrescriptionData | string | null;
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
}

interface ExtendedSalesOrderItem extends Omit<SalesOrderItem, "product" | "sequenceNumber" | "estimatePercent" | "estimateAmount" | "taxPercent" | "taxAmount" | "quantity" | "rate" | "saleRate" | "totalAmount" | "discountAmount" | "discountPercent" | "adjustment" | "rateAfterDiscountAdjustment" | "mrp" | "billCost" | "itemName" | "barcode" | "unit" | "productId" | "id" | "salesOrderId"> {
  id?: string;
  salesOrderId?: string;
  productId?: string;
  product?: {
    id?: string;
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
  salePrice?: string | number;
  saleAmount?: string | number;
  totalAmount?: string | number;
  hsn?: string;
  taxPct?: string | number;
  taxPercent?: string | number;
  taxAmount?: string | number;
  mrp?: string | number;
  billCost?: string | number;
  purchaseCost?: string | number;
  billedCost?: string | number;
  discountAmount?: string | number;
  discountPercent?: string | number;
  adjustment?: string | number;
  rateAfterDiscountAdjustment?: string | number;
  estimatePercent?: string | number;
  estimateAmount?: string | number;
  purchaseAmount?: string | number;
  billedAmount?: string | number;
  batch?: string;
  manufactureDate?: string;
  expiryDate?: string;
  category?: string;
  sequenceNumber?: number;
  doctorsName?: string;
  doctors_name?: string;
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
}

const dummyCustomers = [
  { id: "12345", name: "John Doe", mobile: "9876543210" },
  { id: "67890", name: "Jane Smith", mobile: "9999999999" },
  { id: "11111", name: "Peter Jones", mobile: "8888888888" },
];

// Extract the main component logic into a separate component
function NewSaleOrderContent() {
  const { isInitialized } = useAuthContext();
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams?.get("id");

  // Local state for sale order settings
  const [saleOrderSettingsData, setSaleOrderSettingsData] =
    useState<SaleOrderSettingsRequest | null>(null);
  const [isLoadingSettings, setIsLoadingSettings] = useState(false);

  const [saleType, setSaleType] = useState("GENERAL");
  const [gstType, setGstType] = useState<"inState" | "outState">("inState");
  const [customerFound, setCustomerFound] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // If no orderId, start in edit mode (creating new order)
  // If orderId exists, start in view mode (viewing existing order)
  const [isEditMode, setIsEditMode] = useState(!orderId);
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

  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [showOpticalPrescription, setShowOpticalPrescription] = useState(false);

  const [serviceType, setServiceType] = useState<"opticals" | "">("");

  // User profile data from API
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
  } | null>(null);

  const [formData, setFormData] = useState<SaleFormData>({
    customerId: "",
    customerCode: "",
    customerName: "",
    customerPhone: "",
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

  // Payment state for sale orders (advanceAmount instead of paidAmount)
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(["cash"]);
  const [paymentBreakdown, setPaymentBreakdown] = useState<PaymentBreakdown[]>([]);
  const [advanceAmount, setAdvanceAmount] = useState(0);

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

  // Fetch sale order settings from API
  useEffect(() => {
    if (!isInitialized) {
      return;
    }

    const fetchSaleOrderSettings = async () => {
      try {
        setIsLoadingSettings(true);
        const response = await getSaleOrderSettings();

        if (response.success && response.data) {
          // Map API response to UI format
          const apiData = response.data as SaleOrderSettingsApiResponse;
          const uiData = mapApiToUi(apiData);
          setSaleOrderSettingsData(uiData);
        }
      } catch (error) {
        console.error("Error fetching sale order settings:", error);
        // Continue with default values if fetch fails
      } finally {
        setIsLoadingSettings(false);
      }
    };

    fetchSaleOrderSettings();
  }, [isInitialized]);

  // Apply sale order settings defaults when settings load
  useEffect(() => {
    if (!isInitialized || isLoadingSettings || !saleOrderSettingsData) {
      return;
    }

    // Only apply defaults once on initial load
    if (hasAppliedInitialSettings.current) {
      return;
    }

    // Don't apply defaults if we're loading an existing order
    // The order data will override defaults when loaded
    if (orderId) {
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
      if (saleOrderSettingsData.salesOrderTaxInclusive !== undefined) {
        updates.isTaxInclusive = saleOrderSettingsData.salesOrderTaxInclusive;
      }

      // Apply show before/after tax defaults
      if (saleOrderSettingsData.salesOrderShowBeforeTax !== undefined) {
        updates.showBeforeTax = saleOrderSettingsData.salesOrderShowBeforeTax;
      }
      if (saleOrderSettingsData.salesOrderShowAfterTax !== undefined) {
        updates.showAfterTax = saleOrderSettingsData.salesOrderShowAfterTax;
      }

      // Apply GST and estimate percent defaults
      if (saleOrderSettingsData.salesOrderGstPercent !== undefined) {
        const gstPercent = parseFloat(String(saleOrderSettingsData.salesOrderGstPercent)) || 0;
        updates.gstPercent = gstPercent;
      }
      if (saleOrderSettingsData.salesOrderEstimatePercent !== undefined) {
        const estimatePercent =
          parseFloat(String(saleOrderSettingsData.salesOrderEstimatePercent)) || 0;
        updates.estimatePercent = estimatePercent;
      }

      // Apply default type
      if (saleOrderSettingsData.salesOrderDefaultType) {
        const defaultType = saleOrderSettingsData.salesOrderDefaultType.toLowerCase();
        // Cast to SaleType, default to 'general' if not valid
        updates.types = [defaultType as SaleType];
        setSaleType(defaultType.toUpperCase());
      } else if (
        saleOrderSettingsData.salesOrderEnableType &&
        saleOrderSettingsData.salesOrderCustomTypeNames
      ) {
        // If types are enabled but no default, use first custom type or "general"
        const customTypes = Object.keys(saleOrderSettingsData.salesOrderCustomTypeNames);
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
  }, [isInitialized, isLoadingSettings, saleOrderSettingsData, orderId]);

  // Map saleOrderSettingsData to invoiceSettings structure for SaleHeader compatibility
  const headerSettings = useMemo(() => {
    if (!saleOrderSettingsData) return null;
    return {
      invoiceEnableType: saleOrderSettingsData.salesOrderEnableType,
      invoiceDefaultType: saleOrderSettingsData.salesOrderDefaultType,
      customTypeNames: saleOrderSettingsData.salesOrderCustomTypeNames,
      invoiceEnableReference: saleOrderSettingsData.salesOrderEnableReference,
      invoiceEnableSalesman: saleOrderSettingsData.salesOrderEnableSalesman,
    };
  }, [saleOrderSettingsData]);

  // Map saleOrderSettingsData to invoiceSettings structure for print template compatibility
  const invoiceSettings = useMemo(() => {
    if (!saleOrderSettingsData) return null;
    return {
      invoiceTemplate: saleOrderSettingsData.salesOrderTemplate,
      invoicePrimaryColor: saleOrderSettingsData.salesOrderPrimaryColor,
      invoicePaperType: saleOrderSettingsData.salesOrderPaperType,
      invoiceExtraSpaceTop: saleOrderSettingsData.salesOrderExtraSpaceTop,
      invoiceEndingNote: saleOrderSettingsData.salesOrderEndingNote,
      invoicePrintTableColumns: saleOrderSettingsData.salesOrderPrintTableColumns,
      salesInvoiceItemColumnVisibility: saleOrderSettingsData.salesOrderItemColumnVisibility,
      saleInvoicePrintCompanyName: saleOrderSettingsData.saleOrderPrintCompanyName,
      saleInvoiceShowCompanyName: saleOrderSettingsData.saleOrderShowCompanyName,
      saleInvoicePrintCompanyLogo: saleOrderSettingsData.saleOrderPrintCompanyLogo,
      saleInvoiceShowCompanyLogo: saleOrderSettingsData.saleOrderShowCompanyLogo,
      saleInvoicePrintCompanyAddress: saleOrderSettingsData.saleOrderPrintCompanyAddress,
      saleInvoiceShowCompanyAddress: saleOrderSettingsData.saleOrderShowCompanyAddress,
      saleInvoicePrintCompanyEmail: saleOrderSettingsData.saleOrderPrintCompanyEmail,
      saleInvoiceShowCompanyEmail: saleOrderSettingsData.saleOrderShowCompanyEmail,
      saleInvoicePrintCompanyPhone: saleOrderSettingsData.saleOrderPrintCompanyPhone,
      saleInvoiceShowCompanyPhone: saleOrderSettingsData.saleOrderShowCompanyPhone,
      saleInvoicePrintCompanyGstNumber: saleOrderSettingsData.saleOrderPrintCompanyGstNumber,
      saleInvoiceShowCompanyGstNumber: saleOrderSettingsData.saleOrderShowCompanyGstNumber,
    };
  }, [saleOrderSettingsData]);

  // Map saleOrderSettingsData to invoiceSettings structure for SaleSummary compatibility
  const summaryInvoiceSettings = useMemo(() => {
    if (!saleOrderSettingsData) return null;
    return {
      invoiceShowBeforeTax: saleOrderSettingsData.salesOrderShowBeforeTax,
      invoiceShowAfterTax: saleOrderSettingsData.salesOrderShowAfterTax,
      invoiceEnableBeforeTaxDiscount1: saleOrderSettingsData.salesOrderEnableBeforeTaxDiscount1,
      invoiceEnableBeforeTaxDiscount2: saleOrderSettingsData.salesOrderEnableBeforeTaxDiscount2,
      invoiceEnableBeforeTaxAdjustment: saleOrderSettingsData.salesOrderEnableBeforeTaxAdjustment,
      invoiceEnableBeforeTaxAddition: saleOrderSettingsData.salesOrderEnableBeforeTaxAddition,
      invoiceEnableAfterTaxDiscount1: saleOrderSettingsData.salesOrderEnableAfterTaxDiscount1,
      invoiceEnableAfterTaxDiscount2: saleOrderSettingsData.salesOrderEnableAfterTaxDiscount2,
      invoiceEnableAfterTaxAdjustment: saleOrderSettingsData.salesOrderEnableAfterTaxAdjustment,
      invoiceEnableAfterTaxAddition: saleOrderSettingsData.salesOrderEnableAfterTaxAddition,
      invoiceEnableFreightAmount: saleOrderSettingsData.salesOrderEnableFreightAmount,
    };
  }, [saleOrderSettingsData]);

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

  // Fetch order data when id is present
  useEffect(() => {
    if (!isInitialized) return;
    if (!orderId) return;

    const loadOrder = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const order = (await fetchSalesOrderById(
          orderId
        )) as ExtendedSalesOrderApiResponse;

        // Transform API response to SaleFormData
        const transformedItems: SaleItem[] = (order.items || []).map(
          (item: ExtendedSalesOrderItem, index: number) => {
            const apiItem: ExtendedSalesOrderItem = item;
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
                String(apiItem.saleRate || apiItem.salePrice || apiItem.rate || 0)
              ),
              discountAmount: parseFloat(String(apiItem.discountAmount || 0)),
              discountPercent: parseFloat(String(apiItem.discountPercent || 0)),
              adjustment: parseFloat(String(apiItem.adjustment || 0)),
              rateAfterDiscAdj: parseFloat(
                String(
                  apiItem.rateAfterDiscountAdjustment || apiItem.rate || 0
                )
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
                  apiItem.rate ||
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

        // Helper to parse potential stringified JSON
        const parseSafely = (data: unknown) => {
          if (typeof data === 'string') {
            try { return JSON.parse(data); } catch { return data; }
          }
          return data;
        };

        // Scan for optical service in all items
        const orderItems = (order.items || []) as ExtendedSalesOrderItem[];

        // Try to find ANY item that looks like optical or has prescription attributes
        const opticalItem = orderItems.find((item) => {
          const lowerName = (item.itemName || item.product?.productName || item.product?.itemName || "").toLowerCase();
          const hasPresc = !!(
            item.product?.serviceAttributes?.requiresPrescription ||
            item.serviceAttributes?.requiresPrescription ||
            item.product?.service_attributes?.requires_prescription ||
            item.service_attributes?.requires_prescription
          );
          return lowerName === "optical" || lowerName === "optical service" || hasPresc;
        });

        const opticalDataFromItem = opticalItem ? parseSafely(
          opticalItem.product?.serviceAttributes?.requiresPrescription ||
          opticalItem.serviceAttributes?.requiresPrescription ||
          opticalItem.product?.service_attributes?.requires_prescription ||
          opticalItem.service_attributes?.requires_prescription ||
          opticalItem.product?.serviceAttributes?.requires_prescription ||
          opticalItem.product?.service_attributes?.requires_prescription
        ) : null;

        const doctorsNameFromFoundItem = opticalItem ? (
          opticalItem.product?.doctorsName ||
          opticalItem.doctorsName ||
          opticalItem.product?.doctors_name ||
          opticalItem.doctors_name ||
          opticalItem.product?.serviceAttributes?.doctorsName ||
          opticalItem.product?.service_attributes?.doctorsName
        ) : "";

        const finalOpticalPrescription = parseSafely(
          opticalDataFromItem ||
          order.serviceAttributes?.requiresPrescription ||
          order.service_attributes?.requires_prescription ||
          order.opticalPrescription ||
          order.optical_prescription
        );

        const finalDoctorsName = (
          doctorsNameFromFoundItem ||
          order.doctorsName ||
          order.doctors_name ||
          order.serviceAttributes?.doctorsName ||
          order.service_attributes?.doctorsName ||
          ""
        );

        // Format dates
        const orderDate = order.orderDate
          ? new Date(order.orderDate)
          : new Date();
        const orderTime = order.orderTime
          ? new Date(order.orderTime)
          : orderDate;

        // Normalize types
        const allowedTypes: SaleFormData["types"] = ["general", "local"];
        const normalizedTypes = (order.types as string[] | undefined)
          ?.map((t) => (t || "").toLowerCase())
          ?.filter((t): t is SaleFormData["types"][number] =>
            allowedTypes.includes(t as SaleFormData["types"][number])
          ) || ["general"];

        // Add empty item at the end
        const itemsWithEmpty = [...transformedItems];
        if (
          itemsWithEmpty.length === 0 ||
          itemsWithEmpty[itemsWithEmpty.length - 1].itemName
        ) {
          itemsWithEmpty.push(buildEmptyItem(itemsWithEmpty.length + 1));
        }

        // Set GST type
        if (order.igstAmount && Number(order.igstAmount) > 0) {
          setGstType("outState");
        } else {
          setGstType("inState");
        }

        // Set form data
        setFormData({
          customerId: order.customerId || "",
          customerCode: order.customerCode || "",
          customerName: order.customerName || "",
          customerPhone: order.customerPhone || "",
          reference: order.reference || "",
          orderDate: orderDate.toLocaleDateString('en-CA'),
          orderTime: orderTime.toISOString(),
          purchaseDate: orderDate.toLocaleDateString('en-CA'),
          purchaseTime: orderTime.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
          }),
          salesmanId: order.salesmanId || "",
          salesmanCode: order.salesmanCode || "",
          salesmanName: order.salesmanName || "",
          types: normalizedTypes,
          isTaxInclusive: order.isTaxInclusive ?? false,
          showBeforeTax: order.showBeforeTax ?? true,
          showAfterTax: order.showAfterTax ?? true,
          beforeTaxDiscount1Percent: parseFloat(
            String(order.beforeTaxDiscount1Percent || 0)
          ),
          beforeTaxDiscount1Amount: parseFloat(
            String(order.beforeTaxDiscount1Amount || 0)
          ),
          beforeTaxDiscount2Percent: parseFloat(
            String(order.beforeTaxDiscount2Percent || 0)
          ),
          beforeTaxDiscount2Amount: parseFloat(
            String(order.beforeTaxDiscount2Amount || 0)
          ),
          beforeTaxAdjustment: parseFloat(
            String(order.beforeTaxAdjustment || 0)
          ),
          beforeTaxAddition: parseFloat(String(order.beforeTaxAddition || 0)),
          gstPercent: parseFloat(String(order.gstPercent || 0)),
          estimatePercent: parseFloat(String(order.estimatePercent || 0)),
          afterTaxDiscount1Percent: parseFloat(
            String(order.afterTaxDiscount1Percent || 0)
          ),
          afterTaxDiscount1Amount: parseFloat(
            String(order.afterTaxDiscount1Amount || 0)
          ),
          afterTaxDiscount2Percent: parseFloat(
            String(order.afterTaxDiscount2Percent || 0)
          ),
          afterTaxDiscount2Amount: parseFloat(
            String(order.afterTaxDiscount2Amount || 0)
          ),
          afterTaxAdjustment: parseFloat(
            String(order.afterTaxAdjustment || 0)
          ),
          afterTaxAddition: parseFloat(String(order.afterTaxAddition || 0)),
          freightAmount: parseFloat(String(order.freightAmount || 0)),
          paymentMethods: ["cash"],
          paymentBreakdown: [],
          isFullyPaid: order.isFullyPaid || false,
          paidAmount: parseFloat(String(order.paidAmount || 0)),
          customerNote: order.orderNote || "",
          items: itemsWithEmpty,
          storeId: order.storeId || "",
          createdBy: order.createdBy || "",
          doctorsName: finalDoctorsName,
          opticalPrescription: finalOpticalPrescription,
        });

        // Set payment fields from order data
        if (order.paymentMethods && Array.isArray(order.paymentMethods)) {
          setPaymentMethods(order.paymentMethods as PaymentMethod[]);
        }
        if (order.paymentBreakdown && Array.isArray(order.paymentBreakdown)) {
          setPaymentBreakdown(order.paymentBreakdown as PaymentBreakdown[]);
        }
        // Use advanceAmount if available, otherwise fall back to paidAmount
        const initialAdvanceAmount = parseFloat(String(order.advanceAmount || order.paidAmount || 0));
        setAdvanceAmount(initialAdvanceAmount);

        // Show prescription if data exists or optical item found
        if (finalDoctorsName || finalOpticalPrescription || opticalItem) {
          setShowOpticalPrescription(true);
        }

        // Set sale type based on types array
        if (normalizedTypes.length > 0) {
          setSaleType(normalizedTypes[0] === "local" ? "LOCAL" : "GENERAL");
        }

        // Set customer found status
        if (order.customerName) {
          setCustomerFound(true);
        }
      } catch (err) {
        console.error("Error fetching sales order:", err);
        setError(err instanceof Error ? err.message : "Failed to load order");
      } finally {
        setIsLoading(false);
      }
    };

    loadOrder();
  }, [orderId, isInitialized]);

  // Auto-hide snackbar after a short delay
  useEffect(() => {
    if (!snackbar.open) return;
    const timer = setTimeout(
      () => setSnackbar((prev) => ({ ...prev, open: false })),
      3000
    );
    return () => clearTimeout(timer);
  }, [snackbar.open]);

  // Apply invoice settings defaults when settings load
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

  // Load sales person from localStorage on mount
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (
      !formData.salesmanId &&
      !formData.salesmanCode &&
      !formData.salesmanName
    ) {
      try {
        const savedSalesPerson = localStorage.getItem(
          "lastSelectedSalesPerson"
        );
        if (savedSalesPerson) {
          const salesPersonData = JSON.parse(savedSalesPerson);
          if (
            salesPersonData.salesmanId ||
            salesPersonData.salesmanCode ||
            salesPersonData.salesmanName
          ) {
            setFormData((prev) => ({
              ...prev,
              salesmanId: salesPersonData.salesmanId || "",
              salesmanCode: salesPersonData.salesmanCode || "",
              salesmanName: salesPersonData.salesmanName || "",
            }));
          }
        }
      } catch (error) {
        console.error("Error loading sales person from localStorage:", error);
      }
    }
  }, [
    formData.salesmanCode,
    formData.salesmanId,
    formData.salesmanName,
  ]);



  const handleDoctorsNameChange = (name: string) => {
    setFormData((prev) => ({ ...prev, doctorsName: name }));
  };

  const ensureOpticalPrescription = (data: Partial<SaleFormData>): OpticalPrescriptionData => {
    const defaultPrescription: OpticalPrescriptionData = {
      left: {
        far: { sph: "", cyl: "", axis: "", va: "", pdr: "" },
        near: { sph: "", cyl: "", axis: "", va: "", pdr: "" },
      },
      right: {
        far: { sph: "", cyl: "", axis: "", va: "", pdr: "" },
        near: { sph: "", cyl: "", axis: "", va: "", pdr: "" },
      },
    };

    if (!data || !data.opticalPrescription) return defaultPrescription;

    const p = data.opticalPrescription;
    return {
      left: {
        far: { ...defaultPrescription.left.far, ...(p.left?.far || {}) },
        near: { ...defaultPrescription.left.near, ...(p.left?.near || {}) },
      },
      right: {
        far: { ...defaultPrescription.right.far, ...(p.right?.far || {}) },
        near: { ...defaultPrescription.right.near, ...(p.right?.near || {}) },
      },
    };
  };

  const handleOpticalPrescriptionChange = (
    side: "left" | "right",
    distance: "far" | "near",
    field: "sph" | "cyl" | "axis" | "va" | "pdr",
    value: string
  ) => {
    setFormData((prev) => {
      const base = ensureOpticalPrescription(prev);
      const next: OpticalPrescriptionData = {
        ...base,
        [side]: {
          ...base[side],
          [distance]: {
            ...base[side][distance],
            [field]: value,
          },
        },
      };
      return {
        ...prev,
        opticalPrescription: next,
      };
    });
  };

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
    const totalBillAmountWithFreight = billCalculation.totalBillAmount + formData.freightAmount;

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
        quantity === 0 ? 0 : (totalBillAmountWithFreight * proportion) / quantity;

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

  const handlePrint = (customOrder?: ExtendedSalesOrderApiResponse, callback?: () => void) => {
    // Filter out empty items
    const activeItems = (customOrder?.items || formData.items).filter(
      (item: ExtendedSalesOrderItem | SaleItem) => {
        const itemName = 'itemName' in item ? item.itemName : (item as ExtendedSalesOrderItem).product?.productName;
        const quantity = 'quantity' in item ? Number(item.quantity || 0) : 0;
        return itemName && quantity > 0;
      }
    );

    // Map items for printing
    const printItems = activeItems.map((item: ExtendedSalesOrderItem | SaleItem) => {
      const quantity = 'quantity' in item ? Number(item.quantity || 0) : 0;
      const listRate = Number(item.rate || 0);
      const sRate = 'salePrice' in item
        ? Number(item.salePrice || (item as ExtendedSalesOrderItem).rate || 0)
        : Number((item as SaleItem).sRate || (item as SaleItem).salePrice || (item as SaleItem).rate || 0);
      return {
        itemName: ('itemName' in item ? item.itemName : (item as ExtendedSalesOrderItem).product?.productName) || "Item",
        quantity: quantity,
        rate: listRate || sRate,
        sRate,
        amount: 'saleAmount' in item ? Number(item.saleAmount || (item as ExtendedSalesOrderItem).totalAmount || sRate * quantity) : Number((item as SaleItem).saleAmount || sRate * quantity),
        hsnCode: item.hsnCode || ('hsn' in item ? item.hsn : undefined),
        unit: item.unit || "Pcs.",
        taxPercent: Number(item.taxPercent || 0),
        mrp: Number(item.mrp || 0),
        discountPct: Number(item.discountPercent || 0),
        discountAmount: Number(item.discountAmount || 0),
      };
    });

    // Get the first selected payment method for display
    const paymentMethodDisplay =
      formData.paymentMethods.length > 0
        ? formData.paymentMethods[0].toUpperCase()
        : "Cash";

    // Decide which template to use based on settings selection
    const usedOpticalService = Boolean(formData.opticalPrescription || customOrder?.opticalPrescription);
    const configuredTemplate = (invoiceSettings?.invoiceTemplate || "template1") as Parameters<typeof printSaleInvoice>[0];
    const template = ["template2", "template5", "template6"].includes(configuredTemplate)
      ? configuredTemplate
      : (usedOpticalService ? "template2" : configuredTemplate);

    // Map column visibility from settings
    const getVisibleColumns = (): string[] => {
      if (usedOpticalService) {
        return ["itemName", "hsn", "taxPct", "mrp", "discountAmount", "qty", "totalAmount"];
      }

      if (invoiceSettings?.invoicePrintTableColumns) {
        const printColumns = Object.keys(invoiceSettings.invoicePrintTableColumns)
          .filter((key) => (invoiceSettings.invoicePrintTableColumns as Record<string, boolean>)[key]);
        if (printColumns.length > 0) return printColumns;
      }

      return ["itemName", "qty", "rate", "totalAmount"];
    };

    const getLogoDataUrl = (logoBase64?: string): string | undefined => {
      if (!logoBase64) return undefined;
      if (logoBase64.startsWith("data:")) return logoBase64;
      return `data:image/png;base64,${logoBase64}`;
    };

    // Calculate total in words
    const totalInWords = numberToWords(totals.totalBillAmount);

    // Get order number
    const orderNumber = customOrder?.orderNumber || orderId || "DRAFT";

    // Map data into invoice print props
    const invoiceProps = {
      ...(invoiceSettings?.invoicePrimaryColor ? { primaryColor: invoiceSettings.invoicePrimaryColor as string } : {}),
      paperSize: (template === "template5" || template === "template6") ? "A5" : "A4",
      orientation: (template === "template5" || template === "template6") ? ("landscape" as const) : ("portrait" as const),
      invoiceTextSize: "medium",
      visibleColumns: getVisibleColumns(),
      ...(invoiceSettings?.invoiceEndingNote ? { endingNote: invoiceSettings.invoiceEndingNote as string } : {}),
      ...(invoiceSettings?.invoicePaperType ? { paperType: invoiceSettings.invoicePaperType as "regular" | "thermal" } : {}),
      ...(invoiceSettings?.invoiceExtraSpaceTop !== undefined ? { extraSpaceTop: invoiceSettings.invoiceExtraSpaceTop as number } : {}),
      ...(invoiceSettings?.invoicePrintTableColumns ? { printTableColumns: invoiceSettings.invoicePrintTableColumns as Record<string, boolean> } : {}),

      // Company information from settings
      ...(invoiceSettings?.saleInvoiceShowCompanyName ? {
        companyName: (invoiceSettings.saleInvoicePrintCompanyName || userProfile?.store?.storeName || "Company Name") as string
      } : {}),
      ...(invoiceSettings?.saleInvoiceShowCompanyLogo && invoiceSettings?.saleInvoicePrintCompanyLogo ? {
        companyLogo: getLogoDataUrl(invoiceSettings.saleInvoicePrintCompanyLogo as string)
      } : {}),
      ...(invoiceSettings?.saleInvoiceShowCompanyAddress && invoiceSettings?.saleInvoicePrintCompanyAddress ? {
        companyAddress: invoiceSettings.saleInvoicePrintCompanyAddress as string
      } : {}),
      ...(invoiceSettings?.saleInvoiceShowCompanyEmail && invoiceSettings?.saleInvoicePrintCompanyEmail ? {
        companyEmail: invoiceSettings.saleInvoicePrintCompanyEmail as string
      } : {}),
      ...(invoiceSettings?.saleInvoiceShowCompanyPhone && invoiceSettings?.saleInvoicePrintCompanyPhone ? {
        companyPhone: invoiceSettings.saleInvoicePrintCompanyPhone as string
      } : {}),
      ...(invoiceSettings?.saleInvoiceShowCompanyGstNumber && invoiceSettings?.saleInvoicePrintCompanyGstNumber ? {
        companyGstin: invoiceSettings.saleInvoicePrintCompanyGstNumber as string
      } : {}),

      invoiceNumber: orderNumber,
      invoiceDate: customOrder?.orderDate || formData.orderDate || formData.purchaseDate,
      customerName: customOrder?.customerName || formData.customerName,
      customerPhone: customOrder?.customerPhone || formData.customerPhone,
      customerGstin: (customOrder?.customer?.gstin || customOrder?.customerGstin || "") as string,
      salesmanName: customOrder?.salesmanName || formData.salesmanName || "Staff",
      items: printItems,
      subTotal: totals.subTotal,
      adjustment: 0,
      total: totals.totalBillAmount,
      totalInWords: totalInWords,
      paymentMade: Number(customOrder?.paidAmount || formData.paidAmount || 0),
      balanceDue: Number(customOrder?.balanceAmount || (totals.totalBillAmount - formData.paidAmount) || 0),
      paymentMode: paymentMethodDisplay,
      remarks: formData.customerNote || "NA",

      // Tax-related fields
      gstPercent: formData.gstPercent || 0,
      gstType: gstType,
      isTaxInclusive: formData.isTaxInclusive,
      cgstAmount: gstType === "inState" ? (totals.totalBillAmount - totals.beforeTaxTotal) / 2 : 0,
      sgstAmount: gstType === "inState" ? (totals.totalBillAmount - totals.beforeTaxTotal) / 2 : 0,
      igstAmount: gstType === "outState" ? (totals.totalBillAmount - totals.beforeTaxTotal) : 0,

      // Bill-level discount and adjustment fields for Template4
      beforeTaxDiscount1: formData.beforeTaxDiscount1Amount,
      beforeTaxDiscount2: formData.beforeTaxDiscount2Amount,
      beforeTaxAdjustment: formData.beforeTaxAdjustment,
      beforeTaxAddition: formData.beforeTaxAddition,
      afterTaxDiscount1: formData.afterTaxDiscount1Amount,
      afterTaxDiscount2: formData.afterTaxDiscount2Amount,
      afterTaxAdjustment: formData.afterTaxAdjustment,
      afterTaxAddition: formData.afterTaxAddition,
      freightAmount: formData.freightAmount,

      // Optical prescription details
      opticalPrescription: (usedOpticalService && (formData.opticalPrescription || customOrder?.opticalPrescription)) ? {
        ophthalmologist: (formData.doctorsName || customOrder?.doctorsName || "") as string,
        left: (formData.opticalPrescription?.left || (customOrder?.opticalPrescription as OpticalPrescriptionData | null)?.left || { far: { sph: "", cyl: "", axis: "", va: "", pdr: "" }, near: { sph: "", cyl: "", axis: "", va: "", pdr: "" } }),
        right: (formData.opticalPrescription?.right || (customOrder?.opticalPrescription as OpticalPrescriptionData | null)?.right || { far: { sph: "", cyl: "", axis: "", va: "", pdr: "" }, near: { sph: "", cyl: "", axis: "", va: "", pdr: "" } }),
      } : undefined,

      // Document title for the print - use SALE ORDER instead of SALE INVOICE
      documentTitle: "SALE ORDER",
    };

    printSaleInvoice(template, invoiceProps, callback);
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
              productCode: item.productCode || item.productId,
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

            const createdProduct = await createProduct(productData);

            return {
              tempId: item.productId,
              newProductId: createdProduct.id,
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
              isNewProduct: false,
            };
          }
          return item;
        });

        workingItems = updatedItems.filter(isItemFilled);

        // Persist updates back to form state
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

      const orderData = {
        types: formData.types,
        customerId: formData.customerId,
        customerCode: formData.customerCode,
        customerName: formData.customerName || undefined,
        customerPhone: formData.customerPhone || undefined,
        reference: formData.reference || undefined,
        orderDate: formData.orderDate,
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
        orderNote: formData.customerNote || undefined,
        saveAsDraft: isdraft,
        // Payment fields
        paymentMethods: paymentMethods,
        advanceAmount: advanceAmount || 0,
        paymentBreakdown: paymentBreakdown.map((pb) => ({
          method: pb.method,
          amount: pb.amount,
          transactionId: pb.transactionId,
          checkNumber: pb.checkNumber,
          bnplTransactionId: pb.bnplTransactionId,
          bnplPaymentDate: pb.bnplPaymentDate,
          receivedBy: pb.receivedBy,
          notes: pb.notes,
          paymentDate: pb.paymentDate,
        })),
        items: workingItems.map((item) => {
          const itemData: {
            productId: string;
            itemName: string;
            barcode?: string;
            hsnCode?: string;
            unit: string;
            quantity: number;
            rate: number;
            saleRate?: number;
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
            saleRate: item.sRate,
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

      // Check if we're updating an existing order or creating a new one
      if (orderId && isEditMode) {
        // Update existing order
        console.log("Updating sales order:", orderData);
        const updatedOrder = (await updateSalesOrder(orderId, orderData)) as unknown as ExtendedSalesOrderApiResponse;

        console.log("Sales order updated successfully:", updatedOrder);

        const orderNumber =
          updatedOrder.orderNumber || updatedOrder.id;

        setSnackbar({
          open: true,
          message: `Sales order ${orderNumber} ${isdraft ? "saved as draft" : "updated"
            } successfully`,
          type: "success",
        });

        // If saving as draft, route to order list after short delay
        if (isdraft) {
          setTimeout(() => {
            router.push("/dashboard/sale/order");
          }, 1000);
          return;
        }

        // For save and print, use the refined handlePrint with the updated order data
        handlePrint(updatedOrder, () => {
          router.push("/dashboard/sale/order");
        });
        return;
      }

      // Create new order
      console.log("Creating sales order:", orderData);
      const createdOrder = (await createSaleOrder(orderData)) as unknown as ExtendedSalesOrderApiResponse;

      console.log("Sales order created successfully:", createdOrder);

      setSnackbar({
        open: true,
        message: `Sales order ${createdOrder.orderNumber} ${isdraft ? "saved as draft" : "created"
          } successfully`,
        type: "success",
      });

      // If saving as draft, route to order list after short delay
      if (isdraft) {
        setTimeout(() => {
          router.push("/dashboard/sale/order");
        }, 1000);
        return;
      }

      // For save and print, use the refined handlePrint with the created order data
      handlePrint(createdOrder, () => {
        router.push("/dashboard/sale/order");
      });
    } catch (error) {
      console.error("Error in save:", error);
      setSnackbar({
        open: true,
        message: `Failed to save sale order: ${error instanceof Error ? error.message : "Unknown error"
          }`,
        type: "error",
      });
      setIsSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    await handleSave({ isdraft: true });
  };

  const handleSaveAndPrint = async () => {
    await handleSave({ isdraft: false });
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
        }));
        setCustomerFound(true);
      } else {
        setFormData((prev) => ({
          ...prev,
          customerId: query,
          customerName: "",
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
    setFormData((prev) => ({
      ...prev,
      customerId: customerId,
      customerCode: customerCode,
      customerName: customerName,
      customerPhone: phoneNumber || prev.customerPhone,
    }));
    setCustomerFound(true);
  };

  const handleSalesPersonChange = (
    salesmanId: string,
    salesmanCode: string,
    salesmanName: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      salesmanId: salesmanId,
      salesmanCode: salesmanCode,
      salesmanName: salesmanName,
    }));

    // Save to localStorage
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          "lastSelectedSalesPerson",
          JSON.stringify({
            salesmanId,
            salesmanCode,
            salesmanName,
          })
        );
      } catch (error) {
        console.error("Error saving sales person to localStorage:", error);
      }
    }
  };

  const handleOrderDateChange = (date: string) => {
    setFormData((prev) => ({
      ...prev,
      orderDate: date,
      purchaseDate: date,
    }));
  };

  // Payment handlers
  const handlePaymentMethodsChange = useCallback((methods: PaymentMethod[]) => {
    setPaymentMethods(methods);
  }, []);

  const handlePaymentBreakdownChange = useCallback((breakdown: PaymentBreakdown[]) => {
    setPaymentBreakdown(breakdown);
  }, []);

  const handleAdvanceAmountChange = useCallback((amount: number) => {
    setAdvanceAmount(amount);
  }, []);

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

  // Show loading state when loading existing order
  if (isLoading) {
    return (
      <DashboardLayout>
        <DashboardHeader />
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-[#4F46E5]" />
            <p className="text-[#64748B] text-sm">Loading order...</p>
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
                Sale Order
              </h1>
              <button
                onClick={() => router.push("/dashboard/sale/order")}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                aria-label="Go back to sale orders"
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
              salesmanId={formData.salesmanId}
              salesmanCode={formData.salesmanCode}
              salesmanName={formData.salesmanName}
              onSalesPersonChange={handleSalesPersonChange}
              reference={formData.reference}
              onReferenceChange={(value) => {
                setFormData((prev) => ({ ...prev, reference: value }));
              }}
              orderDate={formData.orderDate}
              orderTime={formData.orderTime}
              onOrderDateChange={handleOrderDateChange}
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
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsServiceModalOpen(true)}
                disabled={!isEditMode}
                className="flex flex-row justify-center items-center gap-[10px] bg-[rgba(16,185,129,0.05)] border-[0.5px] border-[#10B981] rounded-xl h-12 px-4 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="text-[#10B981] font-semibold text-base leading-[21px]">
                  Add a Service
                </span>
              </button>
            </div>
            {showOpticalPrescription && (
              <OpticalPrescription
                onChange={handleOpticalPrescriptionChange}
                doctorsName={formData.doctorsName || ""}
                onDoctorsNameChange={handleDoctorsNameChange}
                value={ensureOpticalPrescription(formData)}
                disabled={!isEditMode}
              />
            )}
            <ActionButtons />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
          <div className="flex flex-col gap-[78px]">
            <div className="flex justify-between">
              {/* Left Side - Payment Details */}
              <div className="w-[496px]">
                <PaymentDetails
                  selectedPaymentMethods={paymentMethods}
                  onPaymentMethodsChange={handlePaymentMethodsChange}
                  advanceAmount={advanceAmount}
                  onAdvanceAmountChange={handleAdvanceAmountChange}
                  totalBillAmount={totals.totalBillAmount}
                  paymentBreakdown={paymentBreakdown}
                  onPaymentBreakdownChange={handlePaymentBreakdownChange}
                  disabled={!isEditMode}
                />
              </div>

              {/* Right Side - Sale Summary */}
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
              onSaveDraft={handleSaveDraft}
              onSaveAndPrint={handleSaveAndPrint}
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

      <ServiceModal
        open={isServiceModalOpen}
        serviceType={serviceType}
        onServiceTypeChange={(type) => setServiceType(type)}
        onClose={() => setIsServiceModalOpen(false)}
        onSave={() => {
          if (serviceType === "opticals") {
            setShowOpticalPrescription(true);
          }
          setIsServiceModalOpen(false);
        }}
      />
    </DashboardLayout>
  );
}

// Main page component with Suspense boundary
export default function SaleOrderNewPage() {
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
      <NewSaleOrderContent />
    </Suspense>
  );
}
