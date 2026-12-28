'use client';

import React from 'react';
import { Modal } from '@/components/Modal';
import { AlertTriangle, Loader2 } from 'lucide-react';

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
    isLoading?: boolean;
}

export default function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    type = 'danger',
    isLoading = false
}: ConfirmModalProps) {
    const getIcon = () => {
        switch (type) {
            case 'danger':
                return <AlertTriangle className="text-[#4F46E5]" size={24} />;
            case 'warning':
                return <AlertTriangle className="text-[#FFCC00]" size={24} />;
            default:
                return null;
        }
    };

    const getConfirmButtonStyle = () => {
        switch (type) {
            case 'danger':
                return 'bg-[#4F46E5] hover:bg-[#3730A3]';
            case 'warning':
                return 'bg-[#FFCC00] hover:bg-[#e6b800]';
            default:
                return 'bg-[#4F46E5] hover:bg-[#3730A3]';
        }
    };

    const getBannerStyle = () => {
        switch (type) {
            case 'danger':
                return 'bg-[#EEF2FF] border-[#4F46E5]/20';
            case 'warning':
                return 'bg-[#FFFBEB] border-[#FFCC00]/20';
            default:
                return 'bg-[#F8FAFC] border-[#E9EDF7]';
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="400px">
            <div className="flex flex-col gap-6">
                <div className={`flex items-start gap-4 p-4 rounded-xl border ${getBannerStyle()}`}>
                    <div className="flex-shrink-0 mt-0.5">
                        {getIcon()}
                    </div>
                    <p className="text-[#1E293B] text-sm leading-relaxed font-medium">
                        {message}
                    </p>
                </div>

                <div className="flex flex-row gap-3">
                    <button
                        onClick={onClose}
                        disabled={isLoading}
                        className="flex-1 h-[46px] flex items-center justify-center bg-white border border-[#E9EDF7] text-[#1E293B] rounded-[12px] font-medium text-sm hover:bg-[#F8FAFC] transition-all disabled:opacity-50"
                    >
                        {cancelText}
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className={`flex-1 h-[46px] text-white rounded-[12px] font-medium text-sm transition-all disabled:opacity-70 flex items-center justify-center gap-2 ${getConfirmButtonStyle()}`}
                    >
                        {isLoading && <Loader2 size={16} className="animate-spin" />}
                        {confirmText}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
