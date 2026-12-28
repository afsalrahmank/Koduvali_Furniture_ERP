'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ArrowLeft } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import DashboardHeader from '../../components/DashboardHeader';
import {
  PurchaseHeader,
  ActionButtons,
  PurchaseItemsTable,
  PurchaseSummary,
  PaymentDetails,
  FooterActions,
} from './components';
import BarcodePrintPreview from './components/BarcodePrintPreview';
import { PurchaseFormData, PaymentBreakdown, PurchaseItem, PurchaseType } from './types/purchaseTypes';
import { calculateTotals, calculateItemPRateWithBillAdjustments, recalculateItem, calculateAdjustedItemValues, calculateItemPRate } from './utils/calculations';
import { createProduct } from './services/createProductApi';
import { createPurchaseInvoice, PurchaseInvoiceItem, CreatePurchaseInvoiceResponse } from './services/purchaseInvoiceApi';
import { getPurchaseSettings, PurchaseSettingsResponse } from '../../settings/purchase-options/services/purchaseSettingsApi';
import { printSaleInvoice } from '../../sale/new/utils/printInvoice';
import { useAuthContext } from '@/context/AuthContext';
import { useSettingsContext } from '../../settings/context/SettingsContext';
import { authenticatedFetch } from '@/lib/auth';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';
const getApiUrl = (path: string) => `${API_BASE_URL}/${path.replace(/^\/+/, '')}`;

