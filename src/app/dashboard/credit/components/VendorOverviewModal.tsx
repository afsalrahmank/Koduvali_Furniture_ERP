"use client";

import React, { useState, useEffect } from "react";
import Image from 'next/image';
import { ChevronDown } from 'lucide-react';
import BulkPaymentSettlement, { type PaymentData } from './BulkPaymentSettlement';
import { getVendorCreditDetails, type VendorCreditDetailsResponse, createVendorPayment, type VendorPaymentRequest, createBulkVendorPayment, type BulkVendorPaymentRequest, getVendorCreditReport } from '../services/vendorCreditApi';
import { getCustomerCreditDetails, type CustomerCreditDetailsResponse, createCustomerPayment, type CustomerPaymentRequest, createBulkCustomerPayment, type BulkCustomerPaymentRequest, getCustomerCreditReport } from '../services/customerCreditApi';
import { type UnifiedCreditRow } from './CreditTable';
import { AutoSizeText } from '../../reports/components/AutoSizeText';
import Shimmer from './Shimmer';
import { getUser } from '@/lib/auth';

interface VendorOverviewModalProps {
  open: boolean;
  onClose: () => void;
  type?: 'vendor' | 'customer'; // Added type prop
  row?: UnifiedCreditRow;
  onUpdate?: () => void;
}


// Helper function to safely access bill properties
// Helper function to safely access bill properties
const getBillProperty = (bill: VendorCreditDetailsResponse['creditDetails'][0] | CustomerCreditDetailsResponse['creditDetails'][0], vendorProp: keyof VendorCreditDetailsResponse['creditDetails'][0], customerProp: keyof CustomerCreditDetailsResponse['creditDetails'][0]): string | undefined => {
  // Check if it's a customer bill (has salesBillNumber) or vendor bill (has purchaseBillNumber)
  if ('salesBillNumber' in bill) {
    return (bill as CustomerCreditDetailsResponse['creditDetails'][0])[customerProp] as string | undefined;
  }
  return (bill as VendorCreditDetailsResponse['creditDetails'][0])[vendorProp] as string | undefined;
};

