"use client";

import React from "react";
import Image from "next/image";
import { InvoiceTemplateProps } from "./types";

interface ParsedPrescriptionRow {
  sph: string;
  cyl: string;
  axis: string;
  va: string;
  pdr: string;
}

interface ParsedPrescription {
  ophthalmologist: string;
  right: {
    far: ParsedPrescriptionRow;
    near: ParsedPrescriptionRow;
  };
  left: {
    far: ParsedPrescriptionRow;
    near: ParsedPrescriptionRow;
  };
}

const emptyPrescriptionRow = (): ParsedPrescriptionRow => ({
  sph: "",
  cyl: "",
  axis: "",
  va: "",
  pdr: "",
});

const emptyPrescription = (): ParsedPrescription => ({
  ophthalmologist: "",
  right: { far: emptyPrescriptionRow(), near: emptyPrescriptionRow() },
  left: { far: emptyPrescriptionRow(), near: emptyPrescriptionRow() },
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

const formatDate = (date: string | Date | undefined): string => {
  if (!date) return "";
  try {
    if (typeof date === "string") {
      const trimmed = date.trim();
      const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (match) {
        const [, y, m, d] = match;
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const monthName = months[parseInt(m, 10) - 1] || m;
        return `${d} ${monthName} ${y}`;
      }
    }
    const d = typeof date === "string" ? new Date(date) : date;
    if (isNaN(d.getTime())) return String(date);
    const day = String(d.getDate()).padStart(2, "0");
    const month = d.toLocaleString("en-US", { month: "short" });
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  } catch {
    return String(date);
  }
};

/**
 * Template2 - Optical/Eye Care Invoice with Prescription Table
 * Features a specialized prescription section for eye measurements
 * along with the standard sale invoice items table.
 */
export const Template2: React.FC<InvoiceTemplateProps> = ({
  companyName = "",
  companyAddress = "",
  companyPhone = "",
  companyLogo,
  primaryColor = "#4338CA",
  orientation = "portrait",
  invoiceTextSize = "medium",
  visibleColumns = ["itemName", "hsn", "taxPct", "mrp", "discountAmount", "qty", "totalAmount"],
  invoiceNumber = "",
  invoiceDate = "",
  customerName = "",
  customerAddress = "",
  customerPhone = "",
  customerGstin = "",
  customerShippingAddress,
  salesmanName = "",
  items = [],
  subTotal = 0,
  adjustment = 0,
  total = 0,
  opticalPrescription,
  paymentMode = "",
  remarks = "",
  // Tax-related fields
  cgstAmount = 0.0,
  sgstAmount = 0.0,
  igstAmount = 0.0,
  gstPercent = 0.0,
  isTaxInclusive = false,
  gstType = "inState",
  bnplTransactionId,
  bnplPaymentDate,
  documentTitle = "SALE INVOICE",
  endingNote,
}) => {
  // Tax grouping logic
  const taxGroups = React.useMemo(() => {
    // If taxInclusive is true AND gstPercent > 0, we don't group per item, just use global tax
    if (isTaxInclusive && gstPercent && gstPercent > 0) {
      return null;
    }

    const groups: Record<number, { taxableAmount: number; cgstAmount: number; sgstAmount: number; igstAmount: number }> = {};

    items.forEach((item) => {
      const taxPct = item.taxPercent || 0;
      if (taxPct === 0) return;

      if (!groups[taxPct]) {
        groups[taxPct] = {
          taxableAmount: 0,
          cgstAmount: 0,
          sgstAmount: 0,
          igstAmount: 0,
        };
      }

      // Calculate taxable amount for this item
      let itemTaxable = 0;
      let itemTax = 0;

      // Use rate × quantity for base amount calculation
      const rate = Number(item.rate) || 0;
      const quantity = Number(item.quantity) || 0;
      const baseAmount = rate * quantity;

      if (isTaxInclusive) {
        // In tax inclusive mode, the rate already includes tax
        // So we need to extract the taxable amount
        itemTaxable = baseAmount / (1 + taxPct / 100);
        itemTax = baseAmount - itemTaxable;
      } else {
        // In tax exclusive mode, the base amount IS the taxable amount
        itemTaxable = baseAmount;
        itemTax = (baseAmount * taxPct) / 100;
      }

      groups[taxPct].taxableAmount += itemTaxable;

      if (gstType === "outState") {
        groups[taxPct].igstAmount += itemTax;
      } else {
        groups[taxPct].cgstAmount += itemTax / 2;
        groups[taxPct].sgstAmount += itemTax / 2;
      }
    });

    const result = Object.entries(groups).map(([percent, data]) => ({
      percent: Number(percent),
      ...data,
    }));

    return result.length > 0 ? result : null;
  }, [items, isTaxInclusive, gstPercent, gstType]);

  const isPortrait = orientation === "portrait";
  const textSizeClass =
    invoiceTextSize === "small"
      ? "text-[10px]"
      : invoiceTextSize === "large"
        ? "text-sm"
        : "text-xs";

  const formatNumber = (value: string | number | null | undefined) =>
    Number(value ?? 0).toFixed(2);

  const prescription = parsePrescription(opticalPrescription);

  return (
    <div
      className={`invoice-template template2 ${isPortrait ? "portrait" : "landscape"} bg-white`}
      style={{
        fontFamily: "DM Sans, sans-serif",
        color: "#000",
        width: "100%",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        fontSize: isPortrait ? "11px" : "10px",
        padding: isPortrait ? "12px" : "10px",
        paddingBottom: endingNote ? "45px" : (isPortrait ? "12px" : "10px"),
        overflow: "hidden",
        position: "relative",
        boxSizing: "border-box",
      }}
    >
      {/* Header Section */}
      <div className="flex justify-between items-start mb-8">
        {/* Left: Logo and Company Name */}
        <div className="flex items-start gap-3">
          {companyLogo && (
            <div className="flex items-center justify-center">
              <Image
                src={companyLogo}
                alt="Company Logo"
                width={80}
                height={80}
                className="h-16 w-auto object-contain"
              />
            </div>
          )}
          <div>
            <h1
              className="text-2xl font-bold"
              style={{ color: primaryColor }}
            >
              {companyName}
            </h1>
            <p className="text-gray-600 text-xs">Eye clinic & Eye wear store</p>
          </div>
        </div>

        {/* Right: Company Address */}
        <div className="text-right text-[10px] text-gray-700">
          {companyAddress.split('\n').map((line, idx) => (
            <p key={idx}>{line}</p>
          ))}
          {companyPhone && <p>Phone : {companyPhone}</p>}
        </div>
      </div>

      {/* Sale Invoice Title */}
      <h2 className="text-center text-xl font-bold mb-8">{documentTitle}</h2>

      {/* Customer & Invoice Details */}
      <div className="flex justify-between mb-6">
        {/* Left: Customer Info */}
        <div className={`${textSizeClass} space-y-1.5`}>
          <div className="flex">
            <span className="w-16 font-bold">Billed To</span>
            <span className="mx-2">:</span>
            <span className="font-medium">{customerName}</span>
          </div>
          <div className="flex">
            <span className="w-16">Address</span>
            <span className="mx-2">:</span>
            <span>{customerAddress || ""}</span>
          </div>
          <div className="flex">
            <span className="w-16 font-bold">Shipped To</span>
            <span className="mx-2">:</span>
            <span className="font-medium">{customerName}</span>
          </div>
          <div className="flex">
            <span className="w-16">Address</span>
            <span className="mx-2">:</span>
            <span>{customerShippingAddress || customerAddress || ""}</span>
          </div>
          <div className="flex">
            <span className="w-16">Mobile</span>
            <span className="mx-2">:</span>
            <span>{customerPhone || ""}</span>
          </div>
          {customerGstin && (
            <div className="flex">
              <span className="w-16">GSTIN</span>
              <span className="mx-2">:</span>
              <span>{customerGstin}</span>
            </div>
          )}
        </div>

        {/* Right: Invoice Info */}
        <div className={`${textSizeClass} text-right space-y-1`}>
          <p>
            <span className="font-bold">Invoice No : #{invoiceNumber}</span>
          </p>
          <p>Date: {formatDate(invoiceDate) || invoiceDate}</p>
          <p>Sale By : {salesmanName}</p>
        </div>
      </div>

      {/* Prescription Section */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-1">
          <h3 className={`${textSizeClass} font-bold`}>PRESCRIPTION</h3>
          <p className={textSizeClass}>Optometrist : {prescription.ophthalmologist || ""}</p>
        </div>

        {/* Prescription Table */}
        <table className="w-full border-collapse border border-gray-300 mb-3">
          <thead>
            <tr>
              <th className="border border-gray-300 py-1 px-1.5 bg-white" rowSpan={2}></th>
              <th
                className="border border-gray-300 py-1 px-1.5 text-white text-center text-[11px]"
                colSpan={5}
                style={{ backgroundColor: primaryColor }}
              >
                RIGHT
              </th>
              <th className="border border-gray-300 py-1 px-1.5 bg-white" rowSpan={2}></th>
              <th
                className="border border-gray-300 py-1 px-1.5 text-white text-center text-[11px]"
                colSpan={5}
                style={{ backgroundColor: primaryColor }}
              >
                LEFT
              </th>
            </tr>
            <tr>
              {/* RIGHT eye columns */}
              <th className="border border-gray-300 py-1 px-1 text-center text-[10px] font-semibold">SPH</th>
              <th className="border border-gray-300 py-1 px-1 text-center text-[10px] font-semibold">CYL</th>
              <th className="border border-gray-300 py-1 px-1 text-center text-[10px] font-semibold">AXIS</th>
              <th className="border border-gray-300 py-1 px-1 text-center text-[10px] font-semibold">VA</th>
              <th className="border border-gray-300 py-1 px-1 text-center text-[10px] font-semibold">PDR</th>
              {/* LEFT eye columns */}
              <th className="border border-gray-300 py-1 px-1 text-center text-[10px] font-semibold">SPH</th>
              <th className="border border-gray-300 py-1 px-1 text-center text-[10px] font-semibold">CYL</th>
              <th className="border border-gray-300 py-1 px-1 text-center text-[10px] font-semibold">AXIS</th>
              <th className="border border-gray-300 py-1 px-1 text-center text-[10px] font-semibold">VA</th>
              <th className="border border-gray-300 py-1 px-1 text-center text-[10px] font-semibold">PDR</th>
            </tr>
          </thead>
          <tbody>
            {/* FAR Row */}
            <tr>
              <td className="border border-gray-300 py-1 px-1.5 font-semibold text-[10px]">FAR</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.right.far.sph}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.right.far.cyl}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.right.far.axis}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.right.far.va}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.right.far.pdr}</td>
              <td className="border border-gray-300 py-1 px-1 bg-white"></td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.left.far.sph}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.left.far.cyl}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.left.far.axis}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.left.far.va}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.left.far.pdr}</td>
            </tr>
            {/* ADD Row */}
            <tr>
              <td className="border border-gray-300 py-1 px-1.5 font-semibold text-[10px]">ADD</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.right.near.sph}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.right.near.cyl}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.right.near.axis}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.right.near.va}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.right.near.pdr}</td>
              <td className="border border-gray-300 py-1 px-1 bg-white"></td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.left.near.sph}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.left.near.cyl}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.left.near.axis}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.left.near.va}</td>
              <td className="border border-gray-300 py-1 px-1 text-center text-[10px]">{prescription.left.near.pdr}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Items Table */}
      <div className="mb-5">
        <table className="w-full border-collapse">
          <thead>
            <tr style={{ backgroundColor: primaryColor }}>
              <th className="py-1.5 px-2 text-white text-center text-[10px] font-semibold border border-white/20">S.No</th>
              {visibleColumns.includes("itemName") && (
                <th className="py-1.5 px-2 text-white text-left text-[10px] font-semibold border border-white/20">Particulars</th>
              )}
              {visibleColumns.includes("hsn") && (
                <th className="py-1.5 px-2 text-white text-center text-[10px] font-semibold border border-white/20">HSN Code</th>
              )}
              {visibleColumns.includes("taxPct") && (
                <th className="py-1.5 px-2 text-white text-center text-[10px] font-semibold border border-white/20">GST%</th>
              )}
              {visibleColumns.includes("mrp") && (
                <th className="py-1.5 px-2 text-white text-center text-[10px] font-semibold border border-white/20">MRP</th>
              )}
              {visibleColumns.includes("discountAmount") && (
                <th className="py-1.5 px-2 text-white text-center text-[10px] font-semibold border border-white/20">Discount</th>
              )}
              {visibleColumns.includes("qty") && (
                <th className="py-1.5 px-2 text-white text-center text-[10px] font-semibold border border-white/20">Qty</th>
              )}
              {visibleColumns.includes("totalAmount") && (
                <th className="py-1.5 px-2 text-white text-center text-[10px] font-semibold border border-white/20">Total</th>
              )}
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index} className="border-b border-gray-200">
                <td className="py-1 px-2 text-center text-[10px]">{index + 1}.</td>
                {visibleColumns.includes("itemName") && (
                  <td className="py-1 px-2 text-left text-[10px]">{item.itemName}</td>
                )}
                {visibleColumns.includes("hsn") && (
                  <td className="py-1 px-2 text-center text-[10px]">{item.hsnCode || ""}</td>
                )}
                {visibleColumns.includes("taxPct") && (
                  <td className="py-1 px-2 text-center text-[10px]">{item.taxPercent ? `${item.taxPercent}%` : ""}</td>
                )}
                {visibleColumns.includes("mrp") && (
                  <td className="py-1 px-2 text-center text-[10px]">{item.mrp ? Math.round(Number(item.mrp)) : Math.round(Number(item.rate))}</td>
                )}
                {visibleColumns.includes("discountAmount") && (
                  <td className="py-1 px-2 text-center text-[10px]">{item.discountAmount ? formatNumber(item.discountAmount) : ""}</td>
                )}
                {visibleColumns.includes("qty") && (
                  <td className="py-1 px-2 text-center text-[10px]">{Math.round(Number(item.quantity))} Nos</td>
                )}
                {visibleColumns.includes("totalAmount") && (
                  <td className="py-1 px-2 text-center text-[10px]">{formatNumber(item.amount)}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer Container - Remarks & Totals */}
      <div>
        {/* Footer Section - Remarks & Totals */}
        <div className="flex justify-between pt-4">
          {/* Left: Remarks and Payment Mode */}
          <div className={`${textSizeClass} space-y-0.5`}>
            <p><span className="italic font-medium">Remarks:</span> <span className="italic">{remarks}</span></p>
            <p><span className="font-medium">Payment Mode :</span> {paymentMode}</p>
            {bnplTransactionId && (
              <p><span className="font-medium">BNPL Trans. ID :</span> {bnplTransactionId}</p>
            )}
            {bnplPaymentDate && (
              <p><span className="font-medium">BNPL Payment Date :</span> {bnplPaymentDate}</p>
            )}
          </div>

          {/* Right: Totals */}
          <div className={`${textSizeClass} text-right space-y-0.5`}>
            <div className="flex justify-end gap-8">
              <span>Sub Total</span>
              <span className="w-24 text-right">Rs. {formatNumber(subTotal)}</span>
            </div>
            {adjustment !== undefined && adjustment !== 0 && (
              <div className="flex justify-end gap-8">
                <span>Discount</span>
                <span className="w-24 text-right">Rs. {formatNumber(adjustment)}</span>
              </div>
            )}

            {/* Tax Section */}
            {taxGroups ? (
              <div className="space-y-1 mb-1 mt-1">
                {taxGroups.map((group, idx) => (
                  <div key={idx} className="border-b border-gray-100 pb-1 last:border-0 last:pb-0">
                    <div className="flex justify-end gap-8 font-bold text-[9px]">
                      <span>GST @ {group.percent}% on Rs. {formatNumber(group.taxableAmount)}</span>
                    </div>
                    {gstType === "outState" ? (
                      <div className="flex justify-end gap-8 italic">
                        <span>Add : IGST @ {group.percent.toFixed(2)} %</span>
                        <span className="w-24 text-right">Rs. {formatNumber(group.igstAmount)}</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-end gap-8 italic">
                          <span>Add : CGST @ {(group.percent / 2).toFixed(2)} %</span>
                          <span className="w-24 text-right">Rs. {formatNumber(group.cgstAmount)}</span>
                        </div>
                        <div className="flex justify-end gap-8 italic">
                          <span>Add : SGST @ {(group.percent / 2).toFixed(2)} %</span>
                          <span className="w-24 text-right">Rs. {formatNumber(group.sgstAmount)}</span>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <>
                {(cgstAmount > 0 || sgstAmount > 0 || igstAmount > 0) && (
                  <div className="flex justify-end gap-8 italic text-xs">
                    <span>Taxes</span>
                    <span className="w-24 text-right">
                      Rs. {formatNumber(igstAmount || (cgstAmount || 0) + (sgstAmount || 0))}
                    </span>
                  </div>
                )}
                {gstPercent > 0 && (
                  <div className="flex justify-end gap-8 italic text-xs">
                    <span>GST ({gstPercent}%)</span>
                    <span className="w-24 text-right">Applied</span>
                  </div>
                )}
              </>
            )}

            {/* Total Tax Amount Row */}
            {(cgstAmount > 0 || sgstAmount > 0 || igstAmount > 0 || gstPercent > 0) && (
              <div className="flex justify-end gap-8 font-bold uppercase border-t border-gray-200 mt-1 pt-0.5">
                <span>Total Tax Amount</span>
                <span className="w-24 text-right">
                  Rs. {formatNumber(igstAmount || (cgstAmount || 0) + (sgstAmount || 0))}
                </span>
              </div>
            )}

            <div className="flex justify-end gap-8 font-bold mt-1">
              <span>Grand Total</span>
              <span className="w-24 text-right">Rs. {formatNumber(total)}</span>
            </div>
          </div>
        </div>

      </div>

      {/* Ending Note Section - Absolutely positioned at the bottom of the page */}
      {endingNote && (
        <div
          style={{
            position: 'absolute',
            bottom: isPortrait ? '12px' : '10px',
            left: isPortrait ? '12px' : '10px',
            right: isPortrait ? '12px' : '10px',
            borderTop: '1px solid #d1d5db',
            paddingTop: '8px',
          }}
        >
          <p className={`${textSizeClass} text-gray-600 italic text-center`} style={{ whiteSpace: 'pre-wrap' }}>
            {endingNote}
          </p>
        </div>
      )}
    </div>
  );
};
