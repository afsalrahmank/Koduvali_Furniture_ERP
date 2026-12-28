"use client";

import React from "react";
import { InvoiceTemplateProps } from "./types";
import { numberToWords } from "./utils/numberToWords";

export const ThermalTemplate1: React.FC<InvoiceTemplateProps> = ({
  companyName = "",
  companyAddress = "",
  companyPhone = "",
  companyGstin = "",
  companyLogo,
  invoiceNumber = "",
  invoiceDate,
  customerName = "",
  customerAddress = "",
  customerPhone = "",
  salesmanName = "",
  items = [],
  subTotal = 0,
  // `total` = bill total BEFORE return deduction. Grand Total = total - returnAmountApplied.
  total = 0,
  cgstAmount = 0,
  sgstAmount = 0,
  igstAmount = 0,
  gstType = "inState",
  totalInWords,
  bankDetails,
  documentTitle = "INVOICE",
  thermalPaperSize = "80mm",
  endingNote,
  // Typography settings (from invoice settings UI)
  invoiceTextSize = "medium",       // small | medium | large  → scales all body text
  companyNameTextSize = "medium",   // small | medium | large  → scales company name
  companyNamePosition = "center",   // left | center | right
  beforeTaxDiscount1 = 0,
  beforeTaxDiscount2 = 0,
  beforeTaxAdjustment = 0,
  beforeTaxAddition = 0,
  afterTaxDiscount1 = 0,
  afterTaxDiscount2 = 0,
  afterTaxAdjustment = 0,
  afterTaxAddition = 0,
  freightAmount = 0,
  returnAmountApplied = 0,
  returnPaidAmount = 0,
  returnPaymentMode = "",
  returnTransactionId = "",
  paymentMade = 0,
}) => {
  // ─── Paper width → base font sizes via interpolation ───────────
  const parseWidthMm = (size: string): number => {
    if (size === "58mm") return 58;
    if (size === "80mm") return 80;
    if (size === "100mm") return 100;
    const n = parseFloat(size);
    return isNaN(n) ? 80 : n;
  };
  const widthMm = parseWidthMm(thermalPaperSize);
  const containerWidth = `${widthMm}mm`;

  // t: 0 at 58mm, 1 at 100mm
  const t = Math.max(0, Math.min(1, (widthMm - 58) / (100 - 58)));
  const lerp = (a: number, b: number) => Math.round(a + (b - a) * t);

  // Base font scale from width (before user text-size adjustment)
  const baseSz = {
    xs:   lerp(7,  11),
    sm:   lerp(8,  13),
    base: lerp(9,  14),
    xl:   lerp(12, 18),
  };

  // invoiceTextSize multiplier: small=0.85, medium=1, large=1.15
  const textSizeMultiplier = (sz: string | undefined): number => {
    switch ((sz || "medium").toLowerCase()) {
      case "small":  return 0.85;
      case "large":  return 1.15;
      default:       return 1.0;
    }
  };
  const bodyMult = textSizeMultiplier(invoiceTextSize);

  // Final body sizes (invoiceTextSize applied)
  const fz = {
    xs:   Math.round(baseSz.xs   * bodyMult),
    sm:   Math.round(baseSz.sm   * bodyMult),
    base: Math.round(baseSz.base * bodyMult),
  };

  // Company name size: the lerp xl base × companyNameTextSize multiplier
  const companyNameMult = textSizeMultiplier(companyNameTextSize);
  const companyNameFontSize = Math.round(baseSz.xl * companyNameMult);

  const s = (n: number): React.CSSProperties => ({ fontSize: `${n}px` });

  // ─── Company name alignment ─────────────────────────────────────
  const headerAlign = (companyNamePosition || "center") as React.CSSProperties["textAlign"];

  // ─── Date / time ───────────────────────────────────────────────
  const formatDate = (date: string | Date | undefined): string => {
    if (!date) return "";
    try {
      const d = typeof date === "string" ? new Date(date) : date;
      if (isNaN(d.getTime())) return "";
      return d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
    } catch { return ""; }
  };
  const formattedDate = formatDate(invoiceDate);
  const currentTime = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });

  // ─── Grand Total ───────────────────────────────────────────────
  // In ALL print paths `total` = bill total BEFORE return deduction.
  // Grand Total = total - returnAmountApplied  (same as Template4 line 649).
  const preReturnTotal = Number(total) || 0;
  const netTotal = preReturnTotal - Number(returnAmountApplied || 0);
  const displayTotalInWords = totalInWords || numberToWords(netTotal);

  // ─── Tax breakdown ─────────────────────────────────────────────
  const isOutState = gstType === "outState";

  // ─── Discount lines (informational) ───────────────────────────
  const totalAfterTaxDiscount  = Number(afterTaxDiscount1)  + Number(afterTaxDiscount2);
  const totalBeforeTaxDiscount = Number(beforeTaxDiscount1) + Number(beforeTaxDiscount2);

  // ─── Balance: only show genuine unpaid amount ──────────────────
  const realBalance = netTotal - Number(paymentMade || 0);
  const showBalance = realBalance > 0.009;

  // Helper row
  const Row = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: "4px", fontWeight: bold ? "bold" : undefined }}>
      <span style={{ whiteSpace: "nowrap" }}>{label}</span>
      <span style={{ whiteSpace: "nowrap" }}>{value}</span>
    </div>
  );

  return (
    <div
      style={{
        width: containerWidth, maxWidth: "100%", padding: "6px",
        backgroundColor: "white", color: "black", fontFamily: "monospace",
        border: "1px solid #e5e7eb", boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
        boxSizing: "border-box", overflowX: "hidden",
      }}
    >
      {/* ── Company Header ─────────────────────────────────────────── */}
      {(companyName || companyLogo) && (
        <div style={{ textAlign: headerAlign, marginBottom: "6px" }}>
          {companyLogo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={companyLogo}
              alt="Logo"
              style={{
                maxHeight: `${lerp(32, 56)}px`,
                maxWidth: "80%",
                objectFit: "contain",
                display: "block",
                margin: headerAlign === "center" ? "0 auto 4px" : headerAlign === "right" ? "0 0 4px auto" : "0 auto 4px 0",
              }}
            />
          )}
          {companyName && (
            <div style={{ fontSize: `${companyNameFontSize}px`, fontWeight: "bold" }}>
              {companyName}
            </div>
          )}
          {companyAddress && <div style={s(fz.sm)}>{companyAddress}</div>}
          {companyPhone  && <div style={s(fz.sm)}>Ph: {companyPhone}</div>}
          {companyGstin  && <div style={s(fz.sm)}>GSTIN: {companyGstin}</div>}
        </div>
      )}

      {/* ── Document title bar ────────────────────────────────────── */}
      <div style={{ ...s(fz.base), textAlign: "center", borderTop: "1px dashed black", borderBottom: "1px dashed black", padding: "2px 0", marginBottom: "6px", fontWeight: "bold" }}>
        {documentTitle}
      </div>

      {/* ── Bill info ─────────────────────────────────────────────── */}
      <div style={{ ...s(fz.sm), display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
        <div>
          <div>Bill No: <span style={{ fontWeight: 600 }}>{invoiceNumber}</span></div>
          <div>Date: {formattedDate}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div>Time: {currentTime}</div>
          {salesmanName && <div>S.M: {salesmanName}</div>}
        </div>
      </div>

      {/* ── Items table ───────────────────────────────────────────── */}
      <div style={{ borderBottom: "1px dashed black", paddingBottom: "4px", marginBottom: "4px" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", ...s(fz.sm) }}>
          <thead>
            <tr style={{ borderBottom: "1px dashed black" }}>
              <th style={{ textAlign: "left",  padding: "2px 0" }}>Item</th>
              <th style={{ textAlign: "right", padding: "2px 0" }}>Qty</th>
              <th style={{ textAlign: "right", padding: "2px 0" }}>Rate</th>
              <th style={{ textAlign: "right", padding: "2px 0" }}>Amt</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={i}>
                <td style={{ padding: "1px 0", wordBreak: "break-word", maxWidth: "40%" }}>{item.itemName || "Item"}</td>
                <td style={{ textAlign: "right", padding: "1px 0" }}>{Number(item.quantity) || 0}</td>
                <td style={{ textAlign: "right", padding: "1px 0" }}>{(Number(item.rate) || 0).toFixed(2)}</td>
                <td style={{ textAlign: "right", padding: "1px 0" }}>{(Number(item.amount) || 0).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Counts + Financial summary ────────────────────────────── */}
      <div style={{ ...s(fz.sm), display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
        {/* Left: item & qty counts */}
        <div>
          <div>Items: {items.length}</div>
          <div>Qty: {items.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0)}</div>
        </div>

        {/* Right: financial breakdown */}
        <div style={{ textAlign: "right", minWidth: "55%" }}>
          {/* Sub total */}
          <Row
            label="Sub Total:"
            value={(Number(subTotal) || items.reduce((acc, i) => acc + (Number(i.amount) || 0), 0)).toFixed(2)}
          />

          {/* Before-tax discounts (informational) */}
          {totalBeforeTaxDiscount > 0 && <Row label="B.Tax Disc:" value={`-${totalBeforeTaxDiscount.toFixed(2)}`} />}
          {Number(beforeTaxAdjustment) > 0 && <Row label="B.Tax Adj(-):" value={Number(beforeTaxAdjustment).toFixed(2)} />}
          {Number(beforeTaxAddition)   > 0 && <Row label="B.Tax Add(+):" value={Number(beforeTaxAddition).toFixed(2)} />}

          {/* Tax */}
          {isOutState
            ? Number(igstAmount) > 0 && <Row label="IGST:" value={Number(igstAmount).toFixed(2)} />
            : <>
                {Number(cgstAmount) > 0 && <Row label="CGST:" value={Number(cgstAmount).toFixed(2)} />}
                {Number(sgstAmount) > 0 && <Row label="SGST:" value={Number(sgstAmount).toFixed(2)} />}
              </>
          }

          {/* After-tax adjustments */}
          {totalAfterTaxDiscount > 0 && <Row label="Discount:" value={`-${totalAfterTaxDiscount.toFixed(2)}`} />}
          {Number(afterTaxAdjustment) > 0 && <Row label="Adjustment:" value={`-${Number(afterTaxAdjustment).toFixed(2)}`} />}
          {Number(afterTaxAddition)   > 0 && <Row label="Addition:" value={Number(afterTaxAddition).toFixed(2)} />}
          {Number(freightAmount)      > 0 && <Row label="Freight:" value={Number(freightAmount).toFixed(2)} />}

          {/* Return (informational) */}
          {Number(returnAmountApplied) > 0 && (
            <>
              <Row label="Return(-):" value={Number(returnAmountApplied).toFixed(2)} />
              {Number(returnPaidAmount) > 0 && (
                <Row
                  label={`Refunded${returnPaymentMode ? ` (${returnPaymentMode.toUpperCase()}${returnTransactionId ? `-${returnTransactionId}` : ""})` : ""}:`}
                  value={Number(returnPaidAmount).toFixed(2)}
                />
              )}
            </>
          )}

          {/* Grand Total */}
          <div style={{ display: "flex", justifyContent: "space-between", gap: "4px", fontWeight: "bold", marginTop: "2px", borderTop: "1px dashed black", paddingTop: "2px", ...s(fz.base) }}>
            <span style={{ whiteSpace: "nowrap" }}>Grand Total:</span>
            <span style={{ whiteSpace: "nowrap" }}>₹{netTotal.toFixed(2)}</span>
          </div>

          {/* Paid */}
          {Number(paymentMade) > 0 && <Row label="Paid:" value={Number(paymentMade).toFixed(2)} />}

          {/* Balance — only if customer still owes */}
          {showBalance && <Row label="Balance:" value={realBalance.toFixed(2)} bold />}
        </div>
      </div>

      {/* ── Total in words ────────────────────────────────────────── */}
      <div style={{ ...s(fz.xs), textAlign: "center", fontStyle: "italic", marginBottom: "6px", borderTop: "1px dashed black", borderBottom: "1px dashed black", padding: "3px 0" }}>
        {displayTotalInWords} Only
      </div>

      {/* ── Customer info ─────────────────────────────────────────── */}
      {(customerName || customerPhone) && (
        <div style={{ ...s(fz.xs), marginBottom: "6px", paddingBottom: "6px", borderBottom: "1px dashed black" }}>
          <div style={{ fontWeight: 600 }}>Customer:</div>
          {customerName    && <div>{customerName}</div>}
          {customerPhone   && <div>Ph: {customerPhone}</div>}
          {customerAddress && <div>{customerAddress}</div>}
        </div>
      )}

      {/* ── Bank details ─────────────────────────────────────────── */}
      {bankDetails && (bankDetails.accNo || bankDetails.ifscCode || bankDetails.name) && (
        <div style={{ ...s(fz.xs), marginBottom: "6px", paddingBottom: "6px", borderBottom: "1px dashed black" }}>
          <div style={{ fontWeight: 600, textAlign: "center", marginBottom: "2px" }}>Bank Details</div>
          {bankDetails.name          && <div>Bank: {bankDetails.name}</div>}
          {bankDetails.accHolderName && <div>Acc: {bankDetails.accHolderName}</div>}
          {bankDetails.accNo         && <div>No: {bankDetails.accNo}</div>}
          {bankDetails.ifscCode      && <div>IFSC: {bankDetails.ifscCode}</div>}
        </div>
      )}

      {/* ── Ending note ───────────────────────────────────────────── */}
      {endingNote && (
        <div style={{ ...s(fz.xs), textAlign: "center", marginBottom: "6px", fontStyle: "italic", whiteSpace: "pre-wrap" }}>
          {endingNote}
        </div>
      )}

      {/* ── Footer ────────────────────────────────────────────────── */}
      <div style={{ ...s(fz.xs), textAlign: "center", marginTop: "8px" }}>
        <div>Thank You, Visit Again!</div>
        <div style={{ marginTop: "2px" }}>Exchange within 7 days with bill.</div>
      </div>
    </div>
  );
};
