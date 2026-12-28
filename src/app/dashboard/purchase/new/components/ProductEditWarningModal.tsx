import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ProductEditWarningModalProps {
    open: boolean;
    onClose: () => void;
    onUpdateSystem: () => void;
    onCreateNew: () => void;
    productName: string;
}

export const ProductEditWarningModal: React.FC<ProductEditWarningModalProps> = ({
    open,
    onClose,
    onUpdateSystem,
    onCreateNew,
    productName,
}) => {
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 py-8 px-4"
            onClick={onClose}
        >
            <div
                className="relative w-full rounded-2xl bg-white p-8 shadow-xl max-w-[480px]"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close button - Top Right */}
                <button
                    onClick={onClose}
                    className="absolute top-6 right-6 rounded-full p-2 text-[#64748B] hover:bg-gray-100 transition-colors"
                >
                    <X size={20} />
                </button>

                <div className="flex flex-col items-center pt-2">
                    {/* Icon */}
                    <div className="mb-6 flex items-center justify-center w-14 h-14 rounded-full bg-[#FFF7ED]">
                        <AlertTriangle className="w-7 h-7 text-[#F97316]" />
                    </div>

                    {/* Title */}
                    <h2 className="text-[17px] font-semibold text-[#1E293B] mb-2 text-center tracking-[-0.02em]">
                        Edit Existing Product?
                    </h2>

                    {/* Description */}
                    <p className="text-[14px] text-[#64748B] mb-1 text-center leading-relaxed">
                        You are editing{' '}
                        <span className="font-semibold text-[#1E293B]">&ldquo;{productName}&rdquo;</span>, which is an
                        existing product in your system.
                    </p>
                    <p className="text-[14px] text-[#64748B] mb-6 text-center leading-relaxed">
                        How would you like to proceed with these changes?
                    </p>

                    {/* Options Info */}
                    <div className="w-full mb-6 space-y-3">
                        <div className="flex gap-3 p-3 rounded-lg bg-[#FFF7ED] border border-[#FED7AA]">
                            <div className="w-1.5 h-1.5 rounded-full bg-[#F97316] mt-1.5 shrink-0" />
                            <p className="text-sm text-[#64748B]">
                                <span className="font-medium text-[#1E293B]">Update System:</span> Changes will
                                update this product everywhere it&apos;s used.
                            </p>
                        </div>
                        <div className="flex gap-3 p-3 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0]">
                            <div className="w-1.5 h-1.5 rounded-full bg-[#22C55E] mt-1.5 shrink-0" />
                            <p className="text-sm text-[#64748B]">
                                <span className="font-medium text-[#1E293B]">Create New:</span> Save as a new
                                product, leaving the original unchanged.
                            </p>
                        </div>
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-4 w-full">
                        <button
                            type="button"
                            onClick={onUpdateSystem}
                            className="flex-1 h-12 rounded-xl bg-[#FFF7ED] border border-[#F97316] text-[#F97316] font-medium text-base transition-colors hover:bg-[#FFEDD5]"
                        >
                            Update System
                        </button>
                        <button
                            type="button"
                            onClick={onCreateNew}
                            className="flex-1 h-12 rounded-xl bg-[#22C55E] text-white font-medium text-base transition-colors hover:bg-[#16A34A]"
                        >
                            Create New
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
