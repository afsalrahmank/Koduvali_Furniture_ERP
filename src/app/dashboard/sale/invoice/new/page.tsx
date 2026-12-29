"use client";

import { BillTypePicker, VehiclePicker, billExtras, billTypeError } from "@/app/dashboard/sale/new/components/BillExtras";
import React, { useState, useEffect, Suspense, useCallback, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import DashboardLayout from "@/app/dashboard/components/DashboardLayout";
import DashboardHeader from "@/app/dashboard/components/DashboardHeader";
import {
  SaleHeader,
  ActionButtons,
  SaleItemsTable,
  SaleSummary,
  PaymentDetails,
  FooterActions,
  OpticalPrescription,
  ServiceModal,
} from "../../new/components";
import {
  SaleFormData,
  SaleItem,
  Unit,
  PaymentBreakdown,
  SaleType,
  OpticalPrescriptionData,
} from "../../new/types/saleTypes";
import {
  recalculateItem,
  CalculationResult,
} from "../../new/utils/calculations";
import { calculateBillAmount } from "../../new/utils/calculation-logic";
import {
  fetchSaleInvoiceById,
  updateSaleInvoice,
} from "../services/salesInvoiceApi";
import type { SaleInvoiceApiResponse, SaleInvoiceRequest } from "../../new/services/saleInvoiceApi";
import { createProduct } from "../../new/services/createProductApi";
import { createEyeTest, updateEyeTest } from "../../new/services/eyeTestApi";
import { useAuthContext } from "@/context/AuthContext";
import { useSettingsContext } from "@/app/dashboard/settings/context/SettingsContext";
import { printSaleInvoice } from "../../new/utils/printInvoice";
import { authenticatedFetch } from "@/lib/auth";
import { Loader2, ArrowLeft } from "lucide-react";
import { numberToWords } from "@/app/dashboard/settings/invoice-options/templates/utils/numberToWords";
import { fetchSalesReturnById } from "../../return/services/salesReturnApi";
import type { SalesReturnItem } from "../../return/services/salesReturnApi";

interface PrescriptionRow {
  sph: string;
  cyl: string;
  axis: string;
  va: string;
  pdr: string;
}

interface EyePrescription {
  far: PrescriptionRow;
  near: PrescriptionRow;
}

interface EyeTestApiData {
  id?: string;
  _id?: string;
  doctorName?: string | null;
  rightSphere?: string | number | null;
  rightCylinder?: string | number | null;
  rightAxis?: string | number | null;
  rightVision?: string | null;
  rightAddSphere?: string | number | null;
  rightAddCylinder?: string | number | null;
  rightAddAxis?: string | number | null;
  rightAddVision?: string | null;
  rightAddPd?: string | number | null;
  leftSphere?: string | number | null;
  leftCylinder?: string | number | null;
  leftAxis?: string | number | null;
  leftVision?: string | null;
  leftAddSphere?: string | number | null;
  leftAddCylinder?: string | number | null;
  leftAddAxis?: string | number | null;
  leftAddVision?: string | null;
  leftAddPd?: string | number | null;
  pdRight?: string | number | null;
  pdLeft?: string | number | null;
  pdNear?: string | number | null;
}

const stringifyEyeTestValue = (value: string | number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);

const mapEyeTestToOpticalPrescription = (
  eyeTest?: EyeTestApiData | null
): { left: EyePrescription; right: EyePrescription } | undefined => {
  if (!eyeTest) return undefined;

  return {
    right: {
      far: {
        sph: stringifyEyeTestValue(eyeTest.rightSphere),
        cyl: stringifyEyeTestValue(eyeTest.rightCylinder),
        axis: stringifyEyeTestValue(eyeTest.rightAxis),
        va: stringifyEyeTestValue(eyeTest.rightVision),
        pdr: stringifyEyeTestValue(eyeTest.pdRight),
      },
      near: {
        sph: stringifyEyeTestValue(eyeTest.rightAddSphere),
        cyl: stringifyEyeTestValue(eyeTest.rightAddCylinder),
        axis: stringifyEyeTestValue(eyeTest.rightAddAxis),
        va: stringifyEyeTestValue(eyeTest.rightAddVision),
        pdr: stringifyEyeTestValue(eyeTest.rightAddPd),
      },
    },
    left: {
      far: {
        sph: stringifyEyeTestValue(eyeTest.leftSphere),
        cyl: stringifyEyeTestValue(eyeTest.leftCylinder),
        axis: stringifyEyeTestValue(eyeTest.leftAxis),
        va: stringifyEyeTestValue(eyeTest.leftVision),
        pdr: stringifyEyeTestValue(eyeTest.pdLeft),
      },
      near: {
        sph: stringifyEyeTestValue(eyeTest.leftAddSphere),
        cyl: stringifyEyeTestValue(eyeTest.leftAddCylinder),
        axis: stringifyEyeTestValue(eyeTest.leftAddAxis),
        va: stringifyEyeTestValue(eyeTest.leftAddVision),
        pdr: stringifyEyeTestValue(eyeTest.leftAddPd),
      },
    },
  };
};

// Extended interfaces for API response with additional fields
interface ExtendedSaleInvoiceApiResponse extends SaleInvoiceApiResponse {
  hasEyeTest?: boolean;
  eyeTest?: EyeTestApiData | null;
  opticalPrescription?: {
    left?: EyePrescription;
    right?: EyePrescription;
  };
  optical_prescription?: {
    left?: EyePrescription;
    right?: EyePrescription;
  };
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
  beforeTaxSubTotal?: string | number;
  gstPercent?: string | number;
  cgstAmount?: string | number;
  sgstAmount?: string | number;
  igstAmount?: string | number;
  estimatePercent?: string | number;
  afterTaxDiscount1Percent?: string | number;
  afterTaxDiscount1Amount?: string | number;
  afterTaxDiscount2Percent?: string | number;
  afterTaxDiscount2Amount?: string | number;
  afterTaxAdjustment?: string | number;
  afterTaxAddition?: string | number;
  freightAmount?: string | number;
  doctorsName?: string | null;
  serviceAttributes?: {
    requiresPrescription?: OpticalPrescriptionData;
  };
  service_attributes?: {
    requires_prescription?: OpticalPrescriptionData;
  };
  doctors_name?: string | null;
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
  saleNote?: string;
  billType?: "b2b" | "b2c";
  customerGstin?: string;
  vehicleNumber?: string;
  storeId?: string;
  createdBy?: string;
  reference?: string;
  returnNumber?: string;
  returnAmountApplied?: string | number;
  totalReturn?: string | number;
  returnItems?: ExtendedSaleInvoiceItem[];
  customer?: {
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    pinCode?: string;
    shippingAddress?: string;
    shippingCity?: string;
    shippingState?: string;
    shippingCountry?: string;
    shippingPinCode?: string;
    phoneNumber?: string;
    gstin?: string;
    [key: string]: unknown;
  };
}

interface ExtendedSaleInvoiceItem {
  id?: string;
  productId?: string;
  product?: {
    productCode?: string;
    productName?: string;
    category?: string;
    doctorsName?: string | null;
    serviceAttributes?: {
      requiresPrescription?: OpticalPrescriptionData;
    };
    service_attributes?: {
      requires_prescription?: OpticalPrescriptionData;
    };
    doctors_name?: string | null;
  };
  serviceAttributes?: {
    requiresPrescription?: OpticalPrescriptionData;
  };
  doctorsName?: string | null;
  service_attributes?: {
    requires_prescription?: OpticalPrescriptionData;
  };
  doctors_name?: string | null;
  itemName?: string;
  barcode?: string;
  hsnCode?: string;
  unit?: string;
  quantity?: string | number;
  freeQuantity?: string | number;
  rate?: string | number;
  saleRate?: string | number;
  mrp?: string | number;
  billCost?: string | number;
  purchaseCost?: string | number;
  billedCost?: string | number;
  discountAmount?: string | number;
  discountPercent?: string | number;
  adjustment?: string | number;
  rateAfterDiscountAdjustment?: string | number;
  taxPercent?: string | number;
  taxAmount?: string | number;
  estimatePercent?: string | number;
  estimateAmount?: string | number;
  purchaseAmount?: string | number;
  billedAmount?: string | number;
  saleAmount?: string | number;
  salePrice?: string | number;
  batch?: string;
  manufactureDate?: string;
  expiryDate?: string;
  category?: string;
  sequenceNumber?: string | number;
}

// Dummy customer data
const dummyCustomers = [
  { id: "12345", name: "John Doe", mobile: "9876543210" },
  { id: "67890", name: "Jane Smith", mobile: "9999999999" },
  { id: "11111", name: "Peter Jones", mobile: "8888888888" },
];

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";
const getApiUrl = (path: string) =>
  `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;

const parseSafely = (data: unknown) => {
  if (typeof data === "string") {
    try {
      return JSON.parse(data);
    } catch {
      return data;
    }
  }
  return data;
};

// Extract the main component logic into a separate component
function NewSaleInvoiceContent() {
  const { isInitialized } = useAuthContext();
  const {
    invoiceSettings,
    printSettings,
    paymentMethodSettings,
    isLoading: settingsLoading,
  } = useSettingsContext();
  const searchParams = useSearchParams();
  const router = useRouter();
  const invoiceId = searchParams?.get("id");
  const shouldEdit = searchParams?.get("edit") === "true";
  const returnToParam = searchParams?.get("returnTo");
  const backToInvoiceList =
    returnToParam && returnToParam.startsWith("/dashboard/sale/invoice")
      ? returnToParam
      : "/dashboard/sale/invoice";

  const [saleType, setSaleType] = useState("GENERAL");
  const [customerFound, setCustomerFound] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [returnRef, setReturnRef] = useState("");
  const [returnBillAmount, setReturnBillAmount] = useState(0);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [eyeTestId, setEyeTestId] = useState<string | null>(null);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [serviceType, setServiceType] = useState<"opticals" | "">("");
  const [gstType, setGstType] = useState<"inState" | "outState">("inState");
  const [showOpticalPrescription, setShowOpticalPrescription] = useState(false);
  const [isRegisteringOptical, setIsRegisteringOptical] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    type: "success" | "error";
  }>({
    open: false,
    message: "",
    type: "success",
  });
  const [invoiceNumber, setInvoiceNumber] = useState("");

  // Accounts for the Accounts dropdown (fetched on page load)
  const [accounts, setAccounts] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [selectedAccountCode, setSelectedAccountCode] = useState("");
  const [depositAccountCode, setDepositAccountCode] = useState("");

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
    doctorsName: "",
    opticalPrescription: undefined,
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

  // Apply invoice settings defaults when settings load
  useEffect(() => {
    if (!isInitialized || settingsLoading || !invoiceSettings) {
      return;
    }

    // Only apply defaults once on initial load
    if (hasAppliedInitialSettings.current) {
      return;
    }

    // Don't apply defaults if we're loading an existing invoice
    // The invoice data will override defaults when loaded
    if (invoiceId) {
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
      if (invoiceSettings.invoiceTaxInclusive !== undefined) {
        updates.isTaxInclusive = invoiceSettings.invoiceTaxInclusive;
      }

      // Apply show before/after tax defaults
      if (invoiceSettings.invoiceShowBeforeTax !== undefined) {
        updates.showBeforeTax = invoiceSettings.invoiceShowBeforeTax;
      }
      if (invoiceSettings.invoiceShowAfterTax !== undefined) {
        updates.showAfterTax = invoiceSettings.invoiceShowAfterTax;
      }

      // Apply GST and estimate percent defaults
      if (invoiceSettings.invoiceGstPercent !== undefined) {
        const gstPercent = parseFloat(String(invoiceSettings.invoiceGstPercent)) || 0;
        updates.gstPercent = gstPercent;
      }
      if (invoiceSettings.invoiceEstimatePercent !== undefined) {
        const estimatePercent =
          parseFloat(String(invoiceSettings.invoiceEstimatePercent)) || 0;
        updates.estimatePercent = estimatePercent;
      }

      // Apply default type
      if (invoiceSettings.invoiceDefaultType) {
        const defaultType = invoiceSettings.invoiceDefaultType.toLowerCase();
        // Cast to SaleType, default to 'general' if not valid
        updates.types = [defaultType as SaleType];
        setSaleType(defaultType.toUpperCase());
      } else if (
        invoiceSettings.invoiceEnableType &&
        invoiceSettings.customTypeNames
      ) {
        // If types are enabled but no default, use first custom type or "general"
        const customTypes = Object.keys(invoiceSettings.customTypeNames);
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
  }, [isInitialized, settingsLoading, invoiceSettings, invoiceId]);

  // Memoize all callbacks to prevent infinite loops
  const handlePaymentBreakdownChange = useCallback(
    (breakdown: PaymentBreakdown[]) => {
      setFormData((prev) => ({ ...prev, paymentBreakdown: breakdown }));
    },
    []
  );

  const handlePaymentMethodsChange = useCallback(
    (methods: SaleFormData["paymentMethods"]) => {
      setFormData((prev) => ({ ...prev, paymentMethods: methods }));
    },
    []
  );

  const handleFullyPaidChange = useCallback((value: boolean) => {
    setFormData((prev) => ({ ...prev, isFullyPaid: value }));
  }, []);

  const handlePaidAmountChange = useCallback((value: number) => {
    setFormData((prev) => ({ ...prev, paidAmount: value }));
  }, []);

  const handleCustomerNoteChange = useCallback((note: string) => {
    setFormData((prev) => ({ ...prev, customerNote: note }));
  }, []);

  const ensureOpticalPrescription = useCallback(
    (data: SaleFormData) => {
      if (data.opticalPrescription) return data.opticalPrescription;
      return {
        left: {
          far: { sph: "", cyl: "", axis: "", va: "", pdr: "" },
          near: { sph: "", cyl: "", axis: "", va: "", pdr: "" },
        },
        right: {
          far: { sph: "", cyl: "", axis: "", va: "", pdr: "" },
          near: { sph: "", cyl: "", axis: "", va: "", pdr: "" },
        },
      };
    },
    []
  );

  const handleOrderDateChange = useCallback((date: string) => {
    setFormData((prev) => ({
      ...prev,
      orderDate: date,
      purchaseDate: date,
    }));
  }, []);

  const handleOrderTimeChange = useCallback((timeValue: string) => {
    setFormData((prev) => {
      const baseDate = prev.orderDate || prev.purchaseDate || new Date().toLocaleDateString("en-CA");
      const base = new Date(`${baseDate}T00:00:00`);
      let nextTimeIso = prev.orderTime;
      if (!Number.isNaN(base.getTime())) {
        const parsedDirect = new Date(timeValue);
        if (!Number.isNaN(parsedDirect.getTime())) {
          base.setHours(parsedDirect.getHours(), parsedDirect.getMinutes(), parsedDirect.getSeconds(), 0);
          nextTimeIso = base.toISOString();
        } else {
          nextTimeIso = timeValue;
        }
      }

      return {
        ...prev,
        orderTime: nextTimeIso,
        purchaseTime: timeValue,
      };
    });
  }, []);

  const handleDoctorsNameChange = useCallback((name: string) => {
    setFormData((prev) => ({ ...prev, doctorsName: name }));
  }, []);

  const handleOpticalPrescriptionChange = useCallback(
    (
      side: "left" | "right",
      distance: "far" | "near",
      field: "sph" | "cyl" | "axis" | "va" | "pdr",
      value: string
    ) => {
      setFormData((prev) => {
        const base = ensureOpticalPrescription(prev);
        const next = {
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
    },
    [ensureOpticalPrescription]
  );

  // This single useEffect handles all recalculations when form data changes.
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


  // Fetch invoice data when id is present
  useEffect(() => {
    if (!isInitialized) return;
    if (!invoiceId) return;

    const loadInvoice = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const invoice = (await fetchSaleInvoiceById(
          invoiceId
        )) as ExtendedSaleInvoiceApiResponse;

        // ===== DETAILED API RESPONSE LOGGING =====
        console.log("========================================");
        console.log("COMPLETE SALES INVOICE API RESPONSE:");
        console.log("========================================");
        console.log("Full Invoice Object:", invoice);
        console.log("\n--- SALES PERSON DATA ---");
        console.log("invoice.salesmanId:", invoice.salesmanId);
        console.log("invoice.salesmanCode:", invoice.salesmanCode);
        console.log("invoice.salesmanName:", invoice.salesmanName);
        console.log("invoice.salesman object:", invoice.salesman);
        console.log("invoice.salesman?.id:", invoice.salesman?.id);
        console.log("invoice.salesman?.employeeCode:", invoice.salesman?.employeeCode);
        console.log("invoice.salesman?.name:", invoice.salesman?.name);
        console.log("\n--- REFERENCE DATA ---");
        console.log("invoice.reference:", invoice.reference);
        console.log("\n--- DATE/TIME DATA ---");
        console.log("invoice.invoiceDate:", invoice.invoiceDate);
        console.log("invoice.invoiceTime:", invoice.invoiceTime);
        console.log("========================================\n");


        // Transform API response to SaleFormData
        const transformedItems: SaleItem[] = (invoice.items || []).map(
          (item: ExtendedSaleInvoiceItem, index: number) => {
            const apiItem: ExtendedSaleInvoiceItem = item;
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
              sRate: parseFloat(String(apiItem.saleRate || apiItem.rate || 0)),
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
                String(apiItem.salePrice || apiItem.saleRate || 0)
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

        // Set GST Type based on API response or infer from amounts
        if (invoice.gstType) {
          setGstType(invoice.gstType === "IGST" ? "outState" : "inState");
        } else {
          const igstAmount = parseFloat(String(invoice.igstAmount || 0));
          setGstType(igstAmount > 0 ? "outState" : "inState");
        }

        // Format dates safely without timezone shift
        const rawDate = invoice.invoiceDate;
        let formattedDateStr = "";
        if (typeof rawDate === "string" && rawDate.trim()) {
          const trimmed = rawDate.trim();
          if (trimmed.includes("T")) {
            formattedDateStr = trimmed.split("T")[0];
          } else if (trimmed.includes("-")) {
            formattedDateStr = trimmed;
          } else {
            const d = new Date(trimmed);
            formattedDateStr = isNaN(d.getTime()) ? new Date().toLocaleDateString("en-CA") : d.toLocaleDateString("en-CA");
          }
        } else {
          formattedDateStr = new Date().toLocaleDateString("en-CA");
        }

        const invoiceTime = invoice.invoiceTime
          ? new Date(invoice.invoiceTime)
          : (rawDate ? new Date(rawDate) : new Date());

        // Scan for optical service in all items
        const invoiceItems = (invoice.items || []) as ExtendedSaleInvoiceItem[];

        // Try to find ANY item that looks like optical or has prescription attributes
        const opticalItem = invoiceItems.find((item) => {
          const lowerName = (item.itemName || item.product?.productName || "").toLowerCase();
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
          opticalItem.service_attributes?.requires_prescription
        ) : null;

        const doctorsNameFromItem = opticalItem ? (
          opticalItem.product?.doctorsName ||
          opticalItem.doctorsName ||
          opticalItem.product?.doctors_name ||
          opticalItem.doctors_name
        ) : "";

        const finalOpticalPrescription =
          mapEyeTestToOpticalPrescription(invoice.eyeTest) ||
          parseSafely(
            invoice.opticalPrescription ||
            invoice.optical_prescription ||
            opticalDataFromItem ||
            invoice.serviceAttributes?.requiresPrescription ||
            invoice.service_attributes?.requires_prescription
          );

        const resolvedDoctorsName =
          invoice.eyeTest?.doctorName ||
          doctorsNameFromItem ||
          invoice.doctorsName ||
          invoice.doctors_name ||
          "";

        // Normalize types
        const allowedTypes: SaleFormData["types"] = ["general", "local"];
        const rawTypes = parseSafely(invoice.types);
        const normalizedTypes = (Array.isArray(rawTypes) ? rawTypes : [])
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
        const rawPaymentMethods = parseSafely(invoice.paymentMethods);
        const normalizedPaymentMethods =
          (Array.isArray(rawPaymentMethods) ? rawPaymentMethods : [])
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

        // Set all form data at once
        const finalFormData: SaleFormData = {
          customerId: invoice.customerId || "",
          customerCode: invoice.customerCode || "",
          customerName: invoice.customerName || "",
          customerPhone: invoice.customerPhone || "",
          reference: invoice.reference || "",
          orderDate: formattedDateStr,
          orderTime: invoiceTime.toISOString(),
          purchaseDate: formattedDateStr,
          purchaseTime: invoiceTime.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
          }),
          salesmanId: invoice.salesmanId || invoice.salesman?.id || "",
          salesmanCode:
            invoice.salesmanCode || invoice.salesman?.employeeCode || "",
          salesmanName: invoice.salesmanName || invoice.salesman?.name || "",
          types: normalizedTypes,
          billType: invoice.billType || (invoice.customer?.gstin ? "b2b" : "b2c"),
          customerGstin: invoice.customerGstin || invoice.customer?.gstin || "",
          vehicleNumber: invoice.vehicleNumber || "",
          isTaxInclusive: invoice.isTaxInclusive ?? false,
          showBeforeTax: invoice.showBeforeTax ?? true,
          showAfterTax: invoice.showAfterTax ?? true,
          beforeTaxDiscount1Percent: parseFloat(
            String(invoice.beforeTaxDiscount1Percent || 0)
          ),
          beforeTaxDiscount1Amount: parseFloat(
            String(invoice.beforeTaxDiscount1Amount || 0)
          ),
          beforeTaxDiscount2Percent: parseFloat(
            String(invoice.beforeTaxDiscount2Percent || 0)
          ),
          beforeTaxDiscount2Amount: parseFloat(
            String(invoice.beforeTaxDiscount2Amount || 0)
          ),
          beforeTaxAdjustment: parseFloat(
            String(invoice.beforeTaxAdjustment || 0)
          ),
          beforeTaxAddition: parseFloat(String(invoice.beforeTaxAddition || 0)),
          gstPercent: parseFloat(String(invoice.gstPercent || 0)),
          estimatePercent: parseFloat(String(invoice.estimatePercent || 0)),
          afterTaxDiscount1Percent: parseFloat(
            String(invoice.afterTaxDiscount1Percent || 0)
          ),
          afterTaxDiscount1Amount: parseFloat(
            String(invoice.afterTaxDiscount1Amount || 0)
          ),
          afterTaxDiscount2Percent: parseFloat(
            String(invoice.afterTaxDiscount2Percent || 0)
          ),
          afterTaxDiscount2Amount: parseFloat(
            String(invoice.afterTaxDiscount2Amount || 0)
          ),
          afterTaxAdjustment: parseFloat(
            String(invoice.afterTaxAdjustment || 0)
          ),
          afterTaxAddition: parseFloat(String(invoice.afterTaxAddition || 0)),
          freightAmount: parseFloat(String(invoice.freightAmount || 0)),
          paymentMethods: normalizedPaymentMethods,
          paymentBreakdown: (invoice.paymentBreakdown || []).map((pb) => ({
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
          isFullyPaid: invoice.isFullyPaid || false,
          paidAmount: parseFloat(String(invoice.paidAmount || 0)),
          customerNote: invoice.saleNote || "",
          items: itemsWithEmpty,
          storeId: invoice.storeId || "",
          createdBy: invoice.createdBy || "",
          doctorsName: resolvedDoctorsName,
          opticalPrescription: finalOpticalPrescription as OpticalPrescriptionData,
        };

        setFormData(finalFormData);

        if (invoice.hasEyeTest || invoice.eyeTest || finalOpticalPrescription) {
          setShowOpticalPrescription(true);
        }

        const loadedTestId = invoice.eyeTest?.id || invoice.eyeTest?._id;
        if (loadedTestId) {
          setEyeTestId(loadedTestId);
        }

        // Set invoice number
        if (invoice.invoiceNumber) {
          setInvoiceNumber(invoice.invoiceNumber);
        }

        // Set return details
        setReturnRef(invoice.returnNumber || "");
        // Use totalReturn if returnNumber exists, otherwise use returnAmountApplied for backward compatibility
        const returnAmount = invoice.returnNumber && invoice.totalReturn !== undefined
          ? parseFloat(String(invoice.totalReturn))
          : parseFloat(String(invoice.returnAmountApplied || 0));
        setReturnBillAmount(returnAmount);

        // Set sale type based on types array
        if (normalizedTypes.length > 0) {
          setSaleType(normalizedTypes[0] === "local" ? "LOCAL" : "GENERAL");
        }


        // Set customer found status
        if (invoice.customerName) {
          setCustomerFound(true);
        }

        // If edit=true query parameter is present, automatically enable edit mode
        if (shouldEdit) {
          setIsEditMode(true);
        }

        // The phone number will be displayed by SaleHeader when customerCode is passed
        // SaleHeader syncs customerIdSearchQuery with customerId prop and should display phone
        // if it's available in the customer data
      } catch (err) {
        console.error("Error fetching sales invoice:", err);
        setError(err instanceof Error ? err.message : "Failed to load invoice");
      } finally {
        setIsLoading(false);
      }
    };

    loadInvoice();
  }, [invoiceId, isInitialized, shouldEdit]);

  // Auto-hide snackbar after a short delay
  useEffect(() => {
    if (!snackbar.open) return;
    const timer = setTimeout(
      () => setSnackbar((prev) => ({ ...prev, open: false })),
      3000
    );
    return () => clearTimeout(timer);
  }, [snackbar.open]);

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

  // Fetch accounts list + account-mapping on page load (wait for auth to be ready)
  useEffect(() => {
    if (!isInitialized) return;
    const fetchAccountsAndMapping = async () => {
      try {
        // Fetch accounts list
        const accountsRes = await authenticatedFetch(
          getApiUrl("accounting/accounts"),
          { method: "GET", headers: { accept: "application/json" } }
        );
        if (accountsRes.ok) {
          const data = await accountsRes.json();
          const mapped = (Array.isArray(data) ? data : []).map(
            (a: { id: string; code: string; name: string }) => ({
              id: a.id,
              code: a.code,
              name: a.name,
            })
          );
          setAccounts(mapped);
        } else {
          console.error("Failed to fetch accounts:", accountsRes.status);
        }
      } catch (err) {
        console.error("Error fetching accounts:", err);
      }

      try {
        // Fetch account-mapping to pre-select dropdowns
        const mappingRes = await authenticatedFetch(
          getApiUrl("accounting/account-mapping"),
          { method: "GET", headers: { accept: "application/json" } }
        );
        if (mappingRes.ok) {
          const mapping = await mappingRes.json();
          if (mapping.accountsReceivable) {
            setSelectedAccountCode(mapping.accountsReceivable);
          }
          if (mapping.salesAccount) {
            setDepositAccountCode(mapping.salesAccount);
          }
        } else {
          console.error("Failed to fetch account-mapping:", mappingRes.status);
        }
      } catch (err) {
        console.error("Error fetching account-mapping:", err);
      }
    };
    fetchAccountsAndMapping();
  }, [isInitialized]);

  // Handler: Accounts dropdown (accountsReceivable)
  const handleAccountSelect = async (accountCode: string) => {
    setSelectedAccountCode(accountCode);
    try {
      const response = await authenticatedFetch(
        getApiUrl("accounting/account-mapping"),
        {
          method: "PUT",
          headers: { accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ accountsReceivable: accountCode }),
        }
      );
      if (!response.ok) {
        console.error("Failed to update account mapping (accountsReceivable):", response.status);
      }
    } catch (err) {
      console.error("Error updating account mapping (accountsReceivable):", err);
    }
  };

  // Handler: Deposit to dropdown (salesAccount)
  const handleDepositAccountSelect = async (accountCode: string) => {
    setDepositAccountCode(accountCode);
    try {
      const response = await authenticatedFetch(
        getApiUrl("accounting/account-mapping"),
        {
          method: "PUT",
          headers: { accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ salesAccount: accountCode }),
        }
      );
      if (!response.ok) {
        console.error("Failed to update account mapping (salesAccount):", response.status);
      }
    } catch (err) {
      console.error("Error updating account mapping (salesAccount):", err);
    }
  };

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

  const handlePrint = async () => {
    if (!invoiceId) {
      setSnackbar({
        open: true,
        message: "Invoice ID is missing",
        type: "error",
      });
      return;
    }

    try {
      // Fetch full invoice data to get all calculated fields from API
      const invoice = (await fetchSaleInvoiceById(
        invoiceId
      )) as ExtendedSaleInvoiceApiResponse;

      // Determine template based on optical service usage or invoice settings
      const resolvedPrescription =
        formData.opticalPrescription ||
        mapEyeTestToOpticalPrescription(invoice.eyeTest) ||
        (parseSafely(
          invoice.opticalPrescription ||
          invoice.optical_prescription ||
          invoice.serviceAttributes?.requiresPrescription ||
          invoice.service_attributes?.requires_prescription
        ) as OpticalPrescriptionData | undefined);

      const usedOpticalService = Boolean(
        invoice.hasEyeTest ||
        invoice.eyeTest ||
        showOpticalPrescription ||
        resolvedPrescription
      );
      const configuredTemplate = (invoiceSettings?.invoiceTemplate || "template1") as Parameters<typeof printSaleInvoice>[0];
      const template = ["template2", "template5", "template6"].includes(configuredTemplate)
        ? configuredTemplate
        : (usedOpticalService ? "template2" : configuredTemplate);

      // Filter out empty items
      const activeItems = (invoice.items || []).filter(
        (item: ExtendedSaleInvoiceItem) =>
          item.itemName && item.itemName.trim() !== "" && Number(item.quantity) > 0
      );

      const printItems = activeItems.map((item: ExtendedSaleInvoiceItem) => {
        const quantity = parseFloat(String(item.quantity || 0));
        const rate = parseFloat(String(item.rate || 0)); // Base rate
        const taxPercent = item.taxPercent ? parseFloat(String(item.taxPercent)) : 0;

        // Calculate item amount based on tax mode
        let itemAmount = rate * quantity;
        if (!invoice.isTaxInclusive && taxPercent > 0) {
          // In tax exclusive mode, add item-level tax to the amount
          const itemTax = (rate * quantity * taxPercent) / 100;
          itemAmount += itemTax;
        }

        return {
          itemName: item.itemName || "",
          quantity: quantity,
          rate: rate,
          amount: itemAmount, // Item amount with item-level tax (if exclusive), no bill-level adjustments
          hsnCode: item.hsnCode,
          taxPercent: taxPercent,
          mrp: item.mrp ? parseFloat(String(item.mrp)) : undefined,
          discountAmount: item.discountAmount
            ? parseFloat(String(item.discountAmount))
            : undefined,
        };
      });

      // Get the first selected payment method for display
      const paymentMethods = invoice.paymentMethods || formData.paymentMethods || ["cash"];
      const paymentMethodDisplay =
        paymentMethods.length > 0
          ? String(paymentMethods[0]).toUpperCase()
          : "Cash";

      // Use GST amounts from API response
      const cgstAmount = Number(invoice.cgstAmount) || 0;
      const sgstAmount = Number(invoice.sgstAmount) || 0;
      const igstAmount = Number(invoice.igstAmount) || 0;

      // Use stored gstType if available, otherwise infer from amounts
      let inferredGstType: "inState" | "outState" = igstAmount > 0 ? "outState" : "inState";
      if (invoice.gstType) {
        inferredGstType = invoice.gstType === "IGST" ? "outState" : "inState";
      }

      // Map column visibility from invoice settings
      const getVisibleColumns = (): string[] => {
        // If optical service is used, use specific columns
        if (usedOpticalService) {
          return [
            "itemName",
            "hsn",
            "taxPct",
            "mrp",
            "discountAmount",
            "qty",
            "totalAmount",
          ];
        }

        // Priority 1: Use invoicePrintTableColumns if available (for print table columns)
        if (invoiceSettings?.invoicePrintTableColumns) {
          const printColumns = Object.keys(
            invoiceSettings.invoicePrintTableColumns
          ).filter(
            (key) =>
              (
                invoiceSettings.invoicePrintTableColumns as Record<
                  string,
                  boolean
                >
              )[key]
          );

          if (printColumns.length > 0) {
            return printColumns;
          }
        }

        // Priority 2: Try to get columns from salesInvoiceItemColumnVisibility
        if (
          invoiceSettings?.salesInvoiceItemColumnVisibility?.columnVisibility
        ) {
          const columnVisibility =
            invoiceSettings.salesInvoiceItemColumnVisibility.columnVisibility;
          // Map API column keys to UI column keys and filter visible ones
          const columnKeyMapping: { [key: string]: string } = {
            hsnCode: "hsn",
            discountPercent: "discountPct",
            estimateAmount: "estAmount",
            taxAmount: "taxPct",
            rateAfterDiscountAdjustment: "sRate",
          };

          const visibleColumns: string[] = [];
          Object.entries(columnVisibility).forEach(([apiKey, isVisible]) => {
            if (isVisible) {
              const uiKey = columnKeyMapping[apiKey] || apiKey;
              // Only include columns that are relevant for the template
              if (
                [
                  "itemName",
                  "qty",
                  "rate",
                  "totalAmount",
                  "hsn",
                  "mrp",
                  "discountAmount",
                  "discountPct",
                  "adjustment",
                  "taxPct",
                ].includes(uiKey)
              ) {
                visibleColumns.push(uiKey);
              }
            }
          });

          // If we have visible columns from settings, use them
          if (visibleColumns.length > 0) {
            return visibleColumns;
          }
        }

        // Fallback to default columns
        return ["itemName", "qty", "rate", "totalAmount"];
      };

      // Helper function to convert base64 logo to data URL if needed
      const getLogoDataUrl = (logoBase64?: string): string | undefined => {
        if (!logoBase64) return undefined;
        if (logoBase64.startsWith("data:")) return logoBase64;
        return `data:image/png;base64,${logoBase64}`;
      };

      // Calculate total amount for total in words using calculated totals, not API response
      const totalAmount = totals.totalBillAmount;
      const totalInWords = numberToWords(totalAmount);

      // Map sale data into invoice print props
      const invoiceProps = {
        // Optional fields - only include if they have values
        ...(invoiceSettings?.invoicePrimaryColor && {
          primaryColor: invoiceSettings.invoicePrimaryColor,
        }),
        ...(printSettings?.printPaperSize && {
          paperSize: printSettings.printPaperSize,
        }),
        ...(printSettings?.printOrientation && {
          orientation: printSettings.printOrientation as
            | "portrait"
            | "landscape",
        }),
        ...(printSettings?.printInvoiceTextSize && {
          invoiceTextSize: printSettings.printInvoiceTextSize,
        }),
        ...(printSettings?.printCompanyNameTextSize && {
          companyNameTextSize: printSettings.printCompanyNameTextSize,
        }),
        visibleColumns: getVisibleColumns(),
        ...(invoiceSettings?.invoiceEndingNote && {
          endingNote: invoiceSettings.invoiceEndingNote,
        }),
        ...(invoiceSettings?.invoicePaperType && {
          paperType: invoiceSettings.invoicePaperType,
        }),
        ...(invoiceSettings?.invoiceExtraSpaceTop !== undefined && {
          extraSpaceTop: invoiceSettings.invoiceExtraSpaceTop,
        }),
        ...(invoiceSettings?.invoicePrintTableColumns && {
          printTableColumns: invoiceSettings.invoicePrintTableColumns,
        }),
        // Company information from invoice settings - only include if show flag is true
        ...(invoiceSettings?.saleInvoiceShowCompanyName &&
          (printSettings?.printCompanyName ||
            userProfile?.store?.storeName) && {
          companyName:
            printSettings?.printCompanyName || userProfile?.store?.storeName,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyLogo &&
          invoiceSettings?.saleInvoicePrintCompanyLogo && {
          companyLogo: getLogoDataUrl(
            invoiceSettings.saleInvoicePrintCompanyLogo
          ),
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyAddress &&
          invoiceSettings?.saleInvoicePrintCompanyAddress && {
          companyAddress: invoiceSettings.saleInvoicePrintCompanyAddress,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyEmail &&
          invoiceSettings?.saleInvoicePrintCompanyEmail && {
          companyEmail: invoiceSettings.saleInvoicePrintCompanyEmail,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyPhone &&
          invoiceSettings?.saleInvoicePrintCompanyPhone && {
          companyPhone: invoiceSettings.saleInvoicePrintCompanyPhone,
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyGstNumber &&
          invoiceSettings?.saleInvoicePrintCompanyGstNumber && {
          companyGstin: invoiceSettings.saleInvoicePrintCompanyGstNumber,
        }),
        invoiceNumber: invoice.invoiceNumber,
        invoiceDate: formData.orderDate || formData.purchaseDate || invoice.invoiceDate,
        customerName: invoice.customerName,
        customerPhone: invoice.customerPhone || formData.customerPhone,
        customerAddress: invoice.customer
          ? [
            invoice.customer.address,
            invoice.customer.city,
            invoice.customer.state,
            invoice.customer.country,
            invoice.customer.pinCode
          ].filter(Boolean).join(', ')
          : [
            invoice.address,
            invoice.city,
            invoice.state,
            invoice.country,
            invoice.pinCode
          ].filter(Boolean).join(', '),
        shippingAddress: (invoice.customer?.shippingAddress || invoice.shippingAddress || invoice.customer?.address || invoice.address) as string,
        shippingCity: (invoice.customer?.shippingCity || invoice.shippingCity || invoice.customer?.city || invoice.city) as string,
        shippingState: (invoice.customer?.shippingState || invoice.shippingState || invoice.customer?.state || invoice.state) as string,
        shippingCountry: (invoice.customer?.shippingCountry || invoice.shippingCountry || invoice.customer?.country || invoice.country) as string,
        shippingPinCode: (invoice.customer?.shippingPinCode || invoice.shippingPinCode || invoice.customer?.pinCode || invoice.pinCode) as string,
        customerShippingAddress: (invoice.customer?.shippingAddress || invoice.shippingAddress || invoice.customer?.address || invoice.address)
          ? [
            (invoice.customer?.shippingAddress || invoice.shippingAddress || invoice.customer?.address || invoice.address) as string,
            (invoice.customer?.shippingCity || invoice.shippingCity || invoice.customer?.city || invoice.city) as string,
            (invoice.customer?.shippingState || invoice.shippingState || invoice.customer?.state || invoice.state) as string,
            (invoice.customer?.shippingCountry || invoice.shippingCountry || invoice.customer?.country || invoice.country) as string,
            (invoice.customer?.shippingPinCode || invoice.shippingPinCode || invoice.customer?.pinCode || invoice.pinCode) as string
          ].filter(Boolean).join(', ')
          : '',
        salesmanName: invoice.salesmanName || invoice.salesman?.name || formData.salesmanName || "Staff",
        items: printItems,
        // Use calculated totals, not API response
        subTotal: totals.subTotal,
        adjustment: 0, // Not used in templates
        total: totalAmount,
        totalInWords: totalInWords,
        paymentMade: Number(invoice.paidAmount) || 0,
        balanceDue: Number(invoice.balanceAmount) || 0,
        paymentMode: paymentMethodDisplay,
        remarks: invoice.saleNote || formData.customerNote || "NA",
        vehicleNumber: invoice.vehicleNumber,
        // Tax-related fields - use API values
        cgstAmount: cgstAmount,
        sgstAmount: sgstAmount,
        igstAmount: igstAmount,
        gstPercent:
          Number(invoice.gstPercent) || formData.gstPercent || 0,
        gstType: inferredGstType, // Infer from invoice data (IGST > 0 = outState)
        isTaxInclusive: invoice.isTaxInclusive ?? formData.isTaxInclusive ?? false,
        // Before tax discount and adjustment fields - use formData values (calculated by frontend)
        beforeTaxDiscount1: formData.beforeTaxDiscount1Amount || 0,
        beforeTaxDiscount2: formData.beforeTaxDiscount2Amount || 0,
        beforeTaxAdjustment: formData.beforeTaxAdjustment || 0,
        beforeTaxAddition: formData.beforeTaxAddition || 0,
        // After tax discount and adjustment fields - use formData values (calculated by frontend)
        afterTaxDiscount1: formData.afterTaxDiscount1Amount || 0,
        afterTaxDiscount2: formData.afterTaxDiscount2Amount || 0,
        afterTaxAdjustment: formData.afterTaxAdjustment || 0,
        afterTaxAddition: formData.afterTaxAddition || 0,
        freightAmount: formData.freightAmount || 0,
        // Pass optical prescription data if using optical service
        opticalPrescription:
          usedOpticalService && resolvedPrescription
            ? {
              ophthalmologist: formData.doctorsName || invoice.eyeTest?.doctorName || "Dr.",
              left: resolvedPrescription.left,
              right: resolvedPrescription.right,
            }
            : undefined,
      };

      // Fetch return data if returnNumber exists
      let returnData: {
        returnNumber?: string;
        originalInvoiceNumber?: string;
        returnAmountApplied?: number;
        returnPaidAmount?: number;
        returnPaymentMode?: string;
        returnTransactionId?: string;
        returnItems?: Array<{
          itemName: string;
          quantity: number;
          rate: number;
          amount: number;
          hsnCode?: string;
          unit?: string;
          sRate?: number;
          mrp?: number;
          discountPct?: number;
          discountAmount?: number;
          taxPercent?: number;
        }>;
      } = {};

      if (invoice.returnNumber) {
        try {
          const salesReturn = await fetchSalesReturnById(invoice.returnNumber);

          returnData = {
            returnNumber: salesReturn.returnNumber,
            originalInvoiceNumber: salesReturn.salesInvoiceNumber || salesReturn.invoiceNumber,
            returnAmountApplied: salesReturn.totalAmount ? Number(salesReturn.totalAmount) : undefined,
            returnPaidAmount: salesReturn.paidAmount ? Number(salesReturn.paidAmount) : 0,
            returnPaymentMode: salesReturn.paymentBreakdown?.[0]?.method || salesReturn.paymentMethods?.[0] || "",
            returnTransactionId: salesReturn.paymentBreakdown?.[0]?.transactionId || salesReturn.paymentBreakdown?.[0]?.checkNumber || "",
            returnItems: salesReturn.items.map((item: SalesReturnItem) => ({
              itemName: item.itemName || "",
              quantity: parseFloat(String(item.quantity || 0)),
              rate: parseFloat(String(item.rate || 0)),
              amount: parseFloat(String(item.totalAmount || 0)),
              hsnCode: item.hsnCode || undefined,
              unit: item.unit,
              sRate: item.rateAfterDiscountAdjustment ? parseFloat(String(item.rateAfterDiscountAdjustment)) : undefined,
              mrp: item.mrp ? parseFloat(String(item.mrp)) : undefined,
              discountPct: item.discountPercent ? parseFloat(String(item.discountPercent)) : undefined,
              discountAmount: item.discountAmount ? parseFloat(String(item.discountAmount)) : undefined,
              taxPercent: item.taxPercent ? parseFloat(String(item.taxPercent)) : undefined,
            })),
          };
        } catch (error) {
          console.error("Error fetching return data:", error);
          // Continue without return data if fetch fails
        }
      }

      // Merge return data into invoice props
      const finalInvoiceProps = {
        ...invoiceProps,
        ...returnData,
      };

      // Open print window
      printSaleInvoice(template, finalInvoiceProps);
    } catch (error) {
      console.error("Error printing invoice:", error);
      setSnackbar({
        open: true,
        message: `Failed to print invoice: ${error instanceof Error ? error.message : "Unknown error"
          }`,
        type: "error",
      });
    }
  };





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

  const buildEmptyItem = (index: number): SaleItem => ({
    productId: "",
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
    sequenceNumber: index,
  });

  const handleRegisterOpticalService = async () => {
    try {
      setIsRegisteringOptical(true);
      const opticalProductData = {
        productCode: `OPT-${Date.now()}`,
        itemName: "Optical",
        mrp: 1,
        salePrice: 1,
        purchasePrice: 1,
        status: "active",
        isService: true,
        isTaxable: true,
        isReturnable: false,
        isExchangeable: false,
        qty: 1,
        minQty: 0,
        doctorsName: formData.doctorsName || null,
        serviceAttributes: {
          requiresPrescription: ensureOpticalPrescription(formData),
        },
      };

      console.log(
        "Creating optical service product (pre-registration update):",
        opticalProductData
      );
      const createdOpticalProduct = await createProduct(opticalProductData);

      // Add the optical service as an item to items
      const newItems = [...formData.items];
      // Reuse the logic from handleAddItem but for a specific product
      const emptyIndex = newItems.findIndex((item) => !isItemFilled(item));

      const opticalItem: SaleItem = {
        productId: createdOpticalProduct.id,
        itemName: "Optical",
        productCode: createdOpticalProduct.productCode,
        barcode: createdOpticalProduct.barcode,
        hsnCode: "",
        unit: "NOS" as Unit,
        quantity: 1,
        freeQuantity: 0,
        rate: 1,
        sRate: 1,
        discountAmount: 0,
        discountPercent: 0,
        adjustment: 0,
        rateAfterDiscAdj: 1,
        taxPercent: 0,
        taxAmount: 0,
        estimatePercent: 0,
        estimateAmount: 0,
        purchaseCost: 1,
        billedCost: 1,
        mrp: 1,
        salePrice: 1,
        purchaseAmount: 1,
        billedAmount: 1,
        saleAmount: 1,
        category: "Service",
        sequenceNumber: emptyIndex >= 0 ? emptyIndex + 1 : newItems.length + 1,
      };

      if (emptyIndex >= 0) {
        newItems[emptyIndex] = opticalItem;
      } else {
        newItems.push(opticalItem);
      }

      // Add a fresh empty row if needed
      if (newItems[newItems.length - 1].itemName) {
        newItems.push(buildEmptyItem(newItems.length + 1));
      }

      setFormData((prev) => ({
        ...prev,
        items: newItems,
      }));

      setSnackbar({
        open: true,
        message: "Optical service registered and added to items",
        type: "success",
      });
    } catch (error) {
      setSnackbar({
        open: true,
        message:
          error instanceof Error
            ? error.message
            : "Failed to register optical service",
        type: "error",
      });
    } finally {
      setIsRegisteringOptical(false);
    }
  };

  const handleSave = async ({ isdraft = false }: { isdraft: boolean }) => {
    if (isSaving) return; // Prevent duplicate submissions
    if (!invoiceId) {
      setSnackbar({
        open: true,
        message: "Invoice ID is missing",
        type: "error",
      });
      return;
    }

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

      const gstError = isdraft ? "" : billTypeError(formData);
      if (gstError) {
        setSnackbar({ open: true, message: gstError, type: "error" });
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

      if (showOpticalPrescription) {
        const opticalPrescription = ensureOpticalPrescription(formData);
        const axisFields = [
          { label: "Right FAR AXIS", value: opticalPrescription.right.far.axis },
          { label: "Right ADD AXIS", value: opticalPrescription.right.near.axis },
          { label: "Left FAR AXIS", value: opticalPrescription.left.far.axis },
          { label: "Left ADD AXIS", value: opticalPrescription.left.near.axis },
        ];

        const invalidAxis = axisFields.find(({ value }) => {
          const trimmed = value.trim();
          if (!trimmed) return false;
          if (!/^\d+$/.test(trimmed)) return true;
          const numeric = Number(trimmed);
          return numeric < 0 || numeric > 180;
        });

        if (invalidAxis) {
          setSnackbar({
            open: true,
            message: `${invalidAxis.label} must be a whole number between 0 and 180`,
            type: "error",
          });
          setIsSaving(false);
          return;
        }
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
      const paymentBreakdown = formData.paymentBreakdown.map((pb) => ({
        ...pb,
        method: pb.method.toLowerCase(),
      }));

      const invoiceData: SaleInvoiceRequest = {
        gstType: gstType === "inState" ? "GST" : "IGST",
        returnNumber: returnRef || undefined,
        types: formData.types,
        ...billExtras(formData),
        customerId: formData.customerId,
        customerCode: formData.customerCode,
        customerName: formData.customerName || undefined,
        customerPhone: formData.customerPhone || undefined,
        reference: formData.reference || undefined,
        invoiceDate: formData.orderDate || formData.purchaseDate,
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
        saleNote: formData.customerNote,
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

      console.log("Updating sales invoice:", invoiceData);
      const updatedInvoice = await updateSaleInvoice(invoiceId, invoiceData);

      console.log("Sales invoice updated successfully:", updatedInvoice.items);

      let eyeTestSaveError: string | null = null;
      if (showOpticalPrescription && !isdraft) {
        const opticalPrescription = ensureOpticalPrescription(formData);
        const toOptionalNumber = (value: string) => {
          if (!value.trim()) return undefined;
          const parsed = Number(value);
          return Number.isFinite(parsed) ? parsed : undefined;
        };

        const toOptionalInteger = (value: string) => {
          if (!value.trim()) return undefined;
          const parsed = Math.round(Number.parseFloat(value));
          return Number.isFinite(parsed) ? parsed : undefined;
        };

        const nearPdRight = toOptionalNumber(opticalPrescription.right.near.pdr);
        const nearPdLeft = toOptionalNumber(opticalPrescription.left.near.pdr);

        const eyeTestPayload = {
          doctorName: formData.doctorsName?.trim() || "",
          testDate: formData.orderTime || new Date().toISOString(),
          rightSphere: toOptionalNumber(opticalPrescription.right.far.sph),
          rightCylinder: toOptionalNumber(opticalPrescription.right.far.cyl),
          rightAxis: toOptionalInteger(opticalPrescription.right.far.axis),
          rightVision: opticalPrescription.right.far.va.trim() || undefined,
          rightAddSphere: toOptionalNumber(opticalPrescription.right.near.sph),
          rightAddCylinder: toOptionalNumber(opticalPrescription.right.near.cyl),
          rightAddAxis: toOptionalInteger(opticalPrescription.right.near.axis),
          rightAddVision: opticalPrescription.right.near.va.trim() || undefined,
          rightAddPd: nearPdRight,
          leftSphere: toOptionalNumber(opticalPrescription.left.far.sph),
          leftCylinder: toOptionalNumber(opticalPrescription.left.far.cyl),
          leftAxis: toOptionalInteger(opticalPrescription.left.far.axis),
          leftVision: opticalPrescription.left.far.va.trim() || undefined,
          leftAddSphere: toOptionalNumber(opticalPrescription.left.near.sph),
          leftAddCylinder: toOptionalNumber(opticalPrescription.left.near.cyl),
          leftAddAxis: toOptionalInteger(opticalPrescription.left.near.axis),
          leftAddVision: opticalPrescription.left.near.va.trim() || undefined,
          leftAddPd: nearPdLeft,
          pdRight: toOptionalNumber(opticalPrescription.right.far.pdr),
          pdLeft: toOptionalNumber(opticalPrescription.left.far.pdr),
          pdNear:
            nearPdRight !== undefined && nearPdLeft !== undefined
              ? nearPdRight + nearPdLeft
              : undefined,
        };

        try {
          if (eyeTestId) {
            await updateEyeTest(eyeTestId, eyeTestPayload);
          } else {
            const created = await createEyeTest({
              invoiceId: updatedInvoice.id || invoiceId,
              customerId: formData.customerId,
              customerName: formData.customerName || updatedInvoice.customerName,
              customerPhone: formData.customerPhone || updatedInvoice.customerPhone,
              ...eyeTestPayload,
            });
            if (created?.id) {
              setEyeTestId(created.id);
            }
          }
        } catch (error) {
          console.error("Eye test save failed:", error);
          eyeTestSaveError = error instanceof Error ? error.message : "Unknown error";
        }
      }

      setSnackbar({
        open: true,
        message: eyeTestSaveError
          ? `Sales invoice ${updatedInvoice.invoiceNumber} updated, but eye test save failed: ${eyeTestSaveError}`
          : `Sales invoice ${updatedInvoice.invoiceNumber} ${isdraft ? "saved as draft" : "updated"
          } successfully`,
        type: eyeTestSaveError ? "error" : "success",
      });

      // If saving as draft, route to invoice list after short delay
      if (isdraft) {
        setTimeout(() => {
          router.push(backToInvoiceList);
        }, 1000);
        return;
      }

      // For save and print, continue with print flow
      // Cast the response to ExtendedSaleInvoiceApiResponse to access all fields
      const invoiceResponse = updatedInvoice as unknown as ExtendedSaleInvoiceApiResponse;

      // Use GST amounts from API response
      const cgstAmount = Number(invoiceResponse.cgstAmount) || 0;
      const sgstAmount = Number(invoiceResponse.sgstAmount) || 0;
      const igstAmount = Number(invoiceResponse.igstAmount) || 0;

      // Note: gstType is determined from user selection or invoice data, not inferred here

      // Decide which template to use based on optical service usage or invoice settings
      const usedOpticalService = Boolean(
        showOpticalPrescription ||
        formData.opticalPrescription ||
        invoiceResponse.hasEyeTest ||
        invoiceResponse.eyeTest
      );
      const configuredTemplate = (invoiceSettings?.invoiceTemplate || "template1") as Parameters<typeof printSaleInvoice>[0];
      const template = ["template2", "template5", "template6"].includes(configuredTemplate)
        ? configuredTemplate
        : (usedOpticalService ? "template2" : configuredTemplate);

      // Map items from API response for printing (not from workingItems)
      // The API response has correctly calculated values including tax
      const printItems = (invoiceResponse.items || [])
        .filter((item: Record<string, unknown>) => item.itemName && String(item.itemName).trim() !== "" && Number(item.quantity) > 0)
        .map((item: Record<string, unknown>) => {
          const quantity = parseFloat(String(item.quantity || 0));
          const rate = parseFloat(String(item.rate || 0)); // Base rate
          const taxPercent = item.taxPercent ? parseFloat(String(item.taxPercent)) : 0;

          // Calculate item amount based on tax mode
          let itemAmount = rate * quantity;
          if (!formData.isTaxInclusive && taxPercent > 0) {
            // In tax exclusive mode, add item-level tax to the amount
            const itemTax = (rate * quantity * taxPercent) / 100;
            itemAmount += itemTax;
          }

          return {
            itemName: String(item.itemName || ""),
            quantity: quantity,
            rate: rate,
            amount: itemAmount, // Item amount with item-level tax (if exclusive), no bill-level adjustments
            hsnCode: item.hsnCode ? String(item.hsnCode) : undefined,
            taxPercent: taxPercent,
            mrp: item.mrp ? parseFloat(String(item.mrp)) : undefined,
            discountAmount: item.discountAmount ? parseFloat(String(item.discountAmount)) : undefined,
            discountPct: item.discountPercent ? parseFloat(String(item.discountPercent)) : undefined,
          };
        });

      // Get the first selected payment method for display
      const paymentMethodDisplay =
        formData.paymentMethods.length > 0
          ? formData.paymentMethods[0].toUpperCase()
          : "Cash";

      // Find BNPL details if present in breakdown
      const bnplBreakdown = formData.paymentBreakdown.find(
        (pb) => pb.method.toLowerCase() === "bnpl"
      );

      // Map column visibility from invoice settings
      const getVisibleColumns = (): string[] => {
        // If optical service is used, use specific columns
        if (usedOpticalService) {
          return [
            "itemName",
            "hsn",
            "taxPct",
            "mrp",
            "discountAmount",
            "qty",
            "totalAmount",
          ];
        }

        // Priority 1: Use invoicePrintTableColumns if available (for print table columns)
        if (invoiceSettings?.invoicePrintTableColumns) {
          const printColumns = Object.keys(invoiceSettings.invoicePrintTableColumns)
            .filter((key) => (invoiceSettings.invoicePrintTableColumns as Record<string, boolean>)[key]);

          if (printColumns.length > 0) {
            return printColumns;
          }
        }

        // Priority 2: Try to get columns from salesInvoiceItemColumnVisibility
        if (invoiceSettings?.salesInvoiceItemColumnVisibility?.columnVisibility) {
          const columnVisibility = invoiceSettings.salesInvoiceItemColumnVisibility.columnVisibility;
          // Map API column keys to UI column keys and filter visible ones
          const columnKeyMapping: { [key: string]: string } = {
            hsnCode: "hsn",
            discountPercent: "discountPct",
            estimateAmount: "estAmount",
            taxAmount: "taxPct",
            rateAfterDiscountAdjustment: "sRate",
          };

          const visibleColumns: string[] = [];
          Object.entries(columnVisibility).forEach(([apiKey, isVisible]) => {
            if (isVisible) {
              const uiKey = columnKeyMapping[apiKey] || apiKey;
              // Only include columns that are relevant for the template
              if (["itemName", "qty", "rate", "totalAmount", "hsn", "mrp", "discountAmount", "discountPct", "adjustment", "taxPct"].includes(uiKey)) {
                visibleColumns.push(uiKey);
              }
            }
          });

          // If we have visible columns from settings, use them
          if (visibleColumns.length > 0) {
            return visibleColumns;
          }
        }

        // Fallback to default columns
        return ["itemName", "qty", "rate", "totalAmount"];
      };

      // Helper function to convert base64 logo to data URL if needed
      const getLogoDataUrl = (logoBase64?: string): string | undefined => {
        if (!logoBase64) return undefined;
        if (logoBase64.startsWith("data:")) return logoBase64;
        return `data:image/png;base64,${logoBase64}`;
      };

      // Calculate total amount for total in words using calculated totals, not API response
      const totalAmount = totals.totalBillAmount;
      const totalInWords = numberToWords(totalAmount);

      // Map sale data into invoice print props
      const invoiceProps = {
        // Optional fields - only include if they have values
        ...(invoiceSettings?.invoicePrimaryColor && { primaryColor: invoiceSettings.invoicePrimaryColor }),
        ...(printSettings?.printPaperSize && { paperSize: printSettings.printPaperSize }),
        ...(printSettings?.printOrientation && { orientation: printSettings.printOrientation as "portrait" | "landscape" }),
        ...(printSettings?.printInvoiceTextSize && { invoiceTextSize: printSettings.printInvoiceTextSize }),
        ...(printSettings?.printCompanyNameTextSize && { companyNameTextSize: printSettings.printCompanyNameTextSize }),
        visibleColumns: getVisibleColumns(),
        ...(invoiceSettings?.invoiceEndingNote && { endingNote: invoiceSettings.invoiceEndingNote }),
        ...(invoiceSettings?.invoicePaperType && { paperType: invoiceSettings.invoicePaperType }),
        ...(invoiceSettings?.invoiceExtraSpaceTop !== undefined && { extraSpaceTop: invoiceSettings.invoiceExtraSpaceTop }),
        ...(invoiceSettings?.invoicePrintTableColumns && { printTableColumns: invoiceSettings.invoicePrintTableColumns }),
        // Company information from invoice settings - only include if show flag is true
        ...(invoiceSettings?.saleInvoiceShowCompanyName && (
          printSettings?.printCompanyName || userProfile?.store?.storeName
        ) && { companyName: printSettings?.printCompanyName || userProfile?.store?.storeName }),
        ...(invoiceSettings?.saleInvoiceShowCompanyLogo && invoiceSettings?.saleInvoicePrintCompanyLogo && {
          companyLogo: getLogoDataUrl(invoiceSettings.saleInvoicePrintCompanyLogo)
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyAddress && invoiceSettings?.saleInvoicePrintCompanyAddress && {
          companyAddress: invoiceSettings.saleInvoicePrintCompanyAddress
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyEmail && invoiceSettings?.saleInvoicePrintCompanyEmail && {
          companyEmail: invoiceSettings.saleInvoicePrintCompanyEmail
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyPhone && invoiceSettings?.saleInvoicePrintCompanyPhone && {
          companyPhone: invoiceSettings.saleInvoicePrintCompanyPhone
        }),
        ...(invoiceSettings?.saleInvoiceShowCompanyGstNumber && invoiceSettings?.saleInvoicePrintCompanyGstNumber && {
          companyGstin: invoiceSettings.saleInvoicePrintCompanyGstNumber
        }),
        // companyGstin is not available, so we don't include it
        invoiceNumber: updatedInvoice.invoiceNumber,
        invoiceDate: formData.orderDate || formData.purchaseDate || updatedInvoice.invoiceDate,
        customerName: updatedInvoice.customerName,
        customerPhone: formData.customerPhone,
        vehicleNumber: formData.vehicleNumber,
        customerGstin: (invoiceResponse.customer?.gstin || invoiceResponse.customerGstin || "") as string,
        customerAddress: invoiceResponse.customer
          ? [
            invoiceResponse.customer.address,
            invoiceResponse.customer.city,
            invoiceResponse.customer.state,
            invoiceResponse.customer.country,
            invoiceResponse.customer.pinCode
          ].filter(Boolean).join(', ')
          : [
            invoiceResponse.address,
            invoiceResponse.city,
            invoiceResponse.state,
            invoiceResponse.country,
            invoiceResponse.pinCode
          ].filter(Boolean).join(', '),
        shippingAddress: (invoiceResponse.customer?.shippingAddress || invoiceResponse.shippingAddress || invoiceResponse.customer?.address || invoiceResponse.address) as string,
        shippingCity: (invoiceResponse.customer?.shippingCity || invoiceResponse.shippingCity || invoiceResponse.customer?.city || invoiceResponse.city) as string,
        shippingState: (invoiceResponse.customer?.shippingState || invoiceResponse.shippingState || invoiceResponse.customer?.state || invoiceResponse.state) as string,
        shippingCountry: (invoiceResponse.customer?.shippingCountry || invoiceResponse.shippingCountry || invoiceResponse.customer?.country || invoiceResponse.country) as string,
        shippingPinCode: (invoiceResponse.customer?.shippingPinCode || invoiceResponse.shippingPinCode || invoiceResponse.customer?.pinCode || invoiceResponse.pinCode) as string,
        customerShippingAddress: (invoiceResponse.customer?.shippingAddress || invoiceResponse.shippingAddress || invoiceResponse.customer?.address || invoiceResponse.address)
          ? [
            (invoiceResponse.customer?.shippingAddress || invoiceResponse.shippingAddress || invoiceResponse.customer?.address || invoiceResponse.address) as string,
            (invoiceResponse.customer?.shippingCity || invoiceResponse.shippingCity || invoiceResponse.customer?.city || invoiceResponse.city) as string,
            (invoiceResponse.customer?.shippingState || invoiceResponse.shippingState || invoiceResponse.customer?.state || invoiceResponse.state) as string,
            (invoiceResponse.customer?.shippingCountry || invoiceResponse.shippingCountry || invoiceResponse.customer?.country || invoiceResponse.country) as string,
            (invoiceResponse.customer?.shippingPinCode || invoiceResponse.shippingPinCode || invoiceResponse.customer?.pinCode || invoiceResponse.pinCode) as string
          ].filter(Boolean).join(', ')
          : '',
        salesmanName: formData.salesmanName || "Staff",
        items: printItems,
        // Use calculated totals from formData, not API response
        subTotal: totals.subTotal,
        adjustment: 0, // Not used in templates
        total: totalAmount,
        totalInWords: totalInWords,
        paymentMade: Number(updatedInvoice.paidAmount) || 0,
        balanceDue: Number(updatedInvoice.balanceAmount) || 0,
        paymentMode: paymentMethodDisplay,
        bnplTransactionId: bnplBreakdown?.bnplTransactionId,
        bnplPaymentDate: bnplBreakdown?.bnplPaymentDate,
        remarks: formData.customerNote || "NA",
        // Tax-related fields - use calculated values from formData
        cgstAmount: cgstAmount,
        sgstAmount: sgstAmount,
        igstAmount: igstAmount,
        gstPercent: formData.gstPercent || 0,
        gstType: gstType, // Use user's selection instead of inferring from API
        isTaxInclusive: formData.isTaxInclusive,
        // Before tax discount and adjustment fields - use formData values (calculated by frontend)
        beforeTaxDiscount1: formData.beforeTaxDiscount1Amount || 0,
        beforeTaxDiscount2: formData.beforeTaxDiscount2Amount || 0,
        beforeTaxAdjustment: formData.beforeTaxAdjustment || 0,
        beforeTaxAddition: formData.beforeTaxAddition || 0,
        // After tax discount and adjustment fields - use formData values (calculated by frontend)
        afterTaxDiscount1: formData.afterTaxDiscount1Amount || 0,
        afterTaxDiscount2: formData.afterTaxDiscount2Amount || 0,
        afterTaxAdjustment: formData.afterTaxAdjustment || 0,
        afterTaxAddition: formData.afterTaxAddition || 0,
        freightAmount: formData.freightAmount || 0,
        // Pass optical prescription data if using optical service
        opticalPrescription: (() => {
          const rx = formData.opticalPrescription || invoiceResponse.opticalPrescription;
          if (usedOpticalService && rx?.left && rx?.right) {
            return {
              ophthalmologist: formData.doctorsName || invoiceResponse.eyeTest?.doctorName || "Dr.",
              left: rx.left,
              right: rx.right,
            };
          }
          return undefined;
        })(),
      };

      // Fetch return data if returnRef exists
      let returnDataProps = {};
      if (returnRef) {
        try {
          const salesReturn = await fetchSalesReturnById(returnRef);
          returnDataProps = {
            returnNumber: salesReturn.returnNumber,
            originalInvoiceNumber: salesReturn.salesInvoiceNumber || salesReturn.invoiceNumber,
            returnAmountApplied: salesReturn.totalAmount ? Number(salesReturn.totalAmount) : 0,
            returnItems: salesReturn.items.map((item: SalesReturnItem) => ({
              itemName: item.itemName || "",
              quantity: parseFloat(String(item.quantity || 0)),
              rate: parseFloat(String(item.rate || 0)),
              amount: parseFloat(String(item.totalAmount || 0)),
              hsnCode: item.hsnCode || undefined,
              unit: item.unit,
              sRate: item.rateAfterDiscountAdjustment ? parseFloat(String(item.rateAfterDiscountAdjustment)) : undefined,
              mrp: item.mrp ? parseFloat(String(item.mrp)) : undefined,
              discountPct: item.discountPercent ? parseFloat(String(item.discountPercent)) : undefined,
              discountAmount: item.discountAmount ? parseFloat(String(item.discountAmount)) : undefined,
              taxPercent: item.taxPercent ? parseFloat(String(item.taxPercent)) : undefined,
            })),
          };
        } catch (err) {
          console.error("Error fetching return data in handleSave:", err);
        }
      }

      const finalInvoiceProps = {
        ...invoiceProps,
        ...returnDataProps,
      };

      // Open print window and route to invoice list after printing
      printSaleInvoice(template, finalInvoiceProps, () => {
        // After print dialog closes, route to invoice list
        router.push(backToInvoiceList);
      });
    } catch (error) {
      console.error("Error in save:", error);
      setSnackbar({
        open: true,
        message: `Failed to save invoice: ${error instanceof Error ? error.message : "Unknown error"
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

  return (
    <DashboardLayout>
      <DashboardHeader />

      <div className="flex flex-col gap-6 pb-8">
        {/* Page Title */}
        <div className="sticky top-0 z-10 bg-white pb-4 -mt-6 pt-6">
          <div className="flex flex-col">
            <div className="flex items-center justify-between mt-4">
              <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px]">
                Sale Invoice
              </h1>
              <button
                onClick={() => router.push(backToInvoiceList)}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                aria-label="Go back to sale invoices"
              >
                <ArrowLeft size={18} />
                Go back
              </button>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-[#4F46E5]" />
              <p className="text-sm text-[#64748B]">Loading invoice data...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="rounded-[16px] border border-dashed border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm font-medium text-red-600 mb-2">
              Failed to load invoice
            </p>
            <p className="text-xs text-red-500">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 text-xs text-red-600 hover:text-red-700 underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Main Container - Header fields in one white card */}
        {!isLoading && !error && (
          <>
            <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
              <div className="flex flex-col gap-6">
                {/* Header Section with Type, Date, Time, Purchase Date, Vendor Details, Sales Person & Reference */}
                <SaleHeader
                  type={saleType}
                  onTypeChange={(type) => setSaleType(type)}
                  customerId={formData.customerCode}
                  onCustomerIdChange={handleCustomerSearch}
                  customerName={formData.customerName || ""}
                  onCustomerNameChange={(value) =>
                    setFormData({ ...formData, customerName: value })
                  }
                  customerFound={customerFound}
                  customerPhone={formData.customerPhone}
                  onCustomerChange={(
                    customerId,
                    customerName,
                    customerCode,
                    phoneNumber
                  ) => {
                    setFormData((prev) => ({
                      ...prev,
                      customerId,
                      customerCode,
                      customerName,
                      customerPhone: phoneNumber,
                    }));
                    setCustomerFound(!!customerName);
                  }}
                  salesmanId={formData.salesmanId}
                  salesmanCode={formData.salesmanCode}
                  salesmanName={formData.salesmanName}
                  onSalesPersonChange={(
                    salesmanId,
                    salesmanCode,
                    salesmanName
                  ) => {
                    setFormData((prev) => ({
                      ...prev,
                      salesmanId,
                      salesmanCode,
                      salesmanName,
                    }));
                  }}
                  reference={formData.reference}
                  onReferenceChange={(value) => {
                    setFormData((prev) => ({ ...prev, reference: value }));
                  }}
                  orderDate={formData.orderDate}
                  orderTime={formData.orderTime}
                  onOrderDateChange={handleOrderDateChange}
                  onOrderTimeChange={handleOrderTimeChange}
                  invoiceSettings={invoiceSettings}
                  disabled={!isEditMode}
                  invoiceNumber={invoiceNumber}
                  accounts={accounts}
                  selectedAccountId={selectedAccountCode}
                  onAccountSelect={handleAccountSelect}
                />
                <BillTypePicker
                  customerId={formData.customerName ? formData.customerId : ""}
                  value={formData} disabled={!isEditMode}
                  onChange={(patch) => setFormData((prev) => ({ ...prev, ...patch }))}
                />
              </div>
            </div>

            {/* Table Section with Action Buttons */}
            <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
              <div className="flex flex-col gap-6">
                {/* Purchase Items Table */}
                <SaleItemsTable
                  items={formData.items}
                  onItemsChange={(updatedItems) =>
                    setFormData({ ...formData, items: updatedItems })
                  }
                  onItemChange={handleItemChange}
                  isTaxInclusive={formData.isTaxInclusive}
                  disabled={!isEditMode}
                />

                {/* Action Buttons (Upload & Print) - positioned after table */}
                <ActionButtons />

                {showOpticalPrescription && (
                  <OpticalPrescription
                    value={ensureOpticalPrescription(formData)}
                    doctorsName={formData.doctorsName}
                    onDoctorsNameChange={handleDoctorsNameChange}
                    onChange={handleOpticalPrescriptionChange}
                    onRegister={handleRegisterOpticalService}
                    isRegistering={isRegisteringOptical}
                    disabled={!isEditMode}
                  />
                )}
              </div>
            </div>

            {/* Bottom Section - Payment Details, Summary & Footer */}
            <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
              <div className="flex flex-col gap-[78px]">
                <div className="flex justify-between">
                  {/* Left Side - Payment Details */}
                  <div className="w-[496px]">
                    <PaymentDetails
                      selectedPaymentMethods={formData.paymentMethods}
                      onPaymentMethodsChange={handlePaymentMethodsChange}
                      isFullyPaid={formData.isFullyPaid}
                      onFullyPaidChange={handleFullyPaidChange}
                      returnRef={returnRef}
                      onReturnRefChange={setReturnRef}
                      returnBillAmount={returnBillAmount}
                      onReturnCreated={(returnNumber, returnAmount) => {
                        setReturnRef(returnNumber);
                        setReturnBillAmount(returnAmount);
                      }}
                      customerNote={formData.customerNote}
                      onCustomerNoteChange={handleCustomerNoteChange}
                      paidAmount={formData.paidAmount}
                      onPaidAmountChange={handlePaidAmountChange}
                      totalBillAmount={totals.totalBillAmount}
                      paymentBreakdown={formData.paymentBreakdown}
                      onPaymentBreakdownChange={handlePaymentBreakdownChange}
                      invoiceSettings={invoiceSettings}
                      paymentMethodSettings={paymentMethodSettings}
                      disabled={!isEditMode}
                      onAddService={() => setIsServiceModalOpen(true)}
                      accounts={accounts}
                      depositAccountCode={depositAccountCode}
                      onDepositAccountSelect={handleDepositAccountSelect}
                    />
                    <VehiclePicker
                      value={formData.vehicleNumber || ""} disabled={!isEditMode}
                      onChange={(vehicleNumber) => setFormData((prev) => ({ ...prev, vehicleNumber }))}
                    />
                  </div>

                  {/* Right Side - Purchase Summary */}
                  <div className="w-[483px]">
                    <SaleSummary
                      isTaxInclusive={formData.isTaxInclusive}
                      onTaxInclusiveChange={(value) =>
                        setFormData({ ...formData, isTaxInclusive: value })
                      }
                      beforeTaxDiscount1Percent={
                        formData.beforeTaxDiscount1Percent
                      }
                      beforeTaxDiscount1Amount={
                        formData.beforeTaxDiscount1Amount
                      }
                      onBeforeTaxDiscount1Change={(percent, amount) =>
                        setFormData({
                          ...formData,
                          beforeTaxDiscount1Percent: percent,
                          beforeTaxDiscount1Amount: amount,
                        })
                      }
                      beforeTaxDiscount2Percent={
                        formData.beforeTaxDiscount2Percent
                      }
                      beforeTaxDiscount2Amount={
                        formData.beforeTaxDiscount2Amount
                      }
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
                      afterTaxDiscount1Percent={
                        formData.afterTaxDiscount1Percent
                      }
                      afterTaxDiscount1Amount={formData.afterTaxDiscount1Amount}
                      onAfterTaxDiscount1Change={(percent, amount) =>
                        setFormData({
                          ...formData,
                          afterTaxDiscount1Percent: percent,
                          afterTaxDiscount1Amount: amount,
                        })
                      }
                      afterTaxDiscount2Percent={
                        formData.afterTaxDiscount2Percent
                      }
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
                      returnBillAmount={returnBillAmount}
                      invoiceSettings={invoiceSettings}
                      disabled={!isEditMode}
                    />
                  </div>
                </div>

                {/* Footer Actions */}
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
          </>
        )}
      </div>

      <ServiceModal
        open={isServiceModalOpen}
        serviceType={serviceType}
        onServiceTypeChange={setServiceType}
        onClose={() => setIsServiceModalOpen(false)}
        onSave={() => {
          if (serviceType === "opticals") {
            setShowOpticalPrescription(true);
          }
          setIsServiceModalOpen(false);
        }}
      />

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
export default function NewSaleInvoicePage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout>
          <DashboardHeader />
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-[#4F46E5]" />
              <p className="text-sm text-[#64748B]">Loading...</p>
            </div>
          </div>
        </DashboardLayout>
      }
    >
      <NewSaleInvoiceContent />
    </Suspense>
  );
}
