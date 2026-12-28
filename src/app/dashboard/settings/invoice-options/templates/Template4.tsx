"use client";

import React from "react";
import { InvoiceTemplateProps } from "./types";
import { numberToWords } from "./utils/numberToWords";

export const Template4: React.FC<InvoiceTemplateProps> = ({
  companyName = "",
  companyAddress = "",
  companyGstin = "",
  invoiceNumber = "",
  invoiceDate,
  customerName = "",
  customerAddress = "",
  customerPhone = "",
  customerGstin = "",
  customerShippingAddress,
  salesmanName = "",
  paymentMode = "",
  remarks = "",
  items = [],
  subTotal = 0,
  total = 0,
  cgstAmount = 0,
  sgstAmount = 0,
  igstAmount = 0,
  gstPercent = 0,
  gstType = "inState",
  totalInWords,
  endingNote = "",
  // Before tax discount and adjustment fields
  beforeTaxDiscount1 = 0.0,
  beforeTaxDiscount2 = 0.0,
  beforeTaxAdjustment = 0.0,
  beforeTaxAddition = 0.0,
  // After tax discount and adjustment fields
  afterTaxDiscount1 = 0.0,
  afterTaxDiscount2 = 0.0,
  afterTaxAdjustment = 0.0,
  afterTaxAddition = 0.0,
  freightAmount = 0.0,
  isTaxInclusive = false,
  // Text size settings
  invoiceTextSize = "medium",
  companyNameTextSize = "medium",
  // bnplTransactionId,
  // bnplPaymentDate,
  companyLogo,
  companyPhone,
  // Return fields
  returnNumber,
  originalInvoiceNumber,
  returnAmountApplied = 0,
  returnPaidAmount = 0,
  returnPaymentMode = "",
  returnTransactionId = "",
  returnItems = [],
  paymentMade = 0,
  balanceDue = 0,
  documentTitle = "SALE INVOICE",
}) => {
  // Tax grouping logic (copied from Template0)
  const taxGroups = React.useMemo(() => {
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

      let itemTaxable = 0;
      let itemTax = 0;
      const rate = Number(item.rate) || 0;
      const quantity = Number(item.quantity) || 0;
      const itemAmt = Number(item.amount) || 0;
      const isPR = documentTitle?.toUpperCase() === 'PURCHASE RETURN';

      if (isPR && itemAmt > 0) {
        // Purchase return: tax is extracted from purchaseRate (tax-inclusive)
        // item.amount = returnQty × purchaseRate (the actual return value)
        itemTaxable = itemAmt / (1 + taxPct / 100);
        itemTax = itemAmt - itemTaxable;
      } else if (isTaxInclusive) {
        const baseAmount = rate * quantity;
        itemTaxable = baseAmount / (1 + taxPct / 100);
        itemTax = baseAmount - itemTaxable;
      } else {
        const baseAmount = rate * quantity;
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
      percent: parseFloat(percent),
      ...data,
    }));

    return result.length > 0 ? result : null;
  }, [items, isTaxInclusive, gstPercent, gstType, documentTitle]);

  const formatDate = (date: string | Date | undefined): string => {
    if (!date) return "";
    try {
      const dateObj = typeof date === "string" ? new Date(date) : date;
      if (isNaN(dateObj.getTime())) {
        return "";
      }
      return dateObj.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return "";
    }
  };

  const formattedInvoiceDate = formatDate(invoiceDate);

  const baseSubTotal = Number(subTotal) || items.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const hasBeforeTaxAdjustments =
    Number(beforeTaxDiscount1 || 0) > 0 ||
    Number(beforeTaxDiscount2 || 0) > 0 ||
    Number(beforeTaxAdjustment || 0) !== 0 ||
    Number(beforeTaxAddition || 0) > 0;

  const baseTotalWithoutTax = isTaxInclusive
    ? items.reduce((sum, item) => {
      if (gstPercent && gstPercent > 0) {
        const rate = Number(item.rate) || 0;
        const quantity = Number(item.quantity) || 0;
        return sum + (rate * quantity);
      }
      const itemTaxPercent = Number(item.taxPercent) || 0;
      const itemAmount = Number(item.amount) || 0;
      const itemBaseWithoutTax = itemTaxPercent > 0
        ? itemAmount / (1 + itemTaxPercent / 100)
        : itemAmount;
      return sum + itemBaseWithoutTax;
    }, 0)
    : baseSubTotal;

  const weightedTaxPercent = baseSubTotal > 0 && baseTotalWithoutTax > 0 && baseTotalWithoutTax !== baseSubTotal
    ? ((baseSubTotal - baseTotalWithoutTax) / baseTotalWithoutTax) * 100
    : 0;

  const adjustedTaxGroups = React.useMemo(() => {
    if (isTaxInclusive && gstPercent && gstPercent > 0) {
      const currentTaxableAmt = baseTotalWithoutTax -
        Number(beforeTaxDiscount1 || 0) -
        Number(beforeTaxDiscount2 || 0) -
        Number(beforeTaxAdjustment || 0) +
        Number(beforeTaxAddition || 0);
      const taxAmount = currentTaxableAmt * (gstPercent / 100);
      return [{
        percent: gstPercent,
        taxableAmount: currentTaxableAmt,
        cgstAmount: taxAmount / 2,
        sgstAmount: taxAmount / 2,
        igstAmount: taxAmount,
        totalTax: taxAmount,
      }];
    }

    if (!hasBeforeTaxAdjustments) return null;

    const groups: Record<number, { baseAmount: number; proportion: number }> = {};
    items.forEach((item) => {
      const taxPct = item.taxPercent || 0;
      if (taxPct === 0) return;

      const rate = Number(item.rate) || 0;
      const quantity = Number(item.quantity) || 0;
      const itemAmount = Number(item.amount) || 0;
      let itemBase: number;

      if (isTaxInclusive && gstPercent && gstPercent > 0) {
        itemBase = rate * quantity;
      } else if (isTaxInclusive) {
        itemBase = itemAmount / (1 + taxPct / 100);
      } else {
        itemBase = rate * quantity;
      }

      if (!groups[taxPct]) groups[taxPct] = { baseAmount: 0, proportion: 0 };
      groups[taxPct].baseAmount += itemBase;
    });

    const totalBase = Object.values(groups).reduce((sum, g) => sum + g.baseAmount, 0);
    if (totalBase === 0) return null;

    Object.keys(groups).forEach((key) => {
      const taxPct = parseFloat(key);
      groups[taxPct].proportion = groups[taxPct].baseAmount / totalBase;
    });

    const totalAdjustment =
      Number(beforeTaxDiscount1 || 0) +
      Number(beforeTaxDiscount2 || 0) +
      Number(beforeTaxAdjustment || 0) -
      Number(beforeTaxAddition || 0);

    const result = Object.entries(groups).map(([percentStr, data]) => {
      const percent = parseFloat(percentStr);
      const adjustmentForGroup = totalAdjustment * data.proportion;
      const adjustedTaxableAmount = data.baseAmount - adjustmentForGroup;
      const taxAmount = adjustedTaxableAmount * (percent / 100);

      return {
        percent,
        taxableAmount: adjustedTaxableAmount,
        cgstAmount: taxAmount / 2,
        sgstAmount: taxAmount / 2,
        igstAmount: taxAmount,
        totalTax: taxAmount,
      };
    });

    return result.length > 0 ? result : null;
  }, [items, isTaxInclusive, hasBeforeTaxAdjustments, beforeTaxDiscount1, beforeTaxDiscount2, beforeTaxAdjustment, beforeTaxAddition, gstPercent, baseTotalWithoutTax]);

  let beforeTaxTotal: number;
  const adjustedBaseWithoutTax =
    Number(subTotal || 0) -
    Number(beforeTaxDiscount1 || 0) -
    Number(beforeTaxDiscount2 || 0) +
    Number(beforeTaxAdjustment || 0) +
    Number(beforeTaxAddition || 0);

  if (hasBeforeTaxAdjustments && adjustedTaxGroups) {
    beforeTaxTotal = adjustedTaxGroups.reduce((sum, group) => sum + group.taxableAmount + group.totalTax, 0);
  } else if (isTaxInclusive && hasBeforeTaxAdjustments && weightedTaxPercent > 0) {
    beforeTaxTotal = adjustedBaseWithoutTax * (1 + weightedTaxPercent / 100);
  } else {
    beforeTaxTotal = adjustedBaseWithoutTax;
  }

  const taxableAmt = adjustedBaseWithoutTax;
  const isOutState = gstType === "outState";

  let totalTax: number;
  if (adjustedTaxGroups) {
    totalTax = adjustedTaxGroups.reduce((sum, group) => sum + group.totalTax, 0);
  } else if (isTaxInclusive && hasBeforeTaxAdjustments && weightedTaxPercent > 0) {
    totalTax = adjustedBaseWithoutTax * (weightedTaxPercent / 100);
  } else if (isOutState) {
    totalTax = Number(igstAmount || 0);
  } else {
    totalTax = Number(cgstAmount || 0) + Number(sgstAmount || 0);
  }

  const afterTaxTotal =
    Number(beforeTaxTotal || 0) +
    (hasBeforeTaxAdjustments && adjustedTaxGroups ? 0 : (isTaxInclusive && hasBeforeTaxAdjustments && weightedTaxPercent > 0 ? 0 : Number(totalTax || 0))) -
    Number(afterTaxDiscount1 || 0) -
    Number(afterTaxDiscount2 || 0) -
    Number(afterTaxAdjustment || 0) +
    Number(afterTaxAddition || 0) +
    Number(freightAmount || 0);

  // Always use passed total value directly instead of recalculating to avoid discrepancies
  const grandTotal = Number(total || 0) || afterTaxTotal;
  const displayTotalInWords = totalInWords || numberToWords(grandTotal);
  const isSaleOrder = documentTitle?.toUpperCase() === "SALE ORDER";
  const isPurchaseReturn = documentTitle?.toUpperCase() === "PURCHASE RETURN";
  const paymentLabel = isSaleOrder ? "Advance Amount" : "Paid Amount";

  const getCompanyNameFontSize = (size: string | undefined): string => {
    if (!size) return "24px";
    switch (size.toLowerCase()) {
      case "small": return "18px";
      case "medium": return "24px";
      case "large": return "36px";
      default: return "24px";
    }
  };

  const getInvoiceFontSize = (size: string | undefined): string => {
    if (!size) return "12px";
    switch (size.toLowerCase()) {
      case "small": return "10px";
      case "medium": return "12px";
      case "large": return "14px";
      default: return "12px";
    }
  };

  // Totals for the table
  const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const totalRate = items.reduce((sum, item) => sum + (Number(item.rate) || 0), 0);
  const totalAmount = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const totalSRate = items.reduce((sum, item) => {
    if (item.sRate !== undefined) return sum + Number(item.sRate);
    const itemAmount = Number(item.amount) || 0;
    const qty = Number(item.quantity) || 0;
    const sRate = (totalAmount > 0 && qty > 0)
      ? (Number(grandTotal) * (itemAmount / totalAmount)) / qty
      : 0;
    return sum + sRate;
  }, 0);

  return (
    <div
      className="bg-gray-100 p-2"
      style={{
        width: "100%",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div className="mx-auto" style={{ width: "210mm", maxWidth: "210mm" }}>
        <div
          className="bg-white p-2 shadow-lg"
          id="invoice"
          style={{
            fontFamily: "Arial, sans-serif",
            fontSize: getInvoiceFontSize(invoiceTextSize)
          }}
        >
          <div className="border border-black">
            {/* Logo and Company Section */}
            <div className="border-b border-black p-1 flex justify-between items-stretch">
              <div className="w-1/4 flex flex-col justify-between">
                <div className="font-bold">GSTIN: {companyGstin}</div>
                {companyLogo && (
                  <div className="mt-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={companyLogo} alt="Logo" className="max-w-[80px] max-h-[80px] object-contain" />
                  </div>
                )}
              </div>
              <div className="w-1/2 flex flex-col justify-center text-center px-2">
                <h1 className="font-bold leading-tight" style={{ fontSize: getCompanyNameFontSize(companyNameTextSize) }}>{companyName}</h1>
                <p className="uppercase">{companyAddress}</p>
              </div>
              <div className="w-1/4 flex flex-col justify-start text-right">
                <div className="flex justify-end">
                  <span className="font-bold">Date:</span>
                  <span className="ml-1">{formattedInvoiceDate}</span>
                </div>
              </div>
            </div>

            {/* Invoice Number and Phone */}
            <div className="border-b border-black p-1 flex justify-between">
              <div><span className="font-bold">INV number:</span> {invoiceNumber}</div>
              <div><span className="font-bold">phone number:</span> {companyPhone || ""}</div>
            </div>

            {/* Billing and Shipping Section */}
            <div className="border-b border-black flex">
              <div className="w-1/2 border-r border-black p-1">
                <div className="font-bold border-b border-black mb-1 p-x-[2px]">Billed to :</div>
                <div className="font-bold">{customerName}</div>
                <div>Phone: {customerPhone}</div>
                <div>Address: {customerAddress}</div>
                <div className="mt-2" style={{ fontSize: '0.9em' }}>GSTIN: {customerGstin}</div>
              </div>
              <div className="w-1/2 p-1">
                <div className="font-bold border-b border-black mb-1 p-x-[2px]">shipped to :</div>
                <div className="font-bold">{customerName}</div>
                <div>Phone: {customerPhone}</div>
                <div>Address: {customerShippingAddress || customerAddress}</div>
                <div className="mt-2" style={{ fontSize: '0.9em' }}>GSTIN: {customerGstin}</div>
              </div>
            </div>

            {/* Items Table */}
            <div className="border-b border-black">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-black bg-gray-50">
                    <th className="border-r border-black p-[2px] w-[30px] font-bold">SN</th>
                    <th className="border-r border-black p-[2px] text-left font-bold">Description of Goods</th>
                    <th className="border-r border-black p-[2px] w-[60px] font-bold">HSN</th>
                    <th className="border-r border-black p-[2px] w-[40px] font-bold">Qty</th>
                    <th className="border-r border-black p-[2px] w-[40px] font-bold">Unit</th>
                    <th className="border-r border-black p-[2px] w-[60px] text-right font-bold">Rate</th>
                    <th className="border-r border-black p-[2px] w-[60px] text-right font-bold">{isPurchaseReturn ? "P.Rate" : "S.Rate"}</th>
                    <th className="border-r border-black p-[2px] w-[60px] text-right font-bold">Discount</th>
                    <th className="border-r border-black p-[2px] w-[40px] font-bold">Tax%</th>
                    <th className="p-[2px] w-[80px] text-right font-bold">Amount</th>
                  </tr>
                </thead>
                <tbody className="">
                  {items.map((item, index) => {
                    const listPrice = Number(item.rate) || Number(item.mrp) || 0;
                    const discountPct = Number(item.discountPct) || 0;
                    const discountAmount = Number(item.discountAmount) || 0;
                    const itemAmount = Number(item.amount) || 0;
                    const quantity = Number(item.quantity) || 0;
                    const calculatedSRate = (totalAmount > 0 && quantity > 0)
                      ? (grandTotal * (itemAmount / totalAmount)) / quantity
                      : 0;
                    const sRate = item.sRate !== undefined ? Number(item.sRate) : calculatedSRate;

                    return (
                      <tr key={index} className="h-4">
                        <td className="border-r border-black p-[2px] text-center">{index + 1}</td>
                        <td className="border-r border-black p-[2px] font-medium">{item.itemName}</td>
                        <td className="border-r border-black p-[2px] text-center">{item.hsnCode}</td>
                        <td className="border-r border-black p-[2px] text-center">{quantity.toFixed(2)}</td>
                        <td className="border-r border-black p-[2px] text-center">{item.unit || "Pcs."}</td>
                        <td className="border-r border-black p-[2px] text-right">{listPrice.toFixed(2)}</td>
                        <td className="border-r border-black p-[2px] text-right">{sRate.toFixed(2)}</td>
                        <td className="border-r border-black p-[2px] text-right">
                          {discountPct > 0 ? `${discountPct.toFixed(2)}%` : discountAmount > 0 ? discountAmount.toFixed(2) : "0.00"}
                        </td>
                        <td className="border-r border-black p-[2px] text-center">{item.taxPercent ? `${Number(item.taxPercent).toFixed(2)}%` : "0%"}</td>
                        <td className="p-[2px] text-right">{itemAmount.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                  {/* Fill empty rows to reach at least 20 items padding logic would go here if needed, but we'll use a fixed min-height or empty rows */}
                  {items.length < 20 && Array.from({ length: 20 - items.length }).map((_, i) => (
                    <tr key={`empty-${i}`} className="h-4">
                      <td className="border-r border-black p-[2px]"></td>
                      <td className="border-r border-black p-[2px]"></td>
                      <td className="border-r border-black p-[2px]"></td>
                      <td className="border-r border-black p-[2px]"></td>
                      <td className="border-r border-black p-[2px]"></td>
                      <td className="border-r border-black p-[2px]"></td>
                      <td className="border-r border-black p-[2px]"></td>
                      <td className="border-r border-black p-[2px]"></td>
                      <td className="border-r border-black p-[2px]"></td>
                      <td className="p-[2px]"></td>
                    </tr>
                  ))}
                  {/* Totals Row */}
                  <tr className="border-t-2 border-black font-bold bg-gray-50">
                    <td colSpan={2} className="border-r border-black p-[2px] text-center">Total</td>
                    <td className="border-r border-black p-[2px]"></td>
                    <td className="border-r border-black p-[2px] text-center">{totalQty.toFixed(2)}</td>
                    <td className="border-r border-black p-[2px]"></td>
                    <td className="border-r border-black p-[2px] text-right">{totalRate.toFixed(2)}</td>
                    <td className="border-r border-black p-[2px] text-right">{totalSRate.toFixed(2)}</td>
                    <td className="border-r border-black p-[2px]"></td>
                    <td className="border-r border-black p-[2px]"></td>
                    <td className="p-[2px] text-right">{totalAmount.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Summary Section: Tax Table Left, Totals Right */}
            <div className="flex border-b border-black min-h-[80px]">
              {/* Left: Tax Summary Table */}
              <div className="w-[65%] border-r border-black p-1">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-black">
                      <th className="border-r border-black p-[1px] text-left">Taxable Amt</th>
                      <th className="border-r border-black p-[1px] text-center">Tax %</th>
                      {isOutState ? (
                        <th className="border-r border-black p-[1px] text-right">IGST</th>
                      ) : (
                        <>
                          <th className="border-r border-black p-[1px] text-right">CGST</th>
                          <th className="border-r border-black p-[1px] text-right">SGST</th>
                        </>
                      )}
                      <th className="p-[1px] text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adjustedTaxGroups ? (
                      adjustedTaxGroups.map((group, idx) => (
                        <tr key={idx} className="border-b border-gray-300">
                          <td className="border-r border-black p-[1px]">{group.taxableAmount.toFixed(2)}</td>
                          <td className="border-r border-black p-[1px] text-center">{group.percent}%</td>
                          {isOutState ? (
                            <td className="border-r border-black p-[1px] text-right">{group.igstAmount.toFixed(2)}</td>
                          ) : (
                            <>
                              <td className="border-r border-black p-[1px] text-right">{group.cgstAmount.toFixed(2)}</td>
                              <td className="border-r border-black p-[1px] text-right">{group.sgstAmount.toFixed(2)}</td>
                            </>
                          )}
                          <td className="p-[1px] text-right">{group.totalTax.toFixed(2)}</td>
                        </tr>
                      ))
                    ) : taxGroups ? (
                      taxGroups.map((group, idx) => (
                        <tr key={idx} className="border-b border-gray-300">
                          <td className="border-r border-black p-[1px]">{group.taxableAmount.toFixed(2)}</td>
                          <td className="border-r border-black p-[1px] text-center">{group.percent}%</td>
                          {isOutState ? (
                            <td className="border-r border-black p-[1px] text-right">{group.igstAmount.toFixed(2)}</td>
                          ) : (
                            <>
                              <td className="border-r border-black p-[1px] text-right">{group.cgstAmount.toFixed(2)}</td>
                              <td className="border-r border-black p-[1px] text-right">{group.sgstAmount.toFixed(2)}</td>
                            </>
                          )}
                          <td className="p-[1px] text-right">{(group.igstAmount || group.cgstAmount + group.sgstAmount).toFixed(2)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="border-r border-black p-[1px]">{taxableAmt.toFixed(2)}</td>
                        <td className="border-r border-black p-[1px] text-center">{gstPercent}%</td>
                        {isOutState ? (
                          <td className="border-r border-black p-[1px] text-right">{totalTax.toFixed(2)}</td>
                        ) : (
                          <>
                            <td className="border-r border-black p-[1px] text-right">{(totalTax / 2).toFixed(2)}</td>
                            <td className="border-r border-black p-[1px] text-right">{(totalTax / 2).toFixed(2)}</td>
                          </>
                        )}
                        <td className="p-[1px] text-right">{totalTax.toFixed(2)}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {/* Right: Discount, Adjustment, Total */}
              <div className="w-[35%] p-1 font-bold space-y-1">
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>{(Number(afterTaxDiscount1 || 0) + Number(afterTaxDiscount2 || 0)).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Adjustment</span>
                  <span>{Number(afterTaxAdjustment || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{paymentLabel}</span>
                  <span>{Number(paymentMade || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Balance Amount</span>
                  <span>{Number(balanceDue || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-black pt-1" style={{ fontSize: '1.2em' }}>
                  <span>Total</span>
                  <span>{Number(grandTotal).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Return Section */}
            {returnNumber && returnAmountApplied > 0 && (
              <>
                <div className="border-b border-black bg-gray-50 p-1">
                  <div className="font-bold">Return ({returnNumber}{originalInvoiceNumber ? ` / ${originalInvoiceNumber}` : ""})</div>
                </div>
                <div className="border-b border-black">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-black bg-gray-50">
                        <th className="border-r border-black p-[2px] w-[30px] font-bold">SN</th>
                        <th className="border-r border-black p-[2px] text-left font-bold">Description of Goods</th>
                        <th className="border-r border-black p-[2px] w-[60px] font-bold">HSN</th>
                        <th className="border-r border-black p-[2px] w-[40px] font-bold">Qty</th>
                        <th className="border-r border-black p-[2px] w-[40px] font-bold">Unit</th>
                        <th className="border-r border-black p-[2px] w-[60px] text-right font-bold">Rate</th>
                        <th className="border-r border-black p-[2px] w-[60px] text-right font-bold">{isPurchaseReturn ? "P.Rate" : "S.Rate"}</th>
                        <th className="border-r border-black p-[2px] w-[60px] text-right font-bold">Discount</th>
                        <th className="border-r border-black p-[2px] w-[40px] font-bold">Tax%</th>
                        <th className="p-[2px] w-[80px] text-right font-bold">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {returnItems.map((item, index) => {
                        const listPrice = item.rate || item.mrp || 0;
                        const discountPct = item.discountPct || 0;
                        const discountAmount = item.discountAmount || 0;
                        const sRate = item.sRate || item.rate || 0;

                        return (
                          <tr key={index} className="h-4">
                            <td className="border-r border-black p-[2px] text-center">{index + 1}</td>
                            <td className="border-r border-black p-[2px] font-medium">{item.itemName}</td>
                            <td className="border-r border-black p-[2px] text-center">{item.hsnCode}</td>
                            <td className="border-r border-black p-[2px] text-center">{Number(item.quantity || 0).toFixed(2)}</td>
                            <td className="border-r border-black p-[2px] text-center">{item.unit || "Pcs."}</td>
                            <td className="border-r border-black p-[2px] text-right">{Number(listPrice).toFixed(2)}</td>
                            <td className="border-r border-black p-[2px] text-right">{Number(sRate).toFixed(2)}</td>
                            <td className="border-r border-black p-[2px] text-right">
                              {discountPct > 0 ? `${Number(discountPct).toFixed(2)}%` : discountAmount > 0 ? Number(discountAmount).toFixed(2) : "0.00"}
                            </td>
                            <td className="border-r border-black p-[2px] text-center">{item.taxPercent ? `${Number(item.taxPercent).toFixed(2)}%` : "0%"}</td>
                            <td className="p-[2px] text-right">{Number(item.amount || 0).toFixed(2)}</td>
                          </tr>
                        );
                      })}
                      {/* Return Total Row */}
                      <tr className="border-t-2 border-black font-bold bg-gray-50">
                        <td colSpan={2} className="border-r border-black p-[2px] text-center">Total</td>
                        <td className="border-r border-black p-[2px]"></td>
                        <td className="border-r border-black p-[2px] text-center">
                          {returnItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0).toFixed(2)}
                        </td>
                        <td className="border-r border-black p-[2px]"></td>
                        <td className="border-r border-black p-[2px] text-right">
                          {returnItems.reduce((sum, item) => sum + (Number(item.rate) || 0), 0).toFixed(2)}
                        </td>
                        <td className="border-r border-black p-[2px]"></td>
                        <td className="border-r border-black p-[2px]"></td>
                        <td className="border-r border-black p-[2px]"></td>
                        <td className="p-[2px] text-right">{Number(returnAmountApplied || 0).toFixed(2)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                {/* Grand Total after Return + Refunded + Move to Accounts */}
                <div className="border-b border-black p-1 flex">
                  {/* Left: Refunded / Move to Accounts info */}
                  <div className="w-[65%] border-r border-black flex flex-col justify-center gap-1 pr-1">
                    {Number(returnPaidAmount) > 0 && (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-bold">Refunded{returnPaymentMode ? ` (${returnPaymentMode.toUpperCase()}${returnTransactionId ? ` - ${returnTransactionId}` : ""})` : ""}:</span>
                        <span>₹{Number(returnPaidAmount).toFixed(2)}</span>
                      </div>
                    )}
                    {Number(returnAmountApplied) > Number(returnPaidAmount) && (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-bold">Move to Accounts:</span>
                        <span>₹{(Number(returnAmountApplied) - Number(returnPaidAmount)).toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                  {/* Right: Total */}
                  <div className="w-[35%] font-bold pl-1">
                    <div className="flex justify-between border-t border-black pt-1" style={{ fontSize: '1.2em' }}>
                      <span>Total</span>
                      <span>{(Number(grandTotal || 0) - Number(returnAmountApplied || 0)).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Footer section */}
            <div className="flex">
              {/* Notes section - Big as requested */}
              <div className="w-[60%] border-r border-black p-1 flex flex-col min-h-[100px]">
                <div className="flex-grow whitespace-pre-wrap italic">
                  {salesmanName ? <div>Salesman: {salesmanName}</div> : null}
                  {endingNote || remarks}
                </div>
              </div>
              {/* Signature section */}
              <div className="w-[40%] flex flex-col divide-y divide-black">
                <div className="p-1">
                  <span className="font-bold">payment mode:</span> {returnPaymentMode && returnNumber ? returnPaymentMode : (paymentMode || "cash")}
                </div>
                <div className="p-1 min-h-[40px]">
                  <span className="font-bold">Receiver Signature</span>
                </div>
                <div className="p-1 flex-grow flex flex-col justify-between">
                  <div className="font-bold italic">For {companyName}</div>
                  <div className="text-right font-bold mt-4 uppercase">authorised signatory</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2 font-bold uppercase italic">
            Total in words: {displayTotalInWords}
          </div>
        </div>
      </div>

      <style jsx>{`
        @page {
          size: A4 portrait;
          margin: 5mm;
        }
        @media print {
          body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
          }
          #invoice {
            box-shadow: none;
            width: 210mm;
            max-width: 210mm;
            padding: 0;
            margin: 0;
          }
          .bg-gray-100 {
            background: white !important;
            padding: 0 !important;
          }
        }
        .divide-y > * + * {
          border-top-width: 1px;
        }
        * {
          font-family: Arial, sans-serif !important;
        }
      `}</style>
    </div>
  );
};
