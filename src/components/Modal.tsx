'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: React.ReactNode;
    maxWidth?: string;
}

export const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    title,
    children,
    maxWidth = '500px',
}) => {
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 py-8 px-4 transition-opacity duration-300 overflow-y-auto"
            onClick={onClose}
        >
            <div
                className="relative w-full rounded-2xl bg-white p-8 shadow-xl transition-all duration-300 transform scale-100 animate-slide-down my-auto"
                style={{ maxWidth }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="mb-6 flex items-center justify-between">
                    {title && (
                        <h2 className="text-xl font-bold text-[#0F172A]">{title}</h2>
                    )}
                    <button
                        onClick={onClose}
                        className="rounded-full p-2 text-[#64748B] hover:bg-gray-100 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
};
