"use client";

import React from "react";
import { InvoiceTemplateProps } from "./types";
import { numberToWords } from "./utils/numberToWords";

type PrescriptionRow = {
  sph: string;
  cyl: string;
  axis: string;
  va: string;
  pdr: string;
};

type ParsedPrescription = {
  ophthalmologist: string;
  right: {
    far: PrescriptionRow;
    near: PrescriptionRow;
  };
  left: {
    far: PrescriptionRow;
    near: PrescriptionRow;
  };
};

const emptyRow = (): PrescriptionRow => ({ sph: "", cyl: "", axis: "", va: "", pdr: "" });

const emptyPrescription = (): ParsedPrescription => ({
  ophthalmologist: "",
  right: { far: emptyRow(), near: emptyRow() },
  left: { far: emptyRow(), near: emptyRow() },
});

const safeVal = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  return String(v);
};

const parsePrescription = (value: unknown): ParsedPrescription => {
  let source: unknown = value;
  if (typeof source === "string") {
    try {
      source = JSON.parse(source);
    } catch {
      return emptyPrescription();
    }
  }

  if (!source || typeof source !== "object") {
    return emptyPrescription();
  }

  const src = source as {
    ophthalmologist?: unknown;
    doctorName?: unknown;
    doctorsName?: unknown;
    doctor_name?: unknown;
    doctors_name?: unknown;
    right?: {
      far?: Record<string, unknown>;
      near?: Record<string, unknown>;
    };
    left?: {
      far?: Record<string, unknown>;
      near?: Record<string, unknown>;
    };
  };
  const doctor =
    src.ophthalmologist ||
    src.doctorName ||
    src.doctorsName ||
    src.doctor_name ||
    src.doctors_name ||
    "";

  return {
    ophthalmologist: safeVal(doctor),
    right: {
      far: {
        sph: safeVal(src.right?.far?.sph),
        cyl: safeVal(src.right?.far?.cyl),
        axis: safeVal(src.right?.far?.axis),
        va: safeVal(src.right?.far?.va),
        pdr: safeVal(src.right?.far?.pdr),
      },
      near: {
        sph: safeVal(src.right?.near?.sph),
        cyl: safeVal(src.right?.near?.cyl),
        axis: safeVal(src.right?.near?.axis),
        va: safeVal(src.right?.near?.va),
        pdr: safeVal(src.right?.near?.pdr),
      },
    },
    left: {
      far: {
        sph: safeVal(src.left?.far?.sph),
        cyl: safeVal(src.left?.far?.cyl),
        axis: safeVal(src.left?.far?.axis),
        va: safeVal(src.left?.far?.va),
        pdr: safeVal(src.left?.far?.pdr),
      },
      near: {
        sph: safeVal(src.left?.near?.sph),
        cyl: safeVal(src.left?.near?.cyl),
        axis: safeVal(src.left?.near?.axis),
        va: safeVal(src.left?.near?.va),
        pdr: safeVal(src.left?.near?.pdr),
      },
    },
  };
};

