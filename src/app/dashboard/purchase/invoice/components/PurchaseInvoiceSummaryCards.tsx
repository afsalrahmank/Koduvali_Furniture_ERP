'use client';

import React from 'react';
import Image from 'next/image';
import type { PurchaseInvoiceSummaryCard } from '../types/purchaseInvoiceTypes';

interface PurchaseInvoiceSummaryCardsProps {
  cards: PurchaseInvoiceSummaryCard[];
}

export function PurchaseInvoiceSummaryCards({ cards }: PurchaseInvoiceSummaryCardsProps) {
  return (
    <div className="flex flex-wrap gap-6">
      {cards.map((card, index) => (
        <div
          key={index}
          className="flex items-center gap-4 rounded-2xl p-4"
          style={{
            width: '337px',
            height: '97px',
            background: card.background,
          }}
        >
          <Image src={card.icon} alt={card.label} width={56} height={56} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-[500] text-[14px] leading-6 text-[#64748B] whitespace-nowrap">
              {card.label}
            </span>
            <span className="font-semibold text-[23px] leading-8 tracking-[-0.02em] text-[#1E293B]">
              {card.value}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
