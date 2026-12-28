'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Plus, Trash2, ChevronDown, Loader2 } from 'lucide-react';

import { fetchProducts, ProductApiResponse } from '../../../new/services/productApi';

export interface VendorCreditItem {
    id: string;
    productId: string;
    itemName: string;
    barcode: string;
    hsnCode: string;
    unit: string;
    quantity: number;
    rate: number;
    discountAmount: number;
    discountPercent: number;
    taxPercent: number;
    taxAmount: number;
    amount: number; // Mapping to amountBeforeTax
    totalAmount: number; // Mapping to totalAmount in API
    reason: string;
}

interface VendorCreditItemsTableProps {
    items: VendorCreditItem[];
    onItemsChange: (items: VendorCreditItem[]) => void;
    returnMode: 'refund' | 'moveToAccount';
    setReturnMode: (mode: 'refund' | 'moveToAccount') => void;
    paymentMethod: string;
    setPaymentMethod: (method: string) => void;
    paidAmount: string;
    setPaidAmount: (amount: string) => void;
    upiTransactionId: string;
    setUpiTransactionId: (id: string) => void;
    cardTransactionId: string;
    setCardTransactionId: (id: string) => void;
    chequeRefNo: string;
    setChequeRefNo: (no: string) => void;
    chequeDate: string;
    setChequeDate: (date: string) => void;
    cashAmount: string;
    setCashAmount: (amount: string) => void;
    upiAmount: string;
    setUpiAmount: (amount: string) => void;
    cardAmount: string;
    setCardAmount: (amount: string) => void;
    chequeAmount: string;
    setChequeAmount: (amount: string) => void;
}

const paymentMethodOptions = ["cash", "upi", "card", "cheque", "both"];

const TAX_OPTIONS = [0, 5, 10, 12, 18, 28];

