"use client";

import React, { useState, useEffect } from "react";

interface BarcodeQuantityPopupProps {
    maxQuantity: number;
    onConfirm: (quantity: number) => void;
    onCancel: () => void;
}

export default function BarcodeQuantityPopup({
    maxQuantity,
    onConfirm,
    onCancel,
}: BarcodeQuantityPopupProps) {
    const [quantity, setQuantity] = useState<number>(1);

    // Initialize with max quantity or 1, whichever is sensible, but usually users might want to print all
    // The requirement says "not exceed the quantity of that item in table"
    // Let's default to maxQuantity initially for convenience, or 1? 
    // Requirement says "choose the quantity where it should not exceed".
    // Let's default to maxQuantity as it's the efficient choice for "print all labels for this batch".
    useEffect(() => {
        if (maxQuantity > 0) {
            setQuantity(maxQuantity);
        } else {
            setQuantity(1);
        }
    }, [maxQuantity]);

    const handleConfirm = () => {
        if (quantity > 0 && quantity <= maxQuantity) {
            onConfirm(quantity);
        }
    };

    return (
        <div className="fixed inset-0 bg-white/90 flex items-center justify-center z-[9999]">
            <div className="bg-white rounded-lg p-6 w-[400px] shadow-lg border border-gray-200">
                <h3 className="text-lg font-semibold text-[#1E293B] mb-4" style={{ fontFamily: "DM Sans" }}>
                    Print Barcodes
                </h3>

                <div className="mb-6">
                    <label className="block text-sm font-medium text-[#64748B] mb-2" style={{ fontFamily: "DM Sans" }}>
                        Quantity to print (Max: {maxQuantity})
                    </label>
                    <input
                        type="number"
                        min="1"
                        max={maxQuantity}
                        value={quantity}
                        onChange={(e) => {
                            const val = parseInt(e.target.value);
                            if (!isNaN(val)) {
                                setQuantity(Math.min(val, maxQuantity)); // Cap at max
                            } else {
                                setQuantity(0);
                            }
                        }}
                        className="w-full px-3 py-2 border border-[#94A3B8]/40 rounded-lg outline-none focus:border-[#4F46E5] transition-colors"
                        style={{ fontFamily: "DM Sans" }}
                    />
                    {quantity > maxQuantity && (
                        <p className="text-red-500 text-xs mt-1">Quantity cannot exceed {maxQuantity}</p>
                    )}
                    {quantity <= 0 && (
                        <p className="text-red-500 text-xs mt-1">Quantity must be greater than 0</p>
                    )}
                </div>

                <div className="flex gap-3 justify-end">
                    <button
                        onClick={onCancel}
                        className="px-4 py-2 bg-[#F5F5F5] text-[#1E293B] rounded-lg font-semibold hover:bg-[#E5E5E5] transition"
                        style={{ fontFamily: "DM Sans" }}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={quantity <= 0 || quantity > maxQuantity}
                        className="px-4 py-2 bg-[#4F46E5] text-white rounded-lg font-semibold hover:brightness-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        style={{ fontFamily: "DM Sans" }}
                    >
                        Print
                    </button>
                </div>
            </div>
        </div>
    );
}
