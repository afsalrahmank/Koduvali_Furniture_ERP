"use client";

import React from 'react';
import { useDashboardContext } from '../context/DashboardContext';
import { formatNumber } from '../services/dashboardApi';
import ShimmerLoader from './ShimmerLoader';

const StockSummary: React.FC = () => {
  const { dashboardData, isLoading, error, fetchDashboardData } = useDashboardContext();
  const inventoryData = dashboardData?.inventory_summary;

  const handleRetry = () => {
    fetchDashboardData();
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Inventory Summary</h3>
        <div className="w-8 h-8 bg-pink-100 rounded-full flex items-center justify-center">
          <svg className="w-4 h-4 text-pink-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            <ShimmerLoader width="200px" height="20px" />
            <ShimmerLoader width="150px" height="16px" />
          </div>
        ) : error ? (
          <div className="space-y-3">
            <div className="text-lg font-semibold text-gray-900">
              Stock Amount {inventoryData ? formatNumber(inventoryData.stock_amount) : '₹0'}
            </div>
            <div className="text-sm text-red-600">{error}</div>
            <button
              onClick={handleRetry}
              className="text-sm text-blue-600 hover:text-blue-800 underline"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-lg font-semibold text-gray-900">
              Stock Amount {inventoryData ? formatNumber(inventoryData.stock_amount) : '₹0'}
            </div>
            <div className="text-sm text-gray-600">
              {inventoryData ? `${inventoryData.low_stock_items_count} items with < 5 stock` : '0 items with < 5 stock'}
            </div>
            <div className="text-xs text-gray-500">
              {inventoryData ? `${inventoryData.in_stock_percent}% In Stock` : '0% In Stock'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StockSummary;
