'use client';

import React from 'react';
import { AlertCircle, X } from 'lucide-react';

interface DeleteConfirmationPopupProps {
    id: string;
    onClose: () => void;
    onConfirm: () => void;
    isDeleting: boolean;
}

export default function DeleteConfirmationPopup({
    id,
    onClose,
    onConfirm,
    isDeleting
}: DeleteConfirmationPopupProps) {
    return (
        <div className="fixed inset-0 bg-transparent backdrop-blur-sm flex items-center justify-center z-[60]">
            <div className="relative bg-white rounded-[32px] w-[500px] flex flex-col p-8 overflow-hidden shadow-2xl border border-[#E9EDF7]">
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute right-6 top-6 text-[#94A3B8] hover:text-[#1E293B] transition-colors"
                >
                    <X size={24} />
                </button>

                {/* Content Section */}
                <div className="flex flex-col items-center text-center gap-6 mt-4">
                    <div className="w-16 h-16 bg-[#EEF2FF] rounded-full flex items-center justify-center">
                        <AlertCircle size={32} className="text-[#4F46E5]" />
                    </div>

                    <div className="flex flex-col gap-2">
                        <h3 className="font-['Inter'] font-bold text-[24px] leading-8 text-[#1E293B]">
                            Delete Purchase Return?
                        </h3>
                        <p className="font-['DM_Sans'] font-medium text-base text-[#64748B] px-4">
                            Are you sure you want to delete return <span className="font-bold text-[#1E293B]">{id}</span>? This action cannot be undone.
                        </p>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-row gap-4 mt-10 justify-center">
                    <button
                        onClick={onClose}
                        disabled={isDeleting}
                        className="flex-1 max-w-[160px] px-8 py-3 bg-[rgba(148,163,184,0.2)] rounded-[27px] hover:bg-gray-300 transition-colors disabled:opacity-50"
                    >
                        <span className="text-[#94A3B8] font-['DM_Sans'] font-semibold text-base">Cancel</span>
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isDeleting}
                        className={`flex-1 max-w-[160px] px-8 py-3 rounded-[27px] transition-colors ${isDeleting ? 'bg-[#4F46E5]/60 cursor-not-allowed' : 'bg-[#4F46E5] hover:bg-[#4338CA]'
                            }`}
                    >
                        <span className="text-white font-['DM_Sans'] font-semibold text-base">
                            {isDeleting ? 'Deleting...' : 'Delete'}
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
}
