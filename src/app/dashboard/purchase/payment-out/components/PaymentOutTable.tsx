import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDownUp, Eye, Printer, Loader2 } from 'lucide-react';
import { PaymentInRecord } from '../../../customers/services/paymentApi';
import ShimmerLoader from '@/app/dashboard/components/ShimmerLoader';

interface PaymentOutTableProps {
    records: PaymentInRecord[];
    isLoading: boolean;
    emptyMessage?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    onSort?: (key: string, order: 'asc' | 'desc') => void;
    onPrint?: (id: string) => void;
    printingId?: string | null;
}

export const PAYMENT_OUT_GRID_TEMPLATE = 'grid-cols-[1.2fr_1fr_1.3fr_1fr_1.2fr_1fr_0.6fr]';

export function PaymentOutTable({
    records,
    isLoading,
    emptyMessage = "No payment out records found.",
    sortBy,
    sortOrder,
    onSort,
    onPrint,
    printingId
}: PaymentOutTableProps) {
    const router = useRouter();

    const handleSortClick = (key: string) => {
        if (!onSort) return;
        const newOrder = sortBy === key && sortOrder === 'asc' ? 'desc' : 'asc';
        onSort(key, newOrder);
    };

    const getHeaderClasses = (key: string) => {
        const isActive = sortBy === key;
        return `flex items-center gap-2 cursor-pointer transition-colors ${isActive ? 'font-bold text-[#0F172A]' : 'text-[#94A3B8]'
            }`;
    };

    const getIconClasses = (key: string) => {
        const isActive = sortBy === key;
        return isActive ? 'text-[#4F46E5]' : 'text-[#94A3B8]';
    };

    if (isLoading) {
        return (
            <div className="flex flex-col gap-6 overflow-x-auto min-w-[800px]">
                <div className={`grid w-full items-center gap-6 px-4 text-[14px] font-medium tracking-[-0.02em] leading-[16px] ${PAYMENT_OUT_GRID_TEMPLATE}`}>
                    {Array.from({ length: 7 }).map((_, idx) => (
                        <ShimmerLoader key={`payment-out-head-${idx}`} height={16} className="h-4 w-full" />
                    ))}
                </div>
                <div className="h-px w-full border-b border-[#E9EDF7]" />
                <div className="flex flex-col gap-6">
                    {Array.from({ length: 6 }).map((_, rowIdx) => (
                        <div key={`payment-out-row-${rowIdx}`} className="border-b border-[#F3F4F6] pb-4 px-4">
                            <div className={`grid w-full items-center gap-6 text-[14px] ${PAYMENT_OUT_GRID_TEMPLATE}`}>
                                <div className="flex flex-col gap-2">
                                    <ShimmerLoader height={18} className="h-4 w-24" />
                                    <ShimmerLoader height={14} className="h-3 w-16" />
                                </div>
                                <ShimmerLoader height={18} className="h-4 w-24" />
                                <ShimmerLoader height={18} className="h-4 w-32" />
                                <ShimmerLoader height={18} className="h-4 w-20" />
                                <ShimmerLoader height={18} className="h-4 w-28" />
                                <div className="flex justify-end">
                                    <ShimmerLoader height={18} className="h-4 w-20" />
                                </div>
                                <div className="flex items-center justify-end gap-3">
                                    <ShimmerLoader height={18} width={18} rounded className="h-4 w-4" />
                                    <ShimmerLoader height={18} width={18} rounded className="h-4 w-4" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (!records?.length) {
        return (
            <div className="rounded-[16px] border border-dashed border-[#E5E7EB] py-10 text-center text-sm text-[#9CA3AF]">
                {emptyMessage}
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6 overflow-x-auto min-w-[800px]">
            {/* Header */}
            <div className={`grid w-full items-center gap-6 px-4 text-[14px] font-medium tracking-[-0.02em] leading-[16px] ${PAYMENT_OUT_GRID_TEMPLATE}`}>
                <div className="flex items-center justify-start text-left">
                    <div className={getHeaderClasses('paymentDate')} onClick={() => handleSortClick('paymentDate')}>
                        <span>Date & Time</span>
                        <ArrowDownUp size={14} className={getIconClasses('paymentDate')} />
                    </div>
                </div>
                <div className="flex items-center justify-start text-left">
                    <div className={getHeaderClasses('paymentNumber')} onClick={() => handleSortClick('paymentNumber')}>
                        <span>Payment No.</span>
                        <ArrowDownUp size={14} className={getIconClasses('paymentNumber')} />
                    </div>
                </div>
                <div className="flex items-center justify-start text-left text-[#94A3B8]">
                    <span>Party Details</span>
                </div>
                <div className="flex items-center justify-start text-left text-[#94A3B8]">
                    <span>Invoice Ref</span>
                </div>
                <div className="flex items-center justify-start text-left text-[#94A3B8]">
                    <span>Phone Number</span>
                </div>
                <div className="flex items-center justify-end text-right">
                    <div className={getHeaderClasses('amount')} onClick={() => handleSortClick('amount')}>
                        <span>Amount</span>
                        <ArrowDownUp size={14} className={getIconClasses('amount')} />
                    </div>
                </div>
                <div className="flex items-center justify-end text-right text-[#94A3B8]">Action</div>
            </div>

            {/* Divider */}
            <div className="h-px w-full border-b border-[#E9EDF7]" />

            {/* Body */}
            <div className="flex flex-col gap-6">
                {records.map((record) => (
                    <div
                        key={record.id}
                        className="border-b border-[#F3F4F6] pb-4 px-4 cursor-pointer hover:bg-gray-50/50 transition-colors"
                        onClick={() => {
                            router.push(`/dashboard/purchase/payment-out/${record.id}`);
                        }}
                    >
                        <div className={`grid w-full items-center gap-6 text-[14px] ${PAYMENT_OUT_GRID_TEMPLATE}`}>
                            {/* Date & Time */}
                            <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
                                <span>{new Date(record.paymentDate).toLocaleDateString('en-GB')}</span>
                                <span className="text-[12px] text-[#9CA3AF]">
                                    {(() => {
                                        try {
                                            const time = new Date(record.paymentTime);
                                            return isNaN(time.getTime())
                                                ? record.paymentTime
                                                : time.toLocaleTimeString('en-US', {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                    hour12: true
                                                });
                                        } catch {
                                            return record.paymentTime;
                                        }
                                    })()}
                                </span>
                            </div>

                            {/* Payment Number */}
                            <div className="flex items-center justify-start">
                                <span className="font-bold leading-6 text-[#4F46E5]">{record.paymentNumber}</span>
                            </div>

                            {/* Party Details */}
                            <div className="flex flex-col gap-[2px] font-semibold leading-6 text-[#1E293B]">
                                <span className="truncate">
                                    {record.resolvedPartyName ||
                                     record.partyName ||
                                     record.vendorName || record.customerName ||
                                     record.vendor?.vendorName || record.customer?.customerName || '-'}
                                </span>
                            </div>

                            {/* Invoice Ref */}
                            <div className="flex items-center justify-start font-semibold text-[#1E293B] overflow-hidden">
                                <span className="truncate">
                                    {record.purchaseInvoice?.invoiceNumber || '-'}
                                </span>
                            </div>

                            {/* Phone Number */}
                            <div className="flex items-center justify-start font-medium text-[#1E293B]">
                                {record.resolvedPartyNumber ||
                                 record.partyPhone ||
                                 record.vendorPhone || record.customerPhone ||
                                 record.vendor?.contactNumber || record.customer?.phoneNumber || '-'}
                            </div>

                            {/* Amount */}
                            <div className="flex items-center justify-end font-bold leading-6 text-[#0F172A]">
                                {`₹ ${parseFloat(String(record.amount)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                            </div>

                            {/* Action */}
                            <div className="flex items-center justify-end gap-3 text-[#1E293B]">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        router.push(`/dashboard/purchase/payment-out/${record.id}`);
                                    }}
                                    className="p-1 hover:text-[#4F46E5] transition-colors"
                                    aria-label="View"
                                >
                                    <Eye size={18} />
                                </button>
                                <button
                                    disabled={!!printingId}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onPrint?.(record.id);
                                    }}
                                    className="p-1 hover:text-[#4F46E5] transition-colors disabled:opacity-50"
                                    aria-label="Print"
                                >
                                    {printingId === record.id ? (
                                        <Loader2 size={18} className="animate-spin text-[#4F46E5]" />
                                    ) : (
                                        <Printer size={18} />
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
