'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { InvoiceItem } from '../types/purchaseReturnTypes';
import { Minus, Plus, Search, Loader2, X } from 'lucide-react';
import {
    updatePurchaseReturn,
    fetchPurchaseReturnById,
    fetchVendorById,
    fetchPurchaseInvoiceByInvoiceNumber,
    type PurchaseReturnDetails,
    type VendorResponse,
    type PurchaseReturnRequest,
} from '../services/purchaseReturnApi';
import { getVendorCreditReport } from "@/app/dashboard/credit/services/vendorCreditApi";
import { getUser } from '@/lib/auth';

interface UpdateReturnPopupProps {
    returnId: string;
    onClose: () => void;
    onSave: () => void;
}

type PaymentMethodOption = "cash" | "upi" | "card" | "cheque" | "both";

const paymentMethodOptions: PaymentMethodOption[] = [
    "cash",
    "upi",
    "card",
    "cheque",
    "both",
];

export default function UpdateReturnPopup({ returnId, onClose, onSave }: UpdateReturnPopupProps) {
    const [items, setItems] = useState<InvoiceItem[]>([]);
    const [returnDetails, setReturnDetails] = useState<PurchaseReturnDetails | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [vendorData, setVendorData] = useState<VendorResponse | null>(null);

    // Original Invoice status info
    const [invoiceIsFullyPaid, setInvoiceIsFullyPaid] = useState(false);
    const [invoicePaidAmount, setInvoicePaidAmount] = useState(0);
    const [invoiceBalanceAmount, setInvoiceBalanceAmount] = useState(0);
    const [invoiceTotalAmount, setInvoiceTotalAmount] = useState(0);

    // Account balance
    const [accountBalance, setAccountBalance] = useState<number | null>(null);

    // Payment details
    const [returnMode, setReturnMode] = useState<"refund" | "moveToAccount">("refund");
    const [returnPaymentMethod, setReturnPaymentMethod] = useState<PaymentMethodOption>("cash");
    const [returnPaidAmount, setReturnPaidAmount] = useState<string>("");
    const [returnUpiTransactionId, setReturnUpiTransactionId] = useState("");
    const [returnCardTransactionId, setReturnCardTransactionId] = useState("");
    const [returnChequeRefNo, setReturnChequeRefNo] = useState("");
    const [returnChequeDate, setReturnChequeDate] = useState("");

    // "Both" option amounts
    const [returnCashAmount, setReturnCashAmount] = useState<string>("");
    const [returnUpiAmount, setReturnUpiAmount] = useState<string>("");
    const [returnCardAmount, setReturnCardAmount] = useState<string>("");
    const [returnChequeAmount, setReturnChequeAmount] = useState<string>("");

    const formatCurrency = (amount: number) => new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);

    const fetchAccountBalance = useCallback(async (vendorId: string) => {
        if (!vendorId) return;
        try {
            const data = await getVendorCreditReport({ vendorId });
            if (data.vendors && data.vendors.length > 0) {
                const vendorRow = data.vendors.find(v => v.vendorId === vendorId);
                if (vendorRow) {
                    setAccountBalance(Number(vendorRow.availableCredits) || 0);
                }
            }
        } catch (err) {
            console.error("Failed to fetch vendor credit balance:", err);
            setAccountBalance(null);
        }
    }, []);

    const loadOriginalInvoice = useCallback(async (invoiceNumber: string) => {
        try {
            const inv = await fetchPurchaseInvoiceByInvoiceNumber(invoiceNumber);
            const total = Number(inv.totalAmount) || 0;
            const paid = Number(inv.paidAmount) || 0;
            const balance = (inv.balanceAmount !== undefined && inv.balanceAmount !== null)
                ? Number(inv.balanceAmount)
                : total - paid;

            setInvoiceTotalAmount(total);
            setInvoiceIsFullyPaid(balance <= 0 && total > 0);
            setInvoicePaidAmount(paid);
            setInvoiceBalanceAmount(balance);

            // Update items with max returnable quantity from invoice
            if (inv.items && inv.items.length > 0) {
                setItems(prev => prev.map(pitem => {
                    const invItem = inv.items?.find(ii =>
                        ii.productId === pitem.productId ||
                        (ii.product && ii.product.id === pitem.productId) ||
                        ii.barcode === pitem.barcode
                    );
                    if (invItem) {
                        // For an existing return, the max returnable is what's left in invoice + what's already in this return
                        const remaining = Number(invItem.remainingReturnableQuantity ?? invItem.quantity) || 0;
                        return { ...pitem, maxReturnQty: remaining + pitem.returnQuantity };
                    }
                    return pitem;
                }));
            }
        } catch (err) {
            console.error("Failed to load original invoice for status:", err);
        }
    }, []);

    useEffect(() => {
        const loadReturnDetails = async () => {
            try {
                setIsLoading(true);
                const data = await fetchPurchaseReturnById(returnId);
                setReturnDetails(data);

                // Map items
                const mappedItems: InvoiceItem[] = (data.items || []).map(item => ({
                    id: item.id || '',
                    productId: item.productId || '',
                    productCode: item.productCode || '',
                    productName: item.itemName || '',
                    barcode: item.barcode || '',
                    originalQty: Number(item.quantity) || 0,
                    returnQuantity: Number(item.returnQuantity) || 0,
                    sRate: Number(item.purchaseRate || item.rate || 0),
                    rate: Number(item.rate || 0),
                    reason: item.reason || '',
                    maxReturnQty: Number(item.quantity) || 0,
                }));

                setItems(mappedItems);

                // Payment info
                if (data.paymentMethods && data.paymentMethods.length > 0) {
                    setReturnMode("refund");
                    const method = data.paymentMethods.length > 1 ? "both" : data.paymentMethods[0].toLowerCase() as PaymentMethodOption;

                    if (paymentMethodOptions.includes(method)) {
                        setReturnPaymentMethod(method);
                    }
                    setReturnPaidAmount(String(data.paidAmount || ""));

                    // Populating breakdown info
                    if (data.paymentBreakdown && data.paymentBreakdown.length > 0) {
                        if (method === "both") {
                            data.paymentBreakdown.forEach(pb => {
                                const m = pb.method.toLowerCase();
                                const amt = String(pb.amount || "");
                                if (m === "cash") setReturnCashAmount(amt);
                                else if (m === "upi") {
                                    setReturnUpiAmount(amt);
                                    if (pb.transactionId) setReturnUpiTransactionId(String(pb.transactionId));
                                }
                                else if (m === "card") {
                                    setReturnCardAmount(amt);
                                    if (pb.transactionId) setReturnCardTransactionId(String(pb.transactionId));
                                }
                                else if (m === "cheque") {
                                    setReturnChequeAmount(amt);
                                    if (pb.checkNumber) setReturnChequeRefNo(String(pb.checkNumber));
                                    if (pb.checkDate) setReturnChequeDate(new Date(String(pb.checkDate)).toISOString().split('T')[0]);
                                }
                            });
                        } else {
                            const breakdown = data.paymentBreakdown[0];
                            if (breakdown) {
                                const singleMethod = breakdown.method.toLowerCase();
                                if (singleMethod === "upi") setReturnUpiTransactionId(String(breakdown.transactionId || ""));
                                else if (singleMethod === "card") setReturnCardTransactionId(String(breakdown.transactionId || ""));
                                else if (singleMethod === "cheque") {
                                    setReturnChequeRefNo(String(breakdown.checkNumber || ""));
                                    if (breakdown.checkDate) setReturnChequeDate(new Date(String(breakdown.checkDate)).toISOString().split('T')[0]);
                                }
                            }
                        }
                    }
                } else {
                    setReturnMode("moveToAccount");
                    setReturnPaidAmount("");
                }

                if (data.vendorId) {
                    fetchVendorById(data.vendorId).then(setVendorData);
                    fetchAccountBalance(data.vendorId);
                }

                if (data.originalPurchaseInvoiceNumber) {
                    loadOriginalInvoice(data.originalPurchaseInvoiceNumber);
                }
            } catch (err) {
                console.error("Failed to fetch return details:", err);
                setError(err instanceof Error ? err.message : "Failed to load return details");
            } finally {
                setIsLoading(false);
            }
        };
        loadReturnDetails();
    }, [returnId, fetchAccountBalance, loadOriginalInvoice]);

    const toNumber = (value: string | number | null | undefined): number => {
        if (value === null || value === undefined || value === '') return 0;
        if (typeof value === 'number') return isNaN(value) ? 0 : value;
        const num = parseFloat(String(value).replace(/[^\d.-]/g, ''));
        return isNaN(num) ? 0 : num;
    };

    const handleQuantityChange = (id: string, change: number) => {
        setItems(prev => prev.map(item => {
            if (item.id === id) {
                const currentQty = Math.floor(toNumber(item.returnQuantity));
                const limit = typeof item.maxReturnQty === 'number' ? item.maxReturnQty : item.originalQty;
                const maxQty = Math.floor(limit);

                if (change > 0 && currentQty >= maxQty) {
                    return item;
                }

                let newQty = currentQty + Math.floor(change);
                newQty = Math.max(0, Math.min(newQty, maxQty));
                return { ...item, returnQuantity: newQty };
            }
            return item;
        }));
    };

    const handleReasonChange = (id: string, reason: string) => {
        setItems(prev => prev.map(item => item.id === id ? { ...item, reason } : item));
    };

    const totalRefundAmount = items.reduce((sum, item) => sum + (item.returnQuantity * item.sRate), 0);

    const handleSave = async () => {
        setError(null);
        try {
            setIsSaving(true);
            const user = getUser();
            if (!user) {
                throw new Error('Authentication required.');
            }

            const paidAmountNum = returnMode === "refund" ? parseFloat(returnPaidAmount) || 0 : 0;

            let paymentBreakdownForReturn: NonNullable<PurchaseReturnRequest['paymentBreakdown']> = [];
            if (returnMode === "refund") {
                if (returnPaymentMethod === "both") {
                    if (parseFloat(returnCashAmount) > 0) {
                        paymentBreakdownForReturn.push({
                            method: "cash",
                            amount: parseFloat(returnCashAmount),
                        });
                    }
                    if (parseFloat(returnUpiAmount) > 0) {
                        paymentBreakdownForReturn.push({
                            method: "upi",
                            amount: parseFloat(returnUpiAmount),
                            transactionId: returnUpiTransactionId || undefined,
                        });
                    }
                    if (parseFloat(returnCardAmount) > 0) {
                        paymentBreakdownForReturn.push({
                            method: "card",
                            amount: parseFloat(returnCardAmount),
                            transactionId: returnCardTransactionId || undefined,
                        });
                    }
                    if (parseFloat(returnChequeAmount) > 0) {
                        paymentBreakdownForReturn.push({
                            method: "cheque",
                            amount: parseFloat(returnChequeAmount),
                            checkNumber: returnChequeRefNo || undefined,
                            checkDate: returnChequeDate ? new Date(returnChequeDate).toISOString() : undefined,
                        });
                    }
                } else if (paidAmountNum > 0) {
                    const entry: NonNullable<PurchaseReturnRequest['paymentBreakdown']>[0] = {
                        method: returnPaymentMethod,
                        amount: paidAmountNum,
                    };
                    if (returnPaymentMethod === "upi" && returnUpiTransactionId) entry.transactionId = returnUpiTransactionId;
                    else if (returnPaymentMethod === "card" && returnCardTransactionId) entry.transactionId = returnCardTransactionId;
                    else if (returnPaymentMethod === "cheque") {
                        if (returnChequeRefNo) entry.checkNumber = returnChequeRefNo;
                        if (returnChequeDate) entry.checkDate = new Date(returnChequeDate).toISOString();
                    }
                    paymentBreakdownForReturn = [entry];
                }
            }

            const finalPaidAmount = returnPaymentMethod === "both"
                ? (parseFloat(returnCashAmount) || 0) +
                (parseFloat(returnUpiAmount) || 0) +
                (parseFloat(returnCardAmount) || 0) +
                (parseFloat(returnChequeAmount) || 0)
                : paidAmountNum;

            const payload: Partial<PurchaseReturnRequest> = {
                returnDate: new Date().toISOString().split('T')[0],
                paymentMethods: returnMode === "refund"
                    ? [returnPaymentMethod]
                    : [],
                paymentBreakdown: paymentBreakdownForReturn,
                paidAmount: finalPaidAmount,
                isFullyPaid: returnMode === "refund" && finalPaidAmount >= totalRefundAmount,
                items: items.map((item, idx) => ({
                    productId: item.productId,
                    itemName: item.productName,
                    barcode: item.barcode,
                    quantity: Number(item.originalQty),
                    rate: Number(item.rate),
                    purchaseRate: Number(item.sRate),
                    rateAfterDiscountAdjustment: Number(item.rate),
                    billedCost: Number(item.sRate),
                    purchaseAmount: Number(item.returnQuantity) * Number(item.sRate),
                    billedAmount: Number(item.returnQuantity) * Number(item.sRate),
                    saleAmount: Number(item.returnQuantity) * Number(item.rate),
                    returnQuantity: Number(item.returnQuantity),
                    reason: item.reason || "",
                    sequenceNumber: idx + 1
                })),
                updatedBy: user.id
            };

            await updatePurchaseReturn(returnId, payload);
            onSave();
            onClose();
        } catch (err) {
            console.error("Failed to update purchase return:", err);
            setError(err instanceof Error ? err.message : "Failed to save changes");
        } finally {
            setIsSaving(false);
        }
    };

    const formatDateLabel = (dateString: string): string => {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
            return dateString;
        }
        return date.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const calculateDaysAgo = (dateString: string): string => {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
            return "some time ago";
        }
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - date.getTime());
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        return `${diffDays} days ago`;
    };

    const getInvoiceStatusLabel = () => {
        if (invoiceIsFullyPaid) {
            return (
                <div className="flex flex-col">
                    <span className="font-medium text-sm text-[#64748B]">Invoice status : fully paid</span>
                    <span className="font-semibold text-lg text-[#1E293B]">₹{formatCurrency(invoiceTotalAmount)}</span>
                </div>
            );
        }
        if (invoicePaidAmount > 0) {
            return (
                <div className="flex flex-col">
                    <span className="font-medium text-sm text-[#64748B]">Invoice status : Partial</span>
                    <span className="font-medium text-xs text-[#64748B]">paid : ₹{formatCurrency(invoicePaidAmount)}</span>
                    <span className="font-medium text-xs text-[#64748B]">bal : ₹{formatCurrency(invoiceBalanceAmount)}</span>
                </div>
            );
        }
        return (
            <div className="flex flex-col">
                <span className="font-medium text-sm text-[#64748B]">Invoice status : Unpaid</span>
                <span className="font-semibold text-lg text-[#1E293B]">₹{formatCurrency(invoiceTotalAmount)}</span>
            </div>
        );
    };

    const filteredItemsList = items.filter(item => {
        if (!searchQuery.trim()) return true;
        const query = searchQuery.toLowerCase();
        return item.productCode.toLowerCase().includes(query) ||
            item.productName.toLowerCase().includes(query) ||
            item.barcode.toLowerCase().includes(query);
    });

    if (isLoading) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
                <div className="bg-white rounded-2xl border border-[#EEF0F4] p-8 flex flex-col items-center gap-4">
                    <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5]" />
                    <p className="text-gray-600 font-medium">Loading return details...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
            <div className="relative bg-white rounded-2xl w-full max-w-[1107px] flex flex-col p-10 overflow-y-auto shadow-2xl max-h-[95vh]">
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors z-10"
                >
                    <X className="w-5 h-5 text-gray-600" />
                </button>

                <div className="flex flex-col gap-0 overflow-y-auto" style={{ maxHeight: "calc(95vh - 120px)" }}>
                    {/* Header section */}
                    <div className="flex flex-row gap-4 items-start mb-5 flex-shrink-0">
                        {/* Vendor Summary Card */}
                        <div className="flex flex-row items-center gap-4 bg-white rounded-2xl p-4 border-l-[8px] border-[#4F46E5] shadow-sm min-w-[380px]">
                            <div className="relative w-[72px] h-[72px] flex-shrink-0">
                                <Image src="/customerDetailsIcon.svg" alt="Vendor" width={72} height={72} />
                            </div>
                            <div className="flex flex-col gap-1">
                                <h3 className="font-semibold text-[18px] text-[#1E293B]">
                                    {String(vendorData?.vendorDetails?.vendorName || returnDetails?.vendorName || "Unknown Vendor")}
                                </h3>
                                <p className="text-sm text-[#64748B]">
                                    {String(vendorData?.vendorDetails?.contactNumber || returnDetails?.vendorPhone || "N/A")}
                                </p>
                                <p className="text-sm text-[#64748B]">Invoice: {returnDetails?.originalPurchaseInvoiceNumber}</p>
                                <div className="flex flex-row items-center gap-2">
                                    <p className="text-xs text-[#64748B]">Returned on {returnDetails ? formatDateLabel(returnDetails.returnDate) : ""}</p>
                                    {returnDetails && (
                                        <div className="flex items-center justify-center px-2 py-0.5 bg-[#EEF2FF] rounded-xl">
                                            <span className="text-xs text-[#4F46E5]">{calculateDaysAgo(returnDetails.returnDate)}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Invoice Status Card */}
                        <div className="flex flex-col gap-1 items-center justify-center bg-[#EEF2FF] rounded-2xl px-6 py-4 w-[240px] min-h-[100px] shadow-sm">
                            {getInvoiceStatusLabel()}
                        </div>

                        {/* Account Balance Card */}
                        <div className="flex flex-col gap-1 items-center justify-center bg-[#EEF2FF] rounded-2xl px-6 py-4 w-[240px] min-h-[100px] shadow-sm">
                            <span className="font-medium text-sm text-[#64748B]">Account Balance</span>
                            <p className={`text-xl font-bold ${Number(accountBalance ?? 0) > 0 ? "text-[#DC2626]" : "text-[#94A3B8]"}`}>
                                {accountBalance !== null ? `₹ ${formatCurrency(accountBalance)}` : "₹ 0.00"}
                            </p>
                        </div>
                    </div>

                    {/* Search items bar */}
                    <div className="relative w-full h-[48px] mb-4 flex-shrink-0">
                        <div className="absolute inset-0 bg-[rgba(148,163,184,0.1)] rounded-xl"></div>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search product code or name"
                            className="absolute inset-0 w-full h-full bg-transparent px-12 text-[#0F172A] text-sm focus:outline-none"
                        />
                        <Search className="absolute left-5 top-3.5 w-[18px] h-[18px] text-[#64748B]" />
                    </div>

                    {/* Table Headers */}
                    <div className="w-full flex flex-col gap-0 flex-shrink-0">
                        <div className="hidden md:grid grid-cols-[110px_140px_130px_90px_150px_70px_70px_1fr] gap-4 px-4 items-end mb-2 min-w-[1000px]">
                            <span className="text-[#94A3B8] text-sm font-medium">Product Code</span>
                            <span className="text-[#94A3B8] text-sm font-medium">Product Name</span>
                            <span className="text-[#94A3B8] text-sm font-medium">Barcode</span>
                            <span className="text-[#94A3B8] text-sm font-medium">Original Qty</span>
                            <span className="text-[#94A3B8] text-sm font-medium">Return Quantity</span>
                            <span className="text-[#94A3B8] text-sm font-medium">P.Rate</span>
                            <span className="text-[#94A3B8] text-sm font-medium">Rate</span>
                            <span className="text-[#94A3B8] text-sm font-medium">Reason</span>
                        </div>
                        <div className="w-full h-[1px] bg-[#E9EDF7]"></div>
                    </div>

                    {/* Items List */}
                    <div className="overflow-y-auto mb-4 flex-grow min-h-[150px]" style={{ maxHeight: "300px" }}>
                        <div className="flex flex-col">
                            {filteredItemsList.map((item) => {
                                const isMaxQtyReached = item.returnQuantity >= (item.maxReturnQty ?? item.originalQty);
                                return (
                                    <div key={item.id} className="grid grid-cols-[110px_140px_130px_90px_150px_70px_70px_1fr] gap-4 px-4 items-center py-3 border-b border-[#E9EDF7]/50 hover:bg-gray-50 min-w-[1000px]">
                                        <span className="text-[#1E293B] font-semibold text-sm">{item.productCode}</span>
                                        <span className="text-[#1E293B] font-bold text-sm">{item.productName}</span>
                                        <span className="text-[#1E293B] text-sm">{item.barcode}</span>
                                        <span className="text-[#1E293B] font-bold text-sm pl-4">{item.originalQty}</span>

                                        <div className="flex flex-row items-center gap-2">
                                            <button onClick={() => handleQuantityChange(item.id, -1)} className="w-8 h-8 bg-[#1E293B] rounded flex items-center justify-center hover:bg-black transition-colors">
                                                <Minus className="text-white w-4 h-4" />
                                            </button>
                                            <div className="w-10 h-8 bg-[rgba(217,217,217,0.16)] rounded flex items-center justify-center">
                                                <span className="text-[#0F172A] font-medium">{item.returnQuantity}</span>
                                            </div>
                                            <button
                                                onClick={() => handleQuantityChange(item.id, 1)}
                                                disabled={isMaxQtyReached}
                                                className={`w-8 h-8 rounded flex items-center justify-center transition-colors ${isMaxQtyReached
                                                    ? 'bg-gray-300 cursor-not-allowed'
                                                    : 'bg-[#1E293B] hover:bg-black'
                                                    }`}
                                            >
                                                <Plus className="text-white w-4 h-4" />
                                            </button>
                                        </div>

                                        <span className="text-[#1E293B] font-bold text-sm">{item.sRate.toFixed(2)}</span>
                                        <span className="text-[#1E293B] text-sm">{item.rate.toFixed(2)}</span>

                                        <input
                                            type="text"
                                            value={item.reason}
                                            onChange={(e) => handleReasonChange(item.id, e.target.value)}
                                            placeholder="Reason (Optional)"
                                            className="w-full h-8 bg-[rgba(217,217,217,0.16)] rounded-lg px-3 text-sm text-[#1E293B] focus:outline-none"
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex-shrink-0 border-t border-[#E9EDF7] pt-4">
                        <div className="flex flex-row items-center justify-between mb-4">
                            <div className="flex flex-col gap-3">
                                <div className="flex items-center bg-[rgba(148,163,184,0.12)] rounded-[14px] p-1 w-fit">
                                    <button
                                        onClick={() => setReturnMode("refund")}
                                        className={`px-5 py-2 rounded-[10px] text-sm font-semibold transition-all ${returnMode === "refund" ? "bg-[#4F46E5] text-white" : "text-[#64748B]"}`}
                                    >
                                        Refund
                                    </button>
                                    <button
                                        onClick={() => setReturnMode("moveToAccount")}
                                        className={`px-5 py-2 rounded-[10px] text-sm font-semibold transition-all ${returnMode === "moveToAccount" ? "bg-[#4F46E5] text-white" : "text-[#64748B]"}`}
                                    >
                                        Move to Account
                                    </button>
                                </div>

                                {returnMode === "refund" && (
                                    <div className="flex flex-col gap-3">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            {paymentMethodOptions.map((method) => (
                                                <button
                                                    key={method}
                                                    onClick={() => setReturnPaymentMethod(method)}
                                                    className={`border rounded-xl px-4 py-2 text-sm font-semibold uppercase transition-all ${returnPaymentMethod === method ? "bg-[#4F46E5] border-[#4F46E5] text-white" : "bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.5)] text-[#4F46E5]"}`}
                                                >
                                                    {method}
                                                </button>
                                            ))}
                                        </div>
                                        <div className="flex flex-col gap-3 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                                            {returnPaymentMethod !== "both" ? (
                                                <div className="flex items-center gap-4">
                                                    <div className="flex flex-col gap-1">
                                                        <label className="text-xs font-semibold text-[#64748B]">Paid Amount</label>
                                                        <input
                                                            type="number"
                                                            value={returnPaidAmount}
                                                            onChange={(e) => setReturnPaidAmount(e.target.value)}
                                                            className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-36 focus:outline-none"
                                                        />
                                                    </div>
                                                    {returnPaymentMethod === "upi" && (
                                                        <div className="flex flex-col gap-1">
                                                            <label className="text-xs font-semibold text-[#64748B]">Transaction ID</label>
                                                            <input
                                                                type="text"
                                                                value={returnUpiTransactionId}
                                                                onChange={(e) => setReturnUpiTransactionId(e.target.value)}
                                                                className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-64 focus:outline-none"
                                                            />
                                                        </div>
                                                    )}
                                                    {returnPaymentMethod === "card" && (
                                                        <div className="flex flex-col gap-1">
                                                            <label className="text-xs font-semibold text-[#64748B]">Card Ref #</label>
                                                            <input
                                                                type="text"
                                                                value={returnCardTransactionId}
                                                                onChange={(e) => setReturnCardTransactionId(e.target.value)}
                                                                className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-64 focus:outline-none"
                                                            />
                                                        </div>
                                                    )}
                                                    {returnPaymentMethod === "cheque" && (
                                                        <div className="flex items-center gap-4">
                                                            <div className="flex flex-col gap-1">
                                                                <label className="text-xs font-semibold text-[#64748B]">Cheque Ref #</label>
                                                                <input
                                                                    type="text"
                                                                    value={returnChequeRefNo}
                                                                    onChange={(e) => setReturnChequeRefNo(e.target.value)}
                                                                    className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-48 focus:outline-none"
                                                                />
                                                            </div>
                                                            <div className="flex flex-col gap-1">
                                                                <label className="text-xs font-semibold text-[#64748B]">Cheque Date</label>
                                                                <input
                                                                    type="date"
                                                                    value={returnChequeDate}
                                                                    onChange={(e) => setReturnChequeDate(e.target.value)}
                                                                    className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-48 focus:outline-none"
                                                                />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                /* Both Mode Fields */
                                                <div className="flex flex-col gap-4">
                                                    <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                                                        {/* Cash */}
                                                        <div className="flex flex-col gap-1">
                                                            <label className="text-xs font-semibold text-[#64748B]">Cash Amount</label>
                                                            <input
                                                                type="number"
                                                                value={returnCashAmount}
                                                                onChange={(e) => setReturnCashAmount(e.target.value)}
                                                                placeholder="0.00"
                                                                className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-full focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                                            />
                                                        </div>

                                                        {/* UPI */}
                                                        <div className="flex flex-col gap-1">
                                                            <label className="text-xs font-semibold text-[#64748B]">UPI Amount</label>
                                                            <div className="flex gap-2">
                                                                <input
                                                                    type="number"
                                                                    value={returnUpiAmount}
                                                                    onChange={(e) => setReturnUpiAmount(e.target.value)}
                                                                    placeholder="0.00"
                                                                    className={`bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#4F46E5] ${parseFloat(returnUpiAmount) > 0 ? "w-32" : "w-full"}`}
                                                                />
                                                                {parseFloat(returnUpiAmount) > 0 && (
                                                                    <input
                                                                        type="text"
                                                                        value={returnUpiTransactionId}
                                                                        onChange={(e) => setReturnUpiTransactionId(e.target.value)}
                                                                        placeholder="Transaction ID"
                                                                        className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm flex-1 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                                                    />
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Card */}
                                                        <div className="flex flex-col gap-1">
                                                            <label className="text-xs font-semibold text-[#64748B]">Card Amount</label>
                                                            <div className="flex gap-2">
                                                                <input
                                                                    type="number"
                                                                    value={returnCardAmount}
                                                                    onChange={(e) => setReturnCardAmount(e.target.value)}
                                                                    placeholder="0.00"
                                                                    className={`bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#4F46E5] ${parseFloat(returnCardAmount) > 0 ? "w-32" : "w-full"}`}
                                                                />
                                                                {parseFloat(returnCardAmount) > 0 && (
                                                                    <input
                                                                        type="text"
                                                                        value={returnCardTransactionId}
                                                                        onChange={(e) => setReturnCardTransactionId(e.target.value)}
                                                                        placeholder="Card Ref #"
                                                                        className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm flex-1 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                                                    />
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Cheque */}
                                                        <div className="flex flex-col gap-1">
                                                            <label className="text-xs font-semibold text-[#64748B]">Cheque Amount</label>
                                                            <div className="flex flex-col gap-2">
                                                                <div className="flex gap-2">
                                                                    <input
                                                                        type="number"
                                                                        value={returnChequeAmount}
                                                                        onChange={(e) => setReturnChequeAmount(e.target.value)}
                                                                        placeholder="0.00"
                                                                        className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm w-full focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                                                    />
                                                                </div>
                                                                {parseFloat(returnChequeAmount) > 0 && (
                                                                    <div className="flex gap-2">
                                                                        <input
                                                                            type="text"
                                                                            value={returnChequeRefNo}
                                                                            onChange={(e) => setReturnChequeRefNo(e.target.value)}
                                                                            placeholder="Cheque #"
                                                                            className="bg-[#F5F5F5] rounded-lg h-10 px-4 text-sm flex-1 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                                                        />
                                                                        <input
                                                                            type="date"
                                                                            value={returnChequeDate}
                                                                            onChange={(e) => setReturnChequeDate(e.target.value)}
                                                                            className="bg-[#F5F5F5] rounded-lg h-10 px-3 text-xs w-40 focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
                                                                        />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col items-end gap-1">
                                <span className="font-medium text-base text-[#64748B]">Total Refund Amount</span>
                                <span className="text-[#1E293B] font-bold text-[32px] leading-tight">₹ {formatCurrency(totalRefundAmount)}</span>
                            </div>
                        </div>

                        {error && <div className="text-right text-sm text-red-600 mb-4">{error}</div>}

                        <div className="flex justify-end gap-4 mt-2">
                            <button onClick={onClose} className="px-8 py-2.5 bg-gray-100 text-[#1E293B] rounded-[27px] font-semibold hover:bg-gray-200 transition-colors">Cancel</button>
                            <button onClick={handleSave} disabled={isSaving} className="px-8 py-2.5 bg-[#4F46E5] text-white rounded-[27px] font-semibold hover:bg-[#4338CA] transition-colors disabled:bg-gray-300 shadow-md">
                                {isSaving ? "Saving..." : "Save Changes"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
