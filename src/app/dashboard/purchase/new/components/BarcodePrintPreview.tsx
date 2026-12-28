"use client";

import { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import { PurchaseItem } from "../types/purchaseTypes";
import { getBarcodeSettings, BarcodeSettingsUpdateRequest } from "../../../settings/barcode-options/services/barcodeSettingsApi";
import { getPrintSettings, BarcodePrintSettings } from "../../../settings/barcode-options/services/barcodePrintSettingsApi";
import { useAuth } from "@/hooks/useAuth";

// ── Defaults (mirrors hardcoded values that were in use before) ──────────────
const DEFAULT_PRINT: Required<BarcodePrintSettings> = {
  labelWidth: 38,
  labelHeight: 20,
  stickersPerRow: 2,
  pageWidth: 85,
  fontSize: 9,
  fontSizeMin: 7,
  fontSizeMode: "dynamic",
  marginTop: 0,
  marginBottom: 0,
  marginLeft: 3,
  marginRight: 3,
  horizontalGap: 0,
  verticalGap: 0,
  orientation: "single",
  leftMarginTop: 0,
  leftMarginBottom: 0,
  leftMarginLeft: 0,
  leftMarginRight: 0,
  rightMarginTop: 0,
  rightMarginBottom: 0,
  rightMarginLeft: 0,
  rightMarginRight: 0,
};

interface BarcodePrintPreviewProps {
  items: PurchaseItem[];
  onClose: () => void;
}

interface BarcodeStickerProps {
  item: PurchaseItem;
  barcodeValue: string;
  barcodeSettings: BarcodeSettingsUpdateRequest | null;
  printDims: Required<BarcodePrintSettings>;
  storeName?: string;
}

function BarcodeSticker({ item, barcodeValue, barcodeSettings, printDims, storeName }: BarcodeStickerProps) {
  const barcodeRef = useRef<SVGSVGElement>(null);

  const computeFontSize = (text: string, base: number, min: number): number => {
    const len = (text || "").trim().length;
    if (len <= 14) return base;
    if (len >= 30) return min;
    const scaled = base - ((base - min) * (len - 14)) / (30 - 14);
    return Math.max(min, Math.min(base, parseFloat(scaled.toFixed(2))));
  };

  const fontBase = printDims.fontSize;
  const fontMin = printDims.fontSizeMode === "fixed" ? fontBase : printDims.fontSizeMin;

  useEffect(() => {
    if (barcodeRef.current && barcodeValue && barcodeValue !== "Manual Entry") {
      try {
        barcodeRef.current.innerHTML = "";

        // Dynamic barcode height based on sticker height (1mm ≈ 3.78px at 96dpi)
        const availableHeightPx = (printDims.labelHeight - printDims.marginTop - printDims.marginBottom) * 3.78;
        const barcodeHeight = Math.max(15, Math.min(50, Math.floor(availableHeightPx * 0.45)));

        // PASS 1: Generate at width=1 to measure native pixel width
        JsBarcode(barcodeRef.current, barcodeValue, {
          format: "CODE128",
          width: 1,
          height: barcodeHeight,
          displayValue: false,
          margin: 0,
          marginTop: 0,
          marginBottom: 0,
          marginLeft: 10,
          marginRight: 10,
          fontSize: 10,
        });

        // PASS 2: Auto-fit — measure container, recalculate width if barcode overflows
        const svgEl = barcodeRef.current;
        const nativeWidth = parseFloat(svgEl.getAttribute("width") || "0");
        const containerWidth = svgEl.parentElement?.clientWidth || 0;

        if (nativeWidth > 0 && containerWidth > 0 && nativeWidth > containerWidth) {
          const optimalWidth = Math.max(0.3, containerWidth / nativeWidth);
          svgEl.innerHTML = "";
          JsBarcode(svgEl, barcodeValue, {
            format: "CODE128",
            width: optimalWidth,
            height: barcodeHeight,
            displayValue: false,
            margin: 0,
            marginTop: 0,
            marginBottom: 0,
            marginLeft: 10,
            marginRight: 10,
            fontSize: 10,
          });
        }
      } catch {
        // Silently handle barcode generation errors
      }
    }
  }, [barcodeValue, printDims]);

  const showBillCostCode = barcodeSettings?.ifBillCodeCost || false;
  const applicableTo = barcodeSettings?.applicableTo || "prate";
  const billCodeProperties = barcodeSettings?.billCodeProperties || {};

  const getPrice = (): { coded: string } => {
    if (!showBillCostCode) return { coded: "" };
    let price = 0;
    if (applicableTo === "prate") price = item.pRate || item.rate || 0;
    else if (applicableTo === "cost") price = item.purchaseCost || 0;
    else if (applicableTo === "srate") price = item.salePrice || 0;

    const roundedPrice = Math.round(price);
    const priceStr = roundedPrice.toString();
    let formattedPrice = "";
    for (const digit of priceStr) {
      formattedPrice += billCodeProperties[digit] || digit;
    }
    return { coded: formattedPrice || roundedPrice.toString() };
  };

  const getColumnValue = (columnName: string): string => {
    if (!columnName) return "";
    switch (columnName) {
      case "Company Name": return storeName || "";
      case "Product Name": return item.itemName || "";
      case "Product Code": return item.productCode || "";
      case "Category": return item.category || "";
      case "Price": return `₹${item.salePrice?.toFixed(2) || "0.00"}`;
      case "Cost": return `₹${item.purchaseCost?.toFixed(2) || "0.00"}`;
      case "Stock": return item.quantity?.toString() || "0";
      case "Barcode": return item.barcode || "";
      default: return columnName;
    }
  };

  const titles = {
    t1: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle1)?.title1 || "",
    t2: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle2)?.title2 || "",
    t3: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle3)?.title3 || "",
    t4: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle4)?.title4 || "",
    t5: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle5)?.title5 || "",
    t6: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle6)?.title6 || "",
    t7: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle7)?.title7 || "",
  };

  const titleTexts = {
    t1: titles.t1 ? getColumnValue(titles.t1) : "",
    t2: titles.t2 ? getColumnValue(titles.t2) : "",
    t3: titles.t3 ? getColumnValue(titles.t3) : "",
    t4: titles.t4 ? getColumnValue(titles.t4) : "",
    t5: titles.t5 ? getColumnValue(titles.t5) : "",
    t6: titles.t6 ? getColumnValue(titles.t6) : "",
    t7: titles.t7 ? getColumnValue(titles.t7) : "",
  };

  const { coded: billCostCodeText } = getPrice();

  const titleConfigs = {
    t1: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle1),
    t2: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle2),
    t3: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle3),
    t4: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle4),
    t5: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle5),
    t6: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle6),
    t7: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle7),
  };

  const sizes = {
    t1: (titleConfigs.t1?.size1 && titleConfigs.t1.size1 > 0) ? titleConfigs.t1.size1 : computeFontSize(titleTexts.t1, fontBase + 6, fontMin),
    t2: (titleConfigs.t2?.size2 && titleConfigs.t2.size2 > 0) ? titleConfigs.t2.size2 : computeFontSize(titleTexts.t2, fontBase + 5, fontMin),
    t3: (titleConfigs.t3?.size3 && titleConfigs.t3.size3 > 0) ? titleConfigs.t3.size3 : computeFontSize(titleTexts.t3, fontBase + 4, fontMin),
    t4: (titleConfigs.t4?.size4 && titleConfigs.t4.size4 > 0) ? titleConfigs.t4.size4 : computeFontSize(titleTexts.t4, fontBase + 3, fontMin),
    t5: (titleConfigs.t5?.size5 && titleConfigs.t5.size5 > 0) ? titleConfigs.t5.size5 : computeFontSize(titleTexts.t5, fontBase + 2, fontMin),
    t6: (titleConfigs.t6?.size6 && titleConfigs.t6.size6 > 0) ? titleConfigs.t6.size6 : computeFontSize(titleTexts.t6, fontBase + 2, fontMin),
    t7: (titleConfigs.t7?.size7 && titleConfigs.t7.size7 > 0) ? titleConfigs.t7.size7 : computeFontSize(titleTexts.t7, fontBase + 1, fontMin),
    cost: fontBase + 5,
  };

  return (
    <div className="barcode-sticker" style={{
      width: `${printDims.labelWidth}mm`,
      minHeight: `${printDims.labelHeight}mm`,
      padding: `${printDims.marginTop}mm ${printDims.marginRight}mm ${printDims.marginBottom}mm ${printDims.marginLeft}mm`,
      border: "none",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "flex-start",
      gap: "1mm",
      backgroundColor: "white",
      boxSizing: "border-box",
      fontSize: "9px",
      fontFamily: "DM Sans, sans-serif",
      overflow: "hidden",
      flexShrink: 0,
    }}>
      {printDims.orientation === "double" ? (
        <div style={{ display: "flex", width: "100%", height: "100%" }}>
          <div style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: `${printDims.leftMarginTop}mm ${printDims.leftMarginRight}mm ${printDims.leftMarginBottom}mm ${printDims.leftMarginLeft}mm`,
            borderRight: "0.1mm dashed #94A3B8",
            overflow: "hidden"
          }}>
            {titleTexts.t1 && <div style={{ fontSize: `${sizes.t1}px`, fontWeight: "bold", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titleTexts.t1}</div>}
            {showBillCostCode && <div style={{ fontSize: `${fontBase + 5}px`, fontWeight: "bold" }}>{billCostCodeText}</div>}
            {titleTexts.t6 && <div style={{ fontSize: `${sizes.t6}px`, fontWeight: "bold", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titleTexts.t6}</div>}
            {titleTexts.t7 && <div style={{ fontSize: `${sizes.t7}px`, fontWeight: "bold", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titleTexts.t7}</div>}
            {titleTexts.t5 && <div style={{ fontSize: `${sizes.t5}px`, fontWeight: "bold", color: "#000000" }}>{titleTexts.t5}</div>}
            {titleTexts.t2 && <div style={{ fontSize: `${sizes.t2}px`, fontWeight: "semibold", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titleTexts.t2}</div>}
            {titleTexts.t3 && <div style={{ fontSize: `${sizes.t3}px`, fontWeight: "semibold", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titleTexts.t3}</div>}
            {titleTexts.t4 && <div style={{ fontSize: `${sizes.t4}px`, fontWeight: "medium", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titleTexts.t4}</div>}
          </div>
          <div style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: `${printDims.rightMarginTop}mm ${printDims.rightMarginRight}mm ${printDims.rightMarginBottom}mm ${printDims.rightMarginLeft}mm`,
            overflow: "hidden"
          }}>
            <svg ref={barcodeRef} style={{ maxWidth: "100%", height: "auto" }} />
            <div style={{ fontSize: "7px", fontWeight: "bold", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{barcodeValue}</div>
          </div>
        </div>
      ) : (
        <>
          {titleTexts.t1 && (
            <div style={{ width: "100%", textAlign: "left", fontSize: `${sizes.t1}px`, fontWeight: "bold", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {titleTexts.t1}
            </div>
          )}
          {(titleTexts.t2 || titleTexts.t3 || titleTexts.t4) && (
            <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1mm", overflow: "hidden" }}>
              {titleTexts.t2 && <div style={{ flex: 1, fontSize: `${sizes.t2}px`, fontWeight: "bold", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titleTexts.t2}</div>}
              {(titleTexts.t3 || titleTexts.t4) && (
                <div style={{ fontSize: `${titleTexts.t3 ? sizes.t3 : sizes.t4}px`, fontWeight: "bold", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textAlign: "right" }}>
                  {titleTexts.t3 || titleTexts.t4}
                </div>
              )}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
            <svg ref={barcodeRef} style={{ maxWidth: "100%", height: "auto" }} />
            <div style={{ fontSize: "7px", fontWeight: "bold", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{barcodeValue}</div>
            <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", lineHeight: 1 }}>
              <div style={{ fontSize: `${sizes.cost}px`, fontWeight: "bold", textAlign: "left", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: "1 1 0%" }}>
                {showBillCostCode ? billCostCodeText : ""}
              </div>
              {titleTexts.t6 && <div style={{ fontSize: `${sizes.t6}px`, fontWeight: "bold", textAlign: "center", flex: "1 1 0%", textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis" }}>{titleTexts.t6}</div>}
              {titleTexts.t7 && (
                <div style={{ fontSize: `${sizes.t7}px`, fontWeight: "bold", textAlign: "right", whiteSpace: "nowrap", flex: "1 1 0%", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {titleTexts.t7}
                </div>
              )}
            </div>
          </div>
          {titleTexts.t5 && (
            <div style={{ width: "100%", textAlign: "center", fontSize: `${sizes.t5}px`, fontWeight: "bold" }}>
              {titleTexts.t5}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function BarcodePrintPreview({ items, onClose }: BarcodePrintPreviewProps) {
  const { store } = useAuth();
  const [barcodeSettings, setBarcodeSettings] = useState<BarcodeSettingsUpdateRequest | null>(null);
  const [printDims, setPrintDims] = useState<Required<BarcodePrintSettings>>(DEFAULT_PRINT);
  const [isLoading, setIsLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const [barcodeResp, printData] = await Promise.all([
          getBarcodeSettings(),
          getPrintSettings(),
        ]);

        // Barcode label/title settings
        const settings = (barcodeResp.data || barcodeResp) as BarcodeSettingsUpdateRequest;
        setBarcodeSettings(settings);

        // Print dimension settings — merge API values over defaults
        if (printData && Object.keys(printData).length > 0) {
          setPrintDims({
            labelWidth: printData.labelWidth ?? DEFAULT_PRINT.labelWidth,
            labelHeight: printData.labelHeight ?? DEFAULT_PRINT.labelHeight,
            stickersPerRow: printData.stickersPerRow ?? DEFAULT_PRINT.stickersPerRow,
            pageWidth: printData.pageWidth ?? DEFAULT_PRINT.pageWidth,
            fontSize: printData.fontSize ?? DEFAULT_PRINT.fontSize,
            fontSizeMin: printData.fontSizeMin ?? DEFAULT_PRINT.fontSizeMin,
            fontSizeMode: printData.fontSizeMode ?? DEFAULT_PRINT.fontSizeMode,
            marginTop: printData.marginTop ?? DEFAULT_PRINT.marginTop,
            marginBottom: printData.marginBottom ?? DEFAULT_PRINT.marginBottom,
            marginLeft: printData.marginLeft ?? DEFAULT_PRINT.marginLeft,
            marginRight: printData.marginRight ?? DEFAULT_PRINT.marginRight,
            horizontalGap: printData.horizontalGap ?? DEFAULT_PRINT.horizontalGap,
            verticalGap: printData.verticalGap ?? DEFAULT_PRINT.verticalGap,
            orientation: printData.orientation ?? DEFAULT_PRINT.orientation,
            leftMarginTop: printData.leftMarginTop ?? DEFAULT_PRINT.leftMarginTop,
            leftMarginBottom: printData.leftMarginBottom ?? DEFAULT_PRINT.leftMarginBottom,
            leftMarginLeft: printData.leftMarginLeft ?? DEFAULT_PRINT.leftMarginLeft,
            leftMarginRight: printData.leftMarginRight ?? DEFAULT_PRINT.leftMarginRight,
            rightMarginTop: printData.rightMarginTop ?? DEFAULT_PRINT.rightMarginTop,
            rightMarginBottom: printData.rightMarginBottom ?? DEFAULT_PRINT.rightMarginBottom,
            rightMarginLeft: printData.rightMarginLeft ?? DEFAULT_PRINT.rightMarginLeft,
            rightMarginRight: printData.rightMarginRight ?? DEFAULT_PRINT.rightMarginRight,
          });
        }
      } catch (error) {
        console.error("Failed to load barcode/print settings:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSettings();
  }, []);

  // Filter items that have barcodes and quantity > 0
  const validItems = items.filter(item =>
    item.barcode &&
    item.barcode.trim() !== "" &&
    item.quantity > 0
  );

  // Generate barcode stickers based on quantity
  const barcodeStickers: Array<{ item: PurchaseItem; barcodeValue: string }> = [];
  validItems.forEach(item => {
    for (let i = 0; i < item.quantity; i++) {
      barcodeStickers.push({
        item,
        barcodeValue: item.barcode || "",
      });
    }
  });

  // Group stickers into rows based on printDims.stickersPerRow
  const perRow = Math.max(1, printDims.stickersPerRow);
  const rows: Array<Array<{ item: PurchaseItem; barcodeValue: string }>> = [];
  for (let i = 0; i < barcodeStickers.length; i += perRow) {
    rows.push(barcodeStickers.slice(i, i + perRow));
  }

  const handlePrint = () => {
    if (!printRef.current) return;

    // Resolve dimensions
    const labelW = printDims.labelWidth;
    const labelH = printDims.labelHeight;
    const pgW = printDims.pageWidth;
    const stickerN = printDims.stickersPerRow;
    const fontBase = printDims.fontSize;
    const fontMin = printDims.fontSizeMode === "fixed" ? fontBase : printDims.fontSizeMin;
    const mLeft = printDims.marginLeft || 0;
    const mRight = printDims.marginRight || 0;
    const vGapMm = printDims.verticalGap || 0;

    // Calculate gap: if explicit horizontalGap provided, use it.
    // Otherwise, auto-calculate gap between stickers based on remaining width after margins.
    const innerW = pgW - mLeft - mRight;
    const autoGap = stickerN > 1 ? Math.max(0, (innerW - labelW * stickerN) / (stickerN - 1)) : 0;
    const hGapMm = printDims.horizontalGap || autoGap;

    // Create a hidden iframe for printing
    const iframe = document.createElement("iframe");
    iframe.style.position = "absolute";
    iframe.style.top = "-9999px";
    iframe.style.left = "-9999px";
    iframe.style.width = "8.031in";
    iframe.style.height = "11.69in";
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      document.body.removeChild(iframe);
      return;
    }

    // Generate HTML content for each sticker
    const generateStickerHTML = (sticker: { item: PurchaseItem; barcodeValue: string }, index: number) => {
      const item = sticker.item;
      const barcodeValue = sticker.barcodeValue;

      const showBillCostCode = barcodeSettings?.ifBillCodeCost || false;
      const applicableTo = barcodeSettings?.applicableTo || "prate";
      const billCodeProperties = barcodeSettings?.billCodeProperties || {};

      const getPrice = (): { coded: string } => {
        if (!showBillCostCode) return { coded: "" };
        let price = 0;
        if (applicableTo === "prate") price = item.pRate || item.rate || 0;
        else if (applicableTo === "cost") price = item.purchaseCost || 0;
        else if (applicableTo === "srate") price = item.salePrice || 0;

        const roundedPrice = Math.round(price);
        const priceStr = roundedPrice.toString();
        let formatted = "";
        for (const d of priceStr) formatted += billCodeProperties[d] || d;
        return { coded: formatted || roundedPrice.toString() };
      };

      const getColumnValue = (col: string) => {
        if (!col) return "";
        switch (col) {
          case "Company Name": return store?.storeName || "";
          case "Product Name": return item.itemName || "";
          case "Product Code": return item.productCode || "";
          case "Category": return item.category || "";
          case "Price": return `₹${item.salePrice?.toFixed(2) || "0.00"}`;
          case "Cost": return `₹${item.purchaseCost?.toFixed(2) || "0.00"}`;
          case "Stock": return item.quantity?.toString() || "0";
          case "Barcode": return item.barcode || "";
          default: return col;
        }
      };

      const titles = {
        t1: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle1)?.title1 || "",
        t2: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle2)?.title2 || "",
        t3: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle3)?.title3 || "",
        t4: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle4)?.title4 || "",
        t5: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle5)?.title5 || "",
        t6: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle6)?.title6 || "",
        t7: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle7)?.title7 || "",
      };

      const titleTexts = {
        t1: titles.t1 ? getColumnValue(titles.t1) : "",
        t2: titles.t2 ? getColumnValue(titles.t2) : "",
        t3: titles.t3 ? getColumnValue(titles.t3) : "",
        t4: titles.t4 ? getColumnValue(titles.t4) : "",
        t5: titles.t5 ? getColumnValue(titles.t5) : "",
        t6: titles.t6 ? getColumnValue(titles.t6) : "",
        t7: titles.t7 ? getColumnValue(titles.t7) : "",
      };

      const priceInfo = getPrice();

      const titleConfigs = {
        t1: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle1),
        t2: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle2),
        t3: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle3),
        t4: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle4),
        t5: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle5),
        t6: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle6),
        t7: barcodeSettings?.barcodeTitles?.find(t => t.ifTitle7),
      };

      const computeFontSize = (text: string, base: number, min: number): number => {
        const len = (text || "").trim().length;
        if (len <= 14) return base;
        if (len >= 30) return min;
        const scaled = base - ((base - min) * (len - 14)) / (30 - 14);
        return Math.max(min, Math.min(base, parseFloat(scaled.toFixed(2))));
      };

      const sizes = {
        t1: (titleConfigs.t1?.size1 && titleConfigs.t1.size1 > 0) ? titleConfigs.t1.size1 : computeFontSize(titleTexts.t1, fontBase + 6, fontMin),
        t2: (titleConfigs.t2?.size2 && titleConfigs.t2.size2 > 0) ? titleConfigs.t2.size2 : computeFontSize(titleTexts.t2, fontBase + 5, fontMin),
        t3: (titleConfigs.t3?.size3 && titleConfigs.t3.size3 > 0) ? titleConfigs.t3.size3 : computeFontSize(titleTexts.t3, fontBase + 4, fontMin),
        t4: (titleConfigs.t4?.size4 && titleConfigs.t4.size4 > 0) ? titleConfigs.t4.size4 : computeFontSize(titleTexts.t4, fontBase + 3, fontMin),
        t5: (titleConfigs.t5?.size5 && titleConfigs.t5.size5 > 0) ? titleConfigs.t5.size5 : computeFontSize(titleTexts.t5, fontBase + 2, fontMin),
        t6: (titleConfigs.t6?.size6 && titleConfigs.t6.size6 > 0) ? titleConfigs.t6.size6 : computeFontSize(titleTexts.t6, fontBase + 2, fontMin),
        t7: (titleConfigs.t7?.size7 && titleConfigs.t7.size7 > 0) ? titleConfigs.t7.size7 : computeFontSize(titleTexts.t7, fontBase + 1, fontMin),
        cost: fontBase + 5,
      };

      if (printDims.orientation === "double") {
        return `
            <div class="sticker sticker-double" data-barcode="${barcodeValue}">
              <div class="col-left" style="padding: ${printDims.leftMarginTop}mm ${printDims.leftMarginRight}mm ${printDims.leftMarginBottom}mm ${printDims.leftMarginLeft}mm;">
                ${titleTexts.t1 ? `<div style="font-size:${sizes.t1}px; font-weight: bold; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${titleTexts.t1}</div>` : ""}
                ${showBillCostCode ? `<div style="font-size: ${sizes.cost}px; font-weight: bold;">${priceInfo.coded}</div>` : ""}
                ${titleTexts.t6 ? `<div style="font-size:${sizes.t6}px; font-weight: bold; text-transform: uppercase;">${titleTexts.t6}</div>` : ""}
                ${titleTexts.t7 ? `<div style="font-size:${sizes.t7}px; font-weight: bold; text-transform: uppercase;">${titleTexts.t7}</div>` : ""}
                ${titleTexts.t5 ? `<div style="font-size:${sizes.t5}px; font-weight: bold; color: #000000;">${titleTexts.t5}</div>` : ""}
                ${titleTexts.t2 ? `<div style="font-size:${sizes.t2}px; font-weight: 600; text-transform: uppercase;">${titleTexts.t2}</div>` : ""}
                ${titleTexts.t3 ? `<div style="font-size:${sizes.t3}px; font-weight: 600; text-transform: uppercase;">${titleTexts.t3}</div>` : ""}
                ${titleTexts.t4 ? `<div style="font-size:${sizes.t4}px; font-weight: 500; text-transform: uppercase;">${titleTexts.t4}</div>` : ""}
              </div>
              <div class="col-right" style="padding: ${printDims.rightMarginTop}mm ${printDims.rightMarginRight}mm ${printDims.rightMarginBottom}mm ${printDims.rightMarginLeft}mm;">
                <svg id="barcode-${index}"></svg>
                <div class="barcode-number">${barcodeValue}</div>
              </div>
            </div>
          `;
      }

      return `
          <div class="sticker" data-barcode="${barcodeValue}">
            ${titleTexts.t1 ? `<div style="width: 100%; text-align: left; font-size: ${sizes.t1}px; font-weight: bold; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${titleTexts.t1}</div>` : ""}
            ${(titleTexts.t2 || titleTexts.t3 || titleTexts.t4) ? `
              <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 1mm; overflow: hidden;">
                ${titleTexts.t2 ? `<div style="flex: 1; font-size: ${sizes.t2}px; font-weight: bold; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${titleTexts.t2}</div>` : ""}
                ${(titleTexts.t3 || titleTexts.t4) ? `<div style="font-size: ${titleTexts.t3 ? sizes.t3 : sizes.t4}px; font-weight: bold; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: right;">${titleTexts.t3 || titleTexts.t4}</div>` : ""}
              </div>
            ` : ""}
            <div style="display: flex; flex-direction: column; align-items: center; width: 100%;">
              <svg id="barcode-${index}"></svg>
              <div class="barcode-number">${barcodeValue}</div>
              <div class="price-row" style="display: flex; align-items: center; justify-content: space-between; width: 100%; flex-wrap: nowrap !important; overflow: hidden; min-width: 0; line-height: 1;">
                <div style="font-size: ${sizes.cost}px; font-weight: bold; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1 1 0%;">${showBillCostCode ? priceInfo.coded : ""}</div>
                ${titleTexts.t6 ? `<div style="font-size: ${sizes.t6}px; font-weight: bold; text-align: center; flex: 1 1 0%; text-transform: uppercase; overflow: hidden; text-overflow: ellipsis;">${titleTexts.t6}</div>` : ""}
                ${titleTexts.t7 ? `<div style="font-size: ${sizes.t7}px; font-weight: bold; text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1 1 0%;">${titleTexts.t7}</div>` : ""}
              </div>
            </div>
            ${titleTexts.t5 ? `<div style="width: 100%; text-align: center; font-size: ${sizes.t5}px; font-weight: bold;">${titleTexts.t5}</div>` : ""}
          </div>
        `;
    };

    // Generate rows
    const rowsHTML = rows.map((row, ri) => `
      <div class="sticker-row">
        ${row.map((s, si) => generateStickerHTML(s, ri * perRow + si)).join("")}
        ${row.length < perRow ? Array(perRow - row.length).fill('<div class="empty-sticker"></div>').join("") : ""}
      </div>
    `).join("");

    // Write the content
    iframeDoc.open();
    iframeDoc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Print Barcodes</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&display=swap" rel="stylesheet">
        <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
        <style>
          @page {
            size: ${pgW}mm auto;
            margin: 0;
          }
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'DM Sans', Arial, sans-serif;
            background: white;
            padding: 0;
            width: ${pgW}mm;
          }
          .sticker-row {
            display: flex;
            justify-content: flex-start;
            width: 100%;
            padding-left: ${mLeft}mm;
            padding-right: ${mRight}mm;
            gap: ${hGapMm}mm;
            margin-bottom: ${vGapMm}mm;
            page-break-inside: avoid;
          }
          .sticker, .empty-sticker {
            width: ${labelW}mm;
            min-height: ${labelH}mm;
            padding: ${printDims.marginTop}mm ${printDims.marginRight}mm ${printDims.marginBottom}mm ${printDims.marginLeft}mm;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 1mm;
            background: white;
            overflow: hidden;
            flex-shrink: 0;
          }
          .sticker-double {
            flex-direction: row !important;
            padding: ${printDims.marginTop}mm ${printDims.marginRight}mm ${printDims.marginBottom}mm ${printDims.marginLeft}mm !important;
          }
          .col-left {
            flex: 1;
            min-width: 0;
            display: flex;
            flex-direction: column;
            justify-content: center;
            border-right: 0.1mm dashed #94A3B8;
            overflow: hidden;
          }
          .col-right {
            flex: 1;
            min-width: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            overflow: hidden;
          }
          .row-title1 {
            width: 100%;
            display: block;
          }
          .row {
            width: 100%;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .title1 {
            font-size: ${fontBase}px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.03em;
            text-align: left;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            width: 100%;
          }
          .title2 {
            font-size: ${fontBase}px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            text-align: left;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            width: 100%;
          }
          .barcode-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            width: 100%;
            gap: 0;
          }
          .barcode-container svg, .col-right svg {
            max-width: 100%;
            height: auto;
          }
          .barcode-number {
            font-size: 7px;
            font-weight: bold;
            letter-spacing: 0.05em;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 100%;
          }
          .price-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            width: 100%;
            flex-wrap: nowrap !important;
            overflow: hidden;
            min-width: 0;
            line-height: 1;
          }
          .price-coded {
            font-size: 10px;
            font-weight: bold;
            text-align: left;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            min-width: 0;
          }
          .price {
            font-size: 12px;
            font-weight: bold;
            text-align: right;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            min-width: 0;
            padding-left: 1mm;
          }
        </style>
      </head>
      <body>
        ${rowsHTML}
        <script>
          document.querySelectorAll('.sticker').forEach(function(sticker, index) {
            var barcodeValue = sticker.getAttribute('data-barcode');
            var svg = document.getElementById('barcode-' + index);
            if (svg && barcodeValue && barcodeValue !== 'Manual Entry') {
              try {
                // Dynamic barcode height based on sticker height (1mm ≈ 3.78px at 96dpi)
                var availableHeightPx = (${printDims.labelHeight} - ${printDims.marginTop} - ${printDims.marginBottom}) * 3.78;
                var barcodeHeight = Math.max(15, Math.min(50, Math.floor(availableHeightPx * 0.45)));

                // PASS 1: Generate at width=1 to measure native pixel width
                JsBarcode(svg, barcodeValue, {
                  format: "CODE128",
                  width: 1,
                  height: barcodeHeight,
                  displayValue: false,
                  margin: 0,
                  marginTop: 0,
                  marginBottom: 0,
                  marginLeft: 10,
                  marginRight: 10
                });

                // PASS 2: Auto-fit — measure container, recalculate if barcode overflows
                var nativeWidth = parseFloat(svg.getAttribute('width'));
                var container = svg.parentElement;
                var containerWidth = container ? container.offsetWidth : 0;

                if (nativeWidth > 0 && containerWidth > 0 && nativeWidth > containerWidth) {
                  var optimalWidth = Math.max(0.3, containerWidth / nativeWidth);
                  JsBarcode(svg, barcodeValue, {
                    format: "CODE128",
                    width: optimalWidth,
                    height: barcodeHeight,
                    displayValue: false,
                    margin: 0,
                    marginTop: 0,
                    marginBottom: 0,
                    marginLeft: 10,
                    marginRight: 10
                  });
                }
              } catch(e) { console.error(e); }
            }
          });
          setTimeout(function() {
            window.print();
            window.onafterprint = function() {
              window.parent.document.body.removeChild(window.frameElement);
            };
          }, 300);
        </script>
      </body>
      </html>
    `);
    iframeDoc.close();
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

  // Compute preview layout dimensions
  const previewGapMm = printDims.horizontalGap || Math.max(0, (printDims.pageWidth - printDims.labelWidth * perRow) / (perRow + 1));
  const previewVGapMm = printDims.verticalGap || 0;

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
          <div
            ref={printRef}
            className="print-preview"
            style={{
              width: `${printDims.pageWidth}mm`,
              display: "flex",
              flexDirection: "column",
              gap: `${previewVGapMm}mm`,
              backgroundColor: "transparent",
              padding: "0",
              margin: "0 auto",
              boxSizing: "border-box",
            }}
          >
            {rows.map((row, rowIndex) => (
              <div
                key={rowIndex}
                className="sticker-row"
                style={{
                  display: "flex",
                  justifyContent: "flex-start",
                  gap: `${previewGapMm}mm`,
                  width: `100%`,
                  paddingLeft: `${previewGapMm}mm`,
                  paddingRight: `${previewGapMm}mm`,
                  boxSizing: "border-box",
                }}
              >
                {row.map((sticker, stickerIndex) => (
                  <BarcodeSticker
                    key={`${rowIndex}-${stickerIndex}`}
                    item={sticker.item}
                    barcodeValue={sticker.barcodeValue}
                    barcodeSettings={barcodeSettings}
                    printDims={printDims}
                    storeName={store?.storeName}
                  />
                ))}
                {/* Fill empty slots */}
                {row.length < perRow && Array(perRow - row.length).fill(null).map((_, i) => (
                  <div key={`empty-${i}`} style={{ width: `${printDims.labelWidth}mm` }} />
                ))}
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="mt-6 pt-4 border-t border-[#94A3B8]/60">
            <p className="text-sm text-[#64748B]" style={{ fontFamily: "DM Sans" }}>
              Total items: {validItems.length} | Total barcodes: {barcodeStickers.length}
              {" · "}{printDims.labelWidth}×{printDims.labelHeight} mm · {perRow} per row · {printDims.pageWidth} mm page
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
