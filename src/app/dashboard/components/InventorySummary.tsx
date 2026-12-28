"use client";

import Image from 'next/image';
import { useDashboardContext } from '../context/DashboardContext';
import ShimmerLoader from './ShimmerLoader';

interface InventorySummaryProps {
  className?: string;
  style?: React.CSSProperties;
}

export default function InventorySummary({ className, style }: InventorySummaryProps) {
  const { dashboardData, isLoading: loading, error, fetchDashboardData } = useDashboardContext();
  const data = dashboardData?.inventory_summary;

  return (
    <div
      style={{
        ...style,
      }}
      className={`bg-white rounded-[20px] p-5 sm:p-6 w-full flex flex-col gap-6 relative border border-gray-100 ${className || ''}`}
    >
      <h3 className="font-bold text-[20px] leading-[32px] text-[#1E293B] font-dm-sans tracking-tight">
        Inventory Summary
      </h3>

      <div className="flex flex-col gap-4">
        {/* Card 1: Stock Amount */}
        <div className="bg-white rounded-[16px] p-4 flex items-center border border-gray-50 w-full">
          <div className="flex-shrink-0 w-[46px] h-[46px] bg-[#EEF2FF] rounded-full flex items-center justify-center mr-4">
            <Image src="/stockAmountIcon.svg" alt="Stock Amount" width={20} height={20} />
          </div>
          <div className="flex-grow min-w-0">
            <div className="text-[14px] font-medium leading-[20px] text-[#64748B] font-dm-sans tracking-tight truncate">
              Stock Amount
            </div>
            {loading ? (
              <ShimmerLoader width="100px" height="24px" />
            ) : (
              <div className="text-[17px] font-bold leading-[28px] text-[#1E293B] font-inter tracking-tight truncate">
                {data ? `₹ ${data.stock_amount.toLocaleString('en-IN')}` : '—'}
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Stock Sale Amount */}
        <div className="bg-white rounded-[16px] p-4 flex items-center border border-gray-50 w-full">
          <div className="flex-shrink-0 w-[46px] h-[46px] bg-[#EEF2FF] rounded-full flex items-center justify-center mr-4">
            <Image src="/stockSaleAmount.svg" alt="Stock Sale Amount" width={20} height={20} />
          </div>
          <div className="flex-grow min-w-0">
            <div className="text-[14px] font-medium leading-[20px] text-[#64748B] font-dm-sans tracking-tight truncate">
              Stock Sale Amount
            </div>
            {loading ? (
              <ShimmerLoader width="100px" height="24px" />
            ) : (
              <div className="text-[17px] font-bold leading-[28px] text-[#1E293B] font-inter tracking-tight truncate">
                {data ? `₹ ${data.stock_sale_amount.toLocaleString('en-IN')}` : '—'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Error message */}
      {error && !loading && (
        <div className="text-[10px] text-[#EF4444] text-center mt-auto pt-2 font-dm-sans">
          {error}
          <button
            onClick={fetchDashboardData}
            className="ml-1 text-blue-600 hover:text-blue-800 underline"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
