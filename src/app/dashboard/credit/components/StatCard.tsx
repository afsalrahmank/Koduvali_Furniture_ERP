"use client";

import Image from 'next/image';
import React from 'react';
import Shimmer from './Shimmer';

interface StatCardProps {
  icon: string;
  title: string;
  value: string | number;
  bg?: string;
  loading?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({ icon, title, value, bg, loading }) => {
  return (
    <div
      className={`rounded-[20px] flex items-center ${bg ?? 'bg-white'}`}
      style={{
        width: '343px',
        height: '97px',
        padding: '20px 17px'
      }}
    >
      <div style={{ width: '56px', height: '56px' }}>
        <Image src={icon} alt="" width={56} height={56} />
      </div>
      <div className="ml-[18px] flex flex-col">
        <span
          className="text-[#64748B] text-[14px] tracking-[-0.02em]"
          style={{
            fontFamily: 'DM Sans',
            fontWeight: 500,
            lineHeight: '1.7142857142857142em'
          }}
        >
          {title}
        </span>
        <div className="h-[31px] flex items-center">
          {loading ? (
            <Shimmer width={120} height={24} />
          ) : (
            <span
              className="text-[#1E293B] text-[23px] tracking-[-0.02em]"
              style={{
                fontFamily: 'Inter',
                fontWeight: 600,
                lineHeight: '1.391304347826087em'
              }}
            >
              {value}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatCard;
