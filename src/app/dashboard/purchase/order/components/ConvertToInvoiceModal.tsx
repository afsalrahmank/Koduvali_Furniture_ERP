"use client";

import React from "react";
import { ArrowRightLeft } from "lucide-react";
import { Modal } from "@/components/Modal";

interface ConvertToInvoiceModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    orderNumber: string;
    loading?: boolean;
}

export function ConvertToInvoiceModal({
    isOpen,
    onClose,
    onConfirm,
    orderNumber,
    loading = false,
}: ConvertToInvoiceModalProps) {
    if (!isOpen) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} maxWidth="432px">
            <div className="flex flex-col items-center p-2">
                {/* Icon */}
                <div className="mb-6 flex items-center justify-center w-14 h-14 rounded-full bg-[#E0F2FE]">
                    <ArrowRightLeft className="w-7 h-7 text-[#0EA5E9]" />
                </div>

                {/* Title */}
                <h2 className="text-[17px] font-semibold text-[#1E293B] mb-2 text-center tracking-[-0.02em]">
                    Convert to Invoice?
                </h2>

                {/* Description */}
                <p className="text-[14px] text-[#64748B] mb-1 text-center leading-relaxed">
                    Are you sure you want to convert purchase order{" "}
                    <span className="font-semibold text-[#1E293B]">{orderNumber}</span> to a purchase invoice?
                </p>
                <p className="text-[14px] text-[#64748B] mb-6 text-center leading-relaxed">
                    The order status will be updated to CONVERTED.
                </p>

                {/* Buttons */}
                <div className="flex gap-4 w-full">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="flex-1 h-12 rounded-xl bg-[#F5F5F5] text-[#64748B] font-medium text-base transition-colors hover:bg-[#E8E8E8] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className="flex-1 h-12 rounded-xl bg-[#0EA5E9] text-white font-medium text-base transition-colors hover:bg-[#0284C7] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <>
                                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Converting...
                            </>
                        ) : (
                            "Convert"
                        )}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
