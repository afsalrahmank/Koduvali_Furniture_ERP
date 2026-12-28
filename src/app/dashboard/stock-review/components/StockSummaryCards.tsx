import React from 'react';
import Image from 'next/image';
import type { StockSummaryCard } from './types';
import Shimmer from './Shimmer';

interface Props {
  cards: StockSummaryCard[];
  loading?: boolean;
}

export function StockSummaryCards({ cards, loading }: Props) {
  if (!cards.length) return null;
  return (
    <div className="flex flex-wrap gap-6">
      {cards.map(card => (
        <div
          key={card.label}
          className="relative shadow-[0_10px_30px_rgba(15,23,42,0.05)]"
          style={{
            width: 337,
            height: 97,
            borderRadius: 20,
            background: card.background || '#FFFFFF',
            display: 'flex'
          }}
        >
          {/* Icon */}
          <div style={{ position: 'absolute', left: 17, top: 20, width: 56, height: 56 }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: card.accent }} />
            <div style={{ position: 'relative', zIndex: 1, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Image src={card.icon} alt={card.label} width={52} height={52} />
            </div>
          </div>
          {/* Text block */}
          <div style={{ position: 'absolute', left: 91, top: 20, width: 220, height: 54, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <span style={{
              fontFamily: 'DM Sans',
              fontWeight: 500,
              fontSize: 14,
              lineHeight: '24px',
              letterSpacing: '-0.02em',
              color: '#64748B'
            }}>{card.label}</span>
            {loading ? (
              <div className="pt-1">
                <Shimmer width={180} height={28} borderRadius={8} />
              </div>
            ) : (
              <span style={{
                fontFamily: 'DM Sans',
                fontWeight: 600,
                fontSize: 23,
                lineHeight: '32px',
                letterSpacing: '-0.02em',
                color: '#1E293B',
                whiteSpace: 'nowrap'
              }}>{card.value}</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
