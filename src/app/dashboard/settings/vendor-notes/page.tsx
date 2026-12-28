"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import DashboardLayout from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import { Loader2 } from "lucide-react";
import {
    getVendorCreditNoteNumberSettings,
    createVendorCreditNoteNumberSettings,
    updateVendorCreditNoteNumberSettings,
} from "./services/vendorNoteNumberApi";

export default function VendorNotesPage() {
    // ── UI / loading state ───────────────────────────────────────────────────────
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [hasExisting, setHasExisting] = useState(false); // true → PUT, false → POST
    const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

    // ── Format state ─────────────────────────────────────────────────────────────
    const [formatMode, setFormatMode] = useState<"manual" | "auto">("auto");
    const [formatPrefix, setFormatPrefix] = useState("VCN");
    const [formatSuffix, setFormatSuffix] = useState("");
    const [formatStart, setFormatStart] = useState("1");
    const [formatTotalLength, setFormatTotalLength] = useState("13");
    const [formatPadWith, setFormatPadWith] = useState("0");

    // Live preview
    const noteFormatPreview = (() => {
        const n = Math.max(parseInt(formatStart || "0", 10) || 0, 0);
        const total = Math.max(parseInt(formatTotalLength || "1", 10) || 1, 1);
        const numPart = `${n}`.padStart(total - formatPrefix.length - formatSuffix.length, formatPadWith || "0");
        return `${formatPrefix}${numPart}${formatSuffix}`;
    })();

    // ── Show toast helper ─────────────────────────────────────────────────────────
    const showToast = (msg: string, ok = true) => {
        setToast({ msg, ok });
        setTimeout(() => setToast(null), 3000);
    };

    // ── Load on mount ─────────────────────────────────────────────────────────────
    useEffect(() => {
        const load = async () => {
            try {
                const data = await getVendorCreditNoteNumberSettings();
                if (data) {
                    setHasExisting(true);
                    setFormatPrefix(data.prefix ?? "VCN");
                    setFormatSuffix(data.suffix ?? "");
                    setFormatStart(data.startNumber ?? "1");
                    setFormatTotalLength(String(data.totalLength ?? 13));
                    setFormatPadWith(data.padWith ?? "0");
                    // API doesn't store manual/auto — default to auto when data exists
                    setFormatMode("auto");
                }
            } catch {
                showToast("Failed to load settings", false);
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, []);

    // ── Submit ────────────────────────────────────────────────────────────────────
    const handleSubmit = async () => {
        setIsSaving(true);
        try {
            const payload = {
                startNumber: parseInt(formatStart || "1", 10) || 1,
                prefix: formatPrefix,
                suffix: formatSuffix,
                totalLength: parseInt(formatTotalLength || "13", 10) || 13,
                padWith: formatPadWith || "0",
            };

            if (hasExisting) {
                await updateVendorCreditNoteNumberSettings(payload);
                showToast("Settings updated successfully");
            } else {
                await createVendorCreditNoteNumberSettings(payload);
                setHasExisting(true);
                showToast("Settings created successfully");
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Something went wrong";
            showToast(msg, false);
        } finally {
            setIsSaving(false);
        }
    };

    // ── Loading skeleton ──────────────────────────────────────────────────────────
    if (isLoading) {
        return (
            <DashboardLayout>
                <DashboardHeader />
                <div className="flex items-center justify-center h-[calc(100vh-120px)]">
                    <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5]" />
                </div>
            </DashboardLayout>
        );
    }

    // ── Render ────────────────────────────────────────────────────────────────────
    return (
        <DashboardLayout>
            <DashboardHeader />

            <div className="pb-12">
                {/* Breadcrumb */}
                <nav className="mb-0 text-sm" aria-label="Breadcrumb">
                    <ol className="flex items-center gap-2 text-[#64748B]" style={{ fontFamily: "DM Sans" }}>
                        <li>
                            <Link href="/dashboard/settings" className="hover:text-[#4F46E5] transition-colors">
                                Settings
                            </Link>
                        </li>
                        <li className="text-[#94A3B8]">/</li>
                        <li className="text-[#1E293B] font-medium">Vendor Notes</li>
                    </ol>
                </nav>

                {/* Page Title */}
                <h2
                    className="mt-6 mb-8 text-[#1E293B]"
                    style={{ fontFamily: "DM Sans", fontWeight: 700, fontSize: "24px", lineHeight: "24px", letterSpacing: "-0.02em" }}
                >
                    Vendor Notes
                </h2>

                {/* Form Card — left half */}
                <div className="w-full lg:w-1/2 bg-white rounded-2xl border border-[#EEF0F4] p-8 flex flex-col gap-8" style={{ fontFamily: "DM Sans" }}>
                    <h3 className="text-[17px] font-semibold text-[#1E293B] tracking-[-0.02em]">
                        Custom Note Number
                    </h3>

                    {/* Mode radios */}
                    <div className="flex flex-col gap-5">
                        <label className="flex items-center gap-3 text-[#253858] text-[16px] leading-6 font-medium cursor-pointer">
                            <input
                                type="radio"
                                name="formatMode"
                                value="manual"
                                checked={formatMode === "manual"}
                                onChange={() => setFormatMode("manual")}
                                className="sr-only"
                            />
                            <span className={`flex items-center justify-center w-5 h-5 rounded-[10px] border transition-colors ${formatMode === "manual" ? "border-[#059669]" : "border-[#667085]"}`}>
                                {formatMode === "manual" && <span className="w-2.5 h-2.5 rounded-full bg-[#047857]" />}
                            </span>
                            Manual Entry
                        </label>

                        <label className="flex items-center gap-3 text-[#344054] text-[16px] leading-6 font-medium cursor-pointer">
                            <input
                                type="radio"
                                name="formatMode"
                                value="auto"
                                checked={formatMode === "auto"}
                                onChange={() => setFormatMode("auto")}
                                className="sr-only"
                            />
                            <span className={`flex items-center justify-center w-5 h-5 rounded-[10px] border transition-colors ${formatMode === "auto" ? "border-[#059669]" : "border-[#667085]"}`}>
                                {formatMode === "auto" && <span className="w-2.5 h-2.5 rounded-full bg-[#047857]" />}
                            </span>
                            Auto-Generated Number
                        </label>
                    </div>

                    {/* Auto fields */}
                    <div className={`flex flex-col gap-6 overflow-hidden transition-[max-height,opacity] duration-300 ease-in-out ${formatMode === "auto" ? "max-h-[900px] opacity-100" : "max-h-0 opacity-0 pointer-events-none"}`}>
                        {/* Prefix */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">Prefix</label>
                            <input
                                type="text"
                                value={formatPrefix}
                                onChange={(e) => setFormatPrefix(e.target.value)}
                                placeholder="Enter the starting letters or numbers"
                                className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            />
                        </div>

                        {/* Start Number */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">Start Number</label>
                            <input
                                type="number"
                                min="0"
                                value={formatStart}
                                onChange={(e) => setFormatStart(e.target.value)}
                                placeholder="Enter beginning number for counting"
                                className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            />
                        </div>

                        {/* Total Length */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">Total Length</label>
                            <input
                                type="number"
                                min="1"
                                value={formatTotalLength}
                                onChange={(e) => setFormatTotalLength(e.target.value)}
                                placeholder="Enter total number length"
                                className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            />
                        </div>

                        {/* Suffix */}
                        <div className="flex flex-col gap-2">
                            <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">Suffix</label>
                            <input
                                type="text"
                                value={formatSuffix}
                                onChange={(e) => setFormatSuffix(e.target.value)}
                                placeholder="Enter the ending letters or numbers"
                                className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            />
                        </div>

                        {/* Live preview */}
                        <div className="text-[16px] leading-[21px] font-medium text-[#1E293B] text-center">
                            Note Format :{" "}
                            <span className="text-[#4F46E5] font-semibold">{noteFormatPreview}</span>
                        </div>
                    </div>

                    {/* Manual message */}
                    <div className={`text-[16px] leading-[21px] font-medium text-[#94A3B8] text-center transition-[max-height,opacity] duration-300 ease-in-out overflow-hidden ${formatMode === "manual" ? "max-h-20 opacity-100" : "max-h-0 opacity-0 pointer-events-none"}`}>
                        Manual entry selected. You will enter note numbers manually.
                    </div>

                    {/* Buttons */}
                    <div className="flex items-center justify-center gap-4 pt-2">
                        <button
                            type="button"
                            onClick={() => window.history.back()}
                            className="px-12 h-10 rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[#94A3B8] font-semibold tracking-[-0.02em] hover:bg-[rgba(148,163,184,0.3)] transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={isSaving}
                            className="px-12 h-10 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] shadow-sm hover:brightness-95 transition disabled:opacity-60"
                        >
                            {isSaving ? "Saving..." : "Submit"}
                        </button>
                    </div>
                </div>
            </div>

            {/* Toast */}
            {toast && (
                <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-md text-sm font-medium transition-all duration-300 ${toast.ok ? "bg-green-50 border border-green-200 text-green-800" : "bg-red-50 border border-red-200 text-red-800"}`} style={{ fontFamily: "DM Sans" }}>
                    {toast.ok ? (
                        <svg className="w-5 h-5 text-green-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    ) : (
                        <svg className="w-5 h-5 text-red-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    )}
                    {toast.msg}
                </div>
            )}
        </DashboardLayout>
    );
}
