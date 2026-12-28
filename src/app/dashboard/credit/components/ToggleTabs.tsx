"use client";

import Image from 'next/image';
import React from 'react';

interface ToggleTabsProps {
  active: 'vendor' | 'customer';
  onChange: (v: 'vendor' | 'customer') => void;
}

export const ToggleTabs: React.FC<ToggleTabsProps> = ({ active, onChange }) => {
  return (
    <div className="relative w-[307px] h-[41px] rounded-[10px] overflow-hidden">
      <div className="absolute inset-0 rounded-[10px]" style={{ background: 'rgba(238, 242, 255, 0.4)' }} />

      <div
        className="absolute top-0 left-0 w-[157px] h-[41px] transition-all duration-300 ease-in-out"
        style={{ transform: active === 'vendor' ? 'translateX(0)' : 'translateX(150px)', opacity: active === 'vendor' ? 1 : 0 }}
      >
        <Image src="/usersSwitchSelected.svg" alt="" width={156} height={41} className="w-full h-full" />
      </div>

      <div
        className="absolute top-0 right-0 w-[157px] h-[41px] transition-all duration-300 ease-in-out"
        style={{ transform: active === 'customer' ? 'translateX(0)' : 'translateX(-150px)', opacity: active === 'customer' ? 1 : 0 }}
      >
        <Image src="/rolesSwitchSelected.svg" alt="" width={156} height={41} className="w-full h-full" />
      </div>

      <div className="absolute inset-0 grid grid-cols-2">
        <button
          onClick={() => onChange('vendor')}
          className="relative z-[1] flex items-center justify-center"
          style={{
            fontFamily: 'DM Sans',
            fontWeight: active === 'vendor' ? 700 : 500,
            fontSize: '16px',
            lineHeight: '24px',
            letterSpacing: '-0.02em',
            color: active === 'vendor' ? '#F6F7FB' : '#1E293B'
          }}
        >
          Vendor
        </button>
        <button
          onClick={() => onChange('customer')}
          className="relative z-[1] flex items-center justify-center"
          style={{
            fontFamily: 'DM Sans',
            fontWeight: active === 'customer' ? 700 : 500,
            fontSize: '16px',
            lineHeight: '24px',
            letterSpacing: '-0.02em',
            color: active === 'customer' ? '#F6F7FB' : '#1E293B'
          }}
        >
          Customer
        </button>
      </div>
    </div>
  );
};

export default ToggleTabs;
