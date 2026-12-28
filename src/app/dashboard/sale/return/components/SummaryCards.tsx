'use client';

import React from 'react';
import Image from 'next/image';

interface SummaryCardsProps {
  totalReturnValue: number;
  amountRefunded1: number;
  amountRefunded2: number;
}

export default function SummaryCards({
  totalReturnValue,
  amountRefunded1,
  amountRefunded2,
}: SummaryCardsProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <div className="flex flex-row gap-6 w-full flex-wrap">
      {/* Total Return Value Card - Small_Earnings: 343px x 97px */}
      <div className="relative bg-white rounded-2xl border border-[#EEF0F4] w-[343px] h-[97px] flex-shrink-0">
        {/* Icon - 56px x 56px */}
        <div className="absolute left-[17px] top-5 w-14 h-14">
          <Image
            src="/retunTotalIcon.svg"
            alt="Total Return Value"
            width={56}
            height={56}
            className="w-full h-full"
          />
        </div>
        
        {/* Text container - positioned at left: 91px, top: 20px */}
        <div className="absolute left-[91px] top-5">
          {/* Label - Total Return Value */}
          <p 
            className="text-[#64748B] mb-0"
            style={{
              fontFamily: 'DM Sans',
              fontStyle: 'normal',
              fontWeight: 500,
              fontSize: '14px',
              lineHeight: '24px',
              letterSpacing: '-0.02em',
              width: '117px',
              height: '22.58px',
            }}
          >
            Total Return Value
          </p>
          {/* Amount */}
          <p 
            className="text-[#1E293B] mt-0"
            style={{
              fontFamily: 'Inter',
              fontStyle: 'normal',
              fontWeight: 600,
              fontSize: '23px',
              lineHeight: '32px',
              letterSpacing: '-0.02em',
              width: '158px',
              height: '31px',
            }}
          >
            ₹{formatCurrency(totalReturnValue)}
          </p>
        </div>
      </div>

      {/* Amount Refunded Card 1 */}
      <div className="relative bg-white rounded-2xl border border-[#EEF0F4] w-[343px] h-[97px] flex-shrink-0">
        {/* Icon - 56px x 56px */}
        <div className="absolute left-[17px] top-5 w-14 h-14">
          <Image
            src="/amountRefunded.svg"
            alt="Amount Refunded"
            width={56}
            height={56}
            className="w-full h-full"
          />
        </div>
        
        {/* Text container */}
        <div className="absolute left-[91px] top-5">
          {/* Label - Amount refunded */}
          <p 
            className="text-[#64748B] mb-0"
            style={{
              fontFamily: 'DM Sans',
              fontStyle: 'normal',
              fontWeight: 500,
              fontSize: '14px',
              lineHeight: '24px',
              letterSpacing: '-0.02em',
              width: '117px',
              height: '22.58px',
            }}
          >
            Amount Refunded
          </p>
          {/* Amount */}
          <p 
            className="text-[#1E293B] mt-0"
            style={{
              fontFamily: 'Inter',
              fontStyle: 'normal',
              fontWeight: 600,
              fontSize: '23px',
              lineHeight: '32px',
              letterSpacing: '-0.02em',
              width: '158px',
              height: '31px',
            }}
          >
            ₹{formatCurrency(amountRefunded1)}
          </p>
        </div>
      </div>

      {/* No of Returns Card */}
      <div className="relative bg-white rounded-2xl border border-[#EEF0F4] w-[343px] h-[97px] flex-shrink-0">
        {/* Icon - 56px x 56px */}
        <div className="absolute left-[17px] top-5 w-14 h-14">
          <Image
            src="/amountRefunded.svg"
            alt="No of Returns"
            width={56}
            height={56}
            className="w-full h-full"
          />
        </div>
        
        {/* Text container */}
        <div className="absolute left-[91px] top-5">
          {/* Label - No of Returns */}
          <p 
            className="text-[#64748B] mb-0"
            style={{
              fontFamily: 'DM Sans',
              fontStyle: 'normal',
              fontWeight: 500,
              fontSize: '14px',
              lineHeight: '24px',
              letterSpacing: '-0.02em',
              width: '117px',
              height: '22.58px',
            }}
          >
            No of Returns
          </p>
          {/* Count */}
          <p 
            className="text-[#1E293B] mt-0"
            style={{
              fontFamily: 'Inter',
              fontStyle: 'normal',
              fontWeight: 600,
              fontSize: '23px',
              lineHeight: '32px',
              letterSpacing: '-0.02em',
              width: '158px',
              height: '31px',
            }}
          >
            {amountRefunded2}
          </p>
        </div>
      </div>
    </div>
  );
}

