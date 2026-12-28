'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/Modal';
import { CustomDateInput } from '@/components/CustomDateInput';

interface CustomDateModalProps {
    isOpen: boolean;
    onClose: () => void;
    onApply: (startDate: string, endDate: string) => void;
    initialStartDate?: string;
    initialEndDate?: string;
}

export const CustomDateModal: React.FC<CustomDateModalProps> = ({
    isOpen,
    onClose,
    onApply,
    initialStartDate = '',
    initialEndDate = '',
}) => {
    const [startDate, setStartDate] = useState(initialStartDate);
    const [endDate, setEndDate] = useState(initialEndDate);

    useEffect(() => {
        if (isOpen) {
            setStartDate(initialStartDate);
            setEndDate(initialEndDate);
        }
    }, [isOpen, initialStartDate, initialEndDate]);

    const handleApply = () => {
        if (startDate && endDate) {
            onApply(startDate, endDate);
            onClose();
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Select Custom Date Range" maxWidth="480px">
            <div className="flex flex-col gap-8">
                <div className="flex gap-4">
                    <div className="flex flex-col gap-2 flex-1">
                        <label className="text-base font-medium text-[#0F172A]">Start Date</label>
                        <CustomDateInput
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full h-[56px] rounded-xl border border-gray-300 bg-white px-6 text-base text-[#0F172A] transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-1 focus:ring-gray-700"
                        />
                    </div>
                    <div className="flex flex-col gap-2 flex-1">
                        <label className="text-base font-medium text-[#0F172A]">End Date</label>
                        <CustomDateInput
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full h-[56px] rounded-xl border border-gray-300 bg-white px-6 text-base text-[#0F172A] transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-1 focus:ring-gray-700"
                        />
                    </div>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 h-[52px] rounded-full border border-gray-300 text-[#64748B] font-bold text-base transition-all hover:bg-gray-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleApply}
                        disabled={!startDate || !endDate}
                        className="flex-[2] h-[52px] rounded-full bg-[#4F46E5] text-white font-bold text-base transition-all hover:bg-[#4338CA] disabled:opacity-50"
                    >
                        Apply Range
                    </button>
                </div>
            </div>
        </Modal>
    );
};
