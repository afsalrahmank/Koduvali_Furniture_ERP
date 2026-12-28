"use client";

import React, { useState } from 'react';
import { formatNumber } from '../services/dashboardApi';
import { useDashboardContext } from '../context/DashboardContext';
import ShimmerLoader from './ShimmerLoader';

interface TopSellingItemsProps {
  className?: string;
}

const TopSellingItems: React.FC<TopSellingItemsProps> = ({ className }) => {
  const { dashboardData, isLoading, error, fetchDashboardData } = useDashboardContext();
  const [showAll, setShowAll] = useState(false);

  const items = dashboardData?.top_selling_items || [];
  const displayedItems = showAll ? items : items.slice(0, 5);
  const hasMoreItems = items.length > 5;

  const handleRetry = () => {
    fetchDashboardData();
  };

  const toggleShowAll = () => {
    setShowAll(!showAll);
  };

  return (
    <div
      className={`bg-white rounded-[20px] border border-gray-100 w-full flex flex-col ${className || ''}`}
      style={{
        height: '323px',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 pt-5 pb-4">
        <h3 className="text-xl font-bold text-gray-800 font-dm-sans tracking-tight">
          Top Selling Items
        </h3>
      </div>

      {/* Content */}
      <div className="relative px-6 pb-4 flex flex-col" style={{ height: 'calc(323px - 72px)' }}>
        {isLoading ? (
          // Shimmer loading state
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between py-2">
                <div className="flex items-center space-x-3">
                  <ShimmerLoader width="20px" height="16px" />
                  <div className="space-y-1">
                    <ShimmerLoader width="120px" height="16px" />
                    <ShimmerLoader width="80px" height="12px" />
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <ShimmerLoader width="60px" height="16px" />
                  <ShimmerLoader width="40px" height="12px" />
                </div>
              </div>
            ))}
          </div>
        ) : error && items.length === 0 ? (
          // Error state with no cached data
          <div className="text-center py-8">
            <div className="text-gray-500 mb-2">No items found for the selected period.</div>
            <button
              onClick={handleRetry}
              className="text-sm text-blue-600 hover:text-blue-800 underline transition-colors duration-200"
            >
              Retry
            </button>
          </div>
        ) : (
          // Success state or cached data
          <div className="flex flex-col h-full">
            {/* Items List Container with Scroll */}
            <div
              className={`flex-1 ${showAll ? 'overflow-y-auto' : 'overflow-hidden'}`}
              style={{
                scrollbarWidth: 'thin',
                scrollbarColor: '#E5E7EB transparent',
                scrollbarGutter: 'stable',
              }}
            >
              <div className="space-y-0">
                {displayedItems.map((item, index) => (
                  <div key={item.product_code || item.sku || `${item.product_name}-${index}`}>
                    {/* Item Row */}
                    <div className="flex items-center justify-between py-2.5">
                      {/* Left Side */}
                      <div className="flex items-start space-x-3 flex-1 min-w-0">
                        {/* Number */}
                        <span className="text-sm font-bold text-gray-800 font-dm-sans flex-shrink-0 mt-0.5">
                          {index + 1}.
                        </span>

                        {/* Product Info */}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-bold text-gray-800 font-dm-sans truncate">
                            {item.product_name || 'N/A'}
                          </div>
                          <div className="text-xs text-gray-500 font-dm-sans">
                            SKU: {item.sku || item.product_code || 'N/A'}
                          </div>
                        </div>
                      </div>

                      {/* Right Side - Price and Units */}
                      <div className="text-right flex-shrink-0 ml-4">
                        <div className="text-sm font-bold text-gray-800 font-inter">
                          {formatNumber(item.total_amount_earned)}
                        </div>
                        <div className="text-xs text-gray-500 font-dm-sans">
                          {item.quantity_sold} Units
                        </div>
                      </div>
                    </div>

                    {/* Dashed Line Separator */}
                    {index < displayedItems.length - 1 && (
                      <div className="border-t border-dashed border-gray-200" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Show More Section */}
            {hasMoreItems && (
              <div className="flex-shrink-0 pt-2 bg-white">
                {/* Gradient effect hidden when expanded or if doesn't fit */}
                {!showAll && items.length > 4 && (
                  <div
                    className="absolute inset-x-0 bottom-[40px] pointer-events-none h-12"
                    style={{
                      background: 'linear-gradient(to top, rgba(255, 255, 255, 1) 0%, rgba(255, 255, 255, 0) 100%)'
                    }}
                  />
                )}

                <div className="flex items-center justify-center">
                  <button
                    onClick={toggleShowAll}
                    className="flex items-center space-x-1 text-xs text-gray-500 hover:text-gray-700 transition-colors duration-200 py-2"
                  >
                    <span>{showAll ? 'Show Less' : '+ Show More'}</span>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 14 14"
                      fill="none"
                      style={{ transform: showAll ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
                    >
                      <path d="M3.5 5.25L7 8.75L10.5 5.25" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {/* Error message */}
            {error && items.length > 0 && (
              <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-lg text-xs text-yellow-800">
                {error}
                <button
                  onClick={handleRetry}
                  className="ml-2 text-blue-600 hover:text-blue-800 underline transition-colors duration-200"
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Custom Scrollbar Styles for cross-browser compatibility */}
      <style jsx>{`
        div::-webkit-scrollbar {
          width: 5px;
        }
        div::-webkit-scrollbar-track {
          background: transparent;
        }
        div::-webkit-scrollbar-thumb {
          background: #E5E7EB;
          border-radius: 10px;
        }
        div::-webkit-scrollbar-thumb:hover {
          background: #D1D5DB;
        }
      `}</style>
    </div>
  );
};

export default TopSellingItems;