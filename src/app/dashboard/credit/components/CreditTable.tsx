"use client";

import Image from 'next/image';
import Shimmer from './Shimmer';
import { AutoSizeText } from '../../reports/components/AutoSizeText';

export interface UnifiedCreditRow {
  vendorId?: string;
  customerId?: string;
  id?: string;
  vendorName?: string;
  customerName?: string;
  name?: string;
  phoneNumber?: string;
  phone?: string;
  totalPurchaseAmount?: number;
  totalSaleAmount?: number;
  totalAmount?: number;
  totalPaidAmount?: number;
  paidAmount?: number;
  totalPendingAmount?: number;
  pendingAmount?: number;
  vendorCode?: string;
  customerCode?: string;
  netPosition?: number;
}

interface CreditTableProps {
  mode: 'vendor' | 'customer';
  rows: UnifiedCreditRow[];
  onRowClick: (row: UnifiedCreditRow) => void;
  loading?: boolean;
}

export default function CreditTable({ mode, rows, onRowClick, loading }: CreditTableProps) {
  if (loading) {
    return (
      <div className="overflow-x-auto">
        <table className="min-w-[1018px] w-full" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
          <colgroup>
            <col style={{ width: '140px' }} />
            <col style={{ width: '220px' }} />
            <col style={{ width: '180px' }} />
            <col style={{ width: '180px' }} />
            <col style={{ width: '180px' }} />
            <col style={{ width: '120px' }} />
            <col style={{ width: '98px' }} />
          </colgroup>
          <thead>
            <tr style={{ height: 48 }}>
              <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500 }}>{mode === 'vendor' ? 'Vendor Code' : 'Customer ID'}</th>
              <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500 }}>{mode === 'vendor' ? 'Vendor Details' : 'Customer Details'}</th>
              <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500 }}>{mode === 'vendor' ? 'Total Purchase Amount' : 'Total Sale Amount'}</th>
              <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500 }}>Total paid amount</th>
              <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500 }}>Cr/Dr</th>
              <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500 }}>Total pending amount</th>
              <th className="text-right text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500 }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {[...Array(8)].map((_, i) => (
              <tr key={i} style={{ height: 56 }}>
                <td className="py-2"><Shimmer width={80} height={20} /></td>
                <td className="py-2">
                  <div className="flex flex-col gap-1">
                    <Shimmer width={150} height={16} />
                    <Shimmer width={100} height={14} />
                  </div>
                </td>
                <td className="py-2"><Shimmer width={100} height={20} /></td>
                <td className="py-2"><Shimmer width={100} height={20} /></td>
                <td className="py-2"><Shimmer width={80} height={24} borderRadius="12px" /></td>
                <td className="py-2"><Shimmer width={100} height={20} /></td>
                <td className="py-2"><div className="flex justify-end gap-2"><Shimmer width={24} height={24} borderRadius="50%" /><Shimmer width={24} height={24} borderRadius="50%" /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col py-16 items-center justify-center">
        <span className="text-[#94A3B8] text-[16px]">No transactions found.</span>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-[1018px] w-full" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
        <colgroup>
          <col style={{ width: '140px' }} />
          <col style={{ width: '220px' }} />
          <col style={{ width: '180px' }} />
          <col style={{ width: '180px' }} />
          <col style={{ width: '180px' }} />
          <col style={{ width: '120px' }} />
          <col style={{ width: '98px' }} />
        </colgroup>
        <thead>
          <tr style={{ height: 48 }}>
            <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent' }}>{mode === 'vendor' ? 'Vendor Code' : 'Customer ID'}</th>
            <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent' }}>{mode === 'vendor' ? 'Vendor Details' : 'Customer Details'}</th>
            <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent' }}>{mode === 'vendor' ? 'Total Purchase Amount' : 'Total Sale Amount'}</th>
            <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent' }}>Total paid amount</th>
            <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent' }}>Cr/Dr</th>
            <th className="text-left text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent' }}>Total pending amount</th>
            <th className="text-right text-[#94A3B8] text-[14px] font-medium tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 500, background: 'transparent' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const id = mode === 'vendor' ? row.vendorCode : row.customerCode;
            const name = mode === 'vendor' ? (row.vendorName || row.name) : (row.customerName || row.name);
            const phone = row.phoneNumber || row.phone;
            const total = mode === 'vendor' ? (row.totalPurchaseAmount ?? row.totalAmount ?? 0) : (row.totalSaleAmount ?? row.totalAmount ?? 0);
            const paid = row.totalPaidAmount ?? row.paidAmount ?? 0;
            const netPosition = row.netPosition ?? row.totalPendingAmount ?? row.pendingAmount ?? 0;
            const pending = netPosition;

            return (
              <tr
                key={i}
                className="cursor-pointer group hover:bg-[rgba(148,163,184,0.05)] transition-colors"
                style={{ height: 56 }}
                onClick={() => onRowClick(row)}
              >
                <td className="text-[#1E293B] text-[14px] font-bold tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 700, verticalAlign: 'middle' }}>{id}</td>
                <td className="align-top py-2">
                  <div className="flex flex-col gap-0.5" style={{ maxWidth: '220px' }}>
                    <AutoSizeText maxFontSize={14} minFontSize={11} className="text-[#1E293B] tracking-[-0.02em] leading-[20px] font-semibold">
                      {String(name || '')}
                    </AutoSizeText>
                    <span className="text-[#1E293B] text-[14px] font-medium tracking-[-0.02em] leading-[20px]" style={{ fontFamily: 'DM Sans', fontWeight: 500 }}>{phone}</span>
                  </div>
                </td>
                <td className="text-[#1E293B] text-[14px] font-bold tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 700, verticalAlign: 'middle' }}>₹ {total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td className="text-[#10B981] text-[14px] font-bold tracking-[-0.02em]" style={{ fontFamily: 'DM Sans', fontWeight: 700, verticalAlign: 'middle' }}>₹ {paid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td className="vertical-middle" style={{ verticalAlign: 'middle' }}>
                  {netPosition < 0 ? (
                    <span className="px-3 py-1 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[12px] font-semibold">Credit</span>
                  ) : netPosition > 0 ? (
                    <span className="px-3 py-1 rounded-full bg-[#E6F7F4] text-[#10B981] text-[12px] font-semibold">Debit</span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-[#F5F5F5] text-[#64748B] text-[12px] font-semibold">Settled</span>
                  )}
                </td>
                <td
                  className={`text-[14px] font-bold tracking-[-0.02em] ${
                    netPosition < 0
                      ? 'text-[#4F46E5]'
                      : netPosition > 0
                        ? 'text-[#10B981]'
                        : 'text-[#64748B]'
                  }`}
                  style={{ fontFamily: 'DM Sans', fontWeight: 700, verticalAlign: 'middle' }}
                >
                  ₹ {pending.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="pr-2">
                  <div className="flex gap-4 items-center justify-end">
                    <button className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-gray-100" onClick={e => { e.stopPropagation(); onRowClick(row); }} aria-label="View">
                      <Image src="/eye.svg" alt="View" width={18} height={18} />
                    </button>
                    <button className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-gray-100" onClick={e => { e.stopPropagation(); }} aria-label="Edit">
                      <Image src="/edit.svg" alt="Edit" width={18} height={18} />
                    </button>
                    <button className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-gray-100" onClick={e => { e.stopPropagation(); }} aria-label="Delete">
                      <Image src="/trash.svg" alt="Delete" width={18} height={18} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
