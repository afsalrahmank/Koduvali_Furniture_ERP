"use client";

import React from 'react';
import Image from 'next/image';
import { useDashboardContext } from '../context/DashboardContext';
import ShimmerLoader from './ShimmerLoader';

interface SummaryCardProps {
  title: string;
  value: string;
  icon?: React.ReactNode;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

const SummaryCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  icon,
  isLoading = false,
  error,
  onRetry
}) => {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 flex items-center justify-between">
      <div className="flex-1">
        <h3 className="text-sm font-medium text-gray-600 mb-1">{title}</h3>
        {isLoading ? (
          <ShimmerLoader width="120px" height="24px" />
        ) : error ? (
          <div className="text-red-600 text-sm">
            <div className="text-lg font-semibold text-gray-900 mb-1">{value}</div>
            <div className="text-xs text-red-500">{error}</div>
            {onRetry && (
              <button
                onClick={onRetry}
                className="text-xs text-blue-600 hover:text-blue-800 underline mt-1"
              >
                Retry
              </button>
            )}
          </div>
        ) : (
          <div className="text-lg font-semibold text-gray-900">{value}</div>
        )}
      </div>
      {icon && (
        <div className="ml-4">
          {icon}
        </div>
      )}
    </div>
  );
};

const TotalRevenueCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  isLoading = false,
  error,
  onRetry
}) => {
  return (
    <div
      className="bg-white rounded-2xl border border-[#EEF0F4] p-[20px] flex items-center w-full min-h-[97px]"
      style={{
        order: 0,
      }}
    >
      {/* Icon */}
      <div className="flex-shrink-0 w-[56px] h-[56px] mr-[18px]">
        <Image
          src="/totalSummaryIcon.svg"
          alt="Total Revenue Icon"
          width={56}
          height={56}
          className="w-full h-full"
        />
      </div>

      {/* Text Content */}
      <div className="flex-grow min-w-0">
        {/* Label */}
        <div
          className="font-medium text-[14px] leading-[24px] text-[#64748B] mb-0.5 truncate"
          style={{ fontFamily: 'DM Sans', letterSpacing: '-2%' }}
        >
          {title}
        </div>

        {/* Cash Value */}
        <div
          className="font-semibold text-[20px] xl:text-[22px] leading-[30px] text-[#1E293B] truncate"
          style={{ fontFamily: 'Inter', letterSpacing: '-2%' }}
        >
          {isLoading ? (
            <ShimmerLoader width="120px" height="24px" />
          ) : (
            value
          )}
        </div>

        {/* Error message */}
        {error && !isLoading && (
          <div className="text-[10px] color-[#EF4444] mt-1 font-dm-sans">
            {error}
            {onRetry && (
              <button
                onClick={onRetry}
                className="ml-1 text-blue-600 hover:text-blue-800 underline"
              >
                Retry
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const SalesCostCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  isLoading = false,
  error,
  onRetry
}) => {
  return (
    <div
      className="bg-white rounded-2xl border border-[#EEF0F4] p-[20px] flex items-center w-full min-h-[97px]"
      style={{
        order: 1,
      }}
    >
      {/* Icon */}
      <div className="flex-shrink-0 w-[56px] h-[56px] mr-[18px]">
        <Image
          src="/salesCostIcon.svg"
          alt="Sales Cost Icon"
          width={56}
          height={56}
          className="w-full h-full"
        />
      </div>

      {/* Text Content */}
      <div className="flex-grow min-w-0">
        {/* Label */}
        <div
          className="font-medium text-[14px] leading-[24px] text-[#64748B] mb-0.5 truncate"
          style={{ fontFamily: 'DM Sans', letterSpacing: '-0.02em' }}
        >
          {title}
        </div>

        {/* Cash Value */}
        <div
          className="font-semibold text-[20px] xl:text-[22px] leading-[30px] text-[#1E293B] truncate"
          style={{ fontFamily: 'Inter', letterSpacing: '-0.02em' }}
        >
          {isLoading ? (
            <ShimmerLoader width="120px" height="24px" />
          ) : (
            value
          )}
        </div>

        {/* Error message */}
        {error && !isLoading && (
          <div className="text-[10px] color-[#EF4444] mt-1 font-dm-sans">
            {error}
            {onRetry && (
              <button
                onClick={onRetry}
                className="ml-1 text-blue-600 hover:text-blue-800 underline"
              >
                Retry
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const PurchaseCostCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  isLoading = false,
  error,
  onRetry
}) => {
  return (
    <div
      className="bg-white rounded-2xl border border-[#EEF0F4] p-[20px] flex items-center w-full min-h-[97px]"
      style={{
        order: 2,
      }}
    >
      {/* Icon */}
      <div className="flex-shrink-0 w-[56px] h-[56px] mr-[18px]">
        <Image
          src="/purchaseCosticon.svg"
          alt="Purchase Cost Icon"
          width={56}
          height={56}
          className="w-full h-full"
        />
      </div>

      {/* Text Content */}
      <div className="flex-grow min-w-0">
        {/* Label */}
        <div
          className="font-medium text-[14px] leading-[24px] text-[#64748B] mb-0.5 truncate"
          style={{ fontFamily: 'DM Sans', letterSpacing: '-0.02em' }}
        >
          {title}
        </div>

        {/* Cash Value */}
        <div
          className="font-semibold text-[20px] xl:text-[22px] leading-[30px] text-[#1E293B] truncate"
          style={{ fontFamily: 'Inter', letterSpacing: '-0.02em' }}
        >
          {isLoading ? (
            <ShimmerLoader width="120px" height="24px" />
          ) : (
            value
          )}
        </div>

        {/* Error message */}
        {error && !isLoading && (
          <div className="text-[10px] color-[#EF4444] mt-1 font-dm-sans">
            {error}
            {onRetry && (
              <button
                onClick={onRetry}
                className="ml-1 text-blue-600 hover:text-blue-800 underline"
              >
                Retry
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const TotalSalesCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  isLoading = false,
  error,
  onRetry
}) => {
  return (
    <div
      className="bg-white rounded-2xl border border-[#EEF0F4] p-[20px] flex items-center w-full min-h-[97px]"
      style={{
        order: 3,
      }}
    >
      {/* Icon */}
      <div className="flex-shrink-0 w-[56px] h-[56px] mr-[18px]">
        <Image
          src="/totalSalesIcon.svg"
          alt="Total Sales Icon"
          width={56}
          height={56}
          className="w-full h-full"
        />
      </div>

      {/* Text Content */}
      <div className="flex-grow min-w-0">
        {/* Label */}
        <div
          className="font-medium text-[14px] leading-[24px] text-[#64748B] mb-0.5 truncate"
          style={{ fontFamily: 'DM Sans', letterSpacing: '-0.02em' }}
        >
          {title}
        </div>

        {/* Value */}
        <div
          className="font-semibold text-[20px] xl:text-[22px] leading-[30px] text-[#1E293B] truncate"
          style={{ fontFamily: 'DM Sans', letterSpacing: '-0.02em' }}
        >
          {isLoading ? (
            <ShimmerLoader width="80px" height="24px" />
          ) : (
            value
          )}
        </div>

        {/* Error message */}
        {error && !isLoading && (
          <div className="text-[10px] color-[#EF4444] mt-1 font-dm-sans">
            {error}
            {onRetry && (
              <button
                onClick={onRetry}
                className="ml-1 text-blue-600 hover:text-blue-800 underline"
              >
                Retry
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const SummaryCards: React.FC = () => {
  const { dashboardData, isLoading, error, fetchDashboardData } = useDashboardContext();

  const salesData = dashboardData?.sales_activity;

  const handleRetry = () => {
    fetchDashboardData();
  };

  const cards = [
    {
      title: "Total Revenue",
      value: salesData ? `₹${salesData.total_revenue.toLocaleString('en-IN')}` : "₹0",
      isTotalRevenue: true
    },
    {
      title: "Sales Cost",
      value: salesData ? `₹${salesData.sales_cost.toLocaleString('en-IN')}` : "₹0",
      isSalesCost: true
    },
    {
      title: "Purchase Cost",
      value: salesData ? `₹${salesData.purchase_cost.toLocaleString('en-IN')}` : "₹0",
      isPurchaseCost: true
    },
    {
      title: "No of Sales",
      value: salesData ? salesData.number_of_sales.toString() : "0",
      isTotalSales: true
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-4 w-full">
      {cards.map((card, index) => {
        if (card.isTotalRevenue) {
          return (
            <TotalRevenueCard
              key={index}
              title={card.title}
              value={card.value}
              isLoading={isLoading}
              error={error}
              onRetry={handleRetry}
            />
          );
        }
        if (card.isSalesCost) {
          return (
            <SalesCostCard
              key={index}
              title={card.title}
              value={card.value}
              isLoading={isLoading}
              error={error}
              onRetry={handleRetry}
            />
          );
        }
        if (card.isPurchaseCost) {
          return (
            <PurchaseCostCard
              key={index}
              title={card.title}
              value={card.value}
              isLoading={isLoading}
              error={error}
              onRetry={handleRetry}
            />
          );
        }
        if (card.isTotalSales) {
          return (
            <TotalSalesCard
              key={index}
              title={card.title}
              value={card.value}
              isLoading={isLoading}
              error={error}
              onRetry={handleRetry}
            />
          );
        }
        return (
          <SummaryCard
            key={index}
            title={card.title}
            value={card.value}
            isLoading={isLoading}
            error={error}
            onRetry={handleRetry}
          />
        );
      })}
    </div>
  );
};

export default SummaryCards;
