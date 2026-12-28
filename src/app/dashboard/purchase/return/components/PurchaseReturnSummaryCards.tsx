'use client';

import React from 'react';
import Image from 'next/image';

interface PurchaseReturnSummaryCardsProps {
  totalReturnValue: number;
  amountRefunded: number;
  balanceDue: number;
}

export default function PurchaseReturnSummaryCards({
  totalReturnValue,
  amountRefunded,
  balanceDue,
}: PurchaseReturnSummaryCardsProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const cards: { icon: string; label: string; value: number }[] = [
    { icon: '/retunTotalIcon.svg', label: 'Total Return Value', value: totalReturnValue },
    { icon: '/amountRefunded.svg', label: 'Amount Refunded', value: amountRefunded },
    { icon: '/amountRefunded.svg', label: 'Balance Due from Vendor', value: balanceDue },
  ];

  return (
    <div className="flex flex-row gap-6 w-full flex-wrap">
      {cards.map(card => (
        <div key={card.label} className="relative bg-white rounded-2xl border border-[#EEF0F4] w-[343px] h-[97px] flex-shrink-0">
          <div className="absolute left-[17px] top-5 w-14 h-14">
            <Image src={card.icon} alt={card.label} width={56} height={56} className="w-full h-full" />
          </div>
          <div className="absolute left-[91px] top-5">
            <p
              className="text-[#64748B] mb-0 whitespace-nowrap"
              style={{
                fontFamily: 'DM Sans',
                fontStyle: 'normal',
                fontWeight: 500,
                fontSize: '14px',
                lineHeight: '24px',
                letterSpacing: '-0.02em',
              }}
            >
              {card.label}
            </p>
            <p
              className="text-[#1E293B] mt-0 whitespace-nowrap"
              style={{
                fontFamily: 'Inter',
                fontStyle: 'normal',
                fontWeight: 600,
                fontSize: '23px',
                lineHeight: '32px',
                letterSpacing: '-0.02em',
              }}
            >
              ₹{formatCurrency(card.value)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
