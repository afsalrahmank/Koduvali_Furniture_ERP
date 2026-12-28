'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

interface FilterSelectProps {
    label: string;
    value: string;
    options: { label: string; value: string }[];
    onChange: (value: string) => void;
    className?: string;
    labelClassName?: string;
}

export function FilterSelect({ label, value, options, onChange, className, labelClassName }: FilterSelectProps) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = options.find((opt) => opt.value === value) || options[0];

    return (
        <div className={`flex flex-col gap-2 ${className || 'flex-1 min-w-[200px]'}`} ref={dropdownRef}>
            <label className={`text-[#0F172A] font-semibold tracking-[-0.02em] ${labelClassName || 'text-[16px] leading-[21px]'}`}>
                {label}
            </label>
            <div className="relative">
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className={`flex w-full items-center justify-between h-10 rounded-xl border border-gray-300 bg-white px-6 text-[16px] text-[#0F172A] transition-all duration-200 focus:outline-none focus:ring-1 focus:ring-gray-700 ${isOpen ? 'ring-1 ring-gray-700' : ''
                        }`}
                >
                    <span className="truncate">{selectedOption?.label || 'Select...'}</span>
                    <ChevronDown
                        size={20}
                        className={`text-[#64748B] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                            }`}
                    />
                </button>

                {isOpen && (
                    <div className="absolute top-[calc(100%+4px)] left-0 z-[60] w-full py-2 rounded-xl bg-white shadow-[0_4px_20px_rgba(0,0,0,0.1)] border border-gray-100 max-h-[240px] overflow-y-auto custom-scrollbar animate-in fade-in slide-in-from-top-1 duration-200">
                        {options.map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                    onChange(option.value);
                                    setIsOpen(false);
                                }}
                                className={`flex w-full items-center px-6 py-2.5 text-[15px] transition-colors hover:bg-gray-50 ${option.value === value
                                    ? 'bg-gray-50 text-[#4F46E5] font-semibold'
                                    : 'text-[#1E293B]'
                                    }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