export const Template5: React.FC<InvoiceTemplateProps> = ({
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
  customerGstin = "",
  salesmanName = "",
  invoiceTextSize = "medium",
  companyNameTextSize = "medium",
  items = [],
  subTotal = 0,
  total = 0,
  paymentMade = 0,
  balanceDue = 0,
  paymentMode = "",
  remarks = "",
  opticalPrescription,
  afterTaxDiscount1 = 0,
  afterTaxDiscount2 = 0,
  afterTaxAdjustment = 0,
  totalInWords,
  documentTitle = "SALE INVOICE",
  cgstAmount = 0,
  sgstAmount = 0,
  igstAmount = 0,
  gstPercent = 0,
  gstType = "inState",
  isTaxInclusive = false,
}) => {
  const formatDate = (dateValue?: string): string => {
    if (!dateValue) return "";
    try {
      const trimmed = dateValue.trim();
      const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (match) {
        const [, y, m, d] = match;
        return `${d}/${m}/${y}`;
      }
      const parsed = new Date(dateValue);
      if (isNaN(parsed.getTime())) return dateValue;
      return parsed.toLocaleDateString("en-GB");
    } catch {
      return dateValue;
    }
  };

  const fmt = (value: string | number | undefined) => Number(value || 0).toFixed(2);

  const computedTaxInfo = React.useMemo(() => {
    // 1. If tax amounts are explicitly passed, use them
    if (cgstAmount > 0 || sgstAmount > 0 || igstAmount > 0) {
      const isOut = igstAmount > 0 || gstType === "outState";
      const totalTaxAmt = igstAmount || (cgstAmount + sgstAmount);
      const taxPct = gstPercent || (items.find((i) => i.taxPercent)?.taxPercent) || 0;
      return {
        hasTax: true,
        isOutState: isOut,
        gstPercent: taxPct,
        gstAmount: totalTaxAmt,
        cgstAmount: cgstAmount || (isOut ? 0 : totalTaxAmt / 2),
        sgstAmount: sgstAmount || (isOut ? 0 : totalTaxAmt / 2),
        igstAmount: igstAmount || (isOut ? totalTaxAmt : 0),
      };
    }

    // 2. Otherwise, calculate dynamically from items
    let totalTaxAmount = 0;
    let maxTaxPct = 0;

    items.forEach((item) => {
      const taxPct = Number(item.taxPercent !== undefined && item.taxPercent > 0 ? item.taxPercent : (gstPercent || 0));
      if (taxPct > maxTaxPct) {
        maxTaxPct = taxPct;
      }

      if (taxPct > 0) {
        const rate = Number(item.rate || 0);
        const quantity = Number(item.quantity || 0);
        const itemDiscountVal = Number(item.discountAmount !== undefined ? item.discountAmount * quantity : (item.discountPct ? (rate * quantity) * Number(item.discountPct) / 100 : 0));
        const itemAdjustmentVal = Number(item.adjustment || 0);

        let itemTax = 0;
        if (isTaxInclusive) {
          const itemAmount = Number(item.amount || 0);
          const itemNetTotal = itemAmount - itemDiscountVal + itemAdjustmentVal;
          itemTax = taxPct > 0 ? itemNetTotal - (itemNetTotal / (1 + taxPct / 100)) : 0;
        } else {
          const itemTaxable = (rate * quantity) - itemDiscountVal + itemAdjustmentVal;
          itemTax = (itemTaxable * taxPct) / 100;
        }

        totalTaxAmount += itemTax;
      }
    });

    // Fallback if no item-level tax percentage is found but a global gstPercent is present
    if (maxTaxPct === 0 && gstPercent > 0) {
      maxTaxPct = gstPercent;
      const netTotal = Number(subTotal || total || 0);
      let totalDiscounts = 0;
      let totalAdjustments = 0;
      items.forEach((item) => {
        const rate = Number(item.rate || 0);
        const quantity = Number(item.quantity || 0);
        const itemDiscountVal = Number(item.discountAmount !== undefined ? item.discountAmount * quantity : (item.discountPct ? (rate * quantity) * Number(item.discountPct) / 100 : 0));
        const itemAdjustmentVal = Number(item.adjustment || 0);
        totalDiscounts += itemDiscountVal;
        totalAdjustments += itemAdjustmentVal;
      });

      if (isTaxInclusive) {
        const taxable = netTotal / (1 + gstPercent / 100);
        totalTaxAmount = netTotal - taxable;
      } else {
        const taxable = netTotal - totalDiscounts + totalAdjustments;
        totalTaxAmount = (taxable * gstPercent) / 100;
      }
    }

    const isOut = gstType === "outState";

    if (totalTaxAmount > 0) {
      return {
        hasTax: true,
        isOutState: isOut,
        gstPercent: maxTaxPct,
        gstAmount: totalTaxAmount,
        cgstAmount: isOut ? 0 : totalTaxAmount / 2,
        sgstAmount: isOut ? 0 : totalTaxAmount / 2,
        igstAmount: isOut ? totalTaxAmount : 0,
      };
    }

    return {
      hasTax: false,
      isOutState: isOut,
      gstPercent: 0,
      gstAmount: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
    };
  }, [items, cgstAmount, sgstAmount, igstAmount, gstPercent, gstType, subTotal, total, isTaxInclusive]);

  const getTemplateScale = (size: string | undefined): number => {
    if (!size) return 1.08;
    switch (size.toLowerCase()) {
      case "small":
        return 1.02;
      case "large":
        return 1.14;
      default:
        return 1.08;
    }
  };

  const getCompanyHeaderScale = (size: string | undefined): number => {
    if (!size) return 1.22;
    switch (size.toLowerCase()) {
      case "small":
        return 1.08;
      case "large":
        return 1.42;
      default:
        return 1.22;
    }
  };

  const scale = getTemplateScale(invoiceTextSize);
  const companyHeaderScale = getCompanyHeaderScale(companyNameTextSize);
  const baseFontSize = 9.2 * scale;
  const smallFontSize = 8.4 * scale;
  const itemFontSize = 8.8 * scale;
  const companyNameFontSize = 19.5 * companyHeaderScale;
  const companyMetaFontSize = 8.2 * companyHeaderScale;
  const companyPhoneFontSize = 7.6 * companyHeaderScale;
  const logoMaxHeightMm = Math.min(30, 24 * companyHeaderScale / 1.22);

  const prescription = parsePrescription(opticalPrescription);
  const totalAmount = Number(total || 0);
  const paidAmount = Number(paymentMade || 0);
  const roundOff = Number(afterTaxAdjustment || 0);
  // Derive discount from the reliable combination of subTotal, netTotal and roundOff
  // (the backend can incorrectly compute afterTaxDiscount1/2 on taxable value instead of gross total)
  const discountAfterTax = Math.max(0, Number(subTotal || 0) - totalAmount - roundOff);
  const computedBalance = totalAmount - paidAmount;
  void balanceDue;
  void afterTaxDiscount1;
  void afterTaxDiscount2;
  void totalInWords;
  void discountAfterTax;
  void computedBalance;
  const safeItems = items;
  const itemCount = safeItems.length;
  const compactItems = itemCount >= 5;
  const denseItems = itemCount >= 8;
  const itemTableTextClass = denseItems ? "text-[7px]" : compactItems ? "text-[8px]" : "text-[9px]";
  const itemRowHeightClass = denseItems ? "h-5" : compactItems ? "h-6" : "h-7";
  const isSaleOrder = documentTitle.toUpperCase().includes("ORDER");
  const paidLabel = isSaleOrder ? "Advance" : "Paid Amount";

  const tableTotalAmount = safeItems.reduce((sum, item) => {
    const rate = Number(item.rate || 0);
    const quantity = Number(item.quantity || 0);
    return sum + (rate * quantity);
  }, 0) || subTotal;
  const tableTotalAdjustments = safeItems.reduce((sum, item) => sum + Number(item.adjustment || 0), 0);
  const tableTotalDiscounts = safeItems.reduce((sum, item) => {
    const rate = Number(item.rate || 0);
    const quantity = Number(item.quantity || 0);
    const itemDiscountVal = Number(item.discountAmount !== undefined ? item.discountAmount * quantity : (item.discountPct ? (rate * quantity) * Number(item.discountPct) / 100 : 0));
    return sum + itemDiscountVal;
  }, 0);

  // Dynamically sum column values for items table totals to remain 100% consistent with line items
  //
  // Inclusive sub-cases:
  //   A) gstPercent (bill-level) = 0 → item amounts already contain individual item taxes.
  //      Extract tax from the amount: taxableValue = amount/(1+taxPct), itemTotal = amount.
  //   B) gstPercent (bill-level) > 0 → item amounts are base prices; bill-level GST is charged on top.
  //      taxableValue = amount, itemTotal = amount + billGST.
  // Exclusive: GST is always added on top of rate*qty.

  const hasBillLevelGst = isTaxInclusive && gstPercent > 0;

  const tableTotalTaxable = (() => {
    if (!isTaxInclusive) {
      // Exclusive: taxable = rate*qty - discount + adjustment (applied pre-tax)
      return safeItems.reduce((sum, item) => {
        const rate = Number(item.rate || 0);
        const quantity = Number(item.quantity || 0);
        const itemDiscountVal = Number(item.discountAmount !== undefined ? item.discountAmount * quantity : (item.discountPct ? (rate * quantity) * Number(item.discountPct) / 100 : 0));
        const itemAdjustmentVal = Number(item.adjustment || 0);
        return sum + (rate * quantity - itemDiscountVal + itemAdjustmentVal);
      }, 0);
    }
    if (hasBillLevelGst) {
      // Inclusive + bill-level GST: taxable is the base (item amounts)
      return tableTotalAmount;
    }
    // Inclusive, no bill-level GST: extract individual taxes from item amounts after discount/adjustment
    return safeItems.reduce((sum, item) => {
      const itemAmount = Number(item.amount || 0);
      const rate = Number(item.rate || 0);
      const quantity = Number(item.quantity || 0);
      const itemDiscountVal = Number(item.discountAmount !== undefined ? item.discountAmount * quantity : (item.discountPct ? (rate * quantity) * Number(item.discountPct) / 100 : 0));
      const itemAdjustmentVal = Number(item.adjustment || 0);
      const itemNetTotal = itemAmount - itemDiscountVal + itemAdjustmentVal;
      const taxPct = Number(item.taxPercent !== undefined && item.taxPercent > 0 ? item.taxPercent : 0);
      return sum + (taxPct > 0 ? itemNetTotal / (1 + taxPct / 100) : itemNetTotal);
    }, 0);
  })();

  const tableTotalTax = (() => {
    if (!isTaxInclusive) {
      // Exclusive: tax = taxableValue * rate%
      return safeItems.reduce((sum, item) => {
        const rate = Number(item.rate || 0);
        const quantity = Number(item.quantity || 0);
        const itemDiscountVal = Number(item.discountAmount !== undefined ? item.discountAmount * quantity : (item.discountPct ? (rate * quantity) * Number(item.discountPct) / 100 : 0));
        const itemAdjustmentVal = Number(item.adjustment || 0);
        const taxPct = Number(item.taxPercent !== undefined && item.taxPercent > 0 ? item.taxPercent : (computedTaxInfo.gstPercent || gstPercent || 0));
        const taxableValue = rate * quantity - itemDiscountVal + itemAdjustmentVal;
        return sum + (taxPct > 0 ? (taxableValue * taxPct) / 100 : 0);
      }, 0);
    }
    // Inclusive: total tax = computedTaxInfo.gstAmount (correctly captures both sub-cases)
    return computedTaxInfo.gstAmount;
  })();

  // tableTotalNetTotal = taxable + tax (which already factors in discounts and adjustments)
  // or for inclusive with bill-level GST, we must add GST on top of net amount.
  const tableTotalNetTotal = (() => {
    if (!isTaxInclusive) {
      return tableTotalTaxable + tableTotalTax;
    }
    if (hasBillLevelGst) {
      return tableTotalAmount + tableTotalTax - tableTotalDiscounts + tableTotalAdjustments;
    }
    return tableTotalAmount - tableTotalDiscounts + tableTotalAdjustments;
  })();

  const computedRoundOff = Number((tableTotalNetTotal - discountAfterTax - totalAmount).toFixed(2));
  const finalNetAmount = totalAmount;
  const computedTotalInWords = numberToWords(finalNetAmount);

  const normalizedAddressParts = companyAddress
    .split(/\n|,/)
    .map((line) => line.trim())
    .filter(Boolean);

  const companyAddressLine1 = normalizedAddressParts.slice(0, Math.ceil(normalizedAddressParts.length / 2)).join(", ");
  const companyAddressLine2 = normalizedAddressParts.slice(Math.ceil(normalizedAddressParts.length / 2)).join(", ");

  return (
    <div className="bg-[#efefef] p-0" style={{ fontFamily: "Arial, sans-serif" }}>
      <div
        id="invoice"
        className="mx-auto bg-white"
        style={{ width: "210mm", maxWidth: "210mm", height: "148mm", boxSizing: "border-box", padding: "1.2mm", fontSize: `${baseFontSize}px`, lineHeight: 1.2 }}
      >
        <div className="bill-frame h-full border bg-white flex flex-col" style={{ borderColor: "#666" }}>
          <div className="border-b px-2 py-1 flex items-center justify-between min-h-[28mm]" style={{ borderColor: "#666", backgroundColor: "rgba(79, 70, 229, 0.12)" }}>
            <div className="w-[31%] flex items-center justify-center">
              {companyLogo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={companyLogo} alt="Company Logo" className="object-contain" style={{ maxHeight: `${logoMaxHeightMm}mm` }} />
              )}
            </div>
            <div className="w-[69%] text-center leading-tight text-[#1E293B]" style={{ transform: "translateX(6.8mm)" }}>
              <div className="font-bold uppercase text-[#1E293B]" style={{ fontSize: `${companyNameFontSize}px`, lineHeight: 1.08 }}>{companyName}</div>
              {companyAddressLine1 && (
                <div className="uppercase px-2 break-words text-black" style={{ fontSize: `${companyMetaFontSize}px`, lineHeight: 1.05 }}>{companyAddressLine1}</div>
              )}
              {companyAddressLine2 && (
                <div className="uppercase px-2 break-words text-black" style={{ fontSize: `${companyMetaFontSize}px`, lineHeight: 1.05 }}>{companyAddressLine2}</div>
              )}
              {companyPhone && <div className="uppercase text-[#1E293B]" style={{ fontSize: `${companyPhoneFontSize}px`, lineHeight: 1.08 }}>TEL: {companyPhone}</div>}
            </div>
          </div>

          <div className="relative border-b py-[4px] text-center font-bold uppercase" style={{ borderColor: "#666", fontSize: `${baseFontSize}px` }}>
            {documentTitle}
            <span className="absolute right-1 top-[3px] font-normal uppercase" style={{ fontSize: `${smallFontSize}px` }}>
              {companyGstin ? `GSTIN: ${companyGstin}` : ""}
            </span>
          </div>

          <div className="content-frame relative overflow-hidden border mx-[1.5mm] my-[1mm] p-[0.5mm]" style={{ borderColor: "#666" }}>
            <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.16]">
              {Array.from({ length: 11 }).map((_, rowIndex) => (
                <div
                  key={`spec-row-${rowIndex}`}
                  className="flex items-center gap-[56px] mb-[38px]"
                  style={{ transform: `translateX(${rowIndex % 2 === 0 ? -14 : 10}px)` }}
                >
                  {Array.from({ length: 22 }).map((__, colIndex) => {
                    const useFirst = (rowIndex + colIndex) % 2 === 0;
                    const src = useFirst ? "/specs1.svg" : "/specs2.svg";
                    return (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={`spec-${rowIndex}-${colIndex}`}
                        src={src}
                        alt=""
                        aria-hidden="true"
                        className="w-[82px] h-[42px] shrink-0 object-contain -rotate-45"
                      />
                    );
                  })}
                </div>
              ))}
            </div>

          <div className="relative z-10 border-b" style={{ borderColor: "#666" }}>
            <table className="w-full border-collapse" style={{ fontSize: `${smallFontSize}px` }}>
              <tbody>
                <tr>
                  <td className="w-[68%] border-r p-[3px] align-top" style={{ borderColor: "#666" }}>
                    <table className="w-full border-collapse">
                      <tbody>
                        <tr>
                          <td className="w-[48px] font-bold py-[2px] align-top">Customer</td>
                          <td className="w-[8px] py-[2px] align-top">:</td>
                          <td className="py-[2px] leading-[1.35]">{customerName || "-"}</td>
                        </tr>
                        <tr>
                          <td className="font-bold py-[2px] align-top">Address</td>
                          <td className="py-[2px] align-top">:</td>
                          <td className="whitespace-pre-wrap py-[2px] leading-[1.35]">{customerAddress || "-"}</td>
                        </tr>
                        <tr>
                          <td className="font-bold py-[2px] align-top">Mobile</td>
                          <td className="py-[2px] align-top">:</td>
                          <td className="py-[2px] leading-[1.35]">{customerPhone || "-"}</td>
                        </tr>
                        <tr>
                          <td className="font-bold py-[2px] align-top">GSTIN</td>
                          <td className="py-[2px] align-top">:</td>
                          <td className="py-[2px] leading-[1.35]">{customerGstin || "-"}</td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                  <td className="w-[32%] p-0 align-top">
                    <table className="w-full border-collapse" style={{ fontSize: `${smallFontSize}px` }}>
                      <tbody>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[3px] border-r font-bold" style={{ borderColor: "#666" }}>Order No</td>
                          <td className="p-[3px]">: {invoiceNumber || "-"}</td>
                        </tr>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[3px] border-r font-bold" style={{ borderColor: "#666" }}>Order Date</td>
                          <td className="p-[3px]">: {formatDate(invoiceDate)}</td>
                        </tr>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[3px] border-r font-bold" style={{ borderColor: "#666" }}>Due Date</td>
                          <td className="p-[3px]">: {formatDate(invoiceDate)}</td>
                        </tr>
                        <tr>
                          <td className="p-[3px] border-r font-bold" style={{ borderColor: "#666" }}>Sale By</td>
                          <td className="p-[3px]">: {salesmanName || "-"}</td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="relative z-10 border-b" style={{ borderColor: "#666" }}>
            <table className="w-full border-collapse" style={{ fontSize: `${smallFontSize}px` }}>
              <tbody>
                <tr>
                  <td className="w-[68%] border-r p-[3px] align-top" style={{ borderColor: "#666" }}>
                    <div className="font-bold mb-[2px]">PRESCRIPTION</div>
                    <table className="w-full border-collapse" style={{ fontSize: `${itemFontSize}px` }}>
                      <thead>
                        <tr className="border border-black">
                          <th className="border border-black p-[2px] w-9"></th>
                          <th className="border border-black p-[2px] text-center" colSpan={5}>RIGHT</th>
                          <th className="border border-black p-[2px] text-center" colSpan={5}>LEFT</th>
                        </tr>
                        <tr className="border border-black">
                          <th className="border border-black p-[2px]"></th>
                          <th className="border border-black p-[2px]">SPH</th>
                          <th className="border border-black p-[2px]">CYL</th>
                          <th className="border border-black p-[2px]">AXIS</th>
                          <th className="border border-black p-[2px]">VA</th>
                          <th className="border border-black p-[2px]">PDR</th>
                          <th className="border border-black p-[2px]">SPH</th>
                          <th className="border border-black p-[2px]">CYL</th>
                          <th className="border border-black p-[2px]">AXIS</th>
                          <th className="border border-black p-[2px]">VA</th>
                          <th className="border border-black p-[2px]">PDR</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="border border-black p-[3px]">FAR</td>
                          <td className="border border-black p-[3px]">{prescription.right.far.sph}</td>
                          <td className="border border-black p-[3px]">{prescription.right.far.cyl}</td>
                          <td className="border border-black p-[3px]">{prescription.right.far.axis}</td>
                          <td className="border border-black p-[3px]">{prescription.right.far.va}</td>
                          <td className="border border-black p-[3px]">{prescription.right.far.pdr}</td>
                          <td className="border border-black p-[3px]">{prescription.left.far.sph}</td>
                          <td className="border border-black p-[3px]">{prescription.left.far.cyl}</td>
                          <td className="border border-black p-[3px]">{prescription.left.far.axis}</td>
                          <td className="border border-black p-[3px]">{prescription.left.far.va}</td>
                          <td className="border border-black p-[3px]">{prescription.left.far.pdr}</td>
                        </tr>
                        <tr>
                          <td className="border border-black p-[3px]">ADD</td>
                          <td className="border border-black p-[3px]">{prescription.right.near.sph}</td>
                          <td className="border border-black p-[3px]">{prescription.right.near.cyl}</td>
                          <td className="border border-black p-[3px]">{prescription.right.near.axis}</td>
                          <td className="border border-black p-[3px]">{prescription.right.near.va}</td>
                          <td className="border border-black p-[3px]">{prescription.right.near.pdr}</td>
                          <td className="border border-black p-[3px]">{prescription.left.near.sph}</td>
                          <td className="border border-black p-[3px]">{prescription.left.near.cyl}</td>
                          <td className="border border-black p-[3px]">{prescription.left.near.axis}</td>
                          <td className="border border-black p-[3px]">{prescription.left.near.va}</td>
                          <td className="border border-black p-[3px]">{prescription.left.near.pdr}</td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                  <td className="w-[32%] p-0 align-top">
                    <table className="w-full border-collapse" style={{ fontSize: `${smallFontSize}px` }}>
                      <tbody>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[4px] border-r font-bold" style={{ borderColor: "#666" }}>Optometrist</td>
                          <td className="p-[4px]">: {prescription.ophthalmologist || "-"}</td>
                        </tr>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[4px] border-r font-bold" style={{ borderColor: "#666" }}>Mode of Pay</td>
                          <td className="p-[4px]">: {paymentMode || "-"}</td>
                        </tr>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[4px] border-r font-bold" style={{ borderColor: "#666" }}>Index</td>
                          <td className="p-[4px]">: -</td>
                        </tr>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[4px] border-r font-bold" style={{ borderColor: "#666" }}>Coating</td>
                          <td className="p-[4px]">: -</td>
                        </tr>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[4px] border-r font-bold" style={{ borderColor: "#666" }}>Spl Treat</td>
                          <td className="p-[4px]">: -</td>
                        </tr>
                        <tr>
                          <td className="p-[4px] border-r font-bold" style={{ borderColor: "#666" }}>Other Specs</td>
                          <td className="p-[4px]">: -</td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="relative z-10 border-b border-black">
            <table className={`w-full border-collapse ${itemTableTextClass}`} style={{ fontSize: `${itemFontSize}px` }}>
              <thead>
                <tr className="border border-black">
                  <th className="border border-black p-[2px] w-8">SL No</th>
                  <th className="border border-black p-[2px] w-12">HSN</th>
                  <th className="border border-black p-[2px]">Commodity / Item</th>
                  <th className="border border-black p-[2px] w-8">Qty</th>
                  <th className="border border-black p-[2px] w-12">Price</th>
                  <th className="border border-black p-[2px] w-14">Amount</th>
                  <th className="border border-black p-[2px] w-10">Discount</th>
                  <th className="border border-black p-[2px] w-10">Adjustment</th>
                  <th className="border border-black p-[2px] w-16">Taxable Value</th>
                  <th className="border border-black p-[2px] w-10">GST %</th>
                  {computedTaxInfo.isOutState ? (
                    <th className="border border-black p-[2px] w-10">IGST</th>
                  ) : (
                    <>
                      <th className="border border-black p-[2px] w-10">CGST</th>
                      <th className="border border-black p-[2px] w-10">SGST</th>
                    </>
                  )}
                  <th className="border border-black p-[2px] w-16">Total</th>
                </tr>
              </thead>
              <tbody>
                {safeItems.length === 0 && (
                  <tr className={itemRowHeightClass}>
                    <td className="border border-black p-[2px] text-center">1</td>
                    <td className="border border-black p-[2px]"></td>
                    <td className="border border-black p-[2px]"></td>
                    <td className="border border-black p-[2px]"></td>
                    <td className="border border-black p-[2px]"></td>
                    <td className="border border-black p-[2px]"></td>
                    <td className="border border-black p-[2px]"></td>
                    <td className="border border-black p-[2px]"></td>
                    {computedTaxInfo.isOutState ? (
                      <td className="border border-black p-[2px]"></td>
                    ) : (
                      <>
                        <td className="border border-black p-[2px]"></td>
                        <td className="border border-black p-[2px]"></td>
                      </>
                    )}
                    <td className="border border-black p-[2px]"></td>
                    <td className="border border-black p-[2px]"></td>
                    <td className="border border-black p-[2px]"></td>
                  </tr>
                )}
                {safeItems.map((item, index) => {
                  const rate = Number(item.rate || 0);
                  const quantity = Number(item.quantity || 0);
                  const itemAmount = Number(item.amount || 0);
                  const itemAdjustmentVal = Number(item.adjustment || 0);
                  const itemDiscountVal = Number(item.discountAmount !== undefined ? item.discountAmount * quantity : (item.discountPct ? (rate * quantity) * Number(item.discountPct) / 100 : 0));

                  const taxPct = Number(item.taxPercent !== undefined && item.taxPercent > 0 ? item.taxPercent : (computedTaxInfo.gstPercent || gstPercent || 0));

                  let taxableValue = 0;
                  let itemTax = 0;
                  let itemTotalVal = 0;
                  let displayTaxPct = taxPct;

                  if (isTaxInclusive) {
                    if (hasBillLevelGst) {
                      // Sub-case B: item amounts are base prices; bill-level GST is added ON TOP
                      taxableValue = itemAmount;
                      const itemProportion = tableTotalTaxable > 0 ? itemAmount / tableTotalTaxable : 0;
                      itemTax = computedTaxInfo.gstAmount * itemProportion;
                      itemTotalVal = itemAmount + itemTax - itemDiscountVal + itemAdjustmentVal;
                      displayTaxPct = gstPercent;
                    } else {
                      // Sub-case A: item prices already include individual taxes → extract them
                      const itemTaxPct = Number(item.taxPercent !== undefined && item.taxPercent > 0 ? item.taxPercent : 0);
                      displayTaxPct = itemTaxPct;
                      const itemNetTotal = itemAmount - itemDiscountVal + itemAdjustmentVal;
                      itemTax = itemTaxPct > 0 ? itemNetTotal - (itemNetTotal / (1 + itemTaxPct / 100)) : 0;
                      taxableValue = itemNetTotal - itemTax;
                      itemTotalVal = itemNetTotal; // price already contains the tax
                    }
                  } else {
                    // Tax Exclusive Mode: discount and adjustment are applied BEFORE tax (pre-tax base)
                    taxableValue = rate * quantity - itemDiscountVal + itemAdjustmentVal;
                    itemTax = taxPct > 0 ? (taxableValue * taxPct) / 100 : 0;
                    itemTotalVal = taxableValue + itemTax;
                  }

                  // Split tax into CGST/SGST or IGST
                  const itemCgst = computedTaxInfo.isOutState ? 0 : itemTax / 2;
                  const itemSgst = computedTaxInfo.isOutState ? 0 : itemTax / 2;
                  const itemIgst = computedTaxInfo.isOutState ? itemTax : 0;

                  return (
                    <tr key={`item-${index}`} className={itemRowHeightClass}>
                      <td className="border border-black p-[2px] text-center">{index + 1}</td>
                      <td className="border border-black p-[2px] text-center">{item.hsnCode || "-"}</td>
                      <td className="border border-black p-[2px]">{item.itemCode ? `${item.itemCode} ` : ""}{item.itemName || ""}</td>
                      <td className="border border-black p-[2px] text-center">{fmt(item.quantity)}</td>
                      <td className="border border-black p-[2px] text-right">{fmt(item.rate)}</td>
                      <td className="border border-black p-[2px] text-right">{fmt(rate * quantity)}</td>
                      <td className="border border-black p-[2px] text-right">{itemDiscountVal !== 0 ? fmt(itemDiscountVal) : "-"}</td>
                      <td className="border border-black p-[2px] text-right">{itemAdjustmentVal !== 0 ? fmt(itemAdjustmentVal) : "-"}</td>
                      <td className="border border-black p-[2px] text-right">{fmt(taxableValue)}</td>
                      <td className="border border-black p-[2px] text-center">{displayTaxPct > 0 ? `${displayTaxPct}%` : "-"}</td>
                      {computedTaxInfo.isOutState ? (
                        <td className="border border-black p-[2px] text-right">{fmt(itemIgst)}</td>
                      ) : (
                        <>
                          <td className="border border-black p-[2px] text-right">{fmt(itemCgst)}</td>
                          <td className="border border-black p-[2px] text-right">{fmt(itemSgst)}</td>
                        </>
                      )}
                      <td className="border border-black p-[2px] text-right">{fmt(itemTotalVal)}</td>
                    </tr>
                  );
                })}
                <tr className={`${itemRowHeightClass} font-bold bg-gray-50`}>
                  <td className="border border-black p-[2px] text-right" colSpan={3}>Total</td>
                  <td className="border border-black p-[2px]"></td>
                  <td className="border border-black p-[2px]"></td>
                  <td className="border border-black p-[2px] text-right">{fmt(tableTotalAmount)}</td>
                  <td className="border border-black p-[2px] text-right">{tableTotalDiscounts !== 0 ? fmt(tableTotalDiscounts) : "-"}</td>
                  <td className="border border-black p-[2px] text-right">{tableTotalAdjustments !== 0 ? fmt(tableTotalAdjustments) : "-"}</td>
                  <td className="border border-black p-[2px] text-right">{fmt(tableTotalTaxable)}</td>
                  <td className="border border-black p-[2px]"></td>
                  {computedTaxInfo.isOutState ? (
                    <td className="border border-black p-[2px] text-right">{fmt(computedTaxInfo.igstAmount)}</td>
                  ) : (
                    <>
                      <td className="border border-black p-[2px] text-right">{fmt(computedTaxInfo.cgstAmount)}</td>
                      <td className="border border-black p-[2px] text-right">{fmt(computedTaxInfo.sgstAmount)}</td>
                    </>
                  )}
                  <td className="border border-black p-[2px] text-right">{fmt(tableTotalNetTotal)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="relative z-10 border-b print-no-break" style={{ borderColor: "#666" }}>
            <table className="w-full border-collapse text-[9px]">
              <tbody>
                <tr>
                  <td className="w-[50%] border-r p-[2px] align-top" style={{ borderColor: "#666" }}>
                    <div className="font-bold">Remarks :</div>
                    <div className="whitespace-pre-wrap">{remarks || "-"}</div>
                  </td>
                  <td className="w-[21%] border-r p-0 align-top" style={{ borderColor: "#666" }}>
                    <table className="w-full border-collapse">
                      <tbody>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[2px] border-r" style={{ borderColor: "#666" }}>Total</td>
                          <td className="p-[2px] text-right">{fmt(tableTotalNetTotal)}</td>
                        </tr>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[2px] border-r" style={{ borderColor: "#666" }}>Discount</td>
                          <td className="p-[2px] text-right">{fmt(discountAfterTax)}</td>
                        </tr>
                        <tr>
                          <td className="p-[2px] border-r" style={{ borderColor: "#666" }}>Round Off</td>
                          <td className="p-[2px] text-right">{fmt(computedRoundOff)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                  <td className="w-[29%] p-0 align-top">
                    <table className="w-full border-collapse">
                      <tbody>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[2px] border-r" style={{ borderColor: "#666" }}>Net Amount</td>
                          <td className="p-[2px] text-right">{fmt(finalNetAmount)}</td>
                        </tr>
                        <tr className="border-b" style={{ borderColor: "#666" }}>
                          <td className="p-[2px] border-r" style={{ borderColor: "#666" }}>{paidLabel}</td>
                          <td className="p-[2px] text-right">{fmt(paidAmount)}</td>
                        </tr>
                        <tr>
                          <td className="p-[2px] border-r font-bold" style={{ borderColor: "#666" }}>Balance Amount</td>
                          <td className="p-[2px] text-right font-bold">{fmt(finalNetAmount - paidAmount)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          </div>

          <div className="px-1 pb-1 uppercase font-semibold text-[9px]">Total in words: {computedTotalInWords || "-"}</div>
        </div>
      </div>

      <style jsx>{`
        @page {
          size: A5 landscape;
          margin: 0mm;
        }
        @media print {
          html,
          body {
            width: 210mm;
            height: 148mm;
            margin: 0;
            padding: 0;
          }
          #invoice {
            width: 210mm;
            max-width: 210mm;
            height: 148mm;
            box-sizing: border-box;
            box-shadow: none;
          }
          .bill-frame,
          .print-no-break {
            page-break-inside: avoid;
            break-inside: avoid;
          }
          .bg-\[\#efefef\] {
            background: white !important;
            padding: 0 !important;
          }
        }
      `}</style>
    </div>
  );
};
