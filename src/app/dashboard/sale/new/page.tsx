"use client";

import { BillTypePicker, VehiclePicker, billExtras, billTypeError } from "@/app/dashboard/sale/new/components/BillExtras";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/app/dashboard/components/DashboardLayout";
import DashboardHeader from "@/app/dashboard/components/DashboardHeader";
import { ArrowLeft } from "lucide-react";
import {
  SaleHeader,
  ActionButtons,
  SaleItemsTable,
  SaleSummary,
  PaymentDetails,
  FooterActions,
  OpticalPrescription,
  ServiceModal,
} from "./components";
import {
  SaleFormData,
  SaleItem,
  Unit,
  PaymentBreakdown,
  OpticalPrescriptionData,
  SaleType,
} from "./types/saleTypes";
import { recalculateItem, CalculationResult } from "./utils/calculations";
import { calculateBillAmount } from "./utils/calculation-logic";
import { printSaleInvoice } from "./utils/printInvoice";
import { createProduct } from "./services/createProductApi";
import { createSaleInvoice, SaleInvoiceRequest } from "./services/saleInvoiceApi";
import { createEyeTest } from "./services/eyeTestApi";
import { authenticatedFetch } from "@/lib/auth";
import { useSettingsContext } from "@/app/dashboard/settings/context/SettingsContext";
import { useAuthContext } from "@/context/AuthContext";
import { numberToWords } from "@/app/dashboard/settings/invoice-options/templates/utils/numberToWords";
import Loader from "@/components/Loader";
import { fetchSalesReturnById } from "../return/services/salesReturnApi";
import type { SalesReturnItem } from "../return/services/salesReturnApi";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "";
const getApiUrl = (path: string) => `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;

// Extended interface for invoice API response with all calculation fields
// The actual API response includes more fields than SaleInvoiceResponse
interface ExtendedSaleInvoiceResponse {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  customerPhone?: string;
  invoiceDate: string;
  totalAmount: string | number;
  paidAmount: string | number;
  balanceAmount: string | number;
  status: string;
  beforeTaxSubTotal?: string | number;
  beforeTaxDiscount1Amount?: string | number;
  beforeTaxDiscount2Amount?: string | number;
  beforeTaxAdjustment?: string | number;
  beforeTaxAddition?: string | number;
  gstPercent?: string | number;
  cgstAmount?: string | number;
  sgstAmount?: string | number;
  igstAmount?: string | number;
  afterTaxDiscount1Amount?: string | number;
  afterTaxDiscount2Amount?: string | number;
  afterTaxAdjustment?: string | number;
  afterTaxAddition?: string | number;
  freightAmount?: string | number;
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
  customerGstin?: string;
  items?: Array<{
    [key: string]: unknown;
  }>;
  createdAt: string;
  updatedAt: string;
  [key: string]: unknown;
}

// Dummy customer data
const dummyCustomers = [
  { id: "12345", name: "John Doe", mobile: "9876543210" },
  { id: "67890", name: "Jane Smith", mobile: "9999999999" },
  { id: "11111", name: "Peter Jones", mobile: "8888888888" },
];

export default function NewSalePage() {
  const router = useRouter();
  const { isInitialized } = useAuthContext();
  const {
    invoiceSettings,
    printSettings,
    paymentMethodSettings,
    isLoading: settingsLoading,
  } = useSettingsContext();
  const [saleType, setSaleType] = useState("GENERAL");
  const [gstType, setGstType] = useState<"inState" | "outState">("inState");
  const [customerFound, setCustomerFound] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<(() => void) | null>(null);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    type: "success" | "error";
  }>({
    open: false,
    message: "",
    type: "success",
  });

  const [formData, setFormData] = useState<SaleFormData>({
    customerId: "",
    customerCode: "",
    customerName: "",
    customerPhone: "",
    reference: "",
    orderDate: "",
    orderTime: "",
    purchaseDate: "",
    purchaseTime: "",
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





  const [returnRef, setReturnRef] = useState("");
  const [returnBillAmount, setReturnBillAmount] = useState(0);
  const [reference, setReference] = useState("");
  const [totals, setTotals] = useState({
    subTotal: 0,
    baseTotal: 0,
    baseTotalWithoutTax: 0,
    beforeTaxTotal: 0,
    afterTaxTotal: 0,
    totalBillAmount: 0,
    distributedTotal: 0,
  });

  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [serviceType, setServiceType] = useState<"opticals" | "">("");
  const [showOpticalPrescription, setShowOpticalPrescription] = useState(false);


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

  // Accounts for the Accounts dropdown (fetched on page load)
  const [accounts, setAccounts] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [selectedAccountCode, setSelectedAccountCode] = useState("");
  const [depositAccountCode, setDepositAccountCode] = useState("");

  // Track if we've already applied initial settings
  const hasAppliedInitialSettings = useRef(false);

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



  const handleDoctorsNameChange = useCallback((name: string) => {
    setFormData((prev) => ({ ...prev, doctorsName: name }));
  }, []);

  const ensureOpticalPrescription = useCallback(
    (data: SaleFormData): OpticalPrescriptionData => {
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

  const handleOpticalPrescriptionChange = useCallback(
    (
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
      formData.afterTaxAddition,
      formData.afterTaxDiscount1Amount, // Pass amount for direct calculation
      formData.afterTaxDiscount2Amount  // Pass amount for direct calculation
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
      baseTotalWithoutTax: billCalculation.baseTotalWithoutTax ?? billCalculation.baseTotal,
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
    formData.afterTaxDiscount1Amount,
    formData.afterTaxDiscount2Amount,
    formData.afterTaxAdjustment,
    formData.afterTaxAddition,
    formData.freightAmount,
  ]);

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
  useEffect(() => {
    if (!isInitialized || settingsLoading || !invoiceSettings) {
      return;
    }

    // Debug: Print invoice and print settings
    console.log('=== INVOICE PRINT SETTINGS (sale/new page) ===');
    console.log('invoiceSettings:', JSON.stringify(invoiceSettings, null, 2));
    console.log('printSettings:', JSON.stringify(printSettings, null, 2));
    console.log('==============================================');

    // Only apply defaults once on initial load
    if (hasAppliedInitialSettings.current) {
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
        const gstPercent = parseFloat(invoiceSettings.invoiceGstPercent) || 0;
        updates.gstPercent = gstPercent;
      }
      if (invoiceSettings.invoiceEstimatePercent !== undefined) {
        const estimatePercent =
          parseFloat(invoiceSettings.invoiceEstimatePercent) || 0;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized, settingsLoading, invoiceSettings]);

  // Initialize date/time on client only to avoid hydration mismatch
  useEffect(() => {
    const now = new Date();
    const formattedTime = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });

    setFormData((prev) => ({
      ...prev,
      orderDate: now.toLocaleDateString('en-CA'),
      orderTime: now.toISOString(),
      purchaseDate: now.toLocaleDateString('en-CA'),
      purchaseTime: formattedTime,
    }));
  }, []);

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

  // Track unsaved changes - detect any deviation from initial state
  useEffect(() => {
    const hasItems = formData.items.some(
      (item) =>
        item.itemName?.trim() ||
        item.productId?.trim() ||
        item.productCode?.trim() ||
        item.barcode?.trim() ||
        (item.quantity || 0) > 0 ||
        (item.rate || 0) > 0 ||
        (item.mrp || 0) > 0
    );

    const hasCustomer = Boolean(
      formData.customerId || formData.customerName || formData.customerCode
    );
    const hasReference = Boolean(formData.reference?.trim() || reference?.trim());
    const hasNote = Boolean(formData.customerNote?.trim());

    const hasDiscounts =
      formData.beforeTaxDiscount1Percent > 0 ||
      formData.beforeTaxDiscount1Amount > 0 ||
      formData.beforeTaxDiscount2Percent > 0 ||
      formData.beforeTaxDiscount2Amount > 0 ||
      formData.afterTaxDiscount1Percent > 0 ||
      formData.afterTaxDiscount1Amount > 0 ||
      formData.afterTaxDiscount2Percent > 0 ||
      formData.afterTaxDiscount2Amount > 0;

    const hasAdjustments =
      formData.beforeTaxAdjustment > 0 ||
      formData.beforeTaxAddition > 0 ||
      formData.afterTaxAdjustment > 0 ||
      formData.afterTaxAddition > 0 ||
      formData.freightAmount > 0;

    const hasGst = formData.gstPercent > 0;
    const hasTaxInclusive = formData.isTaxInclusive === true;
    const hasPayment =
      formData.paymentBreakdown.length > 0 || formData.paidAmount > 0;
    const hasReturn = Boolean(returnRef);

    const hasAnyChanges =
      hasItems ||
      hasCustomer ||
      hasReference ||
      hasNote ||
      hasDiscounts ||
      hasAdjustments ||
      hasGst ||
      hasTaxInclusive ||
      hasPayment ||
      hasReturn;

    setHasUnsavedChanges(hasAnyChanges);
  }, [formData, reference, returnRef]);

  // Prevent browser navigation with unsaved changes (reload, close tab, etc.)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges && !isSaving) {
        e.preventDefault();
        e.returnValue = "You have unsaved changes. Are you sure you want to leave?";
        return "You have unsaved changes. Are you sure you want to leave?";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges, isSaving]);

  // Intercept Next.js router navigation
  useEffect(() => {
    if (!hasUnsavedChanges || isSaving) {
      return;
    }

    // Store original router methods
    const originalPush = router.push;
    const originalReplace = router.replace;
    const originalBack = router.back;
    const originalForward = router.forward;

    // Override router.push
    router.push = ((...args: Parameters<typeof originalPush>) => {
      if (hasUnsavedChanges && !isSaving) {
        setPendingNavigation(() => () => {
          setHasUnsavedChanges(false);
          originalPush(...args);
        });
        setShowConfirmDialog(true);
        return Promise.resolve(false);
      }
      return originalPush(...args);
    }) as typeof router.push;

    // Override router.replace
    router.replace = ((...args: Parameters<typeof originalReplace>) => {
      if (hasUnsavedChanges && !isSaving) {
        setPendingNavigation(() => () => {
          setHasUnsavedChanges(false);
          originalReplace(...args);
        });
        setShowConfirmDialog(true);
        return Promise.resolve(false);
      }
      return originalReplace(...args);
    }) as typeof router.replace;

    // Override router.back
    router.back = (() => {
      if (hasUnsavedChanges && !isSaving) {
        setPendingNavigation(() => () => {
          setHasUnsavedChanges(false);
          originalBack();
        });
        setShowConfirmDialog(true);
        return;
      }
      return originalBack();
    }) as typeof router.back;

    // Override router.forward
    router.forward = (() => {
      if (hasUnsavedChanges && !isSaving) {
        setPendingNavigation(() => () => {
          setHasUnsavedChanges(false);
          originalForward();
        });
        setShowConfirmDialog(true);
        return;
      }
      return originalForward();
    }) as typeof router.forward;

    // Restore original methods on cleanup
    return () => {
      router.push = originalPush;
      router.replace = originalReplace;
      router.back = originalBack;
      router.forward = originalForward;
    };
  }, [hasUnsavedChanges, isSaving, router]);

  // Intercept ALL navigation attempts (links, programmatic navigation, back button)
  useEffect(() => {
    if (!hasUnsavedChanges || isSaving) {
      return;
    }

    // Intercept all click events on links that will change the URL
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      // Completely ignore if clicking a button element
      if (target.closest("button")) {
        return;
      }

      // Only check for anchor tags (<a>) that will actually navigate
      const link = target.closest("a");

      if (link) {
        const href = link.getAttribute("href");

        // Skip if it's our own dialog buttons
        if (target.closest('[data-dialog="confirm"]')) {
          return;
        }

        // Only intercept if there's a real href that will change the URL
        const willNavigate = href && href !== "#" && !href.startsWith("javascript:");

        if (willNavigate) {
          if (!hasUnsavedChanges || isSaving) {
            return true;
          }

          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();

          setPendingNavigation(() => () => {
            setHasUnsavedChanges(false);
            setTimeout(() => {
              window.location.href = href;
            }, 50);
          });
          setShowConfirmDialog(true);
          return false;
        }
      }
    };

    // Intercept popstate (back/forward button)
    const handlePopState = (e: PopStateEvent) => {
      if (hasUnsavedChanges && !isSaving) {
        e.preventDefault();
        window.history.pushState(null, "", window.location.href);

        setPendingNavigation(() => () => {
          setHasUnsavedChanges(false);
          setTimeout(() => {
            window.history.back();
          }, 0);
        });
        setShowConfirmDialog(true);
      }
    };

    // Push a dummy state to intercept back button
    window.history.pushState(null, "", window.location.href);

    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [hasUnsavedChanges, isSaving]);

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      setPendingNavigation(() => () => window.history.back());
      setShowConfirmDialog(true);
    } else {
      window.history.back();
    }
  };

  const handleConfirmNavigation = () => {
    setShowConfirmDialog(false);
    setHasUnsavedChanges(false);
    if (pendingNavigation) {
      pendingNavigation();
      setPendingNavigation(null);
    }
  };

  const handleCancelNavigation = () => {
    setShowConfirmDialog(false);
    setPendingNavigation(null);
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

      if (formData.paymentMethods.length === 0) {
        setSnackbar({
          open: true,
          message: "Please select a payment method",
          type: "error",
        });
        setIsSaving(false);
        return;
      }

      if (showOpticalPrescription && !formData.doctorsName?.trim()) {
        setSnackbar({
          open: true,
          message: "Please enter doctor's name for optical service",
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
        invoiceDate: formData.purchaseDate,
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
        totalAmount: totals.totalBillAmount,
      };

      console.log("Creating sales invoice:", invoiceData);
      const createdInvoice = await createSaleInvoice(invoiceData);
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

        try {
          await createEyeTest({
            invoiceId: createdInvoice.id,
            customerId: formData.customerId,
            customerName: formData.customerName || createdInvoice.customerName,
            customerPhone: formData.customerPhone || createdInvoice.customerPhone,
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
          });
        } catch (error) {
          console.error("Eye test creation failed:", error);
          eyeTestSaveError =
            error instanceof Error ? error.message : "Unknown error";
        }
      }

      console.log("Sales invoice created successfully:", createdInvoice.items);
      setHasUnsavedChanges(false); // Clear unsaved changes flag

      setSnackbar({
        open: true,
        message: eyeTestSaveError
          ? `Sales invoice ${createdInvoice.invoiceNumber} created, but eye test save failed: ${eyeTestSaveError}`
          : `Sales invoice ${createdInvoice.invoiceNumber} ${isdraft ? "saved as draft" : "created"
          } successfully`,
        type: eyeTestSaveError ? "error" : "success",
      });

      // If saving as draft, reload page immediately
      if (isdraft) {
        // Small delay to show the success message before reloading
        setTimeout(() => {
          window.location.reload();
        }, 1000);
        // Keep loading state until page reloads (don't set isSaving to false here)
        return;
      }

      // For save and print, continue with print flow
      // Decide which template to use based on optical service usage or invoice settings
      const usedOpticalService = Boolean(
        formData.opticalPrescription || showOpticalPrescription
      );
      // Use invoice template selected in settings
      const configuredTemplate = (invoiceSettings?.invoiceTemplate || "template1") as Parameters<typeof printSaleInvoice>[0];
      const template = ["template2", "template5", "template6"].includes(configuredTemplate)
        ? configuredTemplate
        : (usedOpticalService ? "template2" : configuredTemplate);

      // Use GST amounts from API response instead of recalculating
      // The API already calculates these values correctly
      // The API returns more fields than SaleInvoiceResponse, so we use unknown first
      const invoiceResponse =
        createdInvoice as unknown as ExtendedSaleInvoiceResponse;

      // Map items from API response for printing (not from workingItems)
      // The API response has correctly calculated values including tax
      const printItems = (invoiceResponse.items || [])
        .filter((item: Record<string, unknown>) => {
          const name = item.itemName ? String(item.itemName).trim() : "";
          const rawQty =
            (item as Record<string, unknown>).quantity ??
            (item as Record<string, unknown>).qty ??
            0;
          const quantity = Number(rawQty) || 0;
          return name !== "" && quantity > 0;
        })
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
            discountAmount: item.discountAmount
              ? parseFloat(String(item.discountAmount))
              : undefined,
            discountPct: item.discountPercent
              ? parseFloat(String(item.discountPercent))
              : undefined,
            adjustment: item.adjustment
              ? parseFloat(String(item.adjustment))
              : undefined,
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


      const cgstAmount = Number(invoiceResponse.cgstAmount) || 0;
      const sgstAmount = Number(invoiceResponse.sgstAmount) || 0;
      const igstAmount = Number(invoiceResponse.igstAmount) || 0;

      // Note: gstType is inferred from user selection, not from API response
      // If igstAmount > 0, it's outState, otherwise inState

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
      const endingNoteForPrint = (() => {
        const settingsEndingNote = (invoiceSettings?.invoiceEndingNote || "").trim();
        if (template !== "template4") {
          return settingsEndingNote;
        }

        const customerNoteText = (formData.customerNote || "").trim();
        if (!customerNoteText || !settingsEndingNote) {
          return settingsEndingNote;
        }

        return `${settingsEndingNote}\n${customerNoteText}`;
      })();

      const invoiceProps = {
        // Optional fields - only include if they have values
        ...(invoiceSettings?.invoicePrimaryColor && {
          primaryColor: invoiceSettings.invoicePrimaryColor,
        }),
        ...((template === "template5" || template === "template6") && {
          paperSize: "A5",
          orientation: "landscape" as const,
        }),
        ...((template !== "template5" && template !== "template6") && printSettings?.printPaperSize && {
          paperSize: printSettings.printPaperSize,
        }),
        ...((template !== "template5" && template !== "template6") && printSettings?.printOrientation && {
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
        ...(endingNoteForPrint && {
          endingNote: endingNoteForPrint,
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
        ...(printSettings?.bankDetails && {
          bankDetails: printSettings.bankDetails,
        }),
        // Company information from invoice settings - only include if show flag is true
        // Priority: invoiceSettings.saleInvoicePrintCompanyName > printSettings.printCompanyName > userProfile.store.storeName
        ...(invoiceSettings?.saleInvoiceShowCompanyName &&
          (invoiceSettings?.saleInvoicePrintCompanyName ||
            printSettings?.printCompanyName ||
            userProfile?.store?.storeName) && {
          companyName:
            invoiceSettings?.saleInvoicePrintCompanyName ||
            printSettings?.printCompanyName ||
            userProfile?.store?.storeName,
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
        invoiceNumber: createdInvoice.invoiceNumber,
        invoiceDate: createdInvoice.invoiceDate,
        customerName: createdInvoice.customerName,
        customerPhone: createdInvoice.customerPhone || formData.customerPhone,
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
          : '',
        shippingAddress: invoiceResponse.customer?.shippingAddress || invoiceResponse.customer?.address,
        shippingCity: invoiceResponse.customer?.shippingCity || invoiceResponse.customer?.city,
        shippingState: invoiceResponse.customer?.shippingState || invoiceResponse.customer?.state,
        shippingCountry: invoiceResponse.customer?.shippingCountry || invoiceResponse.customer?.country,
        shippingPinCode: invoiceResponse.customer?.shippingPinCode || invoiceResponse.customer?.pinCode,
        customerShippingAddress: (invoiceResponse.customer?.shippingAddress || invoiceResponse.customer?.address)
          ? [
            invoiceResponse.customer?.shippingAddress || invoiceResponse.customer?.address,
            invoiceResponse.customer?.shippingCity || invoiceResponse.customer?.city,
            invoiceResponse.customer?.shippingState || invoiceResponse.customer?.state,
            invoiceResponse.customer?.shippingCountry || invoiceResponse.customer?.country,
            invoiceResponse.customer?.shippingPinCode || invoiceResponse.customer?.pinCode
          ].filter(Boolean).join(', ')
          : '',
        salesmanName: formData.salesmanName || "Staff",
        items: printItems,
        // Use calculated totals from formData, not API response
        subTotal: totals.subTotal,
        adjustment: 0, // Not used in templates
        total: totalAmount,
        totalInWords: totalInWords,
        paymentMade: Number(createdInvoice.paidAmount) || 0,
        balanceDue: Number(createdInvoice.balanceAmount) || 0,
        paymentMode: paymentMethodDisplay,
        bnplTransactionId: bnplBreakdown?.bnplTransactionId,
        bnplPaymentDate: bnplBreakdown?.bnplPaymentDate,
        remarks: formData.customerNote || "NA",
        // Tax-related fields - use API values
        cgstAmount: cgstAmount,
        sgstAmount: sgstAmount,
        igstAmount: igstAmount,
        gstPercent:
          Number(invoiceResponse.gstPercent) || formData.gstPercent || 0,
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
        opticalPrescription:
          usedOpticalService && formData.opticalPrescription
            ? {
              ophthalmologist: formData.doctorsName || "",
              left: formData.opticalPrescription.left,
              right: formData.opticalPrescription.right,
            }
            : undefined,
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
        } catch (err) {
          console.error("Error fetching return data in handleSave (new sale):", err);
        }
      }

      const finalInvoiceProps = {
        ...invoiceProps,
        ...returnDataProps,
      };

      // Open print window and reload page after printing
      printSaleInvoice(template, finalInvoiceProps, () => {
        // After print dialog closes, reload the page to start fresh
        window.location.reload();
      });

      // Keep loading state until page reloads (don't set isSaving to false here)
      return;
    } catch (error) {
      console.error("Error in save and print:", error);
      setSnackbar({
        open: true,
        message: `Failed to save sale: ${error instanceof Error ? error.message : "Unknown error"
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
    console.log('[Page] handleCustomerChange called with:', {
      customerId,
      customerName,
      customerCode,
      phoneNumber
    });

    // phoneNumber parameter is available for future use
    void phoneNumber;
    setFormData((prev) => ({
      ...prev,
      customerId: customerId,
      customerCode: customerCode,
      customerName: customerName,
    }));
    setCustomerFound(true);

    console.log('[Page] FormData updated, customerFound set to true');
  };

  const handleOrderDateChange = (date: string) => {
    setFormData((prev) => ({
      ...prev,
      orderDate: date,
      purchaseDate: date,
    }));
  };

  const handleOrderTimeChange = (timeValue: string) => {
    const nextTimeIso = (() => {
      const baseDate = formData.orderDate || formData.purchaseDate || new Date().toLocaleDateString('en-CA');
      const base = new Date(`${baseDate}T00:00:00`);
      if (Number.isNaN(base.getTime())) return formData.orderTime;

      const parsedDirect = new Date(timeValue);
      if (!Number.isNaN(parsedDirect.getTime())) {
        base.setHours(parsedDirect.getHours(), parsedDirect.getMinutes(), parsedDirect.getSeconds(), 0);
        return base.toISOString();
      }

      const parts = timeValue.split(':').map((part) => Number(part));
      if (parts.length < 2 || parts.some((part) => Number.isNaN(part))) {
        return formData.orderTime;
      }

      const hours = parts[0];
      const minutes = parts[1];
      const seconds = parts[2] ?? 0;
      if (hours > 23 || minutes > 59 || seconds > 59) {
        return formData.orderTime;
      }

      base.setHours(hours, minutes, seconds, 0);
      return base.toISOString();
    })();

    setFormData((prev) => ({
      ...prev,
      orderTime: nextTimeIso,
      purchaseTime: nextTimeIso
        ? new Date(nextTimeIso).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
        : prev.purchaseTime,
    }));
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
  };

  // Show loader when configuration is loading
  const isConfigurationLoading = !isInitialized || settingsLoading || !invoiceSettings;

  if (isConfigurationLoading) {
    return (
      <DashboardLayout>
        <DashboardHeader />
        <Loader message="Loading configuration..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardHeader />

      <div className="flex flex-col pb-8">
        {/* Page Title */}
        <div className="sticky top-[80px] z-[10] bg-[#F6F7FB] -mx-4 sm:-mx-6 lg:-mx-7 px-4 sm:px-6 lg:px-[27px] pb-4 -mt-6 pt-6">
          <div className="flex flex-col">
            <div className="flex items-center justify-between mt-4">
              <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px]">
                New Sale
              </h1>
              <button
                onClick={() => router.push("/dashboard/sale/invoice")}
                className="hidden lg:inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                aria-label="Go back to sale invoices"
              >
                <ArrowLeft size={18} />
                Go back
              </button>
            </div>
          </div>
        </div>

        {/* Main Container - Header fields in one white card */}
        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px] mt-6">
          <div className="flex flex-col gap-6">
            {/* Header Section with Type, Date, Time, Purchase Date, Vendor Details, Sales Person & Reference */}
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
              reference={reference}
              onReferenceChange={(value) => {
                setReference(value);
                setFormData((prev) => ({ ...prev, reference: value }));
              }}
              orderDate={formData.orderDate}
              orderTime={formData.orderTime}
              onOrderDateChange={handleOrderDateChange}
              onOrderTimeChange={handleOrderTimeChange}
              liveTimeUntilEdited={true}
              invoiceSettings={invoiceSettings}
              accounts={accounts}
              selectedAccountId={selectedAccountCode}
              onAccountSelect={handleAccountSelect}
            />
            <BillTypePicker
              customerId={formData.customerName ? formData.customerId : ""}
              value={formData}
              onChange={(patch) => setFormData((prev) => ({ ...prev, ...patch }))}
            />
          </div>
        </div>

        {/* Table Section with Action Buttons */}
        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px] mt-6">
          <div className="flex flex-col gap-6">
            {/* Purchase Items Table */}
            <SaleItemsTable
              items={formData.items}
              onItemsChange={(updatedItems) =>
                setFormData({ ...formData, items: updatedItems })
              }
              onItemChange={handleItemChange}
              isTaxInclusive={formData.isTaxInclusive}
              saleType={saleType}
            />

            {/* Action Buttons (Upload & Print) - currently unused */}
            <ActionButtons />

            {showOpticalPrescription && (
              <OpticalPrescription
                value={ensureOpticalPrescription(formData)}
                doctorsName={formData.doctorsName}
                onDoctorsNameChange={handleDoctorsNameChange}
                onChange={handleOpticalPrescriptionChange}
              />
            )}
          </div>
        </div>

        {/* Bottom Section - Payment Details, Summary & Footer */}
        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px] mt-6">
          <div className="flex flex-col gap-[78px]">
            <div className="flex flex-col gap-10 xl:flex-row xl:justify-between">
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
                  onAddService={() => setIsServiceModalOpen(true)}
                  accounts={accounts}
                  depositAccountCode={depositAccountCode}
                  onDepositAccountSelect={handleDepositAccountSelect}
                />
                <VehiclePicker
                  value={formData.vehicleNumber || ""}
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
                  returnBillAmount={returnBillAmount}
                  returnRef={returnRef}
                  invoiceSettings={invoiceSettings}
                />
              </div>
            </div>

            {/* Footer Actions */}
            <FooterActions
              onCancel={handleCancel}
              onSaveDraft={() => handleSave({ isdraft: true })}
              onSaveAndPrint={() => handleSave({ isdraft: false })}
              isLoading={isSaving}
            />
          </div>
        </div>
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
          className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg text-white transition-opacity duration-300 z-50 ${snackbar.type === "success" ? "bg-green-600" : "bg-red-600"
            }`}
          role="status"
        >
          {snackbar.message}
        </div>
      )}

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 flex items-center justify-center z-[9999]" data-dialog="confirm">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl border-2 border-[#4F46E5]">
            <h3 className="text-xl font-bold text-[#0F172A] mb-4">Unsaved Changes</h3>
            <p className="text-[#64748B] mb-6">
              You have unsaved changes. All the unsaved changes will be lost. Do you want to continue?
            </p>
            <div className="flex gap-4 justify-end">
              <button
                type="button"
                onClick={handleCancelNavigation}
                className="px-6 py-2 rounded-lg bg-[rgba(217,217,217,0.3)] text-[#1E293B] font-medium hover:bg-[rgba(217,217,217,0.5)] transition-colors"
              >
                No
              </button>
              <button
                type="button"
                onClick={handleConfirmNavigation}
                className="px-6 py-2 rounded-lg bg-[#4F46E5] text-white font-medium hover:bg-[#4338CA] transition-colors"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
