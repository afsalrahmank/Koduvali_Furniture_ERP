'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Modal } from '@/components/Modal';
import { ChevronDown } from 'lucide-react';
import { CustomDateInput } from '@/components/CustomDateInput';

export interface ExportParams {
    fileType: 'csv' | 'pdf' | 'xls';
    startDate?: string;
    endDate?: string;
}

interface ExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    onExport: (params: ExportParams) => Promise<void>;
    loading?: boolean;
    showDateFilters?: boolean;
    children?: React.ReactNode;
}

export const ExportModal: React.FC<ExportModalProps> = ({
    isOpen,
    onClose,
    onExport,
    loading = false,
    showDateFilters = true,
    children,
}) => {
    const [fileType, setFileType] = useState<'csv' | 'pdf' | 'xls'>('csv');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedPeriod, setSelectedPeriod] = useState<string>('today');
    const [isFileTypeOpen, setIsFileTypeOpen] = useState(false);
    const fileTypeRef = useRef<HTMLDivElement>(null);

    const periodFilters = [
        { label: 'Today', value: 'today' },
        { label: 'Yesterday', value: 'yesterday' },
        { label: 'This week', value: 'this_week' },
        { label: 'This month', value: 'this_month' },
        { label: 'This year', value: 'this_year' },
    ];

    const calculateDates = (period: string) => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        let start = new Date(today);
        let end = new Date(today);

        switch (period) {
            case 'today':
                start = new Date(today);
                end = new Date();
                break;
            case 'yesterday':
                start.setDate(today.getDate() - 1);
                end.setDate(today.getDate() - 1);
                break;
            case 'this_week':
                const day = today.getDay();
                const diff = today.getDate() - day + (day === 0 ? -6 : 1);
                start = new Date(today.setDate(diff));
                end = new Date();
                break;
            case 'this_month':
                start = new Date(today.getFullYear(), today.getMonth(), 1);
                end = new Date();
                break;
            case 'this_year':
                start = new Date(today.getFullYear(), 0, 1);
                end = new Date();
                break;
        }

        const formatDate = (date: Date) => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };
        setStartDate(formatDate(start));
        setEndDate(formatDate(end));
    };

    useEffect(() => {
        if (isOpen) {
            // Initial dates
            calculateDates('this_month');
            setSelectedPeriod('this_month');
        }
    }, [isOpen]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (fileTypeRef.current && !fileTypeRef.current.contains(event.target as Node)) {
                setIsFileTypeOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fileTypeOptions = [
        { label: 'CSV (Comma Separated Values)', value: 'csv' },
        { label: 'PDF (Portable Document Format)', value: 'pdf' },
        { label: 'XLS (Excel Spreadsheet)', value: 'xls' },
    ];

    const handlePeriodChange = (period: string) => {
        setSelectedPeriod(period);
        calculateDates(period);
    };

    const handleGenerate = async () => {
        await onExport({
            fileType,
            startDate: showDateFilters ? startDate : undefined,
            endDate: showDateFilters ? endDate : undefined
        });
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Export Report" maxWidth="540px">
            <div className="flex flex-col gap-8">
                {/* File Type Dropdown */}
                <div className="flex flex-col gap-2">
                    <label className="text-base font-medium text-[#0F172A]">File Type</label>
                    <div className="relative" ref={fileTypeRef}>
                        <div
                            className={`w-full h-[56px] rounded-xl border bg-white px-6 flex items-center justify-between cursor-pointer transition-all duration-200 ${isFileTypeOpen ? 'border-transparent ring-1 ring-gray-700' : 'border-gray-300'
                                }`}
                            onClick={() => setIsFileTypeOpen(!isFileTypeOpen)}
                        >
                            <span className="text-[#1E293B] font-semibold text-base">
                                {fileTypeOptions.find(opt => opt.value === fileType)?.label}
                            </span>
                            <ChevronDown
                                size={20}
                                className={`text-[#64748B] transition-transform duration-200 ${isFileTypeOpen ? 'rotate-180' : ''}`}
                            />
                        </div>

                        {/* Dropdown Menu */}
                        {isFileTypeOpen && (
                            <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden z-20">
                                {fileTypeOptions.map((option) => (
                                    <div
                                        key={option.value}
                                        className="px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors border-b border-gray-100 last:border-b-0"
                                        onClick={() => {
                                            setFileType(option.value as 'csv' | 'pdf' | 'xls');
                                            setIsFileTypeOpen(false);
                                        }}
                                    >
                                        <span className="text-[#1E293B] font-medium text-base">
                                            {option.label}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Date Range Fields */}
                {showDateFilters && (
                    <>
                        <div className="flex gap-4">
                            <div className="flex flex-col gap-2 flex-1">
                                <label className="text-base font-medium text-[#0F172A]">Start Date</label>
                                <CustomDateInput
                                    value={startDate}
                                    onChange={(e) => {
                                        setStartDate(e.target.value);
                                        setSelectedPeriod('custom');
                                    }}
                                    className="w-full h-[56px] rounded-xl border border-gray-300 bg-white px-6 text-base text-[#0F172A] transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-1 focus:ring-gray-700"
                                />
                            </div>
                            <div className="flex flex-col gap-2 flex-1">
                                <label className="text-base font-medium text-[#0F172A]">End Date</label>
                                <CustomDateInput
                                    value={endDate}
                                    onChange={(e) => {
                                        setEndDate(e.target.value);
                                        setSelectedPeriod('custom');
                                    }}
                                    className="w-full h-[56px] rounded-xl border border-gray-300 bg-white px-6 text-base text-[#0F172A] transition-all duration-200 focus:border-transparent focus:outline-none focus:ring-1 focus:ring-gray-700"
                                />
                            </div>
                        </div>

                        {/* Quick Filters */}
                        <div className="flex flex-wrap gap-2">
                            {periodFilters.map((period) => (
                                <button
                                    key={period.value}
                                    onClick={() => handlePeriodChange(period.value)}
                                    className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${selectedPeriod === period.value
                                        ? 'bg-[rgba(79,70,229,0.25)] text-[#F6F7FB]'
                                        : 'bg-[#EEF2FF] text-[#64748B] hover:bg-[rgba(79,70,229,0.1)]'
                                        }`}
                                >
                                    {period.label}
                                </button>
                            ))}
                        </div>
                    </>
                )}

                {children}

                {/* Action Button */}
                <button
                    onClick={handleGenerate}
                    disabled={loading}
                    className="w-full h-[52px] rounded-full bg-[#4F46E5] text-white font-bold text-base transition-all hover:bg-[#4338CA] disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {loading ? (
                        <>
                            <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Generating...
                        </>
                    ) : (
                        'Generate Report'
                    )}
                </button>
            </div>
        </Modal>
    );
};
