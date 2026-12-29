'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { useAuthContext } from '@/context/AuthContext';
import { ArrowLeft, Loader2 } from 'lucide-react';
import {
    fetchVendorCreditById,
    type VendorCreditDetailResponse,
    type VendorCreditDetailItem,
} from '../services/vendorCreditNoteApi';
import Loader from '@/components/Loader';

const STATUS_STYLES: Record<string, { bg: string; border: string; text: string; label: string }> = {
    draft: { bg: 'bg-[rgba(148,163,184,0.1)]', border: 'border-[#94A3B8]', text: 'text-[#94A3B8]', label: 'Draft' },
    open: { bg: 'bg-[rgba(59,130,246,0.08)]', border: 'border-[#3B82F6]', text: 'text-[#3B82F6]', label: 'Open' },
    applied: { bg: 'bg-[rgba(16,185,129,0.1)]', border: 'border-[#10B981]', text: 'text-[#10B981]', label: 'Applied' },
};

const formatCurrency = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num || 0);
};

const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

function ReadOnlyField({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex flex-col gap-2">
            <label className="text-[#0F172A] font-semibold text-base tracking-tight">{label}</label>
            <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] h-12 px-6 flex items-center">
                <span className="text-[#1E293B] font-medium">{value || '—'}</span>
            </div>
        </div>
    );
}

function ReadOnlyTextArea({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex flex-col gap-2">
            <label className="text-[#0F172A] font-semibold text-base tracking-tight">{label}</label>
            <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] p-6 min-h-[80px]">
                <span className="text-[#1E293B] font-medium">{value || '—'}</span>
            </div>
        </div>
    );
}

