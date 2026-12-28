"use client";

import React from "react";

interface CustomNumberFormatModalProps {
    /** Modal title, e.g. "Custom Invoice Number" */
    title?: string;
    /** "manual" | "auto" */
    formatMode: "manual" | "auto";
    setFormatMode: (m: "manual" | "auto") => void;
    formatPrefix: string;
    setFormatPrefix: (v: string) => void;
    formatStart: string;
    setFormatStart: (v: string) => void;
    formatMinDigits: string;
    setFormatMinDigits: (v: string) => void;
    formatSuffix: string;
    setFormatSuffix: (v: string) => void;
    /** Label shown in the "Format:" preview line, e.g. "Invoice Format" */
    formatLabel?: string;
    onCancel: () => void;
    onSubmit: () => void;
}

function buildPreview(prefix: string, start: string, minDigits: string, suffix: string): string {
    const n = Math.max(parseInt(start || "0", 10) || 0, 0);
    const digits = Math.max(parseInt(minDigits || "1", 10) || 1, 1);
    return `${prefix}${`${n}`.padStart(digits, "0")}${suffix}`;
}

const CustomNumberFormatModal: React.FC<CustomNumberFormatModalProps> = ({
    title = "Custom Invoice Number",
    formatMode,
    setFormatMode,
    formatPrefix,
    setFormatPrefix,
    formatStart,
    setFormatStart,
    formatMinDigits,
    setFormatMinDigits,
    formatSuffix,
    setFormatSuffix,
    formatLabel = "Invoice Format",
    onCancel,
    onSubmit,
}) => {
    const preview = buildPreview(formatPrefix, formatStart, formatMinDigits, formatSuffix);

    return (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 px-4">
            <div
                className="w-full max-w-[470px] rounded-[32px] bg-white shadow-lg p-8 flex flex-col gap-8"
                style={{ fontFamily: "DM Sans" }}
            >
                {/* Title */}
                <h3
                    className="text-[24px] leading-6 font-bold text-[#1E293B] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans" }}
                >
                    {title}
                </h3>

                {/* Mode Selection */}
                <div className="flex flex-col gap-6">
                    {/* Manual Entry */}
                    <label className="flex items-center gap-3 text-[#253858] text-[16px] leading-6 font-medium cursor-pointer">
                        <input
                            type="radio"
                            name="customFormatMode"
                            value="manual"
                            checked={formatMode === "manual"}
                            onChange={() => setFormatMode("manual")}
                            className="sr-only"
                        />
                        <span
                            className={`flex items-center justify-center w-5 h-5 rounded-[10px] border transition-colors ${formatMode === "manual" ? "border-[#059669]" : "border-[#667085]"
                                }`}
                        >
                            {formatMode === "manual" && (
                                <span className="w-2.5 h-2.5 rounded-full bg-[#047857]" />
                            )}
                        </span>
                        Manual Entry
                    </label>

                    {/* Auto-Generated */}
                    <label className="flex items-center gap-3 text-[#344054] text-[16px] leading-6 font-medium cursor-pointer">
                        <input
                            type="radio"
                            name="customFormatMode"
                            value="auto"
                            checked={formatMode === "auto"}
                            onChange={() => setFormatMode("auto")}
                            className="sr-only"
                        />
                        <span
                            className={`flex items-center justify-center w-5 h-5 rounded-[10px] border transition-colors ${formatMode === "auto" ? "border-[#059669]" : "border-[#667085]"
                                }`}
                        >
                            {formatMode === "auto" && (
                                <span className="w-2.5 h-2.5 rounded-full bg-[#047857]" />
                            )}
                        </span>
                        Auto-Generated Number
                    </label>
                </div>

                {/* Collapsible Auto Fields */}
                <div className="relative">
                    {/* Auto section */}
                    <div
                        className={`flex flex-col gap-6 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] ${formatMode === "auto"
                                ? "opacity-100 translate-y-0 max-h-[1200px]"
                                : "opacity-0 -translate-y-1 max-h-0 pointer-events-none"
                            }`}
                    >
                        {/* Prefix */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                                Prefix
                            </label>
                            <input
                                type="text"
                                value={formatPrefix}
                                onChange={(e) => setFormatPrefix(e.target.value)}
                                placeholder="Enter the starting letters or numbers"
                                className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            />
                        </div>

                        {/* Start Number */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                                Start Number
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={formatStart}
                                onChange={(e) => setFormatStart(e.target.value)}
                                placeholder="Enter beginning number for counting"
                                className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            />
                        </div>

                        {/* Min Digits */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                                Minimum digit of numbers
                            </label>
                            <input
                                type="number"
                                min="1"
                                value={formatMinDigits}
                                onChange={(e) => setFormatMinDigits(e.target.value)}
                                placeholder="Enter minimum number of digits"
                                className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            />
                        </div>

                        {/* Suffix */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                                Suffix
                            </label>
                            <input
                                type="text"
                                value={formatSuffix}
                                onChange={(e) => setFormatSuffix(e.target.value)}
                                placeholder="Enter the ending letters or numbers"
                                className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            />
                        </div>

                        {/* Preview */}
                        <div className="text-[16px] leading-[21px] font-medium text-[#1E293B] text-center">
                            {formatLabel} :{" "}
                            <span className="text-[#4F46E5] font-semibold">{preview}</span>
                        </div>
                    </div>

                    {/* Manual message */}
                    <div
                        className={`text-[16px] leading-[21px] font-medium text-[#1E293B] text-center transition-[max-height,opacity,transform] duration-300 ease-in-out overflow-hidden ${formatMode === "manual"
                                ? "opacity-100 translate-y-0 max-h-40"
                                : "opacity-0 -translate-y-1 max-h-0 pointer-events-none"
                            }`}
                    >
                        Manual entry selected. You will enter note numbers manually.
                    </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex flex-col sm:flex-row sm:justify-center gap-4 pt-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="w-full sm:w-auto px-12 h-10 rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[#94A3B8] font-semibold tracking-[-0.02em] hover:bg-[rgba(148,163,184,0.3)] transition"
                        style={{ fontFamily: "DM Sans" }}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onSubmit}
                        className="w-full sm:w-auto px-12 h-10 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] hover:brightness-95 transition"
                        style={{ fontFamily: "DM Sans" }}
                    >
                        Submit
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CustomNumberFormatModal;