export default function NewPurchasePage() {
  const { paymentMethodSettings, printSettings, invoiceSettings } = useSettingsContext();
  const router = useRouter();
  const { isInitialized } = useAuthContext();
  const [settings, setSettings] = useState<PurchaseSettingsResponse | null>(null);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [purchaseType, setPurchaseType] = useState('GENERAL');
  const [gstType, setGstType] = useState<'inState' | 'outState'>('inState');
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<(() => void) | null>(null);
  const [currentDate, setCurrentDate] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; type: 'success' | 'error' }>({
    open: false,
    message: '',
    type: 'success',
  });

  // Accounts for the Accounts dropdown (fetched on page load)
  const [accounts, setAccounts] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [selectedAccountCode, setSelectedAccountCode] = useState('');
  const [depositAccountCode, setDepositAccountCode] = useState('');

  const [formData, setFormData] = useState<PurchaseFormData>({
    vendorId: '',
    vendorCode: '',
    vendorName: '',
    vendorContact: '',
    reference: '',
    orderDate: '',
    orderTime: '',
    purchaseDate: '',
    purchaseTime: '',
    salesmanId: '',
    salesmanCode: '',
    salesmanName: '',
    types: ['general'],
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
    paymentMethods: [],
    paymentBreakdown: [],
    isFullyPaid: false,
    paidAmount: 0,
    vendorNote: '',
    items: [],
    storeId: '',
    createdBy: '',
  });

  const [returnRef, setReturnRef] = useState('');
  const [showBarcodePrintPreview, setShowBarcodePrintPreview] = useState(false);

  // Memoize all callbacks to prevent infinite loops
  const handlePaymentBreakdownChange = useCallback((breakdown: PaymentBreakdown[]) => {
    setFormData(prev => ({ ...prev, paymentBreakdown: breakdown }));
  }, []);

  const handlePaymentMethodsChange = useCallback((methods: PurchaseFormData['paymentMethods']) => {
    setFormData(prev => ({ ...prev, paymentMethods: methods }));
  }, []);

  const handleFullyPaidChange = useCallback((value: boolean) => {
    setFormData(prev => ({ ...prev, isFullyPaid: value }));
  }, []);

  const handlePaidAmountChange = useCallback((value: number) => {
    setFormData(prev => ({ ...prev, paidAmount: value }));
  }, []);

  const handleVendorNoteChange = useCallback((note: string) => {
    setFormData(prev => ({ ...prev, vendorNote: note }));
  }, []);

  const handleTypeChange = useCallback((type: string) => {
    setPurchaseType(type);
    // Update formData.types to match the selected type
    // Convert "TYPE 1" -> "type1", "GENERAL" -> "general", etc.
    const normalizedType = type.toLowerCase().replace(/\s+/g, '') as PurchaseType;
    setFormData(prev => ({ ...prev, types: [normalizedType] }));
  }, []);

  const handlePurchaseDateChange = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, purchaseDate: value }));
  }, []);

  const handlePurchaseTimeChange = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, purchaseTime: value }));
  }, []);

  const handleVendorChange = useCallback((vendorId: string, vendorName: string, vendorCode: string, vendorContact?: string) => {
    setFormData(prev => ({
      ...prev,
      vendorId,
      vendorName,
      vendorCode,
      vendorContact: vendorContact || '',
    }));
  }, []);

  const handleSalesPersonChange = useCallback((salesmanId: string, salesmanCode: string, salesmanName: string) => {
    setFormData(prev => ({
      ...prev,
      salesmanId,
      salesmanCode,
      salesmanName,
    }));
  }, []);

  const handleItemsChange = useCallback((items: PurchaseItem[]) => {
    // When items are updated, remove pRate from the update since it's computed
    // This ensures we only store the base item data in formData
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const itemsWithoutPRate = items.map(({ pRate, ...item }) => item);
    setFormData(prev => ({ ...prev, items: itemsWithoutPRate }));
  }, []);

  // Compute items with P.Rates as derived state using useMemo
  // P.Rate reflects the final per-unit rate including proportional bill-level adjustments
  // This avoids the infinite loop issue by computing pRates instead of storing them in state
  const itemsWithPRates = useMemo(() => {
    return formData.items.map(item => ({
      ...item,
      pRate: calculateItemPRateWithBillAdjustments(
        item,
        formData.items,
        formData.beforeTaxDiscount1Amount,
        formData.beforeTaxDiscount2Amount,
        formData.beforeTaxAdjustment,
        formData.beforeTaxAddition,
        formData.gstPercent,
        formData.afterTaxDiscount1Amount,
        formData.afterTaxDiscount2Amount,
        formData.afterTaxAdjustment,
        formData.afterTaxAddition,
        formData.freightAmount,
        formData.isTaxInclusive
      ),
      taxAmount: calculateAdjustedItemValues(
        item,
        formData.items.reduce((sum, i) => sum + (calculateItemPRate(i) * (i.quantity || 0)), 0),
        formData.beforeTaxDiscount1Amount,
        formData.beforeTaxDiscount2Amount,
        formData.beforeTaxAdjustment,
        formData.beforeTaxAddition,
        formData.isTaxInclusive
      ).adjustedTax,
    }));
  }, [
    formData.items,
    formData.beforeTaxDiscount1Amount,
    formData.beforeTaxDiscount2Amount,
    formData.beforeTaxAdjustment,
    formData.beforeTaxAddition,
    formData.gstPercent,
    formData.afterTaxDiscount1Amount,
    formData.afterTaxDiscount2Amount,
    formData.afterTaxAdjustment,
    formData.afterTaxAddition,
    formData.freightAmount,
    formData.isTaxInclusive,
  ]);

  // Calculate totals using the calculations utility (memoized for performance)
  const totals = useMemo(() => calculateTotals(
    formData.items,
    formData.isTaxInclusive,
    formData.beforeTaxDiscount1Amount,
    formData.beforeTaxDiscount2Amount,
    formData.beforeTaxAdjustment,
    formData.beforeTaxAddition,
    formData.gstPercent,
    formData.afterTaxDiscount1Amount,
    formData.afterTaxDiscount2Amount,
    formData.afterTaxAdjustment,
    formData.afterTaxAddition,
    formData.freightAmount
  ), [
    formData.items,
    formData.isTaxInclusive,
    formData.beforeTaxDiscount1Amount,
    formData.beforeTaxDiscount2Amount,
    formData.beforeTaxAdjustment,
    formData.beforeTaxAddition,
    formData.gstPercent,
    formData.afterTaxDiscount1Amount,
    formData.afterTaxDiscount2Amount,
    formData.afterTaxAdjustment,
    formData.afterTaxAddition,
    formData.freightAmount,
  ]);

  // Recalculate all items when tax inclusive changes
  const prevTaxInclusiveRef = useRef(formData.isTaxInclusive);
  useEffect(() => {
    // Only recalculate if tax inclusive actually changed
    if (prevTaxInclusiveRef.current !== formData.isTaxInclusive) {
      prevTaxInclusiveRef.current = formData.isTaxInclusive;
      setFormData(prev => ({
        ...prev,
        items: prev.items.map(item => recalculateItem(item, formData.isTaxInclusive))
      }));
    }
  }, [formData.isTaxInclusive]);

  // Sync paidAmount when isFullyPaid is active and total bill changes
  useEffect(() => {
    if (formData.isFullyPaid) {
      const currentTotal = totals.totalBillAmount;
      if (Math.abs(formData.paidAmount - currentTotal) > 0.01) {
        setFormData(prev => ({ ...prev, paidAmount: currentTotal }));
      }
    }
  }, [formData.isFullyPaid, totals.totalBillAmount, formData.paidAmount]);

  // Initialize date/time on client only to avoid hydration mismatch
  useEffect(() => {
    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    const formattedTime = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });

    setCurrentDate(formattedDate);
    setCurrentTime(formattedTime);

    setFormData((prev) => ({
      ...prev,
      orderDate: now.toLocaleDateString('en-CA'),
      orderTime: now.toISOString(),
      purchaseDate: now.toLocaleDateString('en-CA'),
      purchaseTime: formattedTime,
    }));
  }, []);

  // Fetch purchase settings on mount
  useEffect(() => {
    if (!isInitialized) return;

    const fetchSettings = async () => {
      setIsLoadingSettings(true);
      try {
        const response = await getPurchaseSettings();
        setSettings(response);

        const settingsData = (response.data || response) as Record<string, unknown>;
        const isTaxInclusive = Boolean(settingsData.purchaseInvoiceTaxInclusive);
        const rawGst = settingsData.purchaseInvoiceGstPercent;
        const gstPercent = typeof rawGst === 'number' ? rawGst : parseFloat(String(rawGst || 0)) || 0;
        const rawEst = settingsData.purchaseInvoiceEstimatePercent;
        const estimatePercent = typeof rawEst === 'number' ? rawEst : parseFloat(String(rawEst || 0)) || 0;

        // Set initial form values from settings
        setFormData(prev => ({
          ...prev,
          isTaxInclusive,
          gstPercent,
          estimatePercent,
        }));

        // Map GST type (backend: 'state' | 'central', frontend: 'inState' | 'outState')
        setGstType(settingsData.purchaseInvoiceGstType === 'central' ? 'outState' : 'inState');
      } catch (error) {
        console.error('Failed to load purchase settings:', error);
        // Continue with default values
      } finally {
        setIsLoadingSettings(false);
      }
    };

    fetchSettings();
  }, [isInitialized]);

  // Fetch accounts list + account-mapping on page load (wait for auth to be ready)
  useEffect(() => {
    if (!isInitialized) return;
    const fetchAccountsAndMapping = async () => {
      try {
        // Fetch accounts list
        const accountsRes = await authenticatedFetch(
          getApiUrl('accounting/accounts'),
          { method: 'GET', headers: { accept: 'application/json' } }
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
          console.error('Failed to fetch accounts:', accountsRes.status);
        }
      } catch (err) {
        console.error('Error fetching accounts:', err);
      }

      try {
        // Fetch account-mapping to pre-select dropdowns
        const mappingRes = await authenticatedFetch(
          getApiUrl('accounting/account-mapping'),
          { method: 'GET', headers: { accept: 'application/json' } }
        );
        if (mappingRes.ok) {
          const mapping = await mappingRes.json();
          if (mapping.accountsPayable) {
            setSelectedAccountCode(mapping.accountsPayable);
          }
          if (mapping.cogsAccount) {
            setDepositAccountCode(mapping.cogsAccount);
          }
        } else {
          console.error('Failed to fetch account-mapping:', mappingRes.status);
        }
      } catch (err) {
        console.error('Error fetching account-mapping:', err);
      }
    };
    fetchAccountsAndMapping();
  }, [isInitialized]);

  // Handler: Accounts dropdown (accountsPayable)
  const handleAccountSelect = async (accountCode: string) => {
    setSelectedAccountCode(accountCode);
    try {
      const response = await authenticatedFetch(
        getApiUrl('accounting/account-mapping'),
        {
          method: 'PUT',
          headers: { accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ accountsPayable: accountCode }),
        }
      );
      if (!response.ok) {
        console.error('Failed to update account mapping (accountsPayable):', response.status);
      }
    } catch (err) {
      console.error('Error updating account mapping (accountsPayable):', err);
    }
  };

  // Handler: Deposit to dropdown (cogsAccount)
  const handleDepositAccountSelect = async (accountCode: string) => {
    setDepositAccountCode(accountCode);
    try {
      const response = await authenticatedFetch(
        getApiUrl('accounting/account-mapping'),
        {
          method: 'PUT',
          headers: { accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ cogsAccount: accountCode }),
        }
      );
      if (!response.ok) {
        console.error('Failed to update account mapping (cogsAccount):', response.status);
      }
    } catch (err) {
      console.error('Error updating account mapping (cogsAccount):', err);
    }
  };

  // Track unsaved changes - detect any deviation from initial state
  useEffect(() => {
    const hasItems = formData.items.some(item =>
      item.itemName?.trim() ||
      item.productId?.trim() ||
      item.productCode?.trim() ||
      item.barcode?.trim() ||
      (item.quantity || 0) > 0 ||
      (item.rate || 0) > 0 ||
      (item.mrp || 0) > 0
    );

    const hasVendor = Boolean(formData.vendorId || formData.vendorName || formData.vendorCode);
    const hasReference = Boolean(formData.reference?.trim());
    const hasNote = Boolean(formData.vendorNote?.trim());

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
    const hasTaxInclusive = formData.isTaxInclusive === true; // Only true if explicitly set to true
    const hasPayment = formData.paymentBreakdown.length > 0 || formData.paidAmount > 0;

    const hasAnyChanges = hasItems || hasVendor || hasReference || hasNote ||
      hasDiscounts || hasAdjustments || hasGst || hasTaxInclusive || hasPayment;

    setHasUnsavedChanges(hasAnyChanges);
  }, [formData]);

  // Prevent browser navigation with unsaved changes (reload, close tab, etc.)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges && !isSaving) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return 'You have unsaved changes. Are you sure you want to leave?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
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
      if (target.closest('button')) {
        return;
      }

      // Only check for anchor tags (<a>) that will actually navigate
      const link = target.closest('a');

      if (link) {
        const href = link.getAttribute('href');

        // Skip if it's our own dialog buttons
        if (target.closest('[data-dialog="confirm"]')) {
          return;
        }

        // Only intercept if there's a real href that will change the URL
        const willNavigate = href && href !== '#' && !href.startsWith('javascript:');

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
        window.history.pushState(null, '', window.location.href);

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
    window.history.pushState(null, '', window.location.href);

    document.addEventListener('click', handleClick, true);
    window.addEventListener('popstate', handlePopState);

    return () => {
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [hasUnsavedChanges, isSaving]);

  // Auto-hide snackbar after a short delay
  useEffect(() => {
    if (!snackbar.open) return;
    const timer = setTimeout(() => setSnackbar(prev => ({ ...prev, open: false })), 3000);
    return () => clearTimeout(timer);
  }, [snackbar.open]);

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

  const submitPurchase = async (saveAsDraftFlag: boolean): Promise<CreatePurchaseInvoiceResponse | null> => {
    if (isSaving) return null; // Prevent duplicate submissions

    // Helper to safely convert values to numbers
    const toNumber = (value: string | number | null | undefined): number => {
      if (value === null || value === undefined || value === '') return 0;
      const num = Number(value);
      return isNaN(num) ? 0 : num;
    };

    const isItemFilled = (item: PurchaseFormData['items'][number]) => {
      const hasText = item.itemName?.trim() || item.productCode?.trim() || item.productId?.trim() || item.barcode?.trim();
      const hasNumbers = (item.quantity || 0) > 0 || (item.rate || 0) > 0 || (item.purchaseCost || 0) > 0;
      return Boolean(hasText || hasNumbers);
    };

    // Keep UI with empty row but ignore blank rows during submission
    // Use itemsWithPRates to ensure pRate is included
    const activeItems = itemsWithPRates.filter(isItemFilled);

    try {
      setIsSaving(true);
      // Validate required fields
      if (!formData.vendorId) {
        setSnackbar({ open: true, message: 'Please select a vendor', type: 'error' });
        setIsSaving(false);
        return null;
      }

      if (activeItems.length === 0) {
        setSnackbar({ open: true, message: 'Please add at least one item', type: 'error' });
        setIsSaving(false);
        return null;
      }

      // Find all items marked as new products
      const newItems = activeItems.filter(item => item.isNewProduct);

      let workingItems = [...activeItems];

      // Create all new products first
      if (newItems.length > 0) {
        const productCreationPromises = newItems.map(async (item) => {
          try {
            // Ensure salePrice is at least equal to purchasePrice
            const salePriceForApi = Math.max(item.salePrice, item.purchaseCost);

            const productData = {
              productCode: item.productCode || item.productId, // Use provided code or TEMP ID
              itemName: item.itemName,
              mrp: (item.mrp === 0) ? null : item.mrp,
              salePrice: salePriceForApi, // Use the corrected sale price
              purchasePrice: item.purchaseCost, // Use purchaseCost as purchasePrice
              status: 'active',
              isService: false,
              isTaxable: true,
              isReturnable: true,
              isExchangeable: true,
              qty: item.quantity,
              minQty: item.minQuantity || 0,
              supplierId: formData.vendorId,
            };

            console.log('Creating product:', productData);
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

        // Update items with new product IDs and remove isNewProduct flag
        // Note: workingItems already uses itemsWithPRates, so we update that
        const updatedItems = workingItems.map(item => {
          const createdProduct = createdProducts.find(p => p.tempId === item.productId);
          if (createdProduct) {
            return {
              ...item,
              productId: createdProduct.newProductId,
              productCode: createdProduct.newProductData.productCode || item.productCode,
              barcode: createdProduct.newProductData.barcode || item.barcode,
              isNewProduct: false, // Clear the flag after creation
            };
          }
          return item;
        });

        workingItems = updatedItems.filter(isItemFilled);

        // Persist updates back to form state while keeping any UI-only empty rows intact
        // Remove pRate when storing since it's computed
        setFormData(prev => ({
          ...prev,
          items: prev.items.map(item => {
            const createdProduct = createdProducts.find(p => p.tempId === item.productId);
            if (createdProduct) {
              return {
                ...item,
                productId: createdProduct.newProductId,
                productCode: createdProduct.newProductData.productCode || item.productCode,
                barcode: createdProduct.newProductData.barcode || item.barcode,
                isNewProduct: false,
              };
            }
            return item;
          }),
        }));
      }

      // Convert payment methods to lowercase for API
      const paymentBreakdown = formData.paymentBreakdown.map(pb => ({
        ...pb,
        method: pb.method.toLowerCase(),
      }));

      // Always use current date for invoiceDate (separate from selected purchaseDate)
      const todayIsoDate = new Date().toLocaleDateString('en-CA');

      const invoiceData = {
        returnNumber: returnRef || undefined,
        types: formData.types,
        vendorId: formData.vendorId,
        vendorCode: formData.vendorCode,
        reference: formData.reference || undefined,
        invoiceDate: todayIsoDate,
        purchaseDate: formData.purchaseDate,
        salesmanId: formData.salesmanId || undefined,
        salesmanCode: formData.salesmanCode || undefined,
        salesmanName: formData.salesmanName || undefined,
        isTaxInclusive: formData.isTaxInclusive,
        showBeforeTax: formData.showBeforeTax,
        showAfterTax: formData.showAfterTax,
        beforeTaxDiscount1Percent: toNumber(formData.beforeTaxDiscount1Percent),
        beforeTaxDiscount1Amount: toNumber(formData.beforeTaxDiscount1Amount),
        beforeTaxDiscount2Percent: toNumber(formData.beforeTaxDiscount2Percent),
        beforeTaxDiscount2Amount: toNumber(formData.beforeTaxDiscount2Amount),
        beforeTaxAdjustment: toNumber(formData.beforeTaxAdjustment),
        beforeTaxAddition: toNumber(formData.beforeTaxAddition),
        gstPercent: toNumber(formData.gstPercent), // Send 0 if not selected
        estimatePercent: toNumber(formData.estimatePercent),
        afterTaxDiscount1Percent: toNumber(formData.afterTaxDiscount1Percent),
        afterTaxDiscount1Amount: toNumber(formData.afterTaxDiscount1Amount),
        afterTaxDiscount2Percent: toNumber(formData.afterTaxDiscount2Percent),
        afterTaxDiscount2Amount: toNumber(formData.afterTaxDiscount2Amount),
        afterTaxAdjustment: toNumber(formData.afterTaxAdjustment),
        afterTaxAddition: toNumber(formData.afterTaxAddition),
        freightAmount: toNumber(formData.freightAmount),
        paymentMethods: formData.paymentMethods,
        paymentBreakdown: paymentBreakdown,
        isFullyPaid: formData.isFullyPaid,
        paidAmount: toNumber(formData.paidAmount),
        purchaseNote: formData.vendorNote,
        saveAsDraft: saveAsDraftFlag,
        items: workingItems.map(item => {
          const itemData: PurchaseInvoiceItem = {
            productId: item.productId,
            itemName: item.itemName,
            barcode: item.barcode,
            hsnCode: item.hsnCode,
            unit: item.unit,
            quantity: toNumber(item.quantity),
            freeQuantity: toNumber(item.freeQuantity),
            minQty: toNumber(item.minQuantity),
            rate: toNumber(item.rate),
            purchaseRate: toNumber(item.pRate),
            discountAmount: toNumber(item.discountAmount),
            discountPercent: toNumber(item.discountPercent),
            adjustment: toNumber(item.adjustment),
            taxPercent: toNumber(item.taxPercent), // Ensure 0 if no tax selected
            estimatePercent: toNumber(item.estimatePercent),
            purchaseCost: toNumber(item.purchaseCost),
            billedCost: toNumber(item.billedCost),
            mrp: toNumber(item.mrp),
            salePrice: toNumber(item.salePrice),
            batch: item.batch,
            category: item.category,
            sequenceNumber: item.sequenceNumber || 0,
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

      console.log(`Creating purchase invoice (draft=${saveAsDraftFlag}):`, invoiceData);
      const createdInvoice = await createPurchaseInvoice(invoiceData);

      console.log('Purchase invoice created successfully:', createdInvoice);
      setHasUnsavedChanges(false); // Clear unsaved changes flag
      const successMsg = saveAsDraftFlag
        ? `Purchase draft ${createdInvoice.invoiceNumber} saved successfully`
        : `Purchase invoice ${createdInvoice.invoiceNumber} created successfully`;
      setSnackbar({ open: true, message: successMsg, type: 'success' });

      if (saveAsDraftFlag) {
        // Redirect drafts to the Purchase Invoices list after saving
        router.push('/dashboard/purchase/invoice');
        return createdInvoice;
      }
      return createdInvoice;
    } catch (error) {
      console.error('Error in save and print:', error);
      setSnackbar({ open: true, message: `Failed to save purchase: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error' });
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    const result = await submitPurchase(true);
    return !!result;
  };

  const handleSaveAndPrint = async () => {
    const createdInvoice = await submitPurchase(false);
    if (createdInvoice) {
      // Small delay to ensure state updates and render cycles complete
      setTimeout(() => {
        // Helper function to convert base64 logo to data URL if needed
        const getLogoDataUrl = (logoBase64?: string | null): string => {
          if (!logoBase64) return '';
          if (logoBase64.startsWith('data:')) return logoBase64;
          return `data:image/png;base64,${logoBase64}`;
        };

        // Build invoice props for Template4
        const invoiceProps = {
          // Company info from settings
          companyName: invoiceSettings?.saleInvoicePrintCompanyName || printSettings?.printCompanyName || '',
          companyAddress: invoiceSettings?.saleInvoicePrintCompanyAddress || printSettings?.printCompanyAddress || '',
          companyGstin: invoiceSettings?.saleInvoicePrintCompanyGstNumber || printSettings?.printCompanyGstNumber || '',
          companyLogo: getLogoDataUrl(invoiceSettings?.saleInvoicePrintCompanyLogo || printSettings?.printCompanyLogo),
          companyPhone: invoiceSettings?.saleInvoicePrintCompanyPhone || printSettings?.printCompanyPhone || '',

          // Invoice details
          documentTitle: 'PURCHASE INVOICE',
          invoiceNumber: createdInvoice.invoiceNumber || '',
          invoiceDate: formData.purchaseDate,

          // Vendor as customer (Template4 uses customer fields)
          customerName: formData.vendorName,
          customerPhone: formData.vendorContact,
          salesmanName: formData.salesmanName,

          // Items
          items: itemsWithPRates.filter(item => item.itemName?.trim()).map(item => ({
            itemName: item.itemName || '',
            quantity: Number(item.quantity) || 0,
            rate: Number(item.rate) || 0,
            amount: Number(item.purchaseCost) * Number(item.quantity) || 0,
            hsnCode: item.hsnCode || '',
            unit: item.unit || 'Pcs.',
            mrp: Number(item.mrp) || 0,
            sRate: Number(item.pRate) || Number(item.rate) || 0,
            discountPct: Number(item.discountPercent) || 0,
            discountAmount: Number(item.discountAmount) || 0,
            taxPercent: Number(item.taxPercent) || 0,
          })),

          // Totals
          subTotal: totals.subTotal,
          total: totals.totalBillAmount,
          cgstAmount: gstType === 'inState' ? totals.gstAmount / 2 : 0,
          sgstAmount: gstType === 'inState' ? totals.gstAmount / 2 : 0,
          igstAmount: gstType === 'outState' ? totals.gstAmount : 0,
          gstPercent: formData.gstPercent,
          gstType: gstType,
          isTaxInclusive: formData.isTaxInclusive,

          // Discounts and adjustments
          beforeTaxDiscount1: formData.beforeTaxDiscount1Amount,
          beforeTaxDiscount2: formData.beforeTaxDiscount2Amount,
          beforeTaxAdjustment: formData.beforeTaxAdjustment,
          beforeTaxAddition: formData.beforeTaxAddition,
          afterTaxDiscount1: formData.afterTaxDiscount1Amount,
          afterTaxDiscount2: formData.afterTaxDiscount2Amount,
          afterTaxAdjustment: formData.afterTaxAdjustment,
          afterTaxAddition: formData.afterTaxAddition,
          freightAmount: formData.freightAmount,

          // Print settings
          paperSize: printSettings?.printPaperSize || 'A4',
          orientation: printSettings?.printOrientation || 'portrait',
          invoiceTextSize: printSettings?.printInvoiceTextSize || 'medium',
          companyNameTextSize: printSettings?.printCompanyNameTextSize || 'medium',

          // Visible columns (show all relevant columns for purchase)
          visibleColumns: ['itemName', 'hsn', 'qty', 'rate', 'sRate', 'discountAmount', 'taxPct', 'totalAmount'],

          remarks: formData.vendorNote,
          paymentMode: formData.paymentMethods.join(', '),
        };

        printSaleInvoice('template4', invoiceProps, () => {
          // Reload page after print dialog closes
          window.location.reload();
        });
      }, 500);
    }
    return Boolean(createdInvoice);
  };


  return (
    <DashboardLayout>
      {isLoadingSettings && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/50 backdrop-blur-sm">
          <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5]" />
        </div>
      )}
      <DashboardHeader />

      <div className={`flex flex-col gap-6 pb-8 ${isLoadingSettings ? 'opacity-50 pointer-events-none' : ''}`}>
        {/* Page Title */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between mt-4">
            <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px]">
              New Purchase
            </h1>
            <button
              onClick={() => router.push("/dashboard/purchase/invoice")}
              className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
              aria-label="Go back to purchase invoices"
            >
              <ArrowLeft size={18} />
              Go back
            </button>
          </div>
        </div>

        {/* Main Container - Header fields in one white card */}
        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
          <div className="flex flex-col gap-6">
            {/* Header Section with Type, Date, Time, Purchase Date, Vendor Details, Sales Person & Reference */}
            <PurchaseHeader
              type={purchaseType}
              date={currentDate}
              time={currentTime}
              purchaseDate={formData.purchaseDate}
              purchaseTime={formData.purchaseTime}
              onTypeChange={handleTypeChange}
              onPurchaseDateChange={handlePurchaseDateChange}
              onPurchaseTimeChange={handlePurchaseTimeChange}
              vendorId={formData.vendorCode}
              vendorName={formData.vendorName}
              onVendorChange={handleVendorChange}
              salesmanId={formData.salesmanId}
              salesmanCode={formData.salesmanCode}
              salesmanName={formData.salesmanName}
              onSalesPersonChange={handleSalesPersonChange}
              reference={formData.reference}
              onReferenceChange={(value) =>
                setFormData((prev) => ({ ...prev, reference: value }))
              }
              settings={settings}
              accounts={accounts}
              selectedAccountId={selectedAccountCode}
              onAccountSelect={handleAccountSelect}
            />
          </div>
        </div>

        {/* Table Section with Action Buttons */}
        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
          <div className="flex flex-col gap-6">
            {/* Purchase Items Table */}
            <PurchaseItemsTable
              items={itemsWithPRates}
              onItemsChange={handleItemsChange}
              isTaxInclusive={formData.isTaxInclusive}
              purchaseType={purchaseType}
              vendorId={formData.vendorId}
              columnVisibility={settings?.purchaseInvoiceItemColumnVisibility?.columnVisibility || undefined}
              settings={settings}
            />

            {/* Action Buttons (Upload & Print) - positioned after table */}
            <ActionButtons onPrintAllBarcode={() => setShowBarcodePrintPreview(true)} />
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
                  vendorNote={formData.vendorNote}
                  onVendorNoteChange={handleVendorNoteChange}
                  paidAmount={formData.paidAmount}
                  onPaidAmountChange={handlePaidAmountChange}
                  totalBillAmount={totals.totalBillAmount}
                  paymentBreakdown={formData.paymentBreakdown}
                  onPaymentBreakdownChange={handlePaymentBreakdownChange}
                  paymentMethodSettings={paymentMethodSettings}
                  accounts={accounts}
                  depositAccountCode={depositAccountCode}
                  onDepositAccountSelect={handleDepositAccountSelect}
                />
              </div>

              {/* Right Side - Purchase Summary */}
              <div className="w-[483px]">
                <PurchaseSummary
                  isTaxInclusive={formData.isTaxInclusive}
                  onTaxInclusiveChange={(value) =>
                    setFormData({ ...formData, isTaxInclusive: value })
                  }
                  beforeTaxDiscount1Percent={formData.beforeTaxDiscount1Percent}
                  beforeTaxDiscount1Amount={formData.beforeTaxDiscount1Amount}
                  onBeforeTaxDiscount1Change={(percent, amount) =>
                    setFormData({ ...formData, beforeTaxDiscount1Percent: percent, beforeTaxDiscount1Amount: amount })
                  }
                  beforeTaxDiscount2Percent={formData.beforeTaxDiscount2Percent}
                  beforeTaxDiscount2Amount={formData.beforeTaxDiscount2Amount}
                  onBeforeTaxDiscount2Change={(percent, amount) =>
                    setFormData({ ...formData, beforeTaxDiscount2Percent: percent, beforeTaxDiscount2Amount: amount })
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
                    setFormData({ ...formData, afterTaxDiscount1Percent: percent, afterTaxDiscount1Amount: amount })
                  }
                  afterTaxDiscount2Percent={formData.afterTaxDiscount2Percent}
                  afterTaxDiscount2Amount={formData.afterTaxDiscount2Amount}
                  onAfterTaxDiscount2Change={(percent, amount) =>
                    setFormData({ ...formData, afterTaxDiscount2Percent: percent, afterTaxDiscount2Amount: amount })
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
                  totalBaseAmount={totals.totalBaseAmount}
                  beforeTaxTotal={totals.beforeTaxTotal}
                  totalBillAmount={totals.totalBillAmount}
                  settings={settings}
                />
              </div>
            </div>

            {/* Footer Actions */}
            <FooterActions
              onCancel={handleCancel}
              onSaveDraft={handleSaveDraft}
              onSaveAndPrint={handleSaveAndPrint}
              isSaving={isSaving}
            />
          </div>
        </div>
      </div>

      {/* Snackbar */}
      {snackbar.open && (
        <div
          className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg text-white transition-opacity duration-300 z-50 ${snackbar.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}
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

      {/* Barcode Print Preview Modal */}
      {showBarcodePrintPreview && (
        <BarcodePrintPreview
          items={itemsWithPRates}
          onClose={() => setShowBarcodePrintPreview(false)}
        />
      )}
    </DashboardLayout>
  );
}
