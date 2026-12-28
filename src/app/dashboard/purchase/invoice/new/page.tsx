'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import {
  PurchaseHeader,
  ActionButtons,
  PurchaseItemsTable,
  PurchaseSummary,
  FooterActions,
} from '../../new/components';
import { PurchaseFormData } from '../../new/types/purchaseTypes';
import { calculateTotals, calculateItemPRateWithBillAdjustments } from '../../new/utils/calculations';

export default function NewPurchaseInvoicePage() {
  const [purchaseType, setPurchaseType] = useState('GENERAL');
  const [gstType, setGstType] = useState<'inState' | 'outState'>('inState');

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

  useEffect(() => {
    const updatedItems = formData.items.map(item => {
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
    if (pratesChanged) setFormData(prev => ({ ...prev, items: updatedItems }));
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

  const handleCancel = () => window.history.back();
  const handleSaveDraft = async () => { console.log('Saving draft...', formData); return true; };
  const handleSaveAndPrint = async () => { console.log('Saving and printing...', formData); return true; };

  const [currentDate, setCurrentDate] = useState('');
  const [currentTime, setCurrentTime] = useState('');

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

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-6 pb-8">
        <div className="flex flex-col">
          <h1 className="text-[#1E293B] font-bold text-2xl leading-6 -tracking-[0.48px] mt-4">New Purchase Invoice</h1>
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
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-[28px]">
          <div className="flex flex-col gap-6">
            <PurchaseItemsTable
              items={formData.items}
              onItemsChange={(items) => setFormData({ ...formData, items })}
              isTaxInclusive={formData.isTaxInclusive}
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
                  onBeforeTaxDiscount1Change={(percent, amount) => setFormData({ ...formData, beforeTaxDiscount1Percent: percent, beforeTaxDiscount1Amount: amount })}
                  beforeTaxDiscount2Percent={formData.beforeTaxDiscount2Percent}
                  beforeTaxDiscount2Amount={formData.beforeTaxDiscount2Amount}
                  onBeforeTaxDiscount2Change={(percent, amount) => setFormData({ ...formData, beforeTaxDiscount2Percent: percent, beforeTaxDiscount2Amount: amount })}
                  beforeTaxAdjustment={formData.beforeTaxAdjustment}
                  onBeforeTaxAdjustmentChange={(value) => setFormData({ ...formData, beforeTaxAdjustment: value })}
                  beforeTaxAddition={formData.beforeTaxAddition}
                  onBeforeTaxAdditionChange={(value) => setFormData({ ...formData, beforeTaxAddition: value })}
                  afterTaxDiscount1Percent={formData.afterTaxDiscount1Percent}
                  afterTaxDiscount1Amount={formData.afterTaxDiscount1Amount}
                  onAfterTaxDiscount1Change={(percent, amount) => setFormData({ ...formData, afterTaxDiscount1Percent: percent, afterTaxDiscount1Amount: amount })}
                  afterTaxDiscount2Percent={formData.afterTaxDiscount2Percent}
                  afterTaxDiscount2Amount={formData.afterTaxDiscount2Amount}
                  onAfterTaxDiscount2Change={(percent, amount) => setFormData({ ...formData, afterTaxDiscount2Percent: percent, afterTaxDiscount2Amount: amount })}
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
            <FooterActions onCancel={handleCancel} onSaveDraft={handleSaveDraft} onSaveAndPrint={handleSaveAndPrint} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