export function VendorCreditItemsTable({
    items,
    onItemsChange,
    returnMode,
    setReturnMode,
    paymentMethod,
    setPaymentMethod,
    paidAmount,
    setPaidAmount,
    upiTransactionId,
    setUpiTransactionId,
    cardTransactionId,
    setCardTransactionId,
    chequeRefNo,
    setChequeRefNo,
    chequeDate,
    setChequeDate,
    cashAmount,
    setCashAmount,
    upiAmount,
    setUpiAmount,
    cardAmount,
    setCardAmount,
    chequeAmount,
    setChequeAmount
}: VendorCreditItemsTableProps) {
    const [taxDropdownOpen, setTaxDropdownOpen] = useState<Record<string, boolean>>({});
    const taxDropdownRefs = useRef<Record<string, HTMLDivElement | null>>({});

    // Product Search States
    const [productSearchQuery, setProductSearchQuery] = useState<Record<string, string>>({});
    const [productSuggestions, setProductSuggestions] = useState<Record<string, ProductApiResponse[]>>({});
    const [showProductSuggestions, setShowProductSuggestions] = useState<Record<string, boolean>>({});
    const [isLoadingProducts, setIsLoadingProducts] = useState<Record<string, boolean>>({});
    const productSearchRefs = useRef<Record<string, HTMLDivElement | null>>({});
    const initializedItems = useRef<Set<string>>(new Set());

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            // Tax dropdowns
            const isOutsideTax = Object.keys(taxDropdownOpen).every(id => {
                const ref = taxDropdownRefs.current[id];
                return !ref || !ref.contains(event.target as Node);
            });
            if (isOutsideTax && Object.values(taxDropdownOpen).some(Boolean)) {
                setTaxDropdownOpen({});
            }

            // Product dropdowns
            const isOutsideProduct = Object.keys(showProductSuggestions).every(id => {
                const ref = productSearchRefs.current[id];
                return !ref || !ref.contains(event.target as Node);
            });
            if (isOutsideProduct && Object.values(showProductSuggestions).some(Boolean)) {
                setShowProductSuggestions({});
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [taxDropdownOpen, showProductSuggestions]);

    // Initialize search query from items
    useEffect(() => {
        const initialQueries: Record<string, string> = {};
        items.forEach(item => {
            if (!initializedItems.current.has(item.id)) {
                initialQueries[item.id] = item.itemName;
                initializedItems.current.add(item.id);
            }
        });
        if (Object.keys(initialQueries).length > 0) {
            setProductSearchQuery(prev => ({ ...prev, ...initialQueries }));
        }
    }, [items]);

    const handleAddItem = () => {
        const newItem: VendorCreditItem = {
            id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
            productId: '',
            itemName: '',
            barcode: '',
            hsnCode: '',
            unit: 'NOS',
            quantity: 1,
            rate: 0,
            discountAmount: 0,
            discountPercent: 0,
            taxPercent: 0,
            taxAmount: 0,
            amount: 0,
            totalAmount: 0,
            reason: ''
        };
        onItemsChange([...items, newItem]);
    };

    const handleItemSearch = async (itemId: string, query: string) => {
        setProductSearchQuery(prev => ({ ...prev, [itemId]: query }));

        // Update the item in the parent state so manual entry is possible
        onItemsChange(items.map(item => {
            if (item.id === itemId) {
                // If the query matches the current itemName, it might be the same product,
                // but usually typing means they are searching/changing. 
                // We'll clear productId to be safe when they start typing a different name.
                const isSameName = item.itemName === query;
                return { ...item, itemName: query, productId: isSameName ? item.productId : '' };
            }
            return item;
        }));

        if (!query.trim()) {
            setProductSuggestions(prev => ({ ...prev, [itemId]: [] }));
            setShowProductSuggestions(prev => ({ ...prev, [itemId]: false }));
            return;
        }

        setIsLoadingProducts(prev => ({ ...prev, [itemId]: true }));
        try {
            const results = await fetchProducts(query);
            setProductSuggestions(prev => ({ ...prev, [itemId]: results.products }));
            setShowProductSuggestions(prev => ({ ...prev, [itemId]: results.products.length > 0 }));
        } catch (error) {
            console.error('Error fetching products:', error);
        } finally {
            setIsLoadingProducts(prev => ({ ...prev, [itemId]: false }));
        }
    };

    const handleProductSelect = (itemId: string, product: ProductApiResponse) => {
        const updatedItems = items.map(item => {
            if (item.id === itemId) {
                const rate = parseFloat(product.purchasePrice) || 0;
                const taxPercent = parseFloat(product.gstRate) || 0;
                const amount = Number((item.quantity * rate).toFixed(2));
                const taxAmount = Number(((amount * taxPercent) / 100).toFixed(2));

                return {
                    ...item,
                    productId: product.id,
                    itemName: product.itemName,
                    barcode: product.barcode || '',
                    hsnCode: '',
                    unit: product.unit?.unitSymbol || 'NOS',
                    rate,
                    taxPercent,
                    taxAmount,
                    amount,
                    totalAmount: Number((amount + taxAmount).toFixed(2))
                };
            }
            return item;
        });
        onItemsChange(updatedItems);
        setProductSearchQuery(prev => ({ ...prev, [itemId]: product.itemName }));
        setShowProductSuggestions(prev => ({ ...prev, [itemId]: false }));
    };

    const handleRemoveItem = (id: string) => {
        if (items.length > 1) {
            onItemsChange(items.filter(item => item.id !== id));
            setProductSearchQuery(prev => {
                const newState = { ...prev };
                delete newState[id];
                return newState;
            });
        } else {
            const clearedItem: VendorCreditItem = {
                id: 'initial-1',
                productId: '',
                itemName: '',
                barcode: '',
                hsnCode: '',
                unit: 'NOS',
                quantity: 1,
                rate: 0,
                discountAmount: 0,
                discountPercent: 0,
                taxPercent: 0,
                taxAmount: 0,
                amount: 0,
                totalAmount: 0,
                reason: ''
            };
            onItemsChange([clearedItem]);
            setProductSearchQuery({});
        }
    };

    const handleItemChange = (id: string, field: keyof VendorCreditItem, value: string | number) => {
        onItemsChange(items?.map(item => {
            if (item.id === id) {
                const updatedItem = { ...item, [field]: value };
                if (field === 'quantity' || field === 'rate' || field === 'taxPercent') {
                    const quantity = field === 'quantity' ? Number(value) : item.quantity;
                    const rate = field === 'rate' ? Number(value) : item.rate;
                    const taxPercent = field === 'taxPercent' ? Number(value) : item.taxPercent;

                    const amountBeforeTax = Number((quantity * rate).toFixed(2));
                    const taxAmount = Number(((amountBeforeTax * taxPercent) / 100).toFixed(2));

                    updatedItem.taxAmount = taxAmount;
                    updatedItem.amount = amountBeforeTax;
                    updatedItem.totalAmount = Number((amountBeforeTax + taxAmount).toFixed(2));
                }
                return updatedItem;
            }
            return item;
        }));
    };

    return (
        <div className="flex flex-col gap-4 mt-6" style={{ fontFamily: "DM Sans" }}>
            {/* Table Container with rounded corners - matching Purchase design */}
            <div className="rounded-2xl border border-[#94A3B8]/20 mb-2">
                <div className="overflow-x-visible">
                    <div className="inline-block min-w-full">
                        {/* Table Header */}
                        <div className="bg-[rgba(79,70,229,0.12)] h-14 flex items-center border-b border-[#F6F7FB] rounded-t-[20px]">
                            {/* S.No column */}
                            <div className="flex items-center justify-center h-full px-3 w-14">
                                <span className="text-[#1E293B] font-semibold text-sm leading-[18px] whitespace-nowrap">
                                    S.No
                                </span>
                            </div>
                            <div className="w-[0.4px] h-14 bg-[#FFFFFF]" />

                            {/* Item Details */}
                            <div className="flex items-center px-4 flex-[3] h-full">
                                <span className="text-[#1E293B] font-semibold text-sm leading-[18px] whitespace-nowrap">
                                    Item Details
                                </span>
                            </div>
                            <div className="w-[0.4px] h-14 bg-[#FFFFFF]" />

                            {/* Quantity */}
                            <div className="flex items-center justify-center px-4 flex-[1] h-full">
                                <span className="text-[#1E293B] font-semibold text-sm leading-[18px] whitespace-nowrap">
                                    Quantity
                                </span>
                            </div>
                            <div className="w-[0.4px] h-14 bg-[#FFFFFF]" />

                            {/* Rate */}
                            <div className="flex items-center justify-end px-4 flex-[1.5] h-full">
                                <span className="text-[#1E293B] font-semibold text-sm leading-[18px] whitespace-nowrap">
                                    Rate
                                </span>
                            </div>
                            <div className="w-[0.4px] h-14 bg-[#FFFFFF]" />

                            {/* Tax */}
                            <div className="flex items-center px-4 flex-[1.5] h-full">
                                <span className="text-[#1E293B] font-semibold text-sm leading-[18px] whitespace-nowrap">
                                    Tax
                                </span>
                            </div>
                            <div className="w-[0.4px] h-14 bg-[#FFFFFF]" />

                            {/* Amount */}
                            <div className="flex items-center justify-end px-4 flex-[1] h-full">
                                <span className="text-[#1E293B] font-semibold text-sm leading-[18px] whitespace-nowrap tracking-widest">
                                    Amount
                                </span>
                            </div>
                            <div className="w-[0.4px] h-14 bg-[#FFFFFF]" />

                            {/* Action column */}
                            <div className="w-[60px] h-full" />
                        </div>

                        {/* Table Body */}
                        <div className="bg-white">
                            {items?.map((item, rowIndex) => (
                                <div
                                    key={item.id}
                                    className="h-[51px] flex items-center border-t-[0.4px] border-[#94A3B8] group hover:bg-[rgba(217,217,217,0.1)] transition-colors"
                                >
                                    {/* S.No column */}
                                    <div className="flex items-center justify-center h-full px-3 w-14">
                                        <span className="text-[#1E293B] text-sm">
                                            {rowIndex + 1}
                                        </span>
                                    </div>
                                    <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />

                                    {/* Item Details (Product Search) */}
                                    <div className="flex items-center px-4 flex-[3] h-full relative" ref={(el) => { if (el) productSearchRefs.current[item.id] = el; }}>
                                        <div className="w-full flex items-center">
                                            <input
                                                type="text"
                                                value={productSearchQuery[item.id] || ''}
                                                onChange={(e) => handleItemSearch(item.id, e.target.value)}
                                                onFocus={() => {
                                                    if (productSuggestions[item.id]?.length > 0) {
                                                        setShowProductSuggestions(prev => ({ ...prev, [item.id]: true }));
                                                    }
                                                }}
                                                placeholder="Type to search product..."
                                                className="w-full bg-transparent outline-none text-[#1E293B] text-sm leading-[18px] placeholder:text-[#94A3B8] font-medium"
                                            />
                                            {(isLoadingProducts[item.id]) && <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" />}
                                        </div>

                                        {showProductSuggestions[item.id] && productSuggestions[item.id]?.length > 0 && (
                                            <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-[14px] shadow-lg border border-[rgba(148,163,184,0.3)] max-h-[300px] overflow-y-auto z-[200]">
                                                {productSuggestions[item.id].map((product) => (
                                                    <div
                                                        key={product.id}
                                                        className="px-6 py-3 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer transition-colors border-b border-[rgba(148,163,184,0.1)] last:border-b-0"
                                                        onClick={() => handleProductSelect(item.id, product)}
                                                    >
                                                        <div className="flex flex-col gap-1">
                                                            <span className="text-[#1E293B] font-semibold text-sm">
                                                                {product.itemName}
                                                            </span>
                                                            <div className="flex gap-2 text-xs text-[#64748B]">
                                                                <span>Code: {product.productCode}</span>
                                                                {product.barcode && (
                                                                    <>
                                                                        <span>•</span>
                                                                        <span>Barcode: {product.barcode}</span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />

                                    {/* Quantity */}
                                    <div className="flex items-center justify-center px-4 flex-[1] h-full">
                                        <input
                                            type="number"
                                            value={item.quantity === 0 ? '' : item.quantity}
                                            onChange={(e) => handleItemChange(item.id, 'quantity', Number(e.target.value))}
                                            className="w-full bg-transparent outline-none text-[#1E293B] text-sm leading-[18px] text-center focus:text-[#4F46E5]"
                                            style={{ fontFamily: 'Inter' }}
                                            min="0"
                                        />
                                    </div>
                                    <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />

                                    {/* Rate */}
                                    <div className="flex items-center justify-end px-4 flex-[1.5] h-full">
                                        <input
                                            type="number"
                                            value={item.rate === 0 ? '' : item.rate}
                                            onChange={(e) => handleItemChange(item.id, 'rate', Number(e.target.value))}
                                            className="w-full bg-transparent outline-none text-[#1E293B] text-sm leading-[18px] text-right focus:text-[#4F46E5]"
                                            style={{ fontFamily: 'Inter' }}
                                            min="0"
                                            step="0.01"
                                        />
                                    </div>
                                    <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />

                                    {/* Tax */}
                                    <div className="flex items-center px-4 flex-[1.5] h-full">
                                        <div
                                            className="w-full relative flex justify-center"
                                            ref={(el) => { if (el) taxDropdownRefs.current[item.id] = el; }}
                                        >
                                            <div
                                                className="bg-transparent rounded-lg px-2 py-1 flex items-center justify-between gap-1 cursor-pointer hover:bg-[rgba(217,217,217,0.1)] transition-colors min-w-[70px]"
                                                onClick={() => setTaxDropdownOpen(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                                            >
                                                <span className="text-[#1E293B] text-sm leading-[18px]">
                                                    {item.taxPercent}%
                                                </span>
                                                <ChevronDown
                                                    size={14}
                                                    className={`text-[#9CA3AF] transition-transform ${taxDropdownOpen[item.id] ? 'rotate-180' : ''}`}
                                                />
                                            </div>

                                            {taxDropdownOpen[item.id] && (
                                                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 w-[100px] bg-white rounded-lg shadow-xl border border-[rgba(148,163,184,0.3)] overflow-hidden z-[150]">
                                                    {TAX_OPTIONS.map((tax) => (
                                                        <div
                                                            key={tax}
                                                            className="px-4 py-2 hover:bg-[rgba(79,70,229,0.08)] cursor-pointer transition-colors"
                                                            onClick={() => {
                                                                handleItemChange(item.id, 'taxPercent', tax);
                                                                setTaxDropdownOpen(prev => ({ ...prev, [item.id]: false }));
                                                            }}
                                                        >
                                                            <span className="text-[#1E293B] text-sm leading-[18px] block text-center">
                                                                {tax}%
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />

                                    {/* Amount */}
                                    <div className="flex items-center justify-end px-4 flex-[1] h-full">
                                        <span className="text-[#1E293B] text-sm leading-[18px]" style={{ fontFamily: 'Inter' }}>
                                            {item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                    <div className="w-[0.4px] h-[51px] bg-[#94A3B8]" />

                                    {/* Action column */}
                                    <div className="w-[60px] flex items-center justify-center h-full px-2">
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveItem(item.id)}
                                            className="text-[#D1D5DB] hover:text-[#4F46E5] transition-colors p-1"
                                            title="Remove item"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex flex-col gap-6 mt-4">
                <div className="flex gap-4">
                    <button
                        type="button"
                        onClick={handleAddItem}
                        className="flex items-center gap-2 px-6 py-2.5 bg-[rgba(79,70,229,0.05)] text-[#4F46E5] border border-[#4F46E5] rounded-[10px] text-sm font-bold hover:bg-[rgba(79,70,229,0.1)] transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        Add New Row
                    </button>
                    <button
                        type="button"
                        disabled
                        className="flex items-center gap-2 px-6 py-2.5 bg-gray-50 text-gray-400 border border-gray-200 rounded-[10px] text-sm font-bold cursor-not-allowed opacity-60"
                    >
                        <Plus className="w-4 h-4" />
                        Add Items in Bulk
                    </button>
                </div>

                {/* Refund Toggle and Payment Methods */}
                <div className="flex flex-col gap-4">
                    <div className="flex items-center bg-[rgba(148,163,184,0.12)] rounded-[14px] p-1 w-fit">
                        <button
                            type="button"
                            onClick={() => setReturnMode("refund")}
                            className={`px-5 py-2 rounded-[10px] text-sm font-semibold transition-all ${returnMode === "refund"
                                ? "bg-[#4F46E5] text-white shadow-sm"
                                : "text-[#64748B] hover:bg-gray-200/50"
                                }`}
                        >
                            Refund
                        </button>
                        <button
                            type="button"
                            onClick={() => setReturnMode("moveToAccount")}
                            className={`px-5 py-2 rounded-[10px] text-sm font-semibold transition-all ${returnMode === "moveToAccount"
                                ? "bg-[#4F46E5] text-white shadow-sm"
                                : "text-[#64748B] hover:bg-gray-200/50"
                                }`}
                        >
                            Move to Account
                        </button>
                    </div>

                    {returnMode === "refund" && (
                        <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                            <div className="flex items-center gap-2 flex-wrap">
                                {paymentMethodOptions.map((method) => (
                                    <button
                                        key={method}
                                        type="button"
                                        onClick={() => setPaymentMethod(method)}
                                        className={`border rounded-xl px-4 py-2 text-sm font-semibold uppercase transition-all ${paymentMethod === method
                                            ? "bg-[#4F46E5] border-[#4F46E5] text-white shadow-sm"
                                            : "bg-white border-[#E9EDF7] text-[#64748B] hover:border-[#4F46E5]/30"
                                            }`}
                                    >
                                        {method}
                                    </button>
                                ))}
                            </div>

                            <div className="flex flex-col gap-4">
                                {paymentMethod !== "both" ? (
                                    <div className="flex items-center gap-4">
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-xs font-bold text-[#64748B] px-1 uppercase tracking-wider">Paid Amount</label>
                                            <input
                                                type="number"
                                                value={paidAmount}
                                                onChange={(e) => setPaidAmount(e.target.value)}
                                                placeholder="0.00"
                                                className="bg-white border border-[#E9EDF7] rounded-xl h-11 px-4 text-sm w-40 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all"
                                            />
                                        </div>

                                        {paymentMethod === "upi" && (
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-xs font-bold text-[#64748B] px-1 uppercase tracking-wider">Transaction ID</label>
                                                <input
                                                    type="text"
                                                    value={upiTransactionId}
                                                    onChange={(e) => setUpiTransactionId(e.target.value)}
                                                    placeholder="Enter Transaction ID"
                                                    className="bg-white border border-[#E9EDF7] rounded-xl h-11 px-4 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all"
                                                />
                                            </div>
                                        )}
                                        {paymentMethod === "card" && (
                                            <div className="flex flex-col gap-1.5">
                                                <label className="text-xs font-bold text-[#64748B] px-1 uppercase tracking-wider">Card Ref #</label>
                                                <input
                                                    type="text"
                                                    value={cardTransactionId}
                                                    onChange={(e) => setCardTransactionId(e.target.value)}
                                                    placeholder="Enter Card Ref #"
                                                    className="bg-white border border-[#E9EDF7] rounded-xl h-11 px-4 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all"
                                                />
                                            </div>
                                        )}
                                        {paymentMethod === "cheque" && (
                                            <div className="flex items-center gap-4">
                                                <div className="flex flex-col gap-1.5">
                                                    <label className="text-xs font-bold text-[#64748B] px-1 uppercase tracking-wider">Cheque Ref #</label>
                                                    <input
                                                        type="text"
                                                        value={chequeRefNo}
                                                        onChange={(e) => setChequeRefNo(e.target.value)}
                                                        placeholder="Enter Cheque #"
                                                        className="bg-white border border-[#E9EDF7] rounded-xl h-11 px-4 text-sm w-48 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all"
                                                    />
                                                </div>
                                                <div className="flex flex-col gap-1.5">
                                                    <label className="text-xs font-bold text-[#64748B] px-1 uppercase tracking-wider">Cheque Date</label>
                                                    <input
                                                        type="date"
                                                        value={chequeDate}
                                                        onChange={(e) => setChequeDate(e.target.value)}
                                                        className="bg-white border border-[#E9EDF7] rounded-xl h-11 px-4 text-sm w-48 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    /* Both Mode Fields */
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 bg-white p-4 rounded-2xl border border-[#E9EDF7]">
                                        {/* Cash */}
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-xs font-bold text-[#64748B] px-1 uppercase tracking-wider">Cash Amount</label>
                                            <input
                                                type="number"
                                                value={cashAmount}
                                                onChange={(e) => setCashAmount(e.target.value)}
                                                placeholder="0.00"
                                                className="bg-gray-50 border border-[#E9EDF7] rounded-xl h-11 px-4 text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 transition-all text-[#1E293B] font-medium"
                                            />
                                        </div>

                                        {/* UPI */}
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-xs font-bold text-[#64748B] px-1 uppercase tracking-wider">UPI Amount</label>
                                            <div className="flex flex-col gap-2">
                                                <input
                                                    type="number"
                                                    value={upiAmount}
                                                    onChange={(e) => setUpiAmount(e.target.value)}
                                                    placeholder="0.00"
                                                    className="bg-gray-50 border border-[#E9EDF7] rounded-xl h-11 px-4 text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 transition-all text-[#1E293B] font-medium"
                                                />
                                                {parseFloat(upiAmount) > 0 && (
                                                    <input
                                                        type="text"
                                                        value={upiTransactionId}
                                                        onChange={(e) => setUpiTransactionId(e.target.value)}
                                                        placeholder="Transaction ID"
                                                        className="bg-white border border-[#E9EDF7] rounded-xl h-10 px-4 text-xs w-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 transition-all"
                                                    />
                                                )}
                                            </div>
                                        </div>

                                        {/* Card */}
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-xs font-bold text-[#64748B] px-1 uppercase tracking-wider">Card Amount</label>
                                            <div className="flex flex-col gap-2">
                                                <input
                                                    type="number"
                                                    value={cardAmount}
                                                    onChange={(e) => setCardAmount(e.target.value)}
                                                    placeholder="0.00"
                                                    className="bg-gray-50 border border-[#E9EDF7] rounded-xl h-11 px-4 text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 transition-all text-[#1E293B] font-medium"
                                                />
                                                {parseFloat(cardAmount) > 0 && (
                                                    <input
                                                        type="text"
                                                        value={cardTransactionId}
                                                        onChange={(e) => setCardTransactionId(e.target.value)}
                                                        placeholder="Card Ref #"
                                                        className="bg-white border border-[#E9EDF7] rounded-xl h-10 px-4 text-xs w-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 transition-all"
                                                    />
                                                )}
                                            </div>
                                        </div>

                                        {/* Cheque */}
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-xs font-bold text-[#64748B] px-1 uppercase tracking-wider">Cheque Amount</label>
                                            <div className="flex flex-col gap-2">
                                                <input
                                                    type="number"
                                                    value={chequeAmount}
                                                    onChange={(e) => setChequeAmount(e.target.value)}
                                                    placeholder="0.00"
                                                    className="bg-gray-50 border border-[#E9EDF7] rounded-xl h-11 px-4 text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 transition-all text-[#1E293B] font-medium"
                                                />
                                                {parseFloat(chequeAmount) > 0 && (
                                                    <div className="flex flex-col gap-2">
                                                        <input
                                                            type="text"
                                                            value={chequeRefNo}
                                                            onChange={(e) => setChequeRefNo(e.target.value)}
                                                            placeholder="Cheque #"
                                                            className="bg-white border border-[#E9EDF7] rounded-xl h-10 px-4 text-xs w-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 transition-all"
                                                        />
                                                        <input
                                                            type="date"
                                                            value={chequeDate}
                                                            onChange={(e) => setChequeDate(e.target.value)}
                                                            className="bg-white border border-[#E9EDF7] rounded-xl h-10 px-4 text-xs w-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 transition-all"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
