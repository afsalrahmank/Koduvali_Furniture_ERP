"use client";

import { stickerHtml, StickerDims } from "@/lib/barcodeSticker";
import type { BarcodeSettingsUpdateRequest } from "../services/barcodeSettingsApi";

const SAMPLE_ITEM = {
  itemName: "Sample Product",
  productCode: "ITM001",
  category: "Category",
  quantity: 10,
  salePrice: 12345,
  purchaseCost: 10000,
  pRate: 10000,
};

interface BarcodePreviewProps {
  barcodeValue: string;
  settings: BarcodeSettingsUpdateRequest;
  dims: StickerDims;
  storeName: string;
  /** Widest the enlarged sticker may be, in px. */
  maxWidth?: number;
}

/** One sticker exactly as it prints, enlarged to fit the panel. */
export default function BarcodePreview({ barcodeValue, settings, dims, storeName, maxWidth = 420 }: BarcodePreviewProps) {
  const widthPx = (dims.labelWidth * 96) / 25.4;
  const heightPx = (dims.labelHeight * 96) / 25.4;
  const scale = Math.min(3, maxWidth / widthPx);
  const html = stickerHtml({ ...SAMPLE_ITEM, barcode: barcodeValue }, barcodeValue, settings, dims, storeName);

  return (
    <div
      className="shrink-0 overflow-hidden rounded-lg bg-white outline outline-1 outline-dashed outline-[#4F46E5]/50"
      style={{ width: widthPx * scale, height: heightPx * scale }}
    >
      <div
        style={{ width: widthPx, transform: `scale(${scale})`, transformOrigin: "top left" }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
