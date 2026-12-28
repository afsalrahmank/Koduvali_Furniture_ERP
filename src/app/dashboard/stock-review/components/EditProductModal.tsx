'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { type StockReviewItem } from '../services/stockReviewApi';

interface EditProductModalProps {
    isOpen: boolean;
    onClose: () => void;
    product: StockReviewItem | null;
    onSave: (id: string, updatedData: Partial<StockReviewItem>) => Promise<void>;
    loading?: boolean;
}

export function EditProductModal({
    isOpen,
    onClose,
    product,
    onSave,
    loading: externalLoading,
}: EditProductModalProps) {
    const [itemName, setItemName] = useState('');
    const [salePrice, setSalePrice] = useState<number>(0);
    const [minQty, setMinQty] = useState<number>(0);
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (product) {
            setItemName(product.itemName);
            setSalePrice(product.salePrice);
            setMinQty(product.minQty);
        }
        setIsEditing(false); // Reset to view mode when opened or product changes
        setError(null);
    }, [product, isOpen]);

    if (!isOpen || !product) return null;

    const handleAction = async () => {
        if (!isEditing) {
            setIsEditing(true);
            return;
        }

        try {
            setSaving(true);
            setError(null);
            await onSave(product.productId, {
                itemName,
                salePrice,
                minQty,
            });
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to update product');
        } finally {
            setSaving(false);
        }
    };

    const isLoading = saving || externalLoading;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
            <div
                className="relative w-full max-w-[500px] animate-in fade-in zoom-in duration-300 rounded-[28px] bg-white p-8 shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div className="flex flex-col gap-1">
                        <h2 className="text-[24px] font-bold text-[#0F172A] tracking-[-0.02em]">
                            {isEditing ? 'Edit Product' : 'Product Details'}
                        </h2>
                        <p className="text-[14px] text-[#94A3B8] font-medium">{product.productCode}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors duration-200"
                    >
                        <Image src="/close-square.svg" alt="Close" width={24} height={24} />
                    </button>
                </div>

                {/* Form Body */}
                <div className="flex flex-col gap-6">
                    {/* Product Name */}
                    <div className="flex flex-col gap-2">
                        <label className="text-[14px] font-semibold text-[#0F172A] tracking-[-0.01em]">Product Name</label>
                        <input
                            type="text"
                            value={itemName}
                            onChange={(e) => setItemName(e.target.value)}
                            readOnly={!isEditing}
                            placeholder="Enter product name"
                            className={`w-full h-[52px] px-5 rounded-2xl border transition-all duration-200 outline-none text-[15px] font-medium ${isEditing
                                ? 'border-[#E9EDF7] bg-[#F9FAFB] text-[#1E293B] focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]'
                                : 'border-transparent bg-gray-50 text-[#64748B] cursor-not-allowed'
                                }`}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {/* Sale Price */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[14px] font-semibold text-[#0F172A] tracking-[-0.01em]">Sale Price (₹)</label>
                            <input
                                type="number"
                                value={salePrice}
                                onChange={(e) => setSalePrice(Number(e.target.value))}
                                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                                readOnly={!isEditing}
                                placeholder="0.00"
                                className={`w-full h-[52px] px-5 rounded-2xl border transition-all duration-200 outline-none text-[15px] font-medium [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${isEditing
                                    ? 'border-[#E9EDF7] bg-[#F9FAFB] text-[#1E293B] focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]'
                                    : 'border-transparent bg-gray-50 text-[#64748B] cursor-not-allowed'
                                    }`}
                            />
                        </div>

                        {/* Min Quantity */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[14px] font-semibold text-[#0F172A] tracking-[-0.01em]">Min Quantity</label>
                            <input
                                type="number"
                                value={minQty}
                                onChange={(e) => setMinQty(Number(e.target.value))}
                                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                                readOnly={!isEditing}
                                placeholder="0"
                                className={`w-full h-[52px] px-5 rounded-2xl border transition-all duration-200 outline-none text-[15px] font-medium [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${isEditing
                                    ? 'border-[#E9EDF7] bg-[#F9FAFB] text-[#1E293B] focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]'
                                    : 'border-transparent bg-gray-50 text-[#64748B] cursor-not-allowed'
                                    }`}
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="p-4 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-sm font-medium animate-in fade-in slide-in-from-top-1">
                            {error}
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="flex gap-4 mt-10">
                    <button
                        onClick={onClose}
                        className="flex-1 h-[52px] rounded-full border border-gray-200 text-[#64748B] font-bold text-sm hover:bg-gray-50 transition-all duration-200 active:scale-[0.98]"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleAction}
                        disabled={isLoading}
                        className="flex-[1.5] h-[52px] rounded-full bg-[#4F46E5] text-white font-bold text-sm hover:bg-[#4338CA] shadow-[0_8px_20px_rgba(79,70,229,0.2)] transition-all duration-200 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isLoading ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : null}
                        {isEditing ? 'Update Product' : 'Edit Product'}
                    </button>
                </div>
            </div>
        </div>
    );
}