const VendorOverviewModal: React.FC<VendorOverviewModalProps> = ({ open, onClose, type = 'vendor', row, onUpdate }) => {
  const [activeRow, setActiveRow] = useState<UnifiedCreditRow | undefined>(row);
  const [details, setDetails] = useState<VendorCreditDetailsResponse | CustomerCreditDetailsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedRowIndex, setExpandedRowIndex] = useState<number | null>(null);
  const [expandedRowClosing, setExpandedRowClosing] = useState(false);
  const [showPaymentPanel, setShowPaymentPanel] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    setActiveRow(row);
  }, [row]);

  const fetchSummary = async () => {
    if (!row) return;
    try {
      const id = row.vendorId || row.customerId || row.id;
      if (!id) return;

      if (type === 'vendor') {
        const response = await getVendorCreditReport({ vendorId: id });
        if (response.vendors && response.vendors.length > 0) {
          setActiveRow(response.vendors[0]);
        }
      } else {
        const response = await getCustomerCreditReport({ customerId: id });
        if (response.customers && response.customers.length > 0) {
          setActiveRow(response.customers[0]);
        }
      }
      onUpdate?.();
    } catch (err) {
      console.error('Failed to fetch summary:', err);
    }
  };


  const fetchDetails = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setError(null);
      const entityId = type === 'vendor' ? (row?.vendorId || row?.id) : (row?.customerId || row?.id);
      if (!entityId) return;

      let data;
      if (type === 'vendor') {
        data = await getVendorCreditDetails(entityId, 'you_owe_vendor', 'open');
      } else {
        data = await getCustomerCreditDetails(entityId, 'customer_owes_you', 'open');
      }
      setDetails(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to fetch ${type} details`);
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    if (open && (row?.vendorId || row?.customerId || row?.id)) {
      fetchDetails();
    } else if (!open) {
      // Reset state when closing
      setDetails(null);
      setShowPaymentPanel(false);
      setExpandedRowIndex(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, type, row]);

  if (!open || !row) return null;

  const totalDueAmount = (details?.creditDetails || []).reduce(
    (sum, bill) => sum + (Number(bill.dueAmount) || 0),
    0
  );

  const handleBulkSettle = () => {
    if (showPaymentPanel) {
      // If already showing, trigger slide-out animation
      setIsClosing(true);
      setTimeout(() => {
        setShowPaymentPanel(false);
        setIsClosing(false);
      }, 400); // Match animation duration
    } else {
      // Show with slide-in animation
      setShowPaymentPanel(true);
    }
  };

  const handlePayNow = (index: number) => {
    if (expandedRowIndex === index) {
      // Close the expanded row with animation
      setExpandedRowClosing(true);
      setTimeout(() => {
        setExpandedRowIndex(null);
        setExpandedRowClosing(false);
      }, 400); // Match animation duration
    } else {
      // Open the row (close any other open row first)
      if (expandedRowIndex !== null) {
        setExpandedRowClosing(true);
        setTimeout(() => {
          setExpandedRowIndex(index);
          setExpandedRowClosing(false);
        }, 400);
      } else {
        setExpandedRowIndex(index);
      }
    }
  };

  const handlePaymentCancel = () => {
    setIsClosing(true);
    setTimeout(() => {
      setShowPaymentPanel(false);
      setIsClosing(false);
    }, 400); // Match animation duration
  };

  const handlePaymentSave = async (paymentData: PaymentData) => {

    if (!row) return;

    try {
      setLoading(true);
      const user = getUser();
      const now = new Date();

      let mappedMethod: string | undefined = paymentData.paymentMethod.toLowerCase();
      if (mappedMethod === 'cheque') mappedMethod = 'check';
      if (paymentData.paymentMethod === 'BOTH') mappedMethod = undefined;

      if (type === 'vendor') {
        const payload: BulkVendorPaymentRequest = {
          amount: paymentData.amount,
          paymentMethod: mappedMethod,
          paymentDate: now.toISOString().split('T')[0],
          paymentTime: now.toISOString(),
          vendorId: row.vendorId || row.id || '',
          remarks: paymentData.notes,
          transactionId: paymentData.transactionId,
          checkNumber: paymentData.chequeRefNo,
          upiId: paymentData.upiId,
          receiverName: paymentData.receiverName,
          receiverPhone: paymentData.receiverPhone,
          givenBy: user?.username || '',
          paymentMethods: paymentData.paymentMethods,
          paymentBreakdown: paymentData.paymentBreakdown
        };

        console.log('Submitting bulk vendor payment payload:', payload);
        await createBulkVendorPayment(payload);
      } else {
        const payload: BulkCustomerPaymentRequest = {
          customerId: row.customerId || row.id || '',
          amount: paymentData.amount,
          paymentMethod: mappedMethod,
          paymentDate: now.toISOString().split('T')[0],
          paymentTime: now.toISOString(),
          remarks: paymentData.notes,
          transactionId: paymentData.transactionId,
          checkNumber: paymentData.chequeRefNo,
          upiId: paymentData.upiId,
          receiverName: paymentData.receiverName,
          receiverPhone: paymentData.receiverPhone,
          givenBy: user?.username || '',
          givenByPhone: '',
          paymentMethods: paymentData.paymentMethods,
          paymentBreakdown: paymentData.paymentBreakdown
        };

        console.log('Submitting bulk customer payment payload:', payload);
        await createBulkCustomerPayment(payload);
      }

      await fetchDetails(false);
      await fetchSummary();

      setIsClosing(true);
      setTimeout(() => {
        setShowPaymentPanel(false);
        setIsClosing(false);
        setExpandedRowIndex(null);
      }, 400);
    } catch (err) {
      console.error('Error saving bulk payment:', err);
      setError(err instanceof Error ? err.message : 'Failed to save bulk payment');
    } finally {
      setLoading(false);
    }
  };

  const handleIndividualPaymentSave = async (paymentData: PaymentData, billIndex: number) => {

    const bill = details?.creditDetails?.[billIndex];
    if (!bill || !row) return;

    try {
      setLoading(true);
      const user = getUser();
      const now = new Date();

      let mappedMethod: string | undefined = paymentData.paymentMethod.toLowerCase();
      if (mappedMethod === 'cheque') mappedMethod = 'check';
      if (paymentData.paymentMethod === 'BOTH') mappedMethod = undefined;

      const billId = (bill as VendorCreditDetailsResponse['creditDetails'][0]).id || (bill as VendorCreditDetailsResponse['creditDetails'][0]).purchaseInvoiceId || (bill as CustomerCreditDetailsResponse['creditDetails'][0]).salesInvoiceId || '';

      if (type === 'vendor') {
        const payload: VendorPaymentRequest = {
          amount: paymentData.amount,
          paymentMethod: mappedMethod,
          paymentDate: now.toISOString().split('T')[0],
          paymentTime: now.toISOString(),
          vendorId: row.vendorId || row.id || '',
          purchaseInvoiceId: billId,
          vendorName: row.vendorName || row.name,
          vendorCode: row.vendorCode,
          vendorPhone: row.phoneNumber || row.phone,
          receiverName: paymentData.receiverName,
          receiverPhone: paymentData.receiverPhone,
          remarks: paymentData.notes,
          transactionId: paymentData.transactionId,
          checkNumber: paymentData.chequeRefNo,
          upiId: paymentData.upiId,
          givenBy: user?.username || '',
          givenByPhone: '',
          paymentMethods: paymentData.paymentMethods,
          paymentBreakdown: paymentData.paymentBreakdown,
        };

        console.log('Submitting vendor payment payload:', payload);
        await createVendorPayment(payload);
      } else {
        const payload: CustomerPaymentRequest = {
          amount: paymentData.amount,
          paymentMethod: mappedMethod,
          paymentDate: now.toISOString().split('T')[0],
          paymentTime: now.toISOString(),
          customerId: row.customerId || row.id || '',
          salesInvoiceId: billId,
          customerName: row.customerName || row.name || '',
          customerPhone: row.phoneNumber || row.phone || '',
          receiverName: paymentData.receiverName,
          receiverPhone: paymentData.receiverPhone,
          remarks: paymentData.notes,
          transactionId: paymentData.transactionId,
          checkNumber: paymentData.chequeRefNo,
          upiId: paymentData.upiId,
          givenBy: user?.username || '',
          givenByPhone: '',
          paymentMethods: paymentData.paymentMethods,
          paymentBreakdown: paymentData.paymentBreakdown,
        };

        console.log('Submitting customer payment payload:', payload);
        await createCustomerPayment(payload);
      }

      // Refresh details after successful payment
      await fetchDetails(false);
      await fetchSummary();

      setExpandedRowClosing(true);
      setTimeout(() => {
        setExpandedRowIndex(null);
        setExpandedRowClosing(false);
      }, 400);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ fontFamily: 'DM Sans' }}>
      <div className="absolute inset-0 bg-black opacity-30" onClick={onClose}></div>
      <div
        className="relative bg-white z-10"
        style={{
          borderRadius: '50px',
          width: '1107px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none'
        }}
      >
        {/* Close button - positioned at x:1031, y:34 */}
        <button
          onClick={onClose}
          className="absolute z-20"
          style={{
            left: '1031px',
            top: '34px',
            width: '32px',
            height: '32px'
          }}
        >
          <Image src="/close-square.svg" alt="Close" width={32} height={32} />
        </button>

        {/* Scrollable wrapper */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            paddingRight: '15px',
            marginRight: '15px',
            marginBottom: '15px',
            marginLeft: '15px'
          }}
          className="hide-scrollbar"
        >
          <style jsx>{`
            .hide-scrollbar {
              scrollbar-width: none;
              -ms-overflow-style: none;
            }
            .hide-scrollbar::-webkit-scrollbar {
              display: none;
              width: 0;
              height: 0;
            }
            @keyframes slideInFromRight {
              from {
                transform: translateX(100%);
                opacity: 0;
              }
              to {
                transform: translateX(0);
                opacity: 1;
              }
            }
            @keyframes slideOutToRight {
              from {
                transform: translateX(0);
                opacity: 1;
              }
              to {
                transform: translateX(100%);
                opacity: 0;
              }
            }
          `}</style>
          {/* Main content container */}
          <div
            style={{
              padding: '92px 30px 40px 15px',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {/* Inner content with gap:48px, centered */}
            <div className="flex flex-col items-center" style={{ gap: '48px', padding: '0 44.5px', marginLeft: '70px', marginRight: '44.5px' }}>
              {/* Frame 376 - width: 1018px with gap: 28px */}
              <div className="flex flex-col" style={{ width: '1018px', gap: '28px' }}>
                {/* Frame 377 - Title and Button Row */}
                <div className="flex justify-between items-stretch" style={{ gap: '10px' }}>
                  {/* Title - width: 692px */}
                  <h2
                    className="text-[#1E293B] font-bold tracking-[-0.02em]"
                    style={{
                      fontFamily: 'DM Sans',
                      fontSize: '24px',
                      lineHeight: '1em',
                      width: '692px'
                    }}
                  >
                    {type === 'vendor' ? 'Vendor Credit Overview' : 'Customer Credit Overview'}
                  </h2>
                  {/* Bulk Settle Button - width: 144px */}
                  <div style={{ width: '144px', gap: '10px' }}>
                    <button
                      onClick={handleBulkSettle}
                      className="flex justify-center items-center w-full"
                      style={{
                        padding: '10px 32px',
                        backgroundColor: '#10B981',
                        borderRadius: '27px',
                        gap: '8px',
                        cursor: 'pointer'
                      }}
                    >
                      <span
                        className="text-[#F6F7FB] font-semibold tracking-[-0.02em]"
                        style={{
                          fontFamily: 'DM Sans',
                          fontSize: '16px',
                          lineHeight: '1.25em'
                        }}
                      >
                        Bulk Settle
                      </span>
                    </button>
                  </div>
                </div>

                {/* Payment Settlement Panel - slides from right */}
                {showPaymentPanel && (
                  <div
                    style={{
                      width: '1018px',
                      animation: isClosing ? 'slideOutToRight 0.4s ease-out' : 'slideInFromRight 0.4s ease-out',
                      maxHeight: isClosing ? '0' : '2000px',
                      transition: 'max-height 0.4s ease-out',
                      overflow: 'hidden',
                      marginBottom: '0px'
                    }}
                  >
                    <BulkPaymentSettlement
                      totalAmountDue={totalDueAmount}
                      onCancel={handlePaymentCancel}
                      onSave={handlePaymentSave}
                      isSaving={loading}
                    />
                  </div>
                )}

                {/* Frame 375 - Three Cards Row */}
                <div className="flex items-center" style={{ gap: '44px' }}>
                  {/* Vendor Card - width: 346px, height: 110px (from Figma Small_Earnings frame) */}
                  <div
                    className="flex items-center"
                    style={{
                      width: '346px',
                      height: '110px',
                      padding: '16px 24px',
                      gap: '24px',
                      backgroundColor: '#EEF2FF',
                      borderLeft: '8px solid #4F46E5',
                      borderRadius: '4px'
                    }}
                  >
                    {/* Icon - 56x56 */}
                    <Image src="/vendor_icon.svg" alt="Vendor" width={56} height={56} />
                    {/* Text group - width: 181px, height: 78px */}
                    <div className="flex flex-col" style={{ width: '181px', height: '78px', gap: '2px' }}>
                      <span
                        className="text-[#64748B] font-medium tracking-[-0.02em]"
                        style={{
                          fontFamily: 'DM Sans',
                          fontSize: '14px',
                          lineHeight: '1.7142857142857142em',
                          height: '23px'
                        }}
                      >
                        {type === 'vendor' ? (activeRow?.vendorCode || activeRow?.vendorId || activeRow?.id) : (activeRow?.customerCode || activeRow?.customerId || activeRow?.id)}
                      </span>
                      <div style={{ width: '181px' }}>
                        <AutoSizeText
                          maxFontSize={23}
                          minFontSize={14}
                          className="text-[#1E293B] font-semibold tracking-[-0.02em]"
                        >
                          {String(activeRow?.vendorName || activeRow?.customerName || activeRow?.name || '')}
                        </AutoSizeText>
                      </div>
                      <span
                        className="text-[#64748B] font-medium tracking-[-0.02em]"
                        style={{
                          fontFamily: 'DM Sans',
                          fontSize: '14px',
                          lineHeight: '1.7142857142857142em',
                          height: '23px'
                        }}
                      >
                        {activeRow?.phoneNumber || activeRow?.phone}
                      </span>
                    </div>
                  </div>

                  {/* Total Paid Amount Card - width: 298px, height: 97px */}
                  <div
                    className="flex items-center"
                    style={{
                      width: '298px',
                      height: '97px',
                      padding: '20px',
                      gap: '18px',
                      backgroundColor: 'rgba(16, 185, 129, 0.05)',
                      borderRadius: '16px'
                    }}
                  >
                    {/* Icon with shadow */}
                    <div className="relative flex items-center justify-center" style={{ width: '56px', height: '56px' }}>
                      <div
                        className="absolute inset-0"
                        style={{
                          backgroundColor: 'rgba(16, 185, 129, 0.1)',
                          borderRadius: '50%'
                        }}
                      />
                      <Image src="/rupee-circle-green.svg" alt="Rupee" width={26} height={26} className="relative z-10" />
                    </div>
                    {/* Text - width: 158px, height: 54px */}
                    <div className="flex flex-col" style={{ width: '158px', height: '54px' }}>
                      <span
                        className="text-[#64748B] font-medium tracking-[-0.02em]"
                        style={{
                          fontFamily: 'DM Sans',
                          fontSize: '14px',
                          lineHeight: '1.7142857142857142em',
                          height: '23px'
                        }}
                      >
                        Total Paid Amount
                      </span>
                      <div
                        className="text-[#1E293B] font-bold tracking-[-0.02em]"
                        style={{
                          fontSize: '24px',
                          lineHeight: '1.3333333333333333em',
                          height: '31px',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <span style={{ fontFamily: 'Inter' }}>₹</span>
                        <span style={{ fontFamily: 'DM Sans' }}> {(activeRow?.totalPaidAmount || activeRow?.paidAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>

                  {/* Total Overdue Amount Card - width: 298px, height: 97px */}
                  <div
                    className="flex items-center"
                    style={{
                      width: '298px',
                      height: '97px',
                      padding: '20px',
                      gap: '18px',
                      backgroundColor: 'rgba(79, 70, 229, 0.06)',
                      borderRadius: '16px'
                    }}
                  >
                    {/* Icon with shadow */}
                    <div className="relative flex items-center justify-center" style={{ width: '56px', height: '56px' }}>
                      <div
                        className="absolute inset-0"
                        style={{
                          backgroundColor: 'rgba(79, 70, 229, 0.06)',
                          borderRadius: '50%'
                        }}
                      />
                      <Image src="/rupee-circle-red.svg" alt="Rupee" width={26} height={26} className="relative z-10" />
                    </div>
                    {/* Text - width: 158px, height: 54px */}
                    <div className="flex flex-col" style={{ width: '158px', height: '54px' }}>
                      <span
                        className="text-[#64748B] font-medium tracking-[-0.02em]"
                        style={{
                          fontFamily: 'DM Sans',
                          fontSize: '14px',
                          lineHeight: '1.7142857142857142em',
                          height: '23px'
                        }}
                      >
                        Total Overdue Amount
                      </span>
                      <div
                        className="text-[#1E293B] font-bold tracking-[-0.02em]"
                        style={{
                          fontSize: '24px',
                          lineHeight: '1.3333333333333333em',
                          height: '31px',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <span style={{ fontFamily: 'Inter' }}>₹</span>
                        <span style={{ fontFamily: 'DM Sans' }}> {totalDueAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Table Container with separate scroll */}
                <div
                  className="hide-scrollbar"
                  style={{
                    maxHeight: '600px',
                    overflowY: 'auto',
                    overflowX: 'hidden',
                    position: 'relative',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none'
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 24px' }}>
                    <colgroup>
                      {type === 'vendor' ? (
                        <>
                          <col style={{ width: '101px' }} />
                          <col style={{ width: '119px' }} />
                          <col style={{ width: '141px' }} />
                          <col style={{ width: '110px' }} />
                          <col style={{ width: '109px' }} />
                          <col style={{ width: '105px' }} />
                          <col style={{ width: '119px' }} />
                        </>
                      ) : (
                        <>
                          <col style={{ width: '150px' }} />
                          <col style={{ width: '150px' }} />
                          <col style={{ width: '150px' }} />
                          <col style={{ width: '150px' }} />
                          <col style={{ width: '150px' }} />
                          <col style={{ width: '119px' }} />
                        </>
                      )}
                    </colgroup>
                    <thead style={{ position: 'sticky', top: '0', backgroundColor: 'white', zIndex: '10' }}>
                      <tr>
                        <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent', paddingBottom: '6px' }}>
                          {type === 'vendor' ? 'Purchase Bill #' : 'Sale Invoice number'}
                        </th>
                        <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent', paddingBottom: '6px' }}>
                          <div className="flex items-center gap-2">
                            {type === 'vendor' ? 'Purchase Date' : 'Sale date'}
                            <ChevronDown style={{ width: '18px', height: '18px', color: '#94A3B8' }} />
                          </div>
                        </th>
                        {type === 'vendor' && (
                          <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent', paddingBottom: '6px' }}>
                            Purchase Date & Time
                          </th>
                        )}
                        <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent', paddingBottom: '6px' }}>
                          <div className="flex items-center gap-2">
                            Total amount
                            <ChevronDown style={{ width: '18px', height: '18px', color: '#94A3B8' }} />
                          </div>
                        </th>
                        <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent', paddingBottom: '6px' }}>
                          <div className="flex items-center gap-2">
                            Amount paid
                            <ChevronDown style={{ width: '18px', height: '18px', color: '#94A3B8' }} />
                          </div>
                        </th>
                        <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent', paddingBottom: '6px' }}>
                          <div className="flex items-center gap-2">
                            Due amount
                            <ChevronDown style={{ width: '18px', height: '18px', color: '#94A3B8' }} />
                          </div>
                        </th>
                        <th className="text-right text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent', paddingBottom: '6px', textAlign: 'right', paddingRight: '10px' }}>
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        [...Array(5)].map((_, i) => (
                          <tr key={i} style={{ height: '32px' }}>
                            <td className="py-2"><Shimmer width={80} height={16} /></td>
                            <td className="py-2"><Shimmer width={90} height={16} /></td>
                            {type === 'vendor' && (
                              <td className="py-2"><Shimmer width={100} height={16} /></td>
                            )}
                            <td className="py-2"><Shimmer width={100} height={16} /></td>
                            <td className="py-2"><Shimmer width={100} height={16} /></td>
                            <td className="py-2"><Shimmer width={100} height={16} /></td>
                            <td className="py-2">
                              <div className="flex justify-end gap-2">
                                <Shimmer width={24} height={24} borderRadius="50%" />
                                <Shimmer width={24} height={24} borderRadius="50%" />
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : error ? (
                        <tr>
                          <td colSpan={type === 'vendor' ? 7 : 6} className="py-20 text-center text-red-500">
                            {error}
                          </td>
                        </tr>
                      ) : details?.creditDetails?.length === 0 ? (
                        <tr>
                          <td colSpan={type === 'vendor' ? 7 : 6} className="py-20 text-center text-[#94A3B8]">
                            No bill-wise details found.
                          </td>
                        </tr>
                      ) : (
                        (details?.creditDetails || []).map((bill, index: number) => {
                          return (
                            <React.Fragment key={index}>
                              <tr style={{ height: '32px' }}>
                                <td className="text-[#1E293B] text-[14px] font-bold tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 700, verticalAlign: 'middle' }}>
                                  {getBillProperty(bill, 'purchaseBillNumber', 'salesBillNumber')}
                                </td>
                                <td className="text-[#1E293B] text-[14px] font-semibold tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 600, verticalAlign: 'middle' }}>
                                  {new Date(getBillProperty(bill, 'purchaseDate', 'salesDate') || '').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                </td>
                                {type === 'vendor' && (
                                  <td className="text-[#1E293B] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, verticalAlign: 'middle', whiteSpace: 'pre-line' }}>
                                    {getBillProperty(bill, 'purchaseEnteredDate', 'salesEnteredDate') ? new Date(getBillProperty(bill, 'purchaseEnteredDate', 'salesEnteredDate') || '').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                                    {'\n'}
                                    {getBillProperty(bill, 'purchaseEnteredTime', 'salesEnteredTime') ? new Date(getBillProperty(bill, 'purchaseEnteredTime', 'salesEnteredTime') || '').toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : ''}
                                  </td>
                                )}
                                <td className="text-[#1E293B] text-[14px] font-bold tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 700, verticalAlign: 'middle' }}>
                                  ₹ {bill.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                                <td className="text-[#10B981] text-[14px] font-bold tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 700, verticalAlign: 'middle' }}>
                                  ₹ {(bill.amountPaid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                                <td className="text-[#4F46E5] text-[14px] font-bold tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 700, verticalAlign: 'middle' }}>
                                  ₹ {bill.dueAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                                <td style={{ verticalAlign: 'middle', paddingRight: '10px' }}>
                                  <div className="flex justify-end items-center">
                                    <button
                                      onClick={() => handlePayNow(index)}
                                      className="flex justify-center items-center"
                                      style={{
                                        padding: '8px 16px',
                                        backgroundColor: '#10B981',
                                        borderRadius: '25px',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <span
                                        className="text-[#FFFFFF] font-semibold"
                                        style={{
                                          fontFamily: 'DM Sans',
                                          fontSize: '10px',
                                          lineHeight: '1.3020000457763672em',
                                          textAlign: 'center'
                                        }}
                                      >
                                        {type === 'vendor' ? 'Pay Now' : 'Receive'}
                                      </span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                              {expandedRowIndex === index && (
                                <tr style={{
                                  transition: 'all 0.4s ease-out'
                                }}>
                                  <td colSpan={type === 'vendor' ? 7 : 6} style={{
                                    padding: '0'
                                  }}>
                                    <div
                                      style={{
                                        animation: expandedRowClosing ? 'slideOutToRight 0.4s ease-out' : 'slideInFromRight 0.4s ease-out',
                                        transformOrigin: 'top',
                                        maxHeight: expandedRowClosing ? '0' : '2000px',
                                        transition: 'max-height 0.4s ease-out',
                                        overflow: 'hidden'
                                      }}
                                    >
                                      <div style={{ padding: '24px 0' }}>
                                        <BulkPaymentSettlement
                                          totalAmountDue={bill.dueAmount}
                                          settlementInvoiceId={getBillProperty(bill, 'purchaseBillNumber', 'salesBillNumber') || ''}
                                          onCancel={() => {
                                            setExpandedRowClosing(true);
                                            setTimeout(() => {
                                              setExpandedRowIndex(null);
                                              setExpandedRowClosing(false);
                                            }, 400);
                                          }}
                                          onSave={(paymentData) => handleIndividualPaymentSave(paymentData, index)}
                                          isSaving={loading}
                                        />
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div> {/* Close main content div */}
        </div> {/* Close scrollable wrapper */}
      </div>
    </div>
  );
};

export default VendorOverviewModal;
