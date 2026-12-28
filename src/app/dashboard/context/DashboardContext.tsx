"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { useAuthContext } from '@/context/AuthContext';
import { dashboardApi, DashboardData } from '../services/dashboardApi';

export type FilterRange = 'Today' | 'Yesterday' | 'This week' | 'This month' | 'This year' | 'Custom';

export interface CustomDateRange {
  startDate: string;
  endDate: string;
}

export interface DashboardFilterState {
  globalFilter: FilterRange;
  customDateRange?: CustomDateRange;
}

interface DashboardContextType {
  filterState: DashboardFilterState;
  updateGlobalFilter: (filter: FilterRange, customRange?: CustomDateRange) => void;
  isLoading: boolean;
  setLoading: (loading: boolean) => void;
  dashboardData: DashboardData | null;
  fetchDashboardData: () => Promise<void>;
  error: string | null;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const useDashboardContext = () => {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboardContext must be used within a DashboardProvider');
  }
  return context;
};

interface DashboardProviderProps {
  children: ReactNode;
}

export const DashboardProvider: React.FC<DashboardProviderProps> = ({ children }) => {
  const { isInitialized } = useAuthContext();
  const [filterState, setFilterState] = useState<DashboardFilterState>({
    globalFilter: 'This month'
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const { globalFilter, customDateRange } = filterState;
      
      const response = await dashboardApi.getDashboardData(
        globalFilter,
        customDateRange?.startDate,
        customDateRange?.endDate
      );
      
      if (response.success) {
        setDashboardData(response.data);
      } else {
        setError(response.message);
        // Still set data even if API failed (fallback data)
        setDashboardData(response.data);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  }, [filterState]);

  const updateGlobalFilter = useCallback((filter: FilterRange, customRange?: CustomDateRange) => {
    setFilterState({
      globalFilter: filter,
      customDateRange: customRange
    });
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    setIsLoading(loading);
  }, []);

  // Fetch data when filter changes, but only after auth is initialized
  useEffect(() => {
    if (!isInitialized) {
      return;
    }
    fetchDashboardData();
  }, [fetchDashboardData, isInitialized]);

  const value: DashboardContextType = {
    filterState,
    updateGlobalFilter,
    isLoading,
    setLoading,
    dashboardData,
    fetchDashboardData,
    error
  };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
};
