'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import {
  PurchaseHeader,
  ActionButtons,
  PurchaseItemsTable,
  PurchaseSummary,
  PaymentDetails,
  FooterActions,
} from '../../new/components';
import BarcodePrintPreview from '../../new/components/BarcodePrintPreview';
import { PurchaseFormData, PurchaseItem } from '../../new/types/purchaseTypes';
import { calculateTotals, calculateItemPRateWithBillAdjustments, recalculateItem, calculateAdjustedItemValues, calculateItemPRate } from '../../new/utils/calculations';
import { fetchPurchaseInvoiceById, updatePurchaseInvoice } from '../services/purchaseInvoiceApi';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useAuthContext } from '@/context/AuthContext';
import { useSettingsContext } from '@/app/dashboard/settings/context/SettingsContext';
import { getPurchaseSettings, PurchaseInvoiceSettingsRequest, PurchaseInvoiceSettingsApiResponse, mapApiToUi } from '@/app/dashboard/settings/purchase-options/services/purchaseSettingsApi';

export default function PurchaseInvoiceDetailPage() {
  const { isInitialized } = useAuthContext();
  const { paymentMethodSettings } = useSettingsContext();
  const params = useParams();
  const router = useRouter();
  const invoiceId = params?.id as string;
  const prevTaxInclusiveRef = useRef<boolean>(false);

  const [purchaseType, setPurchaseType] = useState('GENERAL');
  const [gstType, setGstType] = useState<'inState' | 'outState'>('inState');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [returnRef, setReturnRef] = useState('');
  const [showBarcodePrintPreview, setShowBarcodePrintPreview] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; type: 'success' | 'error' }>({
    open: false,
    message: '',
    type: 'success',
  });
  const [settings, setSettings] = useState<PurchaseInvoiceSettingsRequest | null>(null);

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

  const buildEmptyItem = useCallback(
    (sequenceNumber: number): PurchaseItem => ({
      productId: '',
      productCode: '',
      itemName: '',
      barcode: '',
      hsnCode: '',
      unit: 'NOS',
      quantity: 0,
      freeQuantity: 0,
      minQuantity: 0,
      rate: 0,
      pRate: 0,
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
      pRateProfit: 0,
      profitAmount: 0,
      purchaseAmount: 0,
      billedAmount: 0,
      saleAmount: 0,
      batch: '',
      manufactureDate: '',
      expiryDate: '',
      category: 'general',
      sequenceNumber,
    }),
    []
  );

  // Fetch settings
  useEffect(() => {
    if (!isInitialized) return;
    const fetchSettings = async () => {
      try {
        const response = await getPurchaseSettings();
        if (response.data) {
          const mappedSettings = mapApiToUi(response.data as PurchaseInvoiceSettingsApiResponse);
          setSettings(mappedSettings);
        }
      } catch (err) {
        console.error('Failed to fetch settings:', err);
      }
    };
    fetchSettings();
  }, [isInitialized]);

  // Fetch invoice data
  useEffect(() => {
    if (!isInitialized) return;
    if (!invoiceId) return;

    const loadInvoice = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const invoice = await fetchPurchaseInvoiceById(invoiceId);

        // ===== DETAILED API RESPONSE LOGGING =====
        console.log("========================================");
        console.log("COMPLETE PURCHASE INVOICE API RESPONSE:");
        console.log("========================================");
        console.log("Full Invoice Object:", invoice);
        console.log("\n--- SALES PERSON DATA ---");
        console.log("invoice.salesmanId:", invoice.salesmanId);
        console.log("invoice.salesmanCode:", invoice.salesmanCode);
        console.log("invoice.salesmanName:", invoice.salesmanName);
        console.log("invoice.salesman object:", invoice.salesman);
        console.log("invoice.salesman?.salesmanCode:", invoice.salesman?.salesmanCode);
        console.log("invoice.salesman?.salesmanName:", invoice.salesman?.salesmanName);
        console.log("\n--- REFERENCE DATA ---");
        console.log("invoice.reference:", invoice.reference);
        console.log("\n--- DATE/TIME DATA ---");
        console.log("invoice.invoiceDate:", invoice.invoiceDate);
        console.log("invoice.invoiceTime:", invoice.invoiceTime);
        console.log("invoice.purchaseDate:", invoice.purchaseDate);
        console.log("========================================\n");

        // Transform API response to PurchaseFormData
        const transformedItems: PurchaseItem[] = (invoice.items || []).map((item, index) => {
          return {
            productId: item.productId || '',
            productCode: item.product?.productCode as string || '',
            itemName: item.itemName || '',
            barcode: item.barcode || '',
            hsnCode: item.hsnCode || '',
            unit: (item.unit as PurchaseItem['unit']) || 'NOS',
            quantity: parseFloat(String(item.quantity || 0)),
            freeQuantity: parseFloat(String(item.freeQuantity || 0)),
            minQuantity: parseFloat(String(item.minQty || 0)),
            rate: parseFloat(String(item.rate || 0)),
            pRate: parseFloat(String(item.purchaseRate || item.rate || 0)),
            discountAmount: parseFloat(String(item.discountAmount || 0)),
            discountPercent: parseFloat(String(item.discountPercent || 0)),
            adjustment: parseFloat(String(item.adjustment || 0)),
            rateAfterDiscAdj: parseFloat(String(item.rateAfterDiscountAdjustment || 0)),
            taxPercent: parseFloat(String(item.taxPercent || 0)),
            taxAmount: parseFloat(String(item.taxAmount || 0)),
            estimatePercent: parseFloat(String(item.estimatePercent || 0)),
            estimateAmount: parseFloat(String(item.estimateAmount || 0)),
            purchaseCost: parseFloat(String(item.purchaseCost || 0)),
            billedCost: parseFloat(String(item.billedCost || 0)),
            mrp: parseFloat(String(item.mrp || 0)),
            salePrice: parseFloat(String(item.salePrice || 0)),
            purchaseAmount: parseFloat(String(item.purchaseAmount || 0)),
            billedAmount: parseFloat(String(item.billedAmount || 0)),
            saleAmount: parseFloat(String(item.saleAmount || 0)),
            batch: item.batch,
            manufactureDate: item.manufactureDate,
            expiryDate: item.expiryDate,
            category: item.product?.category as string || '',
            sequenceNumber: item.sequenceNumber || index + 1,
          };
        });

        // Format dates
        const invoiceDate = invoice.invoiceDate ? new Date(invoice.invoiceDate) : new Date();
        const purchaseDate = invoice.purchaseDate ? new Date(invoice.purchaseDate) : invoiceDate;
        const invoiceTime = invoice.invoiceTime ? new Date(invoice.invoiceTime) : new Date();

        const allowedTypes: PurchaseFormData['types'] = ['general', 'local', 'type1', 'type2', 'type3', 'type4', 'type5'];
        const normalizedTypes = (invoice.types as string[] | undefined)?.map(t => (t || '').toLowerCase())?.filter((t): t is PurchaseFormData['types'][number] => allowedTypes.includes(t as PurchaseFormData['types'][number])) || [];

        const allowedPaymentMethods: PurchaseFormData['paymentMethods'] = ['upi', 'cash', 'card', 'cheque', 'bnpl', 'both'];
        // Prefer explicit paymentMethods from API, but fall back to methods listed in paymentBreakdown
        const rawPaymentMethods: string[] =
          (invoice.paymentMethods as string[] | undefined) ??
          ((invoice.paymentBreakdown as Array<{ method?: string }> | undefined)?.map(
            (pb) => pb.method || ''
          ) ?? []);

        const normalizedPaymentMethods =
          rawPaymentMethods
            .map((m) => (m || '').toLowerCase())
            .filter(
              (m): m is PurchaseFormData['paymentMethods'][number] =>
                allowedPaymentMethods.includes(m as PurchaseFormData['paymentMethods'][number])
            ) || [];

        const itemsWithEmpty = [...transformedItems];
        itemsWithEmpty.push(buildEmptyItem(itemsWithEmpty.length + 1));

        setFormData({
          vendorId: invoice.vendorId || '',
          vendorCode: invoice.vendorCode || '',
          vendorName: invoice.vendor?.vendorName || '',
          vendorContact: invoice.vendor?.contactNumber || '',
          reference: invoice.reference || '',
          orderDate: invoiceDate.toISOString().split('T')[0],
          orderTime: invoiceTime.toISOString(),
          purchaseDate: purchaseDate.toISOString().split('T')[0],
          purchaseTime: invoiceTime.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
          }),
          salesmanId: invoice.salesmanId || '',
          salesmanCode: invoice.salesmanCode || invoice.salesman?.salesmanCode || '',
          salesmanName: invoice.salesmanName || invoice.salesman?.salesmanName || '',
          types: normalizedTypes.length ? normalizedTypes : ['general'],
          isTaxInclusive: invoice.isTaxInclusive || false,
          showBeforeTax: invoice.showBeforeTax ?? true,
          showAfterTax: invoice.showAfterTax ?? true,
          beforeTaxDiscount1Percent: parseFloat(String(invoice.beforeTaxDiscount1Percent || 0)),
          beforeTaxDiscount1Amount: parseFloat(String(invoice.beforeTaxDiscount1Amount || 0)),
          beforeTaxDiscount2Percent: parseFloat(String(invoice.beforeTaxDiscount2Percent || 0)),
          beforeTaxDiscount2Amount: parseFloat(String(invoice.beforeTaxDiscount2Amount || 0)),
          beforeTaxAdjustment: parseFloat(String(invoice.beforeTaxAdjustment || 0)),
          beforeTaxAddition: parseFloat(String(invoice.beforeTaxAddition || 0)),
          gstPercent: parseFloat(String(invoice.gstPercent || 0)),
          estimatePercent: parseFloat(String(invoice.estimatePercent || 0)),
          afterTaxDiscount1Percent: parseFloat(String(invoice.afterTaxDiscount1Percent || 0)),
          afterTaxDiscount1Amount: parseFloat(String(invoice.afterTaxDiscount1Amount || 0)),
          afterTaxDiscount2Percent: parseFloat(String(invoice.afterTaxDiscount2Percent || 0)),
          afterTaxDiscount2Amount: parseFloat(String(invoice.afterTaxDiscount2Amount || 0)),
          afterTaxAdjustment: parseFloat(String(invoice.afterTaxAdjustment || 0)),
          afterTaxAddition: parseFloat(String(invoice.afterTaxAddition || 0)),
          freightAmount: parseFloat(String(invoice.freightAmount || 0)),
          paymentMethods: normalizedPaymentMethods,
          paymentBreakdown: (invoice.paymentBreakdown || []).map(pb => ({
            method: pb.method as PurchaseFormData['paymentBreakdown'][0]['method'],
            amount: parseFloat(String(pb.amount || 0)),
            transactionId: pb.transactionId as string,
            checkNumber: pb.checkNumber as string,
            receivedBy: pb.receivedBy as string,
            notes: pb.notes as string,
            paymentDate: pb.paymentDate as string,
          })),
          isFullyPaid: invoice.isFullyPaid || false,
          paidAmount: parseFloat(String(invoice.paidAmount || 0)),
          vendorNote: invoice.purchaseNote || '',
          items: itemsWithEmpty,
          storeId: invoice.storeId || '',
          createdBy: invoice.createdBy || '',
        });

        // Set purchase type based on types array
        // Set purchase type based on types array
        if (normalizedTypes.length > 0) {
          const firstType = normalizedTypes[0];
          // Map backend type (lowercase) to frontend state (uppercase usually expected by components if needed, or consistent case)
          // Based on purchaseTypes, we have 'general', 'local', 'type1' etc.
          // PurchaseHeader expects one of 'GENERAL', 'LOCAL', 'TYPE 1', etc. usually depending on implementation.
          // Let's assume the PurchaseHeader component or state expects uppercase or specific format.
          // However, looking at PurchaseHeader usage, if it takes the raw string, we should map it.
          // Commonly: 'general' -> 'GENERAL', 'local' -> 'LOCAL', 'type1' -> 'TYPE 1'

          let displayType = 'GENERAL';
          if (firstType === 'local') displayType = 'LOCAL';
          else if (firstType === 'general') displayType = 'GENERAL';
          else if (firstType.startsWith('type')) {
            // e.g., 'type1' -> 'TYPE 1'
            displayType = firstType.replace('type', 'TYPE ');
          }

          setPurchaseType(displayType);
        }

        // Determine GST type based on CGST/SGST vs IGST
        if (parseFloat(String(invoice.cgstAmount || 0)) > 0 || parseFloat(String(invoice.sgstAmount || 0)) > 0) {
          setGstType('inState');
        } else if (parseFloat(String(invoice.igstAmount || 0)) > 0) {
          setGstType('outState');
        }
      } catch (err) {
        console.error('Error fetching purchase invoice:', err);
        setError(err instanceof Error ? err.message : 'Failed to load invoice');
      } finally {
        setIsLoading(false);
      }
    };

    loadInvoice();
  }, [invoiceId, buildEmptyItem, isInitialized]);

  // Removed payment / return UI per invoice simplification

  const totals = calculateTotals(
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
  );

  // Calculate items with P.Rates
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

  // Memoize the onItemsChange handler to prevent infinite loops
  const handleItemsChange = useCallback((items: PurchaseItem[]) => {
    // When items are updated, remove pRate from the update since it's computed
    // This ensures we only store the base item data in formData
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const itemsWithoutPRate = items.map(({ pRate, ...item }) => item);

    // Keep a trailing empty row for adding new items
    const hasEmpty = itemsWithoutPRate.some((item) => !item.productId && !item.itemName);
    const normalized = itemsWithoutPRate.map((item, idx) => ({ ...item, sequenceNumber: idx + 1 }));
    if (!hasEmpty) {
      normalized.push(buildEmptyItem(normalized.length + 1));
    }

    setFormData((prev) => ({ ...prev, items: normalized }));
  }, [buildEmptyItem]);

  const handleEdit = () => setIsEditMode(true);

  const handlePrint = () => window.print();

  const handleCancel = () => {
    if (isEditMode) {
      setIsEditMode(false);
    } else {
      window.history.back();
    }
  };

  const normalizeDate = useCallback((value?: string | null) => {
    if (!value || !String(value).trim()) return undefined;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
  }, []);

  const isValidUuid = useCallback((value?: string) => {
    if (!value) return false;
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;
    return uuidRegex.test(value);
  }, []);

  const submitInvoice = async (saveAsDraft: boolean): Promise<boolean> => {

    if (!invoiceId) {
      setSnackbar({ open: true, message: 'Missing invoice id', type: 'error' });
      return false;
    }

    setIsSaving(true);
    try {
      const invoiceDate = formData.orderDate || formData.purchaseDate || new Date().toISOString().split('T')[0];
      const paymentBreakdown = (formData.paymentBreakdown || []).map(pb => ({
        ...pb,
        method: (pb.method || '').toLowerCase(),
        amount: Number(pb.amount || 0),
      }));

      // Ignore trailing/empty rows when saving
      const activeItems = itemsWithPRates.filter(
        (item) => item.productId && item.itemName && item.productId.trim() !== '' && item.itemName.trim() !== ''
      );

      const toNumber = (val: unknown) => {
        if (val === null || val === undefined || val === '') return 0;
        const n = Number(val);
        return isNaN(n) ? 0 : n;
      };

      const cleanedItems = activeItems.map((item, idx) => {
        const normalizedQuantity = Math.max(toNumber(item.quantity), 0.001);
        if (!isValidUuid(item.productId)) {
          throw new Error(`Item ${idx + 1}: productId is missing or invalid`);
        }

        const manufactureDate = normalizeDate(item.manufactureDate);
        const expiryDate = normalizeDate(item.expiryDate);

        return {
          productId: item.productId,
          itemName: item.itemName,
          barcode: item.barcode,
          hsnCode: item.hsnCode,
          unit: item.unit,
          quantity: normalizedQuantity,
          freeQuantity: toNumber(item.freeQuantity),
          minQty: toNumber(item.minQuantity),
          rate: toNumber(item.rate),
          purchaseRate: toNumber(item.pRate ?? item.rate),
          discountAmount: toNumber(item.discountAmount),
          discountPercent: toNumber(item.discountPercent),
          adjustment: toNumber(item.adjustment),
          taxPercent: toNumber(item.taxPercent),
          estimatePercent: toNumber(item.estimatePercent),
          purchaseCost: toNumber(item.purchaseCost),
          billedCost: toNumber(item.billedCost),
          mrp: toNumber(item.mrp),
          salePrice: toNumber(item.salePrice),
          manufactureDate,
          expiryDate,
          batch: item.batch,
          category: item.category,
          sequenceNumber: idx + 1,
        };
      });

      const payload = {
        returnNumber: returnRef || undefined,
        types: formData.types,
        vendorId: formData.vendorId,
        vendorCode: formData.vendorCode,
        reference: formData.reference || undefined,
        invoiceDate,
        purchaseDate: formData.purchaseDate,
        salesmanId: formData.salesmanId || undefined,
        salesmanCode: formData.salesmanCode || undefined,
        salesmanName: formData.salesmanName || undefined,
        isTaxInclusive: formData.isTaxInclusive,
        showBeforeTax: formData.showBeforeTax,
        showAfterTax: formData.showAfterTax,
        beforeTaxDiscount1Percent: Number(formData.beforeTaxDiscount1Percent || 0),
        beforeTaxDiscount1Amount: Number(formData.beforeTaxDiscount1Amount || 0),
        beforeTaxDiscount2Percent: Number(formData.beforeTaxDiscount2Percent || 0),
        beforeTaxDiscount2Amount: Number(formData.beforeTaxDiscount2Amount || 0),
        beforeTaxAdjustment: Number(formData.beforeTaxAdjustment || 0),
        beforeTaxAddition: Number(formData.beforeTaxAddition || 0),
        gstPercent: Number(formData.gstPercent || 0),
        estimatePercent: Number(formData.estimatePercent || 0),
        afterTaxDiscount1Percent: Number(formData.afterTaxDiscount1Percent || 0),
        afterTaxDiscount1Amount: Number(formData.afterTaxDiscount1Amount || 0),
        afterTaxDiscount2Percent: Number(formData.afterTaxDiscount2Percent || 0),
        afterTaxDiscount2Amount: Number(formData.afterTaxDiscount2Amount || 0),
        afterTaxAdjustment: Number(formData.afterTaxAdjustment || 0),
        afterTaxAddition: Number(formData.afterTaxAddition || 0),
        freightAmount: Number(formData.freightAmount || 0),
        paymentMethods: formData.paymentMethods,
        paymentBreakdown,
        isFullyPaid: formData.isFullyPaid,
        paidAmount: Number(formData.paidAmount || 0),
        purchaseNote: formData.vendorNote,
        saveAsDraft: saveAsDraft,
        items: cleanedItems,
        storeId: formData.storeId || undefined,
        createdBy: formData.createdBy || undefined,
      };

      const updatedInvoice = await updatePurchaseInvoice(invoiceId, payload);
      const successMsg = `Purchase invoice ${updatedInvoice.invoiceNumber || ''} updated successfully`;
      setSnackbar({ open: true, message: successMsg.trim(), type: 'success' });
      return true;

    } catch (err) {
      console.error('Error updating purchase invoice:', err);
      setSnackbar({
        open: true,
        message: `Failed to update invoice: ${err instanceof Error ? err.message : 'Unknown error'}`,
        type: 'error',
      });
      return false;
    } finally {
      setIsSaving(false);
    }
  };


  const handleSaveDraft = async () => { return await submitInvoice(true); };

  const handleSaveAndPrint = async () => {
    const success = await submitInvoice(false);
    if (success) {
      // Small delay to ensure state updates and render cycles complete
      setTimeout(() => {
        // Redirect to invoice list after print dialog closes
        const handleAfterPrint = () => {
          router.push('/dashboard/purchase/invoice');
        };

        window.addEventListener('afterprint', handleAfterPrint, { once: true });
        window.print();
      }, 500);
    }
    return success;
  };


  const normalizePaymentMethods = useCallback((methods: string[]): PurchaseFormData['paymentMethods'] => {
    const allowed: PurchaseFormData['paymentMethods'] = ['upi', 'cash', 'card', 'cheque', 'bnpl', 'both'];
    return methods
      .map(m => (m || '').toLowerCase())
      .filter((m): m is PurchaseFormData['paymentMethods'][number] => allowed.includes(m as PurchaseFormData['paymentMethods'][number]));
  }, []);

  // Payment Details handlers - using functional updates to prevent infinite loops
  const handlePaymentMethodsChange = useCallback((methods: string[]) => {
    setFormData((prev) => ({ ...prev, paymentMethods: normalizePaymentMethods(methods) }));
  }, [normalizePaymentMethods]);

  const handleFullyPaidChange = useCallback((isFullyPaid: boolean) => {
    setFormData((prev) => ({ ...prev, isFullyPaid }));
  }, []);

  const handleVendorNoteChange = useCallback((note: string) => {
    setFormData((prev) => ({ ...prev, vendorNote: note }));
  }, []);

  const handlePaidAmountChange = useCallback((amount: number) => {
    setFormData((prev) => ({ ...prev, paidAmount: amount }));
  }, []);

  // Recalculate all items when tax inclusive changes
  useEffect(() => {
    // Only recalculate if tax inclusive actually changed
    if (prevTaxInclusiveRef.current !== formData.isTaxInclusive && itemsWithPRates.length > 0) {
      prevTaxInclusiveRef.current = formData.isTaxInclusive;
      setFormData((prev) => ({
        ...prev,
        items: prev.items.map((item) => recalculateItem(item, formData.isTaxInclusive)),
      }));
    }
  }, [formData.isTaxInclusive, itemsWithPRates.length]);

  const handlePaymentBreakdownChange = useCallback((breakdown: PurchaseFormData['paymentBreakdown']) => {
    setFormData((prev) => ({ ...prev, paymentBreakdown: breakdown }));
  }, []);

  const [currentDate, setCurrentDate] = useState('');
  const [currentTime, setCurrentTime] = useState('');

  // Update display date/time when formData changes
  useEffect(() => {
    if (formData.orderDate) {
      setCurrentDate(new Date(formData.orderDate).toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' }));
    } else {
      setCurrentDate(new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' }));
    }

    if (formData.orderTime) {
      setCurrentTime(new Date(formData.orderTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
    } else {
      setCurrentTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
    }
  }, [formData.orderDate, formData.orderTime]);

  // Auto-hide snackbar after a short delay
  useEffect(() => {
    if (!snackbar.open) return;
    const timer = setTimeout(() => setSnackbar((prev) => ({ ...prev, open: false })), 3000);
    return () => clearTimeout(timer);
  }, [snackbar.open]);

  // Determine if fields should be disabled
  const isFormDisabled = !isEditMode;
  const canEdit = true;

  if (isLoading) {
    return (
      <DashboardLayout>
        <DashboardHeader />
        <div className="flex flex-col pb-8">
          <div className="sticky top-[80px] z-[10] bg-[#F6F7FB] -mx-4 sm:-mx-6 lg:-mx-7 px-4 sm:px-6 lg:px-[27px] pb-4 -mt-6 pt-6">
            <div className="flex items-center justify-between">
              <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px]">
                Purchase Invoice
              </h1>
              <button
                onClick={handleCancel}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                aria-label="Go back"
              >
                <ArrowLeft size={18} />
                Go back
              </button>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px] flex items-center justify-center mt-6">
            <div className="text-center py-10">
              <Loader2 className="h-12 w-12 text-[#4F46E5] animate-spin mx-auto" />
              <p className="mt-4 text-[#1E293B]">Loading invoice...</p>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <DashboardHeader />
        <div className="flex flex-col pb-8">
          <div className="sticky top-[80px] z-[10] bg-[#F6F7FB] -mx-4 sm:-mx-6 lg:-mx-7 px-4 sm:px-6 lg:px-[27px] pb-4 -mt-6 pt-6">
            <div className="flex items-center justify-between">
              <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px]">
                Purchase Invoice
              </h1>
              <button
                onClick={handleCancel}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                aria-label="Go back"
              >
                <ArrowLeft size={18} />
                Go back
              </button>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px] mt-6">
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <p className="text-red-600 font-medium">{error}</p>
                <button
                  onClick={handleCancel}
                  className="mt-4 px-4 py-2 bg-[#4F46E5] text-white rounded-lg hover:bg-[#4338CA] transition-colors"
                >
                  Go Back
                </button>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col pb-8">
        <div className="sticky top-[80px] z-[10] bg-[#F6F7FB] -mx-4 sm:-mx-6 lg:-mx-7 px-4 sm:px-6 lg:px-[27px] pb-4 -mt-6 pt-6">
          <div className="flex items-center justify-between">
            <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px]">
              Purchase Invoice
            </h1>
            <button
              onClick={handleCancel}
              className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
              aria-label="Go back"
            >
              <ArrowLeft size={18} />
              Go back
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px] mt-6">
          <div className="flex flex-col gap-6">
            <PurchaseHeader
              type={purchaseType}
              date={currentDate}
              time={currentTime}
              purchaseDate={formData.purchaseDate}
              purchaseTime={formData.purchaseTime}
              onTypeChange={(type) => setPurchaseType(type)}
              onPurchaseDateChange={(value) => setFormData((prev) => ({ ...prev, purchaseDate: value }))}
              onPurchaseTimeChange={(value) => setFormData((prev) => ({ ...prev, purchaseTime: value }))}
              vendorId={formData.vendorCode}
              vendorName={formData.vendorName || ''}
              onVendorChange={(vendorId, vendorName, vendorCode, vendorContact) =>
                setFormData((prev) => ({
                  ...prev,
                  vendorId,
                  vendorName,
                  vendorCode,
                  vendorContact: vendorContact || '',
                }))
              }
              salesmanId={formData.salesmanId}
              salesmanCode={formData.salesmanCode}
              salesmanName={formData.salesmanName}
              onSalesPersonChange={(salesmanId, salesmanCode, salesmanName) =>
                setFormData((prev) => ({
                  ...prev,
                  salesmanId,
                  salesmanCode,
                  salesmanName,
                }))
              }
              settings={settings as unknown as PurchaseInvoiceSettingsRequest}
              disabled={isFormDisabled}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px] mt-6">
          <div className="flex flex-col gap-6">
            <PurchaseItemsTable
              items={itemsWithPRates}
              onItemsChange={handleItemsChange}
              isTaxInclusive={formData.isTaxInclusive}
              purchaseType={purchaseType}
              vendorId={formData.vendorId}
              settings={settings as unknown as PurchaseInvoiceSettingsRequest}
              disabled={isFormDisabled}
            />
            <ActionButtons onPrintAllBarcode={() => setShowBarcodePrintPreview(true)} />
          </div>
        </div>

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
                  disabled={isFormDisabled}
                />
              </div>

              {/* Right Side - Purchase Summary */}
              <div className="w-[483px]">
                <PurchaseSummary
                  isTaxInclusive={formData.isTaxInclusive}
                  onTaxInclusiveChange={(value) => setFormData((prev) => ({ ...prev, isTaxInclusive: value }))}
                  beforeTaxDiscount1Percent={formData.beforeTaxDiscount1Percent}
                  beforeTaxDiscount1Amount={formData.beforeTaxDiscount1Amount}
                  onBeforeTaxDiscount1Change={(percent, amount) => setFormData((prev) => ({ ...prev, beforeTaxDiscount1Percent: percent, beforeTaxDiscount1Amount: amount }))}
                  beforeTaxDiscount2Percent={formData.beforeTaxDiscount2Percent}
                  beforeTaxDiscount2Amount={formData.beforeTaxDiscount2Amount}
                  onBeforeTaxDiscount2Change={(percent, amount) => setFormData((prev) => ({ ...prev, beforeTaxDiscount2Percent: percent, beforeTaxDiscount2Amount: amount }))}
                  beforeTaxAdjustment={formData.beforeTaxAdjustment}
                  onBeforeTaxAdjustmentChange={(value) => setFormData((prev) => ({ ...prev, beforeTaxAdjustment: value }))}
                  beforeTaxAddition={formData.beforeTaxAddition}
                  onBeforeTaxAdditionChange={(value) => setFormData((prev) => ({ ...prev, beforeTaxAddition: value }))}
                  afterTaxDiscount1Percent={formData.afterTaxDiscount1Percent}
                  afterTaxDiscount1Amount={formData.afterTaxDiscount1Amount}
                  onAfterTaxDiscount1Change={(percent, amount) => setFormData((prev) => ({ ...prev, afterTaxDiscount1Percent: percent, afterTaxDiscount1Amount: amount }))}
                  afterTaxDiscount2Percent={formData.afterTaxDiscount2Percent}
                  afterTaxDiscount2Amount={formData.afterTaxDiscount2Amount}
                  onAfterTaxDiscount2Change={(percent, amount) => setFormData((prev) => ({ ...prev, afterTaxDiscount2Percent: percent, afterTaxDiscount2Amount: amount }))}
                  afterTaxAdjustment={formData.afterTaxAdjustment}
                  onAfterTaxAdjustmentChange={(value) => setFormData((prev) => ({ ...prev, afterTaxAdjustment: value }))}
                  afterTaxAddition={formData.afterTaxAddition}
                  onAfterTaxAdditionChange={(value) => setFormData((prev) => ({ ...prev, afterTaxAddition: value }))}
                  gstPercent={formData.gstPercent}
                  onGstPercentChange={(value) => setFormData((prev) => ({ ...prev, gstPercent: value }))}
                  gstType={gstType}
                  onGstTypeChange={setGstType}
                  freightAmount={formData.freightAmount}
                  onFreightAmountChange={(value) => setFormData((prev) => ({ ...prev, freightAmount: value }))}
                  subTotal={totals.subTotal}
                  totalBaseAmount={totals.totalBaseAmount}
                  beforeTaxTotal={totals.beforeTaxTotal}
                  totalBillAmount={totals.totalBillAmount}
                  disabled={isFormDisabled}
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
              isSaving={isSaving}
              disabled={!canEdit}
              mode={isEditMode ? 'edit' : 'readonly'}
            />
          </div>
        </div>
      </div>

      {/* Barcode Print Preview Modal */}
      {showBarcodePrintPreview && (
        <BarcodePrintPreview
          items={itemsWithPRates}
          onClose={() => setShowBarcodePrintPreview(false)}
        />
      )}

      {/* Snackbar */}
      {snackbar.open && (
        <div
          className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg text-white transition-opacity duration-300 z-50 ${snackbar.type === 'success' ? 'bg-green-600' : 'bg-red-600'
            }`}
        >
          {snackbar.message}
        </div>
      )}
    </DashboardLayout>
  );
}
