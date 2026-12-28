'use client';

import React from 'react';
import Image from 'next/image';
import type { ReportPaymentCard } from './types';

import { AutoSizeText } from './AutoSizeText';

interface ReportPaymentCardsProps {
  cards: ReportPaymentCard[];
  loading?: boolean;
}

export function ReportPaymentCards({ cards, loading }: ReportPaymentCardsProps) {
  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex h-[97px] w-full items-center gap-5 rounded-2xl bg-white px-6 py-5 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
            <div className="h-14 w-14 rounded-full flex-shrink-0 shimmer-effect" />
            <div className="flex flex-col gap-2 flex-1">
              <div className="h-4 w-24 rounded shimmer-effect" />
              <div className="h-6 w-32 rounded shimmer-effect" />
              <div className="h-3 w-20 rounded shimmer-effect" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!cards.length) return null;

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="relative flex h-[97px] w-full rounded-2xl shadow-[0_10px_30px_rgba(15,23,42,0.05)]"
          style={{ backgroundColor: card.background || '#FFFFFF' }}
        >
          <div className="flex w-full items-center gap-4 px-4 py-5">
            <div className="relative h-14 w-14 flex-shrink-0">
              <div className="absolute inset-0 rounded-full" style={{ backgroundColor: card.accent }} />
              <Image src={card.icon} alt={card.label} width={56} height={56} className="relative z-10" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1 overflow-hidden pr-2">
              <span className="font-[500] text-[14px] leading-6 text-[#64748B] whitespace-nowrap overflow-hidden text-ellipsis">{card.label}</span>
              <AutoSizeText maxFontSize={23} minFontSize={12}>{card.value}</AutoSizeText>
              {card.subtext && <span className="text-[12px] text-[#94A3B8] whitespace-nowrap overflow-hidden text-ellipsis">{card.subtext}</span>}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}


