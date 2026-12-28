"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

interface BarcodePreviewProps {
  barcodeValue: string;
  showTitle1?: boolean;
  showTitle21?: boolean;
  showTitle22?: boolean;
  showTitle23?: boolean;
  showTitle31?: boolean;
  showTitle32?: boolean;
  showTitle33?: boolean;
  showBillCostCode?: boolean;
  title1Input?: string;
  title21Column?: string;
  title22Column?: string;
  title23Column?: string;
  title31Column?: string;
  title32Column?: string;
  title33Column?: string;
  marginTop?: number;
  marginBottom?: number;
  marginLeft?: number;
  marginRight?: number;
  orientation?: 'single' | 'double';
  leftMarginTop?: number;
  leftMarginBottom?: number;
  leftMarginLeft?: number;
  leftMarginRight?: number;
  rightMarginTop?: number;
  rightMarginBottom?: number;
  rightMarginLeft?: number;
  rightMarginRight?: number;
  fontSizeBase?: number;
  fontSizeMin?: number;
  billCodeProperties?: Record<string, string>;
  horizontalGap?: number;
  applicableTo?: string;
  size1?: number;
  size2?: number;
  size3?: number;
  size4?: number;
  size5?: number;
  size6?: number;
  size7?: number;
  labelWidth?: number;
  labelHeight?: number;
}

