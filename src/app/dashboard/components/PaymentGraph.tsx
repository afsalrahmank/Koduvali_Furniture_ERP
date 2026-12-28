"use client";

import { Settings2 } from 'lucide-react';
import { useDashboardContext } from '../context/DashboardContext';

interface PaymentGraphProps {
  className?: string;
  style?: React.CSSProperties;
}

interface PaymentData {
  cash_amount: number;
  cheque_amount: number;
  upi_amount: number;
  total_amount: number;
}

export default function PaymentGraph({ className, style }: PaymentGraphProps) {
  const { dashboardData, isLoading: loading, error, fetchDashboardData } = useDashboardContext();

  // Transform API data to PaymentData format
  const data: PaymentData | null = dashboardData ? {
    cash_amount: dashboardData.payment_details.cash_amount,
    cheque_amount: dashboardData.payment_details.cheque_amount,
    upi_amount: dashboardData.payment_details.upi_amount,
    total_amount: dashboardData.payment_details.total_amount
  } : null;

  const handleRetry = () => {
    fetchDashboardData();
  };

  const ProgressBar = ({ data }: { data: PaymentData }) => {
    const total = data.total_amount;
    if (total === 0) {
      return <div className="h-[23px] bg-gray-200 rounded-full"></div>;
    }
    const cashWidth = (data.cash_amount / total) * 100;
    const upiWidth = (data.upi_amount / total) * 100;
    const chequeWidth = (data.cheque_amount / total) * 100;

    return (
      <div className="flex h-[23px] w-full rounded-full overflow-hidden gap-[4px]">
        <div
          style={{ width: `${cashWidth}%`, backgroundColor: '#4F46E5' }}
          className="rounded-l-full"
        ></div>
        <div
          style={{ width: `${upiWidth}%`, backgroundColor: '#0F172A' }}
        ></div>
        <div
          style={{ width: `${chequeWidth}%`, backgroundColor: '#10B981' }}
          className="rounded-r-full"
        ></div>
      </div>
    );
  };

  return (
    <div
      style={style}
      className={`bg-white rounded-[20px] p-4 lg:p-6 flex flex-col border border-gray-100 w-full ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-[24px]">
        <h3 className="text-[17px] font-semibold text-[#1E293B]">Payment Status</h3>
        <button
          className="w-[37px] h-[37px] rounded-[10px] flex items-center justify-center"
          style={{ backgroundColor: '#EEF2FF66' }}
        >
          <Settings2 size={20} color="#4F46E533" strokeOpacity={0.2} stroke="#4F46E5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-grow flex flex-col justify-center">
        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div>
              <div className="h-8 bg-gray-200 rounded w-48 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-32"></div>
            </div>
            <div className="h-[23px] bg-gray-200 rounded-full"></div>
            <div className="space-y-3">
              <div className="h-6 bg-gray-200 rounded"></div>
              <div className="h-6 bg-gray-200 rounded"></div>
              <div className="h-6 bg-gray-200 rounded"></div>
            </div>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="text-red-500 mb-2">⚠️</div>
            <p className="text-sm text-gray-600 mb-4">{error}</p>
            <button
              onClick={handleRetry}
              className="px-4 py-2 bg-black text-white rounded-lg text-sm hover:bg-gray-800 transition-colors"
            >
              Retry
            </button>
          </div>
        ) : data ? (
          <div className="space-y-4">
            {/* Total Amount */}
            <div>
              <p
                className="text-[27px] font-[700] text-[#1E293B] leading-[24px] tracking-[-0.02em] flex items-center"
                style={{ fontFamily: 'var(--font-inter)' }}
              >
                ₹ {data.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-[14px] font-medium text-[#94A3B8]">Received Amount</p>
            </div>

            {/* Progress Bar */}
            <ProgressBar data={data} />

            {/* Payment Breakdown */}
            <div className="space-y-3">
              <div className="flex items-center">
                <div className="flex items-center">
                  <div className="w-3.5 h-3.5 bg-[#4F46E5] rounded-full"></div>
                  <span className="text-[14px] font-medium text-[#94A3B8] ml-[15px]">Cash</span>
                </div>
                <div className="flex-1 border-t border-dashed border-gray-300 mx-[19.5px]"></div>
                <span className="text-[14px] font-medium text-[#94A3B8]"><span className="font-['Inter']">₹</span>{data.cash_amount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex items-center">
                <div className="flex items-center">
                  <div className="w-3.5 h-3.5 bg-[#0F172A] rounded-full"></div>
                  <span className="text-[14px] font-medium text-[#94A3B8] ml-[15px]">Online</span>
                </div>
                <div className="flex-1 border-t border-dashed border-gray-300 mx-[19.5px]"></div>
                <span className="text-[14px] font-medium text-[#94A3B8]"><span className="font-['Inter']">₹</span>{data.upi_amount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex items-center">
                <div className="flex items-center">
                  <div className="w-3.5 h-3.5 bg-[#10B981] rounded-full"></div>
                  <span className="text-[14px] font-medium text-[#94A3B8] ml-[15px]">Cheque</span>
                </div>
                <div className="flex-1 border-t border-dashed border-gray-300 mx-[19.5px]"></div>
                <span className="text-[14px] font-medium text-[#94A3B8]"><span className="font-['Inter']">₹</span>{data.cheque_amount.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}