"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Search, Funnel } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import DashboardHeader from '../components/DashboardHeader';
import StatCard from './components/StatCard';
import ToggleTabs from './components/ToggleTabs';
import CreditTable from './components/CreditTable';
import VendorOverviewModal from './components/VendorOverviewModal';
import { FilterSelect } from '../reports/components/FilterSelect';
import { CustomDateInput } from '@/components/CustomDateInput';

import { getVendorCreditReport, type VendorCreditResponse, type VendorCreditParams } from './services/vendorCreditApi';
import { getCustomerCreditReport, type CustomerCreditResponse, type CustomerCreditParams } from './services/customerCreditApi';
import { useAuthContext } from '@/context/AuthContext';
import { type UnifiedCreditRow } from './components/CreditTable';
import { SimplePagination } from '../sale/invoice/components/SimplePagination';



export default function CreditDashboardPage() {
  const { isInitialized } = useAuthContext();
  const [mode, setMode] = useState<'vendor' | 'customer'>('vendor');
  const [searchName, setSearchName] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [selected, setSelected] = useState<UnifiedCreditRow | undefined>(undefined);
  const [open, setOpen] = useState(false);

  const [reportData, setReportData] = useState<VendorCreditResponse | CustomerCreditResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [tempStartDate, setTempStartDate] = useState('');
  const [tempEndDate, setTempEndDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [tempStatusFilter, setTempStatusFilter] = useState('All');
  const [crDrFilter, setCrDrFilter] = useState('All');
  const [tempCrDrFilter, setTempCrDrFilter] = useState('All');
  const [itemsPerPage, setItemsPerPage] = useState(50);

  // Debounced search
  const [debouncedSearchName, setDebouncedSearchName] = useState('');
  const [debouncedSearchPhone, setDebouncedSearchPhone] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchName(searchName), 500);
    return () => clearTimeout(timer);
  }, [searchName]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchPhone(searchPhone), 500);
    return () => clearTimeout(timer);
  }, [searchPhone]);

  const fetchCredits = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params: VendorCreditParams | CustomerCreditParams = {
        dateFilter: selectedPeriod,
        startDate: selectedPeriod === 'custom' ? startDate : undefined,
        endDate: selectedPeriod === 'custom' ? endDate : undefined,
        page,
        limit: itemsPerPage,
      };

      if (statusFilter !== 'All') {
        params.status = statusFilter === 'Open' ? 'open' : 'exhausted';
      }

      if (crDrFilter !== 'All') {
        if (mode === 'vendor') {
          if (crDrFilter === 'Credit') params.direction = 'you_owe_vendor';
          else if (crDrFilter === 'Debit') params.direction = 'vendor_owes_you';
          else if (crDrFilter === 'Settled') params.direction = 'settled';
        } else {
          if (crDrFilter === 'Credit') params.direction = 'you_owe_customer';
          else if (crDrFilter === 'Debit') params.direction = 'customer_owes_you';
          else if (crDrFilter === 'Settled') params.direction = 'settled';
        }
      }

      let data;
      const search = debouncedSearchName || debouncedSearchPhone || undefined;

      if (mode === 'vendor') {
        data = await getVendorCreditReport({ ...params, search });
      } else {
        data = await getCustomerCreditReport({ ...params, search });
      }

      setReportData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch credit data');
      setReportData(null);
    } finally {
      setLoading(false);
    }
  }, [mode, selectedPeriod, startDate, endDate, debouncedSearchName, debouncedSearchPhone, page, statusFilter, crDrFilter, itemsPerPage]);

  useEffect(() => {
    if (isInitialized) {
      fetchCredits();
    }
  }, [isInitialized, fetchCredits]);

  const handlePageChange = (p: number) => {
    setPage(p);
  };

  const handleRowsPerPageChange = (rows: number) => {
    setItemsPerPage(rows);
    setPage(1);
  };

  const handleRowClick = (r: UnifiedCreditRow) => {
    setSelected(r);
    setOpen(true);
  };

  const handleApplyFilters = () => {
    setStatusFilter(tempStatusFilter);
    setCrDrFilter(tempCrDrFilter);
    setStartDate(tempStartDate);
    setEndDate(tempEndDate);
    if (tempStartDate && tempEndDate) {
      setSelectedPeriod('custom');
    } else {
      setSelectedPeriod('');
    }
    setPage(1);
    setShowFilters(false);
  };

  return (
    <DashboardLayout>
      <DashboardHeader />

      <div className="flex flex-col gap-4 pr-7" style={{ fontFamily: 'DM Sans' }}>
        {/* Line and Title */}
        <div className="w-full" style={{ height: '0.3px', backgroundColor: '#64748B' }} />
        <h1 className="text-[#1E293B] text-[24px] font-bold tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', lineHeight: '1em' }}>
          Credits
        </h1>

        {/* Toggle */}
        <ToggleTabs active={mode} onChange={setMode} />

        {/* Stat Cards 2x3 Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-2">
          <StatCard
            icon="/TotalPurchase.svg"
            title={mode === 'vendor' ? 'Total Purchase' : 'Total Sale'}
            value={`₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(
              mode === 'vendor'
                ? (reportData as VendorCreditResponse)?.dashboard?.totalPurchase || 0
                : (reportData as CustomerCreditResponse)?.dashboard?.totalSales || 0
            )}`}
            bg="bg-[#FFF1F5]"
            loading={loading}
          />
          <StatCard
            icon="/Rupeewitharrow_green.svg"
            title="Paid Amount"
            value={`₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(reportData?.dashboard?.paidAmount || 0)}`}
            bg="bg-[#E6F7F4]"
            loading={loading}
          />
          <StatCard
            icon="/Rupeewitharrow_red.svg"
            title={mode === 'vendor' ? 'Paid Vendors' : 'Paid Customers'}
            value={
              mode === 'vendor'
                ? (reportData as VendorCreditResponse)?.dashboard?.numberOfPaidVendors?.toString() || "0"
                : (reportData as CustomerCreditResponse)?.dashboard?.numberOfPaidCustomers?.toString() || "0"
            }
            bg="bg-[#FFF1F5]"
            loading={loading}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <StatCard
            icon="/TotalPurchase.svg"
            title={mode === 'vendor' ? 'Total Vendors' : 'Total Customers'}
            value={
              mode === 'vendor'
                ? (reportData as VendorCreditResponse)?.dashboard?.totalVendors?.toString() || "0"
                : (reportData as CustomerCreditResponse)?.dashboard?.totalCustomers?.toString() || "0"
            }
            bg="bg-[#FFF1F5]"
            loading={loading}
          />
          <StatCard
            icon="/Rupeewitharrow_red_filled.svg"
            title="Unpaid Amount"
            value={`₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(reportData?.dashboard?.unpaidAmount || 0)}`}
            bg="bg-[#EEF2FF]"
            loading={loading}
          />
          <StatCard
            icon="/Rupeewitharrow_red.svg"
            title={mode === 'vendor' ? 'Unpaid Vendors' : 'Unpaid Customers'}
            value={
              mode === 'vendor'
                ? (reportData as VendorCreditResponse)?.dashboard?.numberOfUnpaidVendors?.toString() || "0"
                : (reportData as CustomerCreditResponse)?.dashboard?.numberOfUnpaidCustomers?.toString() || "0"
            }
            bg="bg-[#FFF1F5]"
            loading={loading}
          />
        </div>

        {/* Table Card */}
        <div className="bg-white rounded-2xl border border-[#EEF0F4] flex flex-col relative mt-8 mb-20" style={{ paddingTop: '40px', paddingBottom: '32px', paddingLeft: '24px', paddingRight: '24px' }}>
          <SimplePagination
            currentPage={reportData?.pagination?.page || 1}
            totalPages={reportData?.pagination?.totalPages || 1}
            rowsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onRowsPerPageChange={handleRowsPerPageChange}
            hasNextPage={reportData?.pagination?.hasNextPage}
            hasPreviousPage={reportData?.pagination?.hasPreviousPage}
          />
          {/* Search and Filter Section */}
          <div className="flex justify-between items-center" style={{ marginBottom: '26px' }}>
            <div className="flex items-center" style={{ gap: '32px' }}>
              <div className="relative" style={{ width: '381px', height: '37px' }}>
                <input
                  type="text"
                  placeholder={mode === 'vendor' ? 'Search by name or vendor code ' : 'Search by name or customer code '}
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  className="w-full h-full rounded-[12px] pl-[42px] pr-4 text-[14px] tracking-[-0.02em] text-[#1E293B] placeholder-[#94A3B8] outline-none"
                  style={{
                    fontFamily: 'DM Sans',
                    fontWeight: 400,
                    lineHeight: '1.4285714285714286em',
                    backgroundColor: 'rgba(148, 163, 184, 0.1)'
                  }}
                />
                <Search className="absolute" style={{ left: '20px', top: '13px', width: '12px', height: '12px', color: '#64748B' }} />
              </div>
              <div className="relative" style={{ width: '382px', height: '37px' }}>
                <input
                  type="text"
                  placeholder="Search by contact number "
                  value={searchPhone}
                  onChange={(e) => setSearchPhone(e.target.value)}
                  className="w-full h-full rounded-[12px] pl-[42px] pr-4 text-[14px] tracking-[-0.02em] text-[#1E293B] placeholder-[#94A3B8] outline-none"
                  style={{
                    fontFamily: 'DM Sans',
                    fontWeight: 400,
                    lineHeight: '1.4285714285714286em',
                    backgroundColor: 'rgba(148, 163, 184, 0.1)'
                  }}
                />
                <Search className="absolute" style={{ left: '20px', top: '13px', width: '12px', height: '12px', color: '#64748B' }} />
              </div>
            </div>

            <div className="flex items-center gap-6">
              <button
                className={`flex items-center justify-center gap-2 rounded-full border px-8 transition-all duration-200 h-[36px] min-w-[125px] text-sm font-semibold ${showFilters ? 'bg-[rgba(79,70,229,0.1)] text-[#4F46E5] border-[#4F46E5]' : 'bg-[rgba(30,41,59,0.05)] text-[#1E293B] border-[#1E293B] border-opacity-60'}`}
                onClick={() => setShowFilters(!showFilters)}
              >
                <Funnel className={showFilters ? 'text-[#4F46E5]' : 'text-[#1E293B]'} style={{ width: '16px', height: '16px' }} />
                Filters
              </button>
            </div>
          </div>

          {/* Collapsible Filters */}
          <div className={`relative z-10 transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${showFilters ? 'max-h-[200px] opacity-100 mb-6' : 'max-h-0 opacity-0 overflow-hidden'}`}>
            <div className="flex flex-col gap-5 pb-6">
              <div className="h-px w-full border-b border-[#E9EDF7]" />
              <div className="flex flex-wrap items-end gap-6 pt-2">
                <FilterSelect
                  label="Status"
                  value={tempStatusFilter}
                  options={[
                    { label: 'All', value: 'All' },
                    { label: 'Open', value: 'Open' },
                    { label: 'Closed', value: 'Closed' }
                  ]}
                  onChange={(val: string) => {
                    setTempStatusFilter(val);
                  }}
                  className="w-[180px]"
                  labelClassName="text-[14px] leading-[20px]"
                />

                <FilterSelect
                  label="Cr/Dr"
                  value={tempCrDrFilter}
                  options={[
                    { label: 'All', value: 'All' },
                    { label: 'Credit', value: 'Credit' },
                    { label: 'Debit', value: 'Debit' },
                    { label: 'Settled', value: 'Settled' }
                  ]}
                  onChange={(val: string) => {
                    setTempCrDrFilter(val);
                  }}
                  className="w-[180px]"
                  labelClassName="text-[14px] leading-[20px]"
                />

                <div className="flex flex-col gap-2">
                  <label className="text-[#0F172A] text-[14px] font-semibold leading-[20px] tracking-[-0.02em]">Start Date</label>
                  <CustomDateInput
                    className="h-10 rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#1E293B] outline-none hover:border-[#4F46E5] focus:border-[#4F46E5] transition-colors w-[180px]"
                    value={tempStartDate}
                    onChange={(e) => setTempStartDate(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[#0F172A] text-[14px] font-semibold leading-[20px] tracking-[-0.02em]">End Date</label>
                  <CustomDateInput
                    className="h-10 rounded-xl border border-gray-200 bg-white px-4 text-[14px] text-[#1E293B] outline-none hover:border-[#4F46E5] focus:border-[#4F46E5] transition-colors w-[180px]"
                    value={tempEndDate}
                    onChange={(e) => setTempEndDate(e.target.value)}
                  />
                </div>
                <button
                  onClick={handleApplyFilters}
                  className="h-10 px-8 rounded-xl bg-[#4F46E5] text-white font-semibold text-sm hover:bg-[#4338CA] transition-all duration-200 shadow-sm active:scale-95"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>



          {error && <div className="text-red-500 text-sm mb-4">{error}</div>}

          <CreditTable
            mode={mode}
            rows={mode === 'vendor'
              ? (reportData as VendorCreditResponse)?.vendors || []
              : (reportData as CustomerCreditResponse)?.customers || []}
            onRowClick={handleRowClick}
            loading={loading}
          />


        </div>
      </div>



      <VendorOverviewModal
        open={open}
        onClose={() => setOpen(false)}
        type={mode}
        row={selected}
        onUpdate={() => fetchCredits()}
      />
    </DashboardLayout>
  );
}