function ItemsTable({ items }: { items: VendorCreditDetailItem[] }) {
    if (!items || items.length === 0) return null;

    return (
        <div className="flex flex-col gap-4 mt-6">
            <div className="rounded-2xl border border-[#94A3B8]/20">
                <div className="inline-block min-w-full w-full">
                    {/* Header */}
                    <div className="bg-[rgba(79,70,229,0.12)] h-14 flex items-center border-b border-[#F6F7FB] rounded-t-[20px]">
                        <div className="flex items-center justify-center h-full px-3 w-14">
                            <span className="text-[#1E293B] font-semibold text-sm">S.No</span>
                        </div>
                        <div className="w-[0.4px] h-14 bg-white" />
                        <div className="flex items-center px-4 flex-[3] h-full">
                            <span className="text-[#1E293B] font-semibold text-sm">Item Details</span>
                        </div>
                        <div className="w-[0.4px] h-14 bg-white" />
                        <div className="flex items-center justify-center px-4 flex-[1] h-full">
                            <span className="text-[#1E293B] font-semibold text-sm">Quantity</span>
                        </div>
                        <div className="w-[0.4px] h-14 bg-white" />
                        <div className="flex items-center justify-end px-4 flex-[1.5] h-full">
                            <span className="text-[#1E293B] font-semibold text-sm">Rate</span>
                        </div>
                        <div className="w-[0.4px] h-14 bg-white" />
                        <div className="flex items-center justify-center px-4 flex-[1.5] h-full">
                            <span className="text-[#1E293B] font-semibold text-sm">Tax</span>
                        </div>
                        <div className="w-[0.4px] h-14 bg-white" />
                        <div className="flex items-center justify-end px-4 flex-[1] h-full">
                            <span className="text-[#1E293B] font-semibold text-sm">Amount</span>
                        </div>
                    </div>

                    {/* Rows */}
                    <div className="bg-white rounded-b-[20px]">
                        {items.map((item, index) => {
                            const amount = item.totalAmount ?? (Number(item.quantity) * Number(item.rate) - (Number(item.discountAmount) || 0));
                            return (
                                <div
                                    key={item.id}
                                    className="h-[51px] flex items-center border-t-[0.4px] border-[#94A3B8]"
                                >
                                    <div className="flex items-center justify-center h-full px-3 w-14">
                                        <span className="text-[#1E293B] text-sm">{index + 1}</span>
                                    </div>
                                    <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />
                                    <div className="flex flex-col justify-center px-4 flex-[3] h-full">
                                        <span className="text-[#1E293B] text-sm font-medium">{item.itemName}</span>
                                        {(item.hsnCode || item.barcode) && (
                                            <span className="text-[#94A3B8] text-xs">
                                                {item.hsnCode ? `HSN: ${item.hsnCode}` : ''}
                                                {item.hsnCode && item.barcode ? ' · ' : ''}
                                                {item.barcode ? `Barcode: ${item.barcode}` : ''}
                                            </span>
                                        )}
                                    </div>
                                    <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />
                                    <div className="flex items-center justify-center px-4 flex-[1] h-full">
                                        <span className="text-[#1E293B] text-sm">{item.quantity} {item.unit || ''}</span>
                                    </div>
                                    <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />
                                    <div className="flex items-center justify-end px-4 flex-[1.5] h-full">
                                        <span className="text-[#1E293B] text-sm">₹ {formatCurrency(item.rate)}</span>
                                    </div>
                                    <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />
                                    <div className="flex items-center justify-center px-4 flex-[1.5] h-full">
                                        <span className="text-[#1E293B] text-sm">{item.taxPercent ?? 0}%</span>
                                    </div>
                                    <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />
                                    <div className="flex items-center justify-end px-4 flex-[1] h-full">
                                        <span className="text-[#1E293B] text-sm font-medium">₹ {formatCurrency(amount)}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function VendorCreditViewPage() {
    const { isInitialized } = useAuthContext();
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;

    const [data, setData] = useState<VendorCreditDetailResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isInitialized || !id) return;
        const load = async () => {
            try {
                setIsLoading(true);
                const result = await fetchVendorCreditById(id);
                setData(result);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load vendor credit note');
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, [isInitialized, id]);

    if (!isInitialized) return <Loader message="Initializing..." />;

    if (isLoading) {
        return (
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex items-center justify-center h-[calc(100vh-100px)]">
                    <Loader2 className="animate-spin w-8 h-8 text-[#4F46E5]" />
                </div>
            </DashboardLayout>
        );
    }

    if (error || !data) {
        return (
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex flex-col gap-4 px-8 py-6">
                    <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                        {error || 'Vendor credit note not found'}
                    </div>
                    <button onClick={() => router.back()} className="w-fit text-sm text-[#4F46E5] font-semibold">
                        ← Go back
                    </button>
                </div>
            </DashboardLayout>
        );
    }

    const statusKey = (data.status || 'draft').toLowerCase();
    const statusStyle = STATUS_STYLES[statusKey] || STATUS_STYLES.draft;
    const creditNoteNumber = data.vendorCreditNoteNumber || data.creditNoteNumber || '';
    const vendorDisplay = data.vendorPhone
        ? `${data.vendorName} · ${data.vendorPhone}`
        : (data.vendorName || '');
    const creditDate = data.creditNoteDate ? formatDate(data.creditNoteDate) : formatDate(data.createdAt);
    const items = data.items || [];

    const subTotal = items.reduce((s, i) => s + (Number(i.quantity) * Number(i.rate) - (Number(i.discountAmount) || 0)), 0);
    const totalTax = items.reduce((s, i) => s + (Number(i.taxAmount) || 0), 0);

    const refundApplication = data.applications?.find(app => app.type === 'cash_refund');

    return (
        <DashboardLayout>
            <DashboardHeader />

            <div className="flex flex-col pb-[120px]" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                {/* Page Title */}
                <div className="flex flex-col mb-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <h1 className="text-[#1E293B] font-bold text-2xl leading-6 tracking-tight">
                                Vendor Credit Note
                            </h1>
                            <div className={`inline-flex items-center px-3 py-0.5 rounded-[33px] border ${statusStyle.bg} ${statusStyle.border}`}>
                                <span className={`font-medium text-xs ${statusStyle.text}`}>{statusStyle.label}</span>
                            </div>
                        </div>
                        <button
                            onClick={() => router.back()}
                            className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                        >
                            <ArrowLeft size={18} />
                            Go back
                        </button>
                    </div>
                </div>

                {/* Main Content Card */}
                <div className="bg-white rounded-2xl p-8 flex flex-col gap-4 shadow-sm border border-gray-50">

                    {/* Header Fields - left half */}
                    <div className="flex flex-col gap-4 w-full lg:w-1/2">
                        {vendorDisplay && <ReadOnlyField label="Vendor Name / ID" value={vendorDisplay} />}
                        <ReadOnlyField label="Credit Note #" value={creditNoteNumber} />
                        {data.purchaseInvoiceNumber && (
                            <ReadOnlyField label="Order Number" value={data.purchaseInvoiceNumber} />
                        )}
                        <ReadOnlyField label="Credit Date" value={creditDate} />
                        {data.reason && <ReadOnlyTextArea label="Subject" value={data.reason} />}
                    </div>

                    {/* Items Table */}
                    <ItemsTable items={items} />

                    {/* Return Options - matching 'new' page UI */}
                    <div className="flex flex-col gap-4 mt-8">
                        <div className="flex items-center bg-[rgba(148,163,184,0.12)] rounded-[14px] p-1 w-fit">
                            <div
                                className={`px-5 py-2 rounded-[10px] text-sm font-semibold transition-all ${refundApplication
                                    ? "bg-[#4F46E5] text-white shadow-sm"
                                    : "text-[#64748B]"
                                    }`}
                            >
                                Refund
                            </div>
                            <div
                                className={`px-5 py-2 rounded-[10px] text-sm font-semibold transition-all ${!refundApplication
                                    ? "bg-[#4F46E5] text-white shadow-sm"
                                    : "text-[#64748B]"
                                    }`}
                            >
                                Move to Account
                            </div>
                        </div>

                        {refundApplication && (
                            <div className="flex flex-col gap-4">
                                <div className="flex items-center gap-2 flex-wrap">
                                    {["cash", "upi", "card", "check", "both"].map((method) => {
                                        const paymentMethods = refundApplication.paymentMethods || [];
                                        const isBoth = method === 'both' && paymentMethods.length > 1;
                                        const isSingle = method !== 'both' && paymentMethods.length <= 1 && (
                                            paymentMethods.includes(method) ||
                                            refundApplication.paymentMethod === method ||
                                            (method === 'check' && (paymentMethods.includes('cheque') || refundApplication.paymentMethod === 'cheque'))
                                        );
                                        const highlighted = isBoth || isSingle;

                                        return (
                                            <div
                                                key={method}
                                                className={`border rounded-xl px-4 py-2 text-sm font-semibold uppercase transition-all ${highlighted
                                                    ? "bg-[#4F46E5] border-[#4F46E5] text-white shadow-sm"
                                                    : "bg-white border-[#E9EDF7] text-[#64748B]"
                                                    }`}
                                            >
                                                {method}
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Breakdown Grid */}
                                {(() => {
                                    const parsePaymentBreakdown = (notes: string | null) => {
                                        if (!notes) return [];
                                        const parts = notes.split(' + ');
                                        return parts.map(part => {
                                            const match = part.trim().match(/^([\d.]+)\s+(.*)$/i);
                                            if (match) {
                                                return {
                                                    amount: match[1],
                                                    method: match[2].toLowerCase()
                                                };
                                            }
                                            return null;
                                        }).filter(Boolean);
                                    };
                                    const breakdown = parsePaymentBreakdown(refundApplication.notes);
                                    if (breakdown.length === 0) return null;

                                    return (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 bg-white p-4 rounded-2xl border border-[#E9EDF7]">
                                            {breakdown.map((item, idx) => (
                                                <div key={idx} className="flex flex-col gap-1.5">
                                                    <label className="text-xs font-bold text-[#64748B] px-1 uppercase tracking-wider">{item!.method} Amount</label>
                                                    <div className="bg-gray-50 border border-[#E9EDF7] rounded-xl h-11 px-4 flex items-center text-sm text-[#1E293B] font-medium">
                                                        ₹ {formatCurrency(item!.amount)}
                                                    </div>
                                                    {/* Transaction Details */}
                                                    {item!.method === 'upi' && refundApplication.transactionId && (
                                                        <div className="mt-1 flex flex-col gap-0.5 px-1">
                                                            <span className="text-[10px] font-bold text-[#94A3B8] uppercase">Transaction ID</span>
                                                            <span className="text-xs text-[#1E293B] font-medium truncate">{refundApplication.transactionId}</span>
                                                        </div>
                                                    )}
                                                    {item!.method === 'card' && refundApplication.transactionId && (
                                                        <div className="mt-1 flex flex-col gap-0.5 px-1">
                                                            <span className="text-[10px] font-bold text-[#94A3B8] uppercase">Card Ref #</span>
                                                            <span className="text-xs text-[#1E293B] font-medium truncate">{refundApplication.transactionId}</span>
                                                        </div>
                                                    )}
                                                    {(item!.method === 'cheque' || item!.method === 'check') && refundApplication.checkNumber && (
                                                        <div className="mt-1 flex flex-col gap-0.5 px-1">
                                                            <span className="text-[10px] font-bold text-[#94A3B8] uppercase">Cheque Ref #</span>
                                                            <span className="text-xs text-[#1E293B] font-medium truncate">{refundApplication.checkNumber}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    );
                                })()}
                            </div>
                        )}
                    </div>

                    {/* Summary */}
                    <div className="mt-8 flex justify-end">
                        <div className="flex flex-col gap-[11px] w-[483px]">
                            <div className="h-10 flex items-center justify-between">
                                <span className="text-[#000000] font-medium text-base">Sub total</span>
                                <span className="text-[#000000] font-medium text-xl" style={{ fontFamily: 'Inter' }}>
                                    ₹ {formatCurrency(subTotal)}
                                </span>
                            </div>

                            <div className="bg-[rgba(148,163,184,0.02)] border border-[rgba(148,163,184,0.6)] rounded-2xl p-[22px_20px] flex flex-col gap-3">
                                {totalTax > 0 && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#0F172A] font-semibold text-base">Tax Amount</span>
                                        <span className="text-[#1E293B] font-bold text-sm" style={{ fontFamily: 'Inter' }}>
                                            ₹ {formatCurrency(totalTax)}
                                        </span>
                                    </div>
                                )}
                                {refundApplication && (
                                    <>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[#4F46E5] font-medium text-base">Refund Amount</span>
                                            <span className="text-[#4F46E5] font-bold text-sm" style={{ fontFamily: 'Inter' }}>
                                                ₹ {formatCurrency(refundApplication.appliedAmount)}
                                            </span>
                                        </div>
                                        {refundApplication.notes && (
                                            <div className="flex items-center justify-end -mt-2">
                                                <span className="text-[#94A3B8] text-xs italic">{refundApplication.notes}</span>
                                            </div>
                                        )}
                                    </>
                                )}
                                <div className="flex items-center justify-between">
                                    <span className="text-[#000000] font-medium text-base">Applied Amount</span>
                                    <span className="text-[#1E293B] font-bold text-sm" style={{ fontFamily: 'Inter' }}>
                                        ₹ {formatCurrency(data.appliedAmount)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-[#000000] font-medium text-base">Available Credit</span>
                                    <span className="text-[#10B981] font-bold text-sm" style={{ fontFamily: 'Inter' }}>
                                        ₹ {formatCurrency(data.availableAmount)}
                                    </span>
                                </div>
                            </div>

                            <div className="w-full h-0 border-t-[0.8px] border-[#94A3B8] my-2" />

                            <div className="h-10 flex items-center justify-between">
                                <span className="text-[#0F172A] font-medium text-base">Total Amount</span>
                                <span className="text-[#1E293B] font-bold text-4xl leading-6" style={{ fontFamily: 'Inter' }}>
                                    ₹ {formatCurrency(data.totalAmount)}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="fixed bottom-[var(--tabbar,0px)] left-0 lg:left-[260px] right-0 h-20 lg:h-[100px] bg-white border-t border-[#F3F4F6] flex items-center justify-center gap-3 px-4 lg:gap-6 lg:px-10 z-[100] shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.03)]">
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="bg-[rgba(148,163,184,0.2)] border border-[#94A3B8] rounded-xl px-8 py-3.5 transition-all hover:bg-[rgba(148,163,184,0.3)]"
                >
                    <span className="text-[#64748B] font-bold text-base">Go Back</span>
                </button>
            </div>
        </DashboardLayout>
    );
}