export default function BarcodePreview({
  barcodeValue,
  showTitle1 = false,
  showTitle21 = false,
  showTitle22 = false,
  showTitle23 = false,
  showTitle31 = false,
  showTitle32 = false,
  showTitle33 = false,
  showBillCostCode = false,
  title1Input = "",
  title21Column = "",
  title22Column = "",
  title23Column = "",
  title31Column = "",
  title32Column = "",
  title33Column = "",
  marginTop = 0,
  marginBottom = 0,
  marginLeft = 0,
  marginRight = 0,
  orientation = "single",
  leftMarginTop = 0,
  leftMarginBottom = 0,
  leftMarginLeft = 0,
  leftMarginRight = 0,
  rightMarginTop = 0,
  rightMarginBottom = 0,
  rightMarginLeft = 0,
  rightMarginRight = 0,
  fontSizeBase = 9,
  fontSizeMin = 7,
  billCodeProperties = { "1": "A" },
  horizontalGap = 0,
  size1 = 0,
  size2 = 0,
  size3 = 0,
  size4 = 0,
  size5 = 0,
  size6 = 0,
  size7 = 0,
  labelWidth = 38,
  labelHeight = 20,
}: BarcodePreviewProps) {
  const barcodeRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (barcodeRef.current && barcodeValue && barcodeValue !== "Manual Entry") {
      try {
        // Clear previous barcode
        barcodeRef.current.innerHTML = "";

        // Dynamic barcode height based on sticker height (1mm ≈ 3.78px at 96dpi)
        // Reserve space for text/titles, scale barcode height proportionally
        const availableHeightPx = (labelHeight - marginTop - marginBottom) * 3.78;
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
        });

        // PASS 2: Auto-fit — measure container, recalculate width if barcode overflows
        const svgEl = barcodeRef.current;
        const nativeWidth = parseFloat(svgEl.getAttribute("width") || "0");
        const containerWidth = svgEl.parentElement?.clientWidth || 0;

        if (nativeWidth > 0 && containerWidth > 0 && nativeWidth > containerWidth) {
          // Calculate optimal width so the barcode fits natively without CSS scaling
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
          });
        }
      } catch {
        // Silently handle barcode generation errors
      }
    }
  }, [
    barcodeValue, orientation, labelWidth, labelHeight,
    marginTop, marginBottom, marginLeft, marginRight,
    leftMarginTop, leftMarginBottom, leftMarginLeft, leftMarginRight,
    rightMarginTop, rightMarginBottom, rightMarginLeft, rightMarginRight,
    horizontalGap, fontSizeBase, fontSizeMin,
    size1, size2, size3, size4, size5, size6, size7,
    showTitle1, showTitle21, showTitle22, showTitle23,
    showTitle31, showTitle32, showTitle33, showBillCostCode,
  ]);

  // Use input field values — show placeholder when toggle is on but no value set
  const title1Text = title1Input || "";
  const title21Text = title21Column || (showTitle21 ? "Title 2" : "");
  const title22Text = title22Column || (showTitle22 ? "Title 3" : "");
  const title23Text = title23Column || (showTitle23 ? "Title 4" : "");
  const title31Text = title31Column || (showTitle31 ? "Title 5" : "");
  const title32Text = title32Column || (showTitle32 ? "Title 6" : "");
  const title33Text = title33Column || (showTitle33 ? "Title 7" : "");

  // If cost code toggle is ON, show a letter placeholder based on mappings
  const billCostCodeText = (() => {
    if (!showBillCostCode) return "₹123.45";
    // Example: convert 123.45 to coded string
    const sample = "123";
    let encoded = "";
    for (const char of sample) {
      encoded += billCodeProperties[char] || char;
    }
    return encoded || "A";
  })();

  const computeFontSize = (text: string, base: number, min: number): number => {
    const len = (text || "").trim().length;
    if (len <= 14) return base;
    if (len >= 30) return min;
    const scaled = base - ((base - min) * (len - 14)) / (30 - 14);
    return Math.max(min, Math.min(base, parseFloat(scaled.toFixed(2))));
  };

  const companyFontSize = computeFontSize(title1Text || " ", fontSizeBase, fontSizeMin);

  if (orientation === "double") {
    return (
      <div
        className="w-full bg-[#FAFAFA] border border-[#000000]/20 rounded-lg flex items-stretch relative"
        style={{
          width: `${labelWidth}mm`,
          height: `${labelHeight}mm`,
          paddingTop: `${marginTop}mm`,
          paddingBottom: `${marginBottom}mm`,
          paddingLeft: `${marginLeft}mm`,
          paddingRight: `${marginRight}mm`,
          gap: `${horizontalGap}mm`,
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        <div className="absolute inset-0 border border-dashed border-[#4F46E5]/10 rounded-lg pointer-events-none" />

        {/* Left Column: Company, Cost Code, Price (title32/33) */}
        <div
          className="flex-1 min-w-0 flex flex-col justify-center gap-0.5 border-r border-dashed border-[#94A3B8]/40 bg-white"
          style={{
            padding: `${leftMarginTop}mm ${leftMarginRight}mm ${leftMarginBottom}mm ${leftMarginLeft}mm`,
            overflow: "hidden"
          }}
        >
          {showTitle1 && (
            <div
              className="font-bold text-[#000000] uppercase truncate"
              style={{ fontFamily: "DM Sans", fontSize: size1 > 0 ? `${size1}px` : `${companyFontSize + 6}px` }}
            >
              {title1Text}
            </div>
          )}
          {showBillCostCode && (
            <div className="font-bold text-[#000000]" style={{ fontFamily: "DM Sans", fontSize: `${fontSizeBase + 6}px` }}>
              {billCostCodeText}
            </div>
          )}
          {/* Price / Title 6 & 7 / Title 5 / Title 2-4 cascading below */}
          {showTitle32 && title32Text && (
            <div
              className="text-[#000000] truncate"
              style={{ fontFamily: "DM Sans", fontSize: size6 > 0 ? `${size6}px` : `${fontSizeBase + 4}px` }}
            >
              {title32Text}
            </div>
          )}
          {showTitle33 && title33Text && (
            <div
              className="text-[#000000] truncate"
              style={{ fontFamily: "DM Sans", fontSize: size7 > 0 ? `${size7}px` : `${fontSizeBase + 3}px` }}
            >
              {title33Text}
            </div>
          )}
          {showTitle31 && title31Text && (
            <div
              className="text-[#000000] truncate"
              style={{ fontFamily: "DM Sans", fontSize: size5 > 0 ? `${size5}px` : `${fontSizeBase + 2}px` }}
            >
              {title31Text}
            </div>
          )}
          {showTitle21 && title21Text && (
            <div
              className="font-medium text-[#000000] uppercase truncate"
              style={{ fontFamily: "DM Sans", fontSize: size2 > 0 ? `${size2}px` : `${fontSizeBase + 5}px` }}
            >
              {title21Text}
            </div>
          )}
          {showTitle22 && title22Text && (
            <div
              className="font-medium text-[#000000] uppercase truncate"
              style={{ fontFamily: "DM Sans", fontSize: size3 > 0 ? `${size3}px` : `${fontSizeBase + 4}px` }}
            >
              {title22Text}
            </div>
          )}
          {showTitle23 && title23Text && (
            <div
              className="font-medium text-[#000000] uppercase truncate"
              style={{ fontFamily: "DM Sans", fontSize: size4 > 0 ? `${size4}px` : `${fontSizeBase + 3}px` }}
            >
              {title23Text}
            </div>
          )}
        </div>

        {/* Right Column: Barcode */}
        <div
          className="flex-1 min-w-0 flex flex-col items-center justify-center gap-1 bg-white"
          style={{
            padding: `${rightMarginTop}mm ${rightMarginRight}mm ${rightMarginBottom}mm ${rightMarginLeft}mm`,
            overflow: "hidden"
          }}
        >
          <svg ref={barcodeRef} className="max-w-full h-auto" />
          <div
            className="text-[10px] font-medium text-[#000000] tracking-wider truncate w-full text-center"
            style={{ fontFamily: "DM Sans", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}
          >
            {barcodeValue}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="bg-[#FAFAFA] border border-[#000000]/20 rounded-lg flex flex-col items-center relative"
      style={{
        width: `${labelWidth}mm`,
        minHeight: `${labelHeight}mm`,
        paddingTop: `${marginTop}mm`,
        paddingBottom: `${marginBottom}mm`,
        paddingLeft: `${marginLeft}mm`,
        paddingRight: `${marginRight}mm`,
        gap: `${horizontalGap}mm`,
        boxSizing: "border-box",
      }}
    >
      <div className="absolute inset-0 border border-dashed border-[#4F46E5]/10 rounded-lg pointer-events-none" />

      <div className="w-full h-full bg-white flex flex-col items-center gap-1.5 p-2 shadow-sm rounded-lg overflow-hidden">
        {/* Row 1: Title 1 (full width, single line) */}
        {showTitle1 && (
          <div className="w-full">
            <div
              className="font-bold text-[#000000] uppercase truncate text-left w-full"
              style={{ fontFamily: "DM Sans", fontSize: size1 > 0 ? `${size1}px` : `${companyFontSize + 6}px` }}
            >
              {title1Text}
            </div>
          </div>
        )}

        {/* Row 2: Title 2.1 (left) and Title 2.2 or Title 2.3 (right) */}
        {(showTitle21 || showTitle22 || showTitle23) && (
          <div className="w-full flex items-center justify-between gap-2 overflow-hidden">
            {/* Title 2.1 - Left aligned (Title 2) */}
            {showTitle21 && (
              <div
                className="font-semibold text-[#000000] uppercase leading-tight flex-1 text-left truncate"
                style={{ fontFamily: "DM Sans", fontSize: size2 > 0 ? `${size2}px` : `${fontSizeBase + 2}px` }}
              >
                {title21Text}
              </div>
            )}
            {/* Title 2.2 or Title 2.3 - Right aligned (Title 3 / Title 4) */}
            {showTitle22 && title22Text && (
              <div
                className="font-medium text-[#000000] uppercase leading-tight text-right truncate"
                style={{ fontFamily: "DM Sans", fontSize: size3 > 0 ? `${size3}px` : `${fontSizeBase + 1}px` }}
              >
                {title22Text}
              </div>
            )}
            {!showTitle22 && showTitle23 && title23Text && (
              <div
                className="font-medium text-[#000000] uppercase leading-tight text-right truncate"
                style={{ fontFamily: "DM Sans", fontSize: size4 > 0 ? `${size4}px` : `${fontSizeBase}px` }}
              >
                {title23Text}
              </div>
            )}
          </div>
        )}

        {/* Barcode */}
        <div className="flex flex-col items-center gap-1 w-full">
          <svg ref={barcodeRef} className="max-w-full h-auto" />
          {/* Barcode Number */}
          <div
            className="font-medium text-[#000000] tracking-wider truncate"
            style={{ fontFamily: "DM Sans", fontSize: `${fontSizeMin + 1}px`, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}
          >
            {barcodeValue}
          </div>
          {/* Bill Cost Code - Price row */}
          <div className="w-full">
            <div
              className="flex items-center gap-2 w-full"
              style={{ flexWrap: "nowrap", overflow: "hidden" }}
            >
              {/* Cost Code - Left aligned */}
              {showBillCostCode && (
                <div
                  className="font-bold text-[#000000] flex-1 text-left truncate"
                  style={{ fontFamily: "DM Sans", fontSize: `${fontSizeBase + 6}px` }}
                >
                  {billCostCodeText}
                </div>
              )}
              {/* Title 6 - Center aligned */}
              {showTitle32 && title32Text && (
                <div
                  className="font-bold text-[#000000] flex-1 text-center uppercase truncate"
                  style={{ fontFamily: "DM Sans", fontSize: size6 > 0 ? `${size6}px` : `${fontSizeBase + 2}px` }}
                >
                  {title32Text}
                </div>
              )}
              {/* Title 7 - Right aligned */}
              {showTitle33 && title33Text && (
                <div
                  className="font-bold text-[#000000] flex-1 text-right uppercase truncate"
                  style={{ fontFamily: "DM Sans", fontSize: size7 > 0 ? `${size7}px` : `${fontSizeBase + 2}px` }}
                >
                  {title33Text}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Section - Additional Info */}
        <div className="flex flex-col items-center gap-1 w-full">
          {showTitle31 && (
            <div
              className="font-medium text-[#000000] uppercase text-center truncate w-full"
              style={{ fontFamily: "DM Sans", fontSize: size5 > 0 ? `${size5}px` : `${fontSizeMin}px` }}
            >
              {title31Text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

