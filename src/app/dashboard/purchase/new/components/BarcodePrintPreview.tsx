"use client";

import { useEffect, useState } from "react";
import { PurchaseItem } from "../types/purchaseTypes";
import { getBarcodeSettings, BarcodeSettingsUpdateRequest } from "../../../settings/barcode-options/services/barcodeSettingsApi";
import { getPrintSettings } from "../../../settings/barcode-options/services/barcodePrintSettingsApi";
import { useAuth } from "@/hooks/useAuth";
import { DEFAULT_STICKER_DIMS, resolveStickerDims, rowLayout, stickerHtml, stickerPrintDocument, StickerDims } from "@/lib/barcodeSticker";

interface BarcodePrintPreviewProps {
  items: PurchaseItem[];
  onClose: () => void;
}

export default function BarcodePrintPreview({ items, onClose }: BarcodePrintPreviewProps) {
  const { store } = useAuth();
  const [barcodeSettings, setBarcodeSettings] = useState<BarcodeSettingsUpdateRequest | null>(null);
  const [printDims, setPrintDims] = useState<StickerDims>(DEFAULT_STICKER_DIMS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadSettings = async () => {
      // Loaded separately: barcode settings that were never saved must not discard the print settings.
      const [barcodeResp, printData] = await Promise.allSettled([getBarcodeSettings(), getPrintSettings()]);
      if (barcodeResp.status === "fulfilled") {
        setBarcodeSettings((barcodeResp.value.data || barcodeResp.value) as BarcodeSettingsUpdateRequest);
      } else {
        console.error("Failed to load barcode settings:", barcodeResp.reason);
      }
      if (printData.status === "fulfilled") {
        setPrintDims(resolveStickerDims(printData.value));
      } else {
        console.error("Failed to load print settings:", printData.reason);
      }
      setIsLoading(false);
    };

    loadSettings();
  }, []);

  // Filter items that have barcodes and quantity > 0
  const validItems = items.filter(item =>
    item.barcode &&
    item.barcode.trim() !== "" &&
    item.quantity > 0
  );

  // One sticker per unit
  const stickers: string[] = [];
  if (!isLoading) {
    validItems.forEach(item => {
      const html = stickerHtml(item, (item.barcode || "").trim(), barcodeSettings, printDims, store?.storeName || "");
      for (let i = 0; i < item.quantity; i++) stickers.push(html);
    });
  }

  const { perRow, gap, side } = rowLayout(printDims);
  const rows: string[][] = [];
  for (let i = 0; i < stickers.length; i += perRow) {
    rows.push(stickers.slice(i, i + perRow));
  }

  const handlePrint = () => {
    const iframe = document.createElement("iframe");
    iframe.style.position = "absolute";
    iframe.style.top = "-9999px";
    iframe.style.left = "-9999px";
    iframe.style.width = "8.031in";
    iframe.style.height = "11.69in";
    iframe.onload = () => {
      const win = iframe.contentWindow;
      if (!win) return;
      win.onafterprint = () => iframe.remove();
      win.focus();
      win.print();
    };
    iframe.srcdoc = stickerPrintDocument(stickers, printDims);
    document.body.appendChild(iframe);
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-white/90 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 shadow-lg">
          <p className="text-[#1E293B]" style={{ fontFamily: "DM Sans" }}>Loading barcode settings...</p>
        </div>
      </div>
    );
  }

  if (validItems.length === 0) {
    return (
      <div className="fixed inset-0 bg-white/90 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md shadow-lg">
          <h3 className="text-lg font-semibold text-[#1E293B] mb-4" style={{ fontFamily: "DM Sans" }}>
            No Barcodes to Print
          </h3>
          <p className="text-[#64748B] mb-6" style={{ fontFamily: "DM Sans" }}>
            Please ensure items have barcodes and quantities greater than 0.
          </p>
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-[#4F46E5] text-white rounded-lg font-semibold hover:brightness-95 transition"
            style={{ fontFamily: "DM Sans" }}
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Preview Modal */}
      <div className="barcode-preview-modal fixed inset-0 bg-white/95 flex items-center justify-center z-50 overflow-y-auto">
        <div className="bg-white rounded-lg p-6 max-w-6xl w-full mx-4 my-8 max-h-[90vh] overflow-y-auto shadow-lg border border-gray-200">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold text-[#1E293B]" style={{ fontFamily: "DM Sans" }}>
              Barcode Print Preview
            </h3>
            <div className="flex gap-3">
              <button
                onClick={handlePrint}
                className="px-6 py-2 bg-[#4F46E5] text-white rounded-lg font-semibold hover:brightness-95 transition"
                style={{ fontFamily: "DM Sans" }}
              >
                Print
              </button>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-[#64748B] text-white rounded-lg font-semibold hover:brightness-95 transition"
                style={{ fontFamily: "DM Sans" }}
              >
                Close
              </button>
            </div>
          </div>

          {/* Preview Content */}
          <div className="overflow-x-auto bg-[#F6F7FB] rounded-lg py-4">
            <div
              className="bg-white mx-auto flex flex-col"
              style={{ width: `${printDims.pageWidth}mm`, gap: `${Math.max(1, printDims.verticalGap)}mm` }}
            >
              {rows.map((row, rowIndex) => (
                <div key={rowIndex} className="flex" style={{ gap: `${gap}mm`, paddingLeft: `${side}mm` }}>
                  {row.map((html, i) => (
                    <div key={i} className="shrink-0 outline outline-1 outline-[#E2E8F0]" dangerouslySetInnerHTML={{ __html: html }} />
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="mt-6 pt-4 border-t border-[#94A3B8]/60">
            <p className="text-sm text-[#64748B]" style={{ fontFamily: "DM Sans" }}>
              Total items: {validItems.length} | Total barcodes: {stickers.length}
              {" · "}{printDims.labelWidth}×{printDims.labelHeight} mm · {perRow} per row · {printDims.pageWidth} mm page
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
