'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import {
  PurchaseHeader,
  ActionButtons,
  PurchaseItemsTable,
  PurchaseSummary,
  FooterActions,
} from '../../new/components';
import { PurchaseFormData, PurchaseType, Unit } from '../../new/types/purchaseTypes';
import { calculateTotals, calculateItemPRateWithBillAdjustments } from '../../new/utils/calculations';
import { createPurchaseOrder, updatePurchaseOrder, fetchPurchaseOrderById, type CreatePurchaseOrderRequest, type PurchaseOrderItem } from '../services/purchaseOrderApi';
import { ArrowLeft } from 'lucide-react';
import { getStore, getUser } from '@/lib/auth';
import { useAuthContext } from '@/context/AuthContext';

function PurchaseOrderForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const { isInitialized } = useAuthContext();
  const [purchaseType, setPurchaseType] = useState('GENERAL');
  const [gstType, setGstType] = useState<'inState' | 'outState'>('inState');
  const [isSaving, setIsSaving] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; type: 'success' | 'error' }>({
    open: false,
    message: '',
    type: 'success',
  });

  const [formData, setFormData] = useState<PurchaseFormData>({
    vendorId: '',
    vendorCode: '',
    vendorName: '',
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

  // Fetch data if editing
  useEffect(() => {
    if (!isInitialized || !id) return;

    const loadOrderData = async () => {
      try {
        const order = await fetchPurchaseOrderById(id);
        console.log('Fetched purchase order for editing:', order);

        setFormData({
          vendorId: order.vendorId || '',
          vendorCode: order.vendorCode || order.vendor?.vendorCode || '',
          vendorName: order.vendorName || order.vendor?.vendorName || order.vendor?.companyName || '',
          vendorContact: order.vendorContact || order.vendor?.contactNumber || order.vendor?.phone || '',
          reference: order.reference || '',
          orderDate: order.orderDate || new Date().toISOString().split('T')[0],
          orderTime: order.orderTime || new Date().toISOString(),
          purchaseDate: order.purchaseDate || order.orderDate || new Date().toISOString().split('T')[0],
          purchaseTime: order.purchaseTime || new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
          }),
          salesmanId: order.salesmanId || '',
          salesmanCode: order.salesmanCode || '',
          salesmanName: order.salesmanName || '',
          types: (order.types || ['general']) as PurchaseType[],
          isTaxInclusive: order.isTaxInclusive || false,
          showBeforeTax: order.showBeforeTax ?? true,
          showAfterTax: order.showAfterTax ?? true,
          beforeTaxDiscount1Percent: Number(order.beforeTaxDiscount1Percent) || 0,
          beforeTaxDiscount1Amount: Number(order.beforeTaxDiscount1Amount) || 0,
          beforeTaxDiscount2Percent: Number(order.beforeTaxDiscount2Percent) || 0,
          beforeTaxDiscount2Amount: Number(order.beforeTaxDiscount2Amount) || 0,
          beforeTaxAdjustment: Number(order.beforeTaxAdjustment) || 0,
          beforeTaxAddition: Number(order.beforeTaxAddition) || 0,
          gstPercent: Number(order.gstPercent) || 0,
          estimatePercent: Number(order.estimatePercent) || 0,
          afterTaxDiscount1Percent: Number(order.afterTaxDiscount1Percent) || 0,
          afterTaxDiscount1Amount: Number(order.afterTaxDiscount1Amount) || 0,
          afterTaxDiscount2Percent: Number(order.afterTaxDiscount2Percent) || 0,
          afterTaxDiscount2Amount: Number(order.afterTaxDiscount2Amount) || 0,
          afterTaxAdjustment: Number(order.afterTaxAdjustment) || 0,
          afterTaxAddition: Number(order.afterTaxAddition) || 0,
          freightAmount: Number(order.freightAmount) || 0,
          paymentMethods: order.paymentMethods || [],
          paymentBreakdown: order.paymentBreakdown || [],
          isFullyPaid: order.isFullyPaid || false,
          paidAmount: Number(order.paidAmount) || 0,
          vendorNote: order.vendorNote || order.purchaseNote || '',
          items: (order.items || []).map((item) => ({
            productId: item.productId || '',
            productCode: item.productCode || item.barcode || '',
            barcode: item.barcode || '',
            itemName: item.itemName || '',
            hsnCode: item.hsnCode || '',
            unit: (item.unit as Unit) || 'PCS',
            quantity: Number(item.quantity) || 0,
            freeQuantity: Number(item.freeQuantity) || 0,
            rate: Number(item.rate) || 0,
            discountAmount: Number(item.discountAmount) || 0,
            discountPercent: Number(item.discountPercent) || 0,
            adjustment: Number(item.adjustment) || 0,
            taxPercent: Number(item.taxPercent) || 0,
            estimatePercent: Number(item.estimatePercent) || 0,
            purchaseCost: Number(item.purchaseCost) || 0,
            billedCost: Number(item.billedCost) || 0,
            mrp: Number(item.mrp) || 0,
            salePrice: Number(item.salePrice) || 0,
            category: item.category || 'general',
            sequenceNumber: item.sequenceNumber || 0,
            purchaseAmount: Number(item.purchaseAmount) || 0,
            billedAmount: Number(item.billedAmount) || 0,
            saleAmount: Number(item.saleAmount) || 0,
          })),
          storeId: order.storeId || '',
          createdBy: order.createdBy || '',
        });

        if (order.types && order.types.length > 0) {
          setPurchaseType(order.types[0].toUpperCase());
        }

      } catch (error) {
        console.error('Error loading purchase order:', error);
        setSnackbar({
          open: true,
          message: 'Failed to load purchase order data',
          type: 'error',
        });
      } finally {
        // isLoading handled by Suspense
      }
    };

    loadOrderData();
  }, [id, isInitialized]);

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

  useEffect(() => {
    const updatedItems = formData.items.map((item) => {
      const newPRate = calculateItemPRateWithBillAdjustments(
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
        formData.freightAmount
      );
      return { ...item, pRate: newPRate };
    });
    const pratesChanged = updatedItems.some((item, i) => item.pRate !== formData.items[i].pRate);
    if (pratesChanged) setFormData((prev) => ({ ...prev, items: updatedItems }));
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
  ]);

  // Auto-hide snackbar
  useEffect(() => {
    if (!snackbar.open) return;
    const timer = setTimeout(() => setSnackbar(prev => ({ ...prev, open: false })), 3000);
    return () => clearTimeout(timer);
  }, [snackbar.open]);

  const handleCancel = () => window.history.back();

  // Helper function for type conversion - backend expects numbers
  const toNumber = (value: string | number | null | undefined): number => {
    if (value === null || value === undefined || value === '') return 0;
    if (typeof value === 'number') return isNaN(value) ? 0 : value;
    const num = parseFloat(String(value).replace(/[^\d.-]/g, ''));
    return isNaN(num) ? 0 : num;
  };

  const submitPurchaseOrder = async (saveAsDraft: boolean): Promise<boolean> => {
    if (isSaving) return false;

    const isItemFilled = (item: PurchaseFormData['items'][number]) => {
      const hasText = item.itemName?.trim() || item.productCode?.trim() || item.productId?.trim() || item.barcode?.trim();
      const hasNumbers = (item.quantity || 0) > 0 || (item.rate || 0) > 0 || (item.purchaseCost || 0) > 0;
      return Boolean(hasText || hasNumbers);
    };

    const activeItems = formData.items.filter(isItemFilled);

    try {
      setIsSaving(true);

      // Validate required fields
      if (!formData.vendorId || !formData.vendorCode) {
        setSnackbar({ open: true, message: 'Please select a vendor from the list', type: 'error' });
        setIsSaving(false);
        return false;
      }

      if (activeItems.length === 0) {
        setSnackbar({ open: true, message: 'Please add at least one item', type: 'error' });
        setIsSaving(false);
        return false;
      }

      const store = getStore();
      const user = getUser();

      if (!store || !user) {
        setSnackbar({ open: true, message: 'Authentication error. Please login again.', type: 'error' });
        setIsSaving(false);
        return false;
      }

      // Convert orderTime to ISO format
      let orderTimeISO: string;
      if (formData.orderTime && formData.orderTime.includes('T')) {
        orderTimeISO = formData.orderTime;
      } else {
        orderTimeISO = new Date().toISOString();
      }

      // Transform items - all numeric values
      const transformedItems: PurchaseOrderItem[] = activeItems.map((item, idx) => ({
        productId: item.productId,
        barcode: item.barcode,
        itemName: item.itemName,
        hsnCode: item.hsnCode || '',
        unit: item.unit,
        quantity: toNumber(item.quantity),
        freeQuantity: toNumber(item.freeQuantity),
        rate: toNumber(item.rate),
        discountAmount: toNumber(item.discountAmount),
        discountPercent: toNumber(item.discountPercent),
        adjustment: toNumber(item.adjustment),
        taxPercent: toNumber(item.taxPercent),
        estimatePercent: toNumber(item.estimatePercent),
        purchaseCost: toNumber(item.purchaseCost),
        billedCost: toNumber(item.billedCost),
        mrp: toNumber(item.mrp),
        salePrice: toNumber(item.salePrice),
        category: item.category || 'general',
        sequenceNumber: idx + 1,
      }));

      // Build order data - all numeric values
      const orderData: CreatePurchaseOrderRequest = {
        vendorId: formData.vendorId,
        vendorCode: formData.vendorCode,
        orderDate: formData.orderDate,
        orderTime: orderTimeISO,
        purchaseDate: formData.purchaseDate,
        types: formData.types,
        isTaxInclusive: formData.isTaxInclusive,
        showBeforeTax: formData.showBeforeTax,
        showAfterTax: formData.showAfterTax,
        beforeTaxDiscount1Percent: toNumber(formData.beforeTaxDiscount1Percent),
        beforeTaxDiscount1Amount: toNumber(formData.beforeTaxDiscount1Amount),
        beforeTaxDiscount2Percent: toNumber(formData.beforeTaxDiscount2Percent),
        beforeTaxDiscount2Amount: toNumber(formData.beforeTaxDiscount2Amount),
        beforeTaxAdjustment: toNumber(formData.beforeTaxAdjustment),
        beforeTaxAddition: toNumber(formData.beforeTaxAddition),
        gstPercent: toNumber(formData.gstPercent),
        estimatePercent: toNumber(formData.estimatePercent),
        afterTaxDiscount1Percent: toNumber(formData.afterTaxDiscount1Percent),
        afterTaxDiscount1Amount: toNumber(formData.afterTaxDiscount1Amount),
        afterTaxDiscount2Percent: toNumber(formData.afterTaxDiscount2Percent),
        afterTaxDiscount2Amount: toNumber(formData.afterTaxDiscount2Amount),
        afterTaxAdjustment: toNumber(formData.afterTaxAdjustment),
        afterTaxAddition: toNumber(formData.afterTaxAddition),
        freightAmount: toNumber(formData.freightAmount),
        paymentMethods: formData.paymentMethods,
        paymentBreakdown: formData.paymentBreakdown,
        isFullyPaid: formData.isFullyPaid,
        paidAmount: toNumber(formData.paidAmount),
        ...(formData.salesmanId && {
          salesmanId: formData.salesmanId,
          salesmanCode: formData.salesmanCode,
          salesmanName: formData.salesmanName,
        }),
        reference: formData.reference,
        vendorNote: formData.vendorNote,
        saveAsDraft: saveAsDraft,
        items: transformedItems,
        storeId: store.id,
        createdBy: user.id,
        ...(id && { updatedBy: user.id }), // Add updatedBy only when updating
      };

      console.log(`${id ? 'Updating' : 'Creating'} purchase order:`, JSON.stringify(orderData, null, 2));
      const result = id
        ? await updatePurchaseOrder(id, orderData)
        : await createPurchaseOrder(orderData);
      console.log('Purchase order result:', result);

      setSnackbar({
        open: true,
        message: saveAsDraft
          ? 'Purchase order draft saved successfully'
          : id
            ? 'Purchase order updated successfully'
            : 'Purchase order created successfully',
        type: 'success',
      });

      setTimeout(() => {
        router.push('/dashboard/purchase/order');
      }, 1500);
      return true;
    } catch (error) {
      console.error('Error creating purchase order:', error);
      setSnackbar({
        open: true,
        message: `Failed to save purchase order: ${error instanceof Error ? error.message : 'Unknown error'}`,
        type: 'error',
      });
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveDraft = async () => { return await submitPurchaseOrder(true); };
  const handleSaveAndPrint = async () => { return await submitPurchaseOrder(false); };

  // Initialize date/time on client only to avoid hydration mismatch
  const [currentDate, setCurrentDate] = useState('');
  const [currentTime, setCurrentTime] = useState('');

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

    // Also update formData defaults if not editing
    if (!id) {
      setFormData((prev) => ({
        ...prev,
        orderDate: now.toISOString().split('T')[0],
        orderTime: now.toISOString(),
        purchaseDate: now.toISOString().split('T')[0],
        purchaseTime: formattedTime,
      }));
    }
  }, [id]);

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-6 pb-8">
        <div className="flex flex-col">
          <div className="flex items-center justify-between mt-4">
            <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px]">
              Purchase Order
            </h1>
            <button
              onClick={() => router.push("/dashboard/purchase/order")}
              className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
              aria-label="Go back to purchase orders"
            >
              <ArrowLeft size={18} />
              Go back
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
          <div className="flex flex-col gap-6">
            <PurchaseHeader
              type={purchaseType}
              date={currentDate}
              time={currentTime}
              purchaseDate={formData.purchaseDate}
              purchaseTime={formData.purchaseTime}
              onTypeChange={setPurchaseType}
              onPurchaseDateChange={(value) => setFormData({ ...formData, purchaseDate: value })}
              onPurchaseTimeChange={(value) => setFormData({ ...formData, purchaseTime: value })}
              vendorId={formData.vendorId}
              vendorName={formData.vendorName || ''}
              onVendorChange={(vendorId, vendorName, vendorCode) => setFormData((prev) => ({ ...prev, vendorId, vendorName, vendorCode }))}
              salesmanId={formData.salesmanId}
              salesmanCode={formData.salesmanCode}
              salesmanName={formData.salesmanName}
              onSalesPersonChange={(salesmanId, salesmanCode, salesmanName) => setFormData((prev) => ({ ...prev, salesmanId, salesmanCode, salesmanName }))}
              reference={formData.reference}
              onReferenceChange={(value) => setFormData((prev) => ({ ...prev, reference: value }))}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
          <div className="flex flex-col gap-6">
            <PurchaseItemsTable
              items={formData.items}
              onItemsChange={(items) => setFormData({ ...formData, items })}
              isTaxInclusive={formData.isTaxInclusive}
              purchaseType={purchaseType}
            />
            <ActionButtons />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
          <div className="flex flex-col gap-[78px]">
            <div className="flex justify-end">
              <div className="w-[483px]">
                <PurchaseSummary
                  isTaxInclusive={formData.isTaxInclusive}
                  onTaxInclusiveChange={(value) => setFormData({ ...formData, isTaxInclusive: value })}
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
                  onBeforeTaxAdjustmentChange={(value) => setFormData({ ...formData, beforeTaxAdjustment: value })}
                  beforeTaxAddition={formData.beforeTaxAddition}
                  onBeforeTaxAdditionChange={(value) => setFormData({ ...formData, beforeTaxAddition: value })}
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
                  onAfterTaxAdjustmentChange={(value) => setFormData({ ...formData, afterTaxAdjustment: value })}
                  afterTaxAddition={formData.afterTaxAddition}
                  onAfterTaxAdditionChange={(value) => setFormData({ ...formData, afterTaxAddition: value })}
                  gstPercent={formData.gstPercent}
                  onGstPercentChange={(value) => setFormData({ ...formData, gstPercent: value })}
                  gstType={gstType}
                  onGstTypeChange={setGstType}
                  freightAmount={formData.freightAmount}
                  onFreightAmountChange={(value) => setFormData({ ...formData, freightAmount: value })}
                  subTotal={totals.subTotal}
                  totalBaseAmount={totals.totalBaseAmount}
                  beforeTaxTotal={totals.beforeTaxTotal}
                  totalBillAmount={totals.totalBillAmount}
                />
              </div>
            </div>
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
          className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg text-white transition-opacity duration-300 z-50 ${snackbar.type === 'success' ? 'bg-green-600' : 'bg-red-600'
            }`}
          role="status"
        >
          {snackbar.message}
        </div>
      )}
    </DashboardLayout>
  );
}

export default function PurchaseOrderNewPage() {
  return (
    <Suspense fallback={
      <DashboardLayout>
        <DashboardHeader />
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-gray-500">Loading...</div>
        </div>
      </DashboardLayout>
    }>
      <PurchaseOrderForm />
    </Suspense>
  );
}
