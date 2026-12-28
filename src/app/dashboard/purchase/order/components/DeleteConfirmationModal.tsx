"use client";

import React from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/Modal";

interface DeleteConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    orderNumber: string;
    loading?: boolean;
}

export function DeleteConfirmationModal({
    isOpen,
    onClose,
    onConfirm,
    orderNumber,
    loading = false,
}: DeleteConfirmationModalProps) {
    if (!isOpen) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} maxWidth="432px">
            <div className="flex flex-col items-center p-2">
                {/* Icon */}
                <div className="mb-6 flex items-center justify-center w-14 h-14 rounded-full bg-[#FFF1F3]">
                    <Trash2 className="w-7 h-7 text-[#4F46E5]" />
                </div>

                {/* Title */}
                <h2 className="text-[17px] font-semibold text-[#1E293B] mb-2 text-center tracking-[-0.02em]">
                    Delete purchase order?
                </h2>

                {/* Description */}
                <p className="text-[14px] text-[#64748B] mb-1 text-center leading-relaxed">
                    Are you sure you want to delete purchase order{" "}
                    <span className="font-semibold text-[#1E293B]">{orderNumber}</span>?
                </p>
                <p className="text-[14px] text-[#64748B] mb-6 text-center leading-relaxed">
                    This action cannot be undone.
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
                        className="flex-1 h-12 rounded-xl bg-[#4F46E5] text-white font-medium text-base transition-colors hover:bg-[#4338CA] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <>
                                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Deleting...
                            </>
                        ) : (
                            "Delete"
                        )}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
