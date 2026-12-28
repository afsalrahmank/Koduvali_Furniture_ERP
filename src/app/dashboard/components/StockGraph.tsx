"use client";

import { useState, useEffect } from "react";
import { useDashboardContext } from '../context/DashboardContext';

interface StockGraphProps {
  className?: string;
  style?: React.CSSProperties;
}

interface StockData {
  in_stock_percent: number;
  low_stock_percent: number;
  low_stock_items_count: number;
  total_items: number;
}

export default function StockGraph({ className, style }: StockGraphProps) {
  const { dashboardData, isLoading: loading, error, fetchDashboardData } = useDashboardContext();

  // Transform API data to StockData format
  const data: StockData | null = dashboardData ? {
    in_stock_percent: dashboardData.inventory_summary.in_stock_percent,
    low_stock_percent: dashboardData.inventory_summary.low_stock_item_percent,
    low_stock_items_count: dashboardData.inventory_summary.low_stock_items_count,
    total_items: 0 // This will be calculated or can be fetched from stock status
  } : null;

  const handleRetry = () => {
    fetchDashboardData();
  };

  const DonutChart = ({ percentage, lowStockPercent }: { percentage: number; lowStockPercent: number }) => {
    const [animatedInStock, setAnimatedInStock] = useState(0);
    const [animatedLowStock, setAnimatedLowStock] = useState(0);

    const sqSize = 160;
    const strokeWidth = 16;
    const radius = (sqSize - strokeWidth) / 2;
    const viewBox = `0 0 ${sqSize} ${sqSize}`;
    const dashArray = radius * Math.PI * 2;

    // Animate on mount
    useEffect(() => {
      // First animate the green segment
      const inStockTimer = setTimeout(() => {
        setAnimatedInStock(percentage);
      }, 100);

      // Then animate the red segment after green is done
      const lowStockTimer = setTimeout(() => {
        setAnimatedLowStock(lowStockPercent);
      }, 1100); // Start after green animation (100ms delay + 1000ms animation)

      return () => {
        clearTimeout(inStockTimer);
        clearTimeout(lowStockTimer);
      };
    }, [percentage, lowStockPercent]);

    // Calculate dash offsets for each segment
    const inStockDashOffset = dashArray - (dashArray * animatedInStock) / 100;
    const lowStockDashOffset = dashArray - (dashArray * animatedLowStock) / 100;

    return (
      <div className="relative flex items-center justify-center" style={{ width: sqSize, height: sqSize }}>
        <svg width={sqSize} height={sqSize} viewBox={viewBox}>
          {/* Background circle */}
          <circle
            className="fill-transparent"
            cx={sqSize / 2}
            cy={sqSize / 2}
            r={radius}
            strokeWidth={`${strokeWidth}px`}
            stroke="#EEF2FF"
          />
          {/* Low stock segment (red) - drawn first as base layer, animates second */}
          <circle
            className="fill-transparent"
            cx={sqSize / 2}
            cy={sqSize / 2}
            r={radius}
            strokeWidth={`${strokeWidth}px`}
            stroke="#4F46E5"
            transform={`rotate(${(animatedInStock * 360) / 100 - 90} ${sqSize / 2} ${sqSize / 2})`}
            style={{
              strokeDasharray: dashArray,
              strokeDashoffset: lowStockDashOffset,
              strokeLinecap: 'round',
              transition: 'stroke-dashoffset 1s ease-out'
            }}
          />
          {/* In-stock segment (dark blue/green) - drawn on top, animates first */}
          <circle
            className="fill-transparent"
            cx={sqSize / 2}
            cy={sqSize / 2}
            r={radius}
            strokeWidth={`${strokeWidth}px`}
            stroke="#0F172A"
            transform={`rotate(-90 ${sqSize / 2} ${sqSize / 2})`}
            style={{
              strokeDasharray: dashArray,
              strokeDashoffset: inStockDashOffset,
              strokeLinecap: 'round',
              transition: 'stroke-dashoffset 1s ease-out'
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-0" style={{ marginTop: '-2px' }}>
          <span className="text-[40px] font-[700] text-[#0F172A] leading-none mb-0">{percentage}%</span>
          <span className="text-[16px] font-medium text-[#64748B] leading-none">In Stock</span>
        </div>
      </div>
    );
  };

  return (
    <div
      style={style}
      className={`bg-white rounded-[20px] p-4 lg:p-6 flex flex-col border border-gray-100 font-['DM_Sans'] w-full ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-[24px]">
        <h3 className="text-[17px] font-semibold text-[#1E293B]">Stock Status</h3>
      </div>

      {/* Body */}
      <div className="flex-grow flex flex-col items-center justify-center">
        {loading ? (
          <div className="flex flex-col items-center gap-[24px]">
            {/* Donut chart shimmer */}
            <div className="relative w-[160px] h-[160px] rounded-full animate-pulse">
              <div className="absolute inset-0 rounded-full border-[16px] border-gray-200"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-16 h-8 bg-gray-200 rounded mb-2"></div>
              </div>
            </div>
            {/* Text badge shimmer */}
            <div
              className="rounded-[10px] flex items-center justify-center px-[16px] animate-pulse"
              style={{ backgroundColor: '#F3F4F6', height: '32px', width: '220px' }}
            >
              <div className="h-3 bg-gray-300 rounded w-full"></div>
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
          <div className="flex flex-col items-center gap-[24px]">
            <DonutChart percentage={data.in_stock_percent} lowStockPercent={data.low_stock_percent} />
            <div
              className="text-center rounded-[10px] flex items-center justify-center px-[16px]"
              style={{ backgroundColor: '#EEF2FF', height: '32px' }}
            >
              <p className="text-[14px] font-medium text-[#4F46E5] leading-[2.2857]">
                <span className="font-[700]">{data.low_stock_items_count.toLocaleString('en-IN')}</span> items with &lt; 5 stock
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}