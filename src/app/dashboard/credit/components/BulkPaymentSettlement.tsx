"use client";

import React, { useState } from "react";
import Image from 'next/image';
import { CustomDateInput } from "@/components/CustomDateInput";

interface BulkPaymentSettlementProps {
  totalAmountDue: number;
  onCancel: () => void;
  onSave: (paymentData: PaymentData) => void;
  /** When provided, component behaves as single invoice settlement */
  settlementInvoiceId?: string; // pass only numeric/ID part (e.g. 00432)
  isSaving?: boolean;
}

export interface PaymentData {
  amount: number;
  receiverName: string;
  receiverPhone: string;
  paymentMethod: 'UPI' | 'Card' | 'Cash' | 'Cheque' | 'BOTH';
  paymentMethods?: string[];
  paymentBreakdown?: {
    method: string;
    amount: number;
    transactionId?: string;
    upiId?: string;
    checkNumber?: string;
    chequeDate?: string;
  }[];
  transactionId?: string;
  upiId?: string;
  chequeDate?: string;
  chequeRefNo?: string;
  notes: string;
}

const BulkPaymentSettlement: React.FC<BulkPaymentSettlementProps> = ({
  totalAmountDue,
  onCancel,
  onSave,
  settlementInvoiceId,
  isSaving = false,
}) => {
  const [paymentAmount, setPaymentAmount] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'Cash' | 'Cheque' | 'BOTH'>('UPI');
  const [upiTransactionId, setUpiTransactionId] = useState('');
  const [cardTransactionId, setCardTransactionId] = useState('');
  const [upiId, setUpiId] = useState('');
  const [chequeDate, setChequeDate] = useState('');
  const [chequeRefNo, setChequeRefNo] = useState('');
  const [notes, setNotes] = useState('');

  const [bothAmounts, setBothAmounts] = useState({
    cash: '',
    upi: '',
    card: '',
    check: ''
  });

  const handleWheel = (e: React.WheelEvent<HTMLInputElement>) => {
    e.currentTarget.blur();
  };

  const handleSave = () => {
    const totalAmount = paymentMethod === 'BOTH'
      ? Object.values(bothAmounts).reduce((sum, val) => sum + (parseFloat(val) || 0), 0)
      : parseFloat(paymentAmount) || 0;

    const paymentData: PaymentData = {
      amount: totalAmount,
      receiverName,
      receiverPhone,
      paymentMethod,
      notes
    };

    if (paymentMethod === 'BOTH') {
      const breakdown: PaymentData['paymentBreakdown'] = [];
      const methods: string[] = [];

      Object.entries(bothAmounts).forEach(([method, val]) => {
        const amt = parseFloat(val);
        if (amt > 0) {
          methods.push(method);
          const item: NonNullable<PaymentData['paymentBreakdown']>[number] = { method, amount: amt };
          if (method === 'upi') {
            item.upiId = upiId;
            item.transactionId = upiTransactionId;
          }
          if (method === 'card') item.transactionId = cardTransactionId;
          if (method === 'check') {
            item.checkNumber = chequeRefNo;
            item.chequeDate = chequeDate;
          }
          breakdown.push(item);
        }
      });

      paymentData.paymentMethods = methods;
      paymentData.paymentBreakdown = breakdown;
    } else {
      // Standardize breakdown for single payment methods
      const methodKey = paymentMethod.toLowerCase();
      const normalizedMethod = methodKey === 'cheque' ? 'check' : methodKey;

      const breakdownItem: NonNullable<PaymentData['paymentBreakdown']>[number] = {
        method: normalizedMethod,
        // Use component state 'paymentAmount'
        amount: parseFloat(paymentAmount) || 0
      };

      if (paymentMethod === 'UPI') {
        breakdownItem.upiId = upiId;
        breakdownItem.transactionId = upiTransactionId;
        // Keep top-level for backward compatibility/modal usage
        paymentData.upiId = upiId;
        paymentData.transactionId = upiTransactionId;
      } else if (paymentMethod === 'Card') {
        breakdownItem.transactionId = cardTransactionId;
        // Keep top-level for backward compatibility/modal usage
        paymentData.transactionId = cardTransactionId;
      } else if (paymentMethod === 'Cheque') {
        breakdownItem.checkNumber = chequeRefNo;
        breakdownItem.chequeDate = chequeDate;
        // Keep top-level for backward compatibility/modal usage
        paymentData.chequeDate = chequeDate;
        paymentData.chequeRefNo = chequeRefNo;
      }

      paymentData.paymentMethods = [normalizedMethod];
      paymentData.paymentBreakdown = [breakdownItem];
    }

    onSave(paymentData);
  };

  return (
    <div
      style={{
        fontFamily: 'DM Sans',
        padding: '16px 24px',
        backgroundColor: 'rgba(238, 242, 255, 0.2)',
        width: '1019px',
        minHeight: '400px',
        borderRadius: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
        paddingBottom: '40px'
      }}
    >
      {/* Title */}
      <h2
        style={{
          fontFamily: 'DM Sans',
          fontSize: '20px',
          fontWeight: 600,
          lineHeight: '1.2em',
          letterSpacing: '-0.02em',
          color: '#1E293B'
        }}
      >
        {settlementInvoiceId ? `Settle Payment for INV-${settlementInvoiceId}` : 'Bulk Payment Settlement'}
      </h2>

      {/* Total Amount Due Card - 285x97 */}
      <div
        style={{
          width: '285px',
          height: '97px',
          borderRadius: '16px',
          backgroundColor: 'rgba(79, 70, 229, 0.06)',
          display: 'flex',
          alignItems: 'center',
          padding: '20px',
          gap: '18px'
        }}
      >
        {/* Icon */}
        <div
          style={{
            width: '56px',
            height: '56px',
            position: 'relative'
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: 'rgba(79, 70, 229, 0.06)'
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: '15px',
              top: '16px',
              width: '26px',
              height: '26px'
            }}
          >
            <Image src="/rupee-circle-red.svg" alt="Rupee" width={26} height={26} style={{ position: 'relative', zIndex: 10 }} />
          </div>
        </div>

        {/* Text Content - 158x54 */}
        <div style={{ width: '158px', height: '54px', display: 'flex', flexDirection: 'column' }}>
          <span
            style={{
              fontFamily: 'DM Sans',
              fontSize: '14px',
              fontWeight: 500,
              lineHeight: '1.7142857142857142em',
              letterSpacing: '-0.02em',
              color: '#64748B',
              height: '23px'
            }}
          >
            Total Amount Due
          </span>
          <span
            style={{
              fontFamily: 'DM Sans',
              fontSize: '24px',
              fontWeight: 700,
              lineHeight: '1.3333333333333333em',
              letterSpacing: '-0.02em',
              color: '#1E293B',
              height: '31px',
              whiteSpace: 'nowrap'
            }}
          >
            ₹ {totalAmountDue.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Form Fields Container */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Payment Amount - width: 473px, height: 79px */}
        <div style={{ width: '473px', height: '79px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label
            style={{
              fontFamily: 'DM Sans',
              fontSize: '16px',
              fontWeight: 600,
              lineHeight: '1.3020000457763672em',
              letterSpacing: '-0.02em',
              color: '#0F172A',
              height: '27px'
            }}
          >
            Payment Amount
          </label>
          <div
            style={{
              height: '48px',
              borderRadius: '12px',
              backgroundColor: 'rgba(217, 217, 217, 0.16)',
              display: 'flex',
              alignItems: 'center',
              padding: '0 24px'
            }}
          >
            <input
              type="number"
              placeholder="Enter the amount paid"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              onWheel={handleWheel}
              style={{
                fontFamily: 'DM Sans',
                fontSize: '16px',
                fontWeight: 400,
                lineHeight: '1.3020000457763672em',
                color: '#0F172A',
                backgroundColor: 'transparent',
                border: 'none',
                outline: 'none',
                width: '100%'
              }}
            />
          </div>
        </div>

        {/* Receiver Name and Phone Row */}
        <div style={{ display: 'flex', gap: '24px' }}>
          {/* Payment Receiver Name - width: 473px, height: 79px */}
          <div style={{ width: '473px', height: '79px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label
              style={{
                fontFamily: 'DM Sans',
                fontSize: '16px',
                fontWeight: 600,
                lineHeight: '1.3020000457763672em',
                letterSpacing: '-0.02em',
                color: '#0F172A',
                height: '27px'
              }}
            >
              Payment Receiver Name
            </label>
            <div
              style={{
                height: '48px',
                borderRadius: '12px',
                backgroundColor: 'rgba(217, 217, 217, 0.16)',
                display: 'flex',
                alignItems: 'center',
                padding: '0 24px'
              }}
            >
              <input
                type="text"
                placeholder="Enter the receiver name"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                style={{
                  fontFamily: 'DM Sans',
                  fontSize: '16px',
                  fontWeight: 400,
                  lineHeight: '1.3020000457763672em',
                  color: '#0F172A',
                  backgroundColor: 'transparent',
                  border: 'none',
                  outline: 'none',
                  width: '100%'
                }}
              />
            </div>
          </div>

          {/* Receiver Phone Number - width: 473px, height: 79px */}
          <div style={{ width: '473px', height: '79px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label
              style={{
                fontFamily: 'DM Sans',
                fontSize: '16px',
                fontWeight: 600,
                lineHeight: '1.3020000457763672em',
                letterSpacing: '-0.02em',
                color: '#0F172A',
                height: '27px'
              }}
            >
              Receiver Phone number
            </label>
            <div
              style={{
                height: '48px',
                borderRadius: '12px',
                backgroundColor: 'rgba(217, 217, 217, 0.16)',
                display: 'flex',
                alignItems: 'center',
                padding: '0 24px'
              }}
            >
              <input
                type="tel"
                placeholder="Enter the receiver phone number"
                value={receiverPhone}
                onChange={(e) => setReceiverPhone(e.target.value)}
                style={{
                  fontFamily: 'DM Sans',
                  fontSize: '16px',
                  fontWeight: 400,
                  lineHeight: '1.3020000457763672em',
                  color: '#0F172A',
                  backgroundColor: 'transparent',
                  border: 'none',
                  outline: 'none',
                  width: '100%'
                }}
              />
            </div>
          </div>
        </div>

        {/* Payment Method and Conditional Fields Row */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Payment Method Selector */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label
              style={{
                fontFamily: 'DM Sans',
                fontSize: '16px',
                fontWeight: 600,
                color: '#0F172A',
              }}
            >
              Payment Method
            </label>
            <div style={{ display: 'flex', gap: '12px' }}>
              {(['UPI', 'Card', 'Cash', 'Cheque', 'BOTH'] as const).map((method) => (
                <button
                  key={method}
                  onClick={() => setPaymentMethod(method)}
                  style={{
                    fontFamily: 'DM Sans',
                    fontSize: '16px',
                    fontWeight: 600,
                    padding: '11px 16px',
                    borderRadius: '12px',
                    border: `0.5px solid ${paymentMethod === method ? '#4F46E5' : 'rgba(79, 70, 229, 0.5)'}`,
                    backgroundColor: paymentMethod === method ? '#4F46E5' : 'rgba(79, 70, 229, 0.05)',
                    color: paymentMethod === method ? '#FFFFFF' : '#4F46E5',
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          {/* Conditional Fields Based on Payment Method */}
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '16px 24px', border: '1px solid #E9EDF7', width: '970px' }}>
            {paymentMethod === 'BOTH' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Cash Row */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <label style={{ width: '120px', fontSize: '14px', fontWeight: 600 }}>Cash Amount</label>
                    <input
                      type="number"
                      value={bothAmounts.cash}
                      onChange={e => setBothAmounts({ ...bothAmounts, cash: e.target.value })}
                      onWheel={handleWheel}
                      placeholder="0.00"
                      style={{ width: '300px', height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7', backgroundColor: '#F8FAFC', outline: 'none' }}
                    />
                  </div>
                </div>

                <div style={{ width: '100%', height: '1px', backgroundColor: '#E9EDF7' }} />

                {/* UPI Row */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <label style={{ width: '120px', fontSize: '14px', fontWeight: 600 }}>UPI Amount</label>
                    <input
                      type="number"
                      value={bothAmounts.upi}
                      onChange={e => setBothAmounts({ ...bothAmounts, upi: e.target.value })}
                      onWheel={handleWheel}
                      placeholder="0.00"
                      style={{ width: '300px', height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7', backgroundColor: '#F8FAFC', outline: 'none' }}
                    />
                  </div>
                  {parseFloat(bothAmounts.upi) > 0 && (
                    <div style={{ display: 'flex', gap: '16px', marginLeft: '140px' }}>
                      <input
                        type="text"
                        value={upiId}
                        onChange={e => setUpiId(e.target.value)}
                        placeholder="Enter UPI ID"
                        style={{ width: '300px', height: '40px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7', fontSize: '14px' }}
                      />
                      <input
                        type="text"
                        value={upiTransactionId}
                        onChange={e => setUpiTransactionId(e.target.value)}
                        placeholder="Enter Transaction ID"
                        style={{ width: '300px', height: '40px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7', fontSize: '14px', outline: 'none' }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ width: '100%', height: '1px', backgroundColor: '#E9EDF7' }} />

                {/* Card Row */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <label style={{ width: '120px', fontSize: '14px', fontWeight: 600 }}>Card Amount</label>
                    <input
                      type="number"
                      value={bothAmounts.card}
                      onChange={e => setBothAmounts({ ...bothAmounts, card: e.target.value })}
                      onWheel={handleWheel}
                      placeholder="0.00"
                      style={{ width: '300px', height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7', backgroundColor: '#F8FAFC', outline: 'none' }}
                    />
                  </div>
                  {parseFloat(bothAmounts.card) > 0 && (
                    <div style={{ display: 'flex', gap: '16px', marginLeft: '140px' }}>
                      <input
                        type="text"
                        value={cardTransactionId}
                        onChange={e => setCardTransactionId(e.target.value)}
                        placeholder="Enter Transaction ID"
                        style={{ width: '300px', height: '40px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7', fontSize: '14px', outline: 'none' }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ width: '100%', height: '1px', backgroundColor: '#E9EDF7' }} />

                {/* Cheque Row */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <label style={{ width: '120px', fontSize: '14px', fontWeight: 600 }}>Cheque Amount</label>
                    <input
                      type="number"
                      value={bothAmounts.check}
                      onChange={e => setBothAmounts({ ...bothAmounts, check: e.target.value })}
                      onWheel={handleWheel}
                      placeholder="0.00"
                      style={{ width: '300px', height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7', backgroundColor: '#F8FAFC', outline: 'none' }}
                    />
                  </div>
                  {parseFloat(bothAmounts.check) > 0 && (
                    <div style={{ display: 'flex', gap: '16px', marginLeft: '140px' }}>
                      <CustomDateInput
                        value={chequeDate}
                        onChange={e => setChequeDate(e.target.value)}
                        style={{ width: '220px', height: '40px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7', fontSize: '14px', outline: 'none' }}
                      />
                      <input
                        type="text"
                        value={chequeRefNo}
                        onChange={e => setChequeRefNo(e.target.value)}
                        placeholder="Enter Cheque Ref No."
                        style={{ width: '300px', height: '40px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7', fontSize: '14px', outline: 'none' }}
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '14px', fontWeight: 600 }}>Amount</label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    onWheel={handleWheel}
                    placeholder="Enter amount"
                    style={{ width: '400px', height: '48px', padding: '0 20px', borderRadius: '12px', border: '1px solid #E9EDF7', backgroundColor: '#F8FAFC', outline: 'none' }}
                  />
                </div>

                {paymentMethod === 'UPI' && (
                  <div style={{ display: 'flex', gap: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '14px', fontWeight: 600 }}>UPI ID</label>
                      <input type="text" value={upiId} onChange={e => setUpiId(e.target.value)} placeholder="Enter UPI ID" style={{ width: '300px', height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '14px', fontWeight: 600 }}>Transaction ID</label>
                      <input type="text" value={upiTransactionId} onChange={e => setUpiTransactionId(e.target.value)} placeholder="Enter Transaction ID" style={{ width: '300px', height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7', outline: 'none' }} />
                    </div>
                  </div>
                )}

                {paymentMethod === 'Card' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '14px', fontWeight: 600 }}>Transaction ID</label>
                    <input type="text" value={cardTransactionId} onChange={e => setCardTransactionId(e.target.value)} placeholder="Enter Transaction ID" style={{ width: '300px', height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7', outline: 'none' }} />
                  </div>
                )}

                {paymentMethod === 'Cheque' && (
                  <div style={{ display: 'flex', gap: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '14px', fontWeight: 600 }}>Cheque Date</label>
                      <CustomDateInput value={chequeDate} onChange={e => setChequeDate(e.target.value)} style={{ width: '220px', height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '14px', fontWeight: 600 }}>Cheque Ref No.</label>
                      <input type="text" value={chequeRefNo} onChange={e => setChequeRefNo(e.target.value)} placeholder="Enter Ref No." style={{ width: '220px', height: '44px', padding: '0 16px', borderRadius: '10px', border: '1px solid #E9EDF7' }} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label
            style={{
              fontFamily: 'DM Sans',
              fontSize: '16px',
              fontWeight: 600,
              color: '#0F172A',
            }}
          >
            Notes
          </label>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '970px', gap: '20px' }}>
            <textarea
              placeholder="Notes (If any)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              style={{
                width: '473px',
                height: '87px',
                borderRadius: '12px',
                backgroundColor: 'rgba(217, 217, 217, 0.16)',
                padding: '12px 24px',
                fontFamily: 'DM Sans',
                fontSize: '16px',
                border: 'none',
                outline: 'none',
                resize: 'none'
              }}
            />

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '16px' }}>
              <button
                onClick={onCancel}
                disabled={isSaving}
                style={{
                  padding: '10px 32px',
                  borderRadius: '27px',
                  backgroundColor: 'rgba(148, 163, 184, 0.2)',
                  color: '#94A3B8',
                  border: 'none',
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  fontWeight: 600,
                  opacity: isSaving ? 0.6 : 1
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                style={{
                  padding: '10px 32px',
                  borderRadius: '27px',
                  backgroundColor: isSaving ? '#9CA3AF' : '#4F46E5',
                  color: '#F6F7FB',
                  border: 'none',
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {isSaving ? 'Saving...' : 'Save Payment'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BulkPaymentSettlement;
