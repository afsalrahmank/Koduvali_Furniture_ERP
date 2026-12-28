"use client";

import React from "react";
import { InvoiceTemplateProps } from "./types";
import { numberToWords } from "./utils/numberToWords";

export const Template0: React.FC<InvoiceTemplateProps> = ({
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
  igstAmount = 0.0,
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
  bnplTransactionId,
  bnplPaymentDate,
  // Document title for different document types
  documentTitle = "TAX INVOICE",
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
      const rate = item.rate || 0;
      const quantity = item.quantity || 0;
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
      percent: parseFloat(percent),
      ...data,
    }));

    return result.length > 0 ? result : null;
  }, [items, isTaxInclusive, gstPercent, gstType]);

  // Helper function to format date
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

  // Calculate values
  // For Tax Inclusive: extract the base WITHOUT tax from each item for before-tax adjustments
  // For Tax Exclusive: use the raw item amounts (no tax included)
  const baseSubTotal =
    subTotal || items.reduce((sum, item) => sum + item.amount, 0);

  // Check if there are any before-tax adjustments
  const hasBeforeTaxAdjustments =
    (beforeTaxDiscount1 || 0) > 0 ||
    (beforeTaxDiscount2 || 0) > 0 ||
    (beforeTaxAdjustment || 0) !== 0 ||
    (beforeTaxAddition || 0) > 0;

  // Calculate base without tax for before-tax adjustments (Tax Inclusive mode)
  // SPECIAL CASE: When Tax Inclusive with Global GST (gstPercent > 0), use rate × quantity
  // (don't extract tax from item amounts, since we're treating it like tax-exclusive)
  // NORMAL CASE: When Tax Inclusive without Global GST, extract tax from item amounts
  const baseTotalWithoutTax = isTaxInclusive
    ? items.reduce((sum, item) => {
      // Special case: Tax Inclusive with Global GST
      if (gstPercent && gstPercent > 0) {
        // Use rate × quantity (like tax-exclusive)
        const rate = item.rate || 0;
        const quantity = item.quantity || 0;
        return sum + (rate * quantity);
      }

      // Normal case: Tax Inclusive without Global GST
      const itemTaxPercent = item.taxPercent || 0;
      // Extract base without tax from item amount (use item-level tax, not bill-level gstPercent)
      const itemBaseWithoutTax = itemTaxPercent > 0
        ? item.amount / (1 + itemTaxPercent / 100)
        : item.amount;
      return sum + itemBaseWithoutTax;
    }, 0)
    : baseSubTotal;

  // Calculate weighted tax percent for adding tax back
  const weightedTaxPercent = baseSubTotal > 0 && baseTotalWithoutTax > 0 && baseTotalWithoutTax !== baseSubTotal
    ? ((baseSubTotal - baseTotalWithoutTax) / baseTotalWithoutTax) * 100
    : 0;

  // Calculate adjusted tax groups for multi-tax-rate scenarios
  // This distributes before-tax adjustments proportionally to each tax group
  // Works for BOTH tax inclusive and tax exclusive modes
  // SPECIAL CASE: Skip grouping when Tax Inclusive with Global GST (gstPercent > 0)
  const adjustedTaxGroups = React.useMemo(() => {
    // CASE 1: Tax Inclusive with Global GST (override item-level taxes)
    // We return a single tax group representing the global GST
    if (isTaxInclusive && gstPercent && gstPercent > 0) {
      const currentTaxableAmt = baseTotalWithoutTax -
        (beforeTaxDiscount1 || 0) -
        (beforeTaxDiscount2 || 0) -
        (beforeTaxAdjustment || 0) +
        (beforeTaxAddition || 0);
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

    // CASE 2: No before-tax adjustments (use taxGroups prop instead)
    if (!hasBeforeTaxAdjustments) {
      return null;
    }

    // Group items by tax percentage and calculate base for each group
    // For Tax Inclusive: extract base without tax from item.amount
    // For Tax Exclusive: use item.amount directly (it's already the base)
    const groups: Record<number, { baseAmount: number; proportion: number }> = {};

    items.forEach((item) => {
      const taxPct = item.taxPercent || 0;
      if (taxPct === 0) return;

      // For Tax Inclusive with bill-level gstPercent > 0: use rate × quantity
      //   (bill-level GST overrides item-level tax, so don't extract base from item tax)
      // For Tax Inclusive with no bill-level GST (gstPercent = 0): extract base from item.amount
      // For Tax Exclusive: use rate × quantity (item.amount includes tax!)
      const rate = item.rate || 0;
      const quantity = item.quantity || 0;
      let itemBase: number;

      if (isTaxInclusive && gstPercent && gstPercent > 0) {
        // Bill-level GST overrides item-level tax - use rate directly
        itemBase = rate * quantity;
      } else if (isTaxInclusive) {
        // No bill-level GST - extract base from item-level tax
        itemBase = item.amount / (1 + taxPct / 100);
      } else {
        // Tax Exclusive - use rate × quantity
        itemBase = rate * quantity;
      }

      if (!groups[taxPct]) {
        groups[taxPct] = { baseAmount: 0, proportion: 0 };
      }
      groups[taxPct].baseAmount += itemBase;
    });

    // Calculate proportions
    const totalBase = Object.values(groups).reduce((sum, g) => sum + g.baseAmount, 0);
    if (totalBase === 0) return null;

    Object.keys(groups).forEach((key) => {
      const taxPct = parseFloat(key);
      groups[taxPct].proportion = groups[taxPct].baseAmount / totalBase;
    });

    // Calculate total before-tax adjustments (net reduction)
    const totalAdjustment =
      (beforeTaxDiscount1 || 0) +
      (beforeTaxDiscount2 || 0) +
      (beforeTaxAdjustment || 0) -
      (beforeTaxAddition || 0);

    // Distribute adjustments proportionally and calculate adjusted values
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

    // Return if we have tax groups (even single group for consistency)
    return result.length > 0 ? result : null;
  }, [items, isTaxInclusive, hasBeforeTaxAdjustments, beforeTaxDiscount1, beforeTaxDiscount2, beforeTaxAdjustment, beforeTaxAddition, gstPercent, baseTotalWithoutTax]);

  // Apply before-tax discounts, adjustments, and additions
  // For Tax Inclusive with adjustments: apply to baseTotalWithoutTax, then add tax back
  // For Tax Exclusive or no adjustments: apply to baseSubTotal directly
  let beforeTaxTotal: number;

  // Calculate adjusted base without tax (for display and tax calculation)
  // This value should be shown in the Before Tax section as the result after adjustments
  const adjustedBaseWithoutTax = isTaxInclusive
    ? baseTotalWithoutTax -
    (beforeTaxDiscount1 || 0) -
    (beforeTaxDiscount2 || 0) -
    (beforeTaxAdjustment || 0) +
    (beforeTaxAddition || 0)
    : baseSubTotal -
    (beforeTaxDiscount1 || 0) -
    (beforeTaxDiscount2 || 0) -
    (beforeTaxAdjustment || 0) +
    (beforeTaxAddition || 0);

  if (hasBeforeTaxAdjustments && adjustedTaxGroups) {
    // For multi-tax scenarios: sum of (adjusted taxable + tax) for each group
    beforeTaxTotal = adjustedTaxGroups.reduce((sum, group) => sum + group.taxableAmount + group.totalTax, 0);
  } else if (isTaxInclusive && hasBeforeTaxAdjustments && weightedTaxPercent > 0) {
    // Add item-level tax back to the adjusted base for the final total (Tax Inclusive only)
    beforeTaxTotal = adjustedBaseWithoutTax * (1 + weightedTaxPercent / 100);
  } else {
    // No adjustments or tax exclusive without adjustedTaxGroups
    beforeTaxTotal = adjustedBaseWithoutTax;
  }

  // IMPORTANT: The taxable amount for GST/tax display should be the ADJUSTED base without tax
  // For Tax Inclusive: this is 309.52 (not 409.52), which is after before-tax adjustments
  // For Tax Exclusive: this is the adjusted base
  const taxableAmt = adjustedBaseWithoutTax;

  const isOutState = gstType === "outState";
  const cgstRate = !isOutState && gstPercent ? gstPercent / 2 : 0;
  const sgstRate = !isOutState && gstPercent ? gstPercent / 2 : 0;
  const igstRate = isOutState ? gstPercent : 0;

  // Calculate total tax based on adjusted taxable amount (adjustedBaseWithoutTax)
  // For Tax Inclusive with adjustments: use adjustedTaxGroups if available, else recalculate
  // Otherwise use the provided cgstAmount/sgstAmount/igstAmount
  let totalTax: number;
  if (adjustedTaxGroups) {
    // Use sum from adjustedTaxGroups for multi-tax or global GST override scenarios
    totalTax = adjustedTaxGroups.reduce((sum, group) => sum + group.totalTax, 0);
  } else if (isTaxInclusive && hasBeforeTaxAdjustments && weightedTaxPercent > 0) {
    // Recalculate tax on the adjusted base (single tax rate fallback, Tax Inclusive only)
    totalTax = adjustedBaseWithoutTax * (weightedTaxPercent / 100);
  } else if (isOutState) {
    totalTax = igstAmount || 0;
  } else {
    totalTax = (cgstAmount || 0) + (sgstAmount || 0);
  }

  // Apply after-tax discounts, adjustments, additions, and freight
  // For Tax Inclusive with adjustments: use beforeTaxTotal (which includes item-level tax added back)
  // plus the recalculated totalTax
  const afterTaxTotal =
    beforeTaxTotal +
    (hasBeforeTaxAdjustments && adjustedTaxGroups ? 0 : (isTaxInclusive && hasBeforeTaxAdjustments && weightedTaxPercent > 0 ? 0 : totalTax)) -
    (afterTaxDiscount1 || 0) -
    (afterTaxDiscount2 || 0) -
    (afterTaxAdjustment || 0) +
    (afterTaxAddition || 0) +
    (freightAmount || 0);

  // For display, recalculate grandTotal using our own calculation
  // This ensures the print shows the correct value regardless of what's passed from props
  const calculatedGrandTotal = afterTaxTotal;
  const grandTotal = hasBeforeTaxAdjustments && (adjustedTaxGroups || (isTaxInclusive && weightedTaxPercent > 0))
    ? calculatedGrandTotal
    : (Number(total) || afterTaxTotal);
  const displayTotalInWords = totalInWords || numberToWords(grandTotal);

  // Place of supply - derive from gstType or use default
  const placeOfSupply = isOutState
    ? "Outside State"
    : companyAddress
      ? companyAddress.split(",").pop()?.trim() || "Delhi (07)"
      : "Delhi (07)";
  const reverseCharge = "N";

  // Helper function to get company name font size
  const getCompanyNameFontSize = (size: string | undefined): string => {
    if (!size) return "24px"; // Default medium
    switch (size.toLowerCase()) {
      case "small":
        return "18px";
      case "medium":
        return "24px";
      case "large":
        return "36px";
      default:
        return "24px";
    }
  };


  // Helper function to get customer details font size (1.5x medium)
  const getCustomerDetailsFontSize = (size: string | undefined): string => {
    if (!size) return "14px"; // Default to slightly larger
    switch (size.toLowerCase()) {
      case "small":
        return "14px"; // 1.5x small
      case "medium":
        return "16px"; // 1.5x medium
      case "large":
        return "18px"; // 1.5x large
      default:
        return "14px";
    }
  };

  return (
    <div
      className="bg-gray-100 p-2"
      style={{
        width: "100%",
        height: "100%",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div className="mx-auto" style={{ width: "210mm", maxWidth: "210mm" }}>
        <div
          className="bg-white p-4 shadow-lg"
          id="invoice"
          style={{ fontFamily: "Arial, sans-serif" }}
        >
          {/* Header */}
          <div className="border-2 border-black">
            {/* Top Section */}
            <div className="border-b-2 border-black p-2 flex justify-between items-start">
              <div className="font-bold text-sm">
                GSTIN : {companyGstin || ""}
              </div>
              <div className="italic text-sm">Original Copy</div>
            </div>

            {/* Company Name */}
            <div className="border-b-2 border-black p-2 text-center">
              <h1 className="font-bold" style={{ fontSize: getCompanyNameFontSize(companyNameTextSize) }}>{companyName}</h1>
              <p className="text-xs">{companyAddress}</p>
            </div>

            {/* Document Title */}
            <div className="border-b-2 border-black p-2 text-center">
              <h2 className="font-bold text-lg">{documentTitle}</h2>
            </div>

            {/* Invoice Details */}
            <div className="border-b-2 border-black p-2 flex text-sm">
              <div className="w-1/2 border-r-2 border-black pr-2">
                <div className="mb-1">
                  <span className="inline-block w-28">Invoice No.</span>
                  <span>: {invoiceNumber}</span>
                </div>
                <div>
                  <span className="inline-block w-28">Dated</span>
                  <span>: {formattedInvoiceDate}</span>
                </div>
              </div>
              <div className="w-1/2 pl-2">
                <div className="mb-1">
                  <span className="inline-block w-32">Place of Supply</span>
                  <span>: {placeOfSupply}</span>
                </div>
                <div>
                  <span className="inline-block w-32">Reverse Charge</span>
                  <span>: {reverseCharge}</span>
                </div>
              </div>
            </div>

            {/* Billing & Shipping Info */}
            <div className="border-b-2 border-black p-2 flex text-sm">
              <div className="w-1/2 border-r-2 border-black pr-2">
                <div className="font-bold italic mb-1 text-xs">Billed to :</div>
                <div className="font-semibold" style={{ fontSize: getCustomerDetailsFontSize(invoiceTextSize) }}>{customerName}</div>
                {customerAddress && (
                  <div className="mt-1" style={{ fontSize: getCustomerDetailsFontSize(invoiceTextSize) }}>{customerAddress}</div>
                )}
                {customerPhone && (
                  <div className="mt-1" style={{ fontSize: getCustomerDetailsFontSize(invoiceTextSize) }}>Phone: {customerPhone}</div>
                )}
                <div className="mt-4">
                  <span className="text-xs">GSTIN / UIN</span>
                  <span className="ml-2">: {customerGstin}</span>
                </div>
              </div>
              <div className="w-1/2 pl-2">
                <div className="font-bold italic mb-1 text-xs">
                  Shipped to :
                </div>
                <div className="font-semibold" style={{ fontSize: getCustomerDetailsFontSize(invoiceTextSize) }}>{customerName}</div>
                {customerShippingAddress ? (
                  <div className="mt-1" style={{ fontSize: getCustomerDetailsFontSize(invoiceTextSize) }}>{customerShippingAddress}</div>
                ) : (
                  customerAddress && (
                    <div className="mt-1" style={{ fontSize: getCustomerDetailsFontSize(invoiceTextSize) }}>{customerAddress}</div>
                  )
                )}
                {customerPhone && (
                  <div className="mt-1" style={{ fontSize: getCustomerDetailsFontSize(invoiceTextSize) }}>Phone: {customerPhone}</div>
                )}
                <div className="mt-4">
                  <span className="text-xs">GSTIN / UIN</span>
                  <span className="ml-2">: {customerGstin}</span>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div className="border-b-2 border-black">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b-2 border-black">
                    <th className="border-r-2 border-black p-1 text-left w-8">
                      S.N.
                    </th>
                    <th className="border-r-2 border-black p-1 text-left">
                      Description of Goods
                    </th>

                    <th className="border-r-2 border-black p-1 text-center w-16">
                      Qty.
                    </th>
                    <th className="border-r-2 border-black p-1 text-center w-12">
                      Unit
                    </th>
                    <th className="border-r-2 border-black p-1 text-right w-20">
                      Rate
                    </th>
                    <th className="border-r-2 border-black p-1 text-right w-20">
                      Discount
                    </th>
                    <th className="border-r-2 border-black p-1 text-right w-20">
                      Price
                    </th>
                    <th className="border-r-2 border-black p-1 text-center w-16">
                      GST(%)
                    </th>
                    <th className="p-1 text-right w-24">Amount(₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => {
                    const listPrice = Number(item.rate) || Number(item.mrp) || 0;
                    const discountPct = Number(item.discountPct) || 0;
                    const discountAmount = Number(item.discountAmount) || 0;
                    const quantity = Number(item.quantity) || 0;
                    const amount = Number(item.amount) || 0;
                    const taxPercent = Number(item.taxPercent) || 0;
                    // Calculate price: if discountAmount is provided, use it; otherwise calculate from percentage
                    const price =
                      discountAmount > 0
                        ? listPrice - discountAmount
                        : listPrice * (1 - discountPct / 100);
                    return (
                      <tr key={index}>
                        <td className="border-r-2 border-black p-1">
                          {index + 1}.
                        </td>
                        <td className="border-r-2 border-black p-1">
                          {item.itemName}
                        </td>

                        <td className="border-r-2 border-black p-1 text-center">
                          {quantity.toFixed(2)}
                        </td>
                        <td className="border-r-2 border-black p-1 text-center">
                          {item.unit || "Pcs."}
                        </td>
                        <td className="border-r-2 border-black p-1 text-right">
                          {listPrice.toFixed(2)}
                        </td>
                        <td className="border-r-2 border-black p-1 text-right">
                          {discountPct > 0
                            ? `${discountPct.toFixed(2)} %`
                            : discountAmount > 0
                              ? `${discountAmount.toFixed(2)}`
                              : "0.00 %"}
                        </td>
                        <td className="border-r-2 border-black p-1 text-right">
                          {price.toFixed(2)}
                        </td>
                        <td className="border-r-2 border-black p-1 text-center">
                          {taxPercent > 0 ? `${taxPercent.toFixed(2)}%` : "0%"}
                        </td>
                        <td className="p-1 text-right">
                          {amount.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                  <tr style={{ height: "100px" }}>
                    <td className="border-r-2 border-black"></td>
                    <td className="border-r-2 border-black"></td>
                    <td className="border-r-2 border-black"></td>
                    <td className="border-r-2 border-black"></td>
                    <td className="border-r-2 border-black"></td>
                    <td className="border-r-2 border-black"></td>
                    <td className="border-r-2 border-black"></td>
                    <td className="border-r-2 border-black"></td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Before Tax Section */}
            {(beforeTaxDiscount1 > 0 ||
              beforeTaxDiscount2 > 0 ||
              beforeTaxAdjustment !== 0 ||
              beforeTaxAddition > 0) && (
                <div className="border-b-2 border-black p-2 text-sm">
                  <div className="flex justify-end items-start">
                    <div className="text-right mr-4">
                      <div className="mb-1">
                        <span className="font-semibold">Sub Total</span>
                      </div>
                      {beforeTaxDiscount1 > 0 && (
                        <div className="mb-1">
                          <span className="italic">
                            Less : Before Tax Discount 1
                          </span>
                        </div>
                      )}
                      {beforeTaxDiscount2 > 0 && (
                        <div className="mb-1">
                          <span className="italic">
                            Less : Before Tax Discount 2
                          </span>
                        </div>
                      )}
                      {beforeTaxAdjustment !== 0 && (
                        <div className="mb-1">
                          <span className="italic">
                            Less : Before Tax Adjustment
                          </span>
                        </div>
                      )}
                      {beforeTaxAddition > 0 && (
                        <div className="mb-1">
                          <span className="italic">
                            Add : Before Tax Addition
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="text-right w-24">
                      <div className="mb-1 font-semibold">
                        {(isTaxInclusive && hasBeforeTaxAdjustments ? baseTotalWithoutTax : baseSubTotal).toFixed(2)}
                      </div>
                      {beforeTaxDiscount1 > 0 && (
                        <div className="mb-1">
                          {(beforeTaxDiscount1 || 0).toFixed(2)}
                        </div>
                      )}
                      {beforeTaxDiscount2 > 0 && (
                        <div className="mb-1">
                          {(beforeTaxDiscount2 || 0).toFixed(2)}
                        </div>
                      )}
                      {beforeTaxAdjustment !== 0 && (
                        <div className="mb-1">
                          {Math.abs(beforeTaxAdjustment || 0).toFixed(2)}
                        </div>
                      )}
                      {beforeTaxAddition > 0 && (
                        <div className="mb-1">
                          {(beforeTaxAddition || 0).toFixed(2)}
                        </div>
                      )}
                      <div className="border-t-2 border-black pt-1 font-bold">
                        {taxableAmt.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

            {/* Tax Calculation */}
            <div className="border-b-2 border-black p-2 text-sm">
              <div className="flex justify-end items-start">
                <div className="text-right w-full">
                  {/* When there are before-tax adjustments, use adjustedTaxGroups for multi-tax display */}
                  {/* Tax Display Logic */}
                  {/* SPECIAL CASE: Tax Inclusive with Global GST (gstPercent > 0) */}
                  {/* Show only global GST split, no item-level tax grouping */}
                  {isTaxInclusive && gstPercent && gstPercent > 0 ? (
                    <div className="flex justify-end">
                      <div className="text-right mr-4">
                        {/* GST Header showing global tax on adjusted taxable amount */}
                        <div className="font-bold mb-1">
                          GST @ {gstPercent.toFixed(2)}% on ₹{taxableAmt.toFixed(2)}
                        </div>
                        {isOutState ? (
                          <div className="flex justify-end">
                            <span className="italic">Add : IGST</span>
                            <span className="ml-8">@</span>
                            <span className="ml-2 w-16 text-right">{gstPercent.toFixed(2)} %</span>
                          </div>
                        ) : (
                          <>
                            <div className="flex justify-end mb-1">
                              <span className="italic">Add : CGST</span>
                              <span className="ml-8">@</span>
                              <span className="ml-2 w-16 text-right">{(gstPercent / 2).toFixed(2)} %</span>
                            </div>
                            <div className="flex justify-end">
                              <span className="italic">Add : SGST</span>
                              <span className="ml-8">@</span>
                              <span className="ml-2 w-16 text-right">{(gstPercent / 2).toFixed(2)} %</span>
                            </div>
                          </>
                        )}
                      </div>
                      <div className="text-right w-24">
                        {/* Empty placeholder for GST header line */}
                        <div className="mb-1">&nbsp;</div>
                        {isOutState ? (
                          <div className="mb-1">{totalTax.toFixed(2)}</div>
                        ) : (
                          <>
                            <div className="mb-1">{(totalTax / 2).toFixed(2)}</div>
                            <div className="mb-1">{(totalTax / 2).toFixed(2)}</div>
                          </>
                        )}
                      </div>
                    </div>
                  ) : hasBeforeTaxAdjustments && adjustedTaxGroups ? (
                    <div className="space-y-2">
                      {adjustedTaxGroups.map((group, idx) => (
                        <div key={idx}>
                          {/* GST Header Line */}
                          <div className="flex justify-end font-bold mb-1">
                            <span>GST @ {group.percent}% on ₹{group.taxableAmount.toFixed(2)}</span>
                          </div>
                          {/* Tax Breakdown */}
                          {isOutState ? (
                            <>
                              <div className="flex justify-end">
                                <span className="italic mr-4">Add : IGST</span>
                                <span className="mr-2">@</span>
                                <span className="w-24 text-right">{group.percent.toFixed(2)} %</span>
                                <span className="w-24 text-right ml-4">{group.igstAmount.toFixed(2)}</span>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="flex justify-end">
                                <span className="italic mr-4">Add : CGST</span>
                                <span className="mr-2">@</span>
                                <span className="w-24 text-right">{(group.percent / 2).toFixed(2)} %</span>
                                <span className="w-24 text-right ml-4">{group.cgstAmount.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-end">
                                <span className="italic mr-4">Add : SGST</span>
                                <span className="mr-2">@</span>
                                <span className="w-24 text-right">{(group.percent / 2).toFixed(2)} %</span>
                                <span className="w-24 text-right ml-4">{group.sgstAmount.toFixed(2)}</span>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : isTaxInclusive && hasBeforeTaxAdjustments && weightedTaxPercent > 0 ? (
                    <div className="flex justify-end">
                      <div className="text-right mr-4">
                        {/* GST Header showing tax on ADJUSTED taxable amount */}
                        <div className="font-bold mb-1">
                          GST @ {weightedTaxPercent.toFixed(2)}% on ₹{taxableAmt.toFixed(2)}
                        </div>
                        {isOutState ? (
                          <div className="flex justify-end">
                            <span className="italic">Add : IGST</span>
                            <span className="ml-8">@</span>
                            <span className="ml-2 w-16 text-right">{weightedTaxPercent.toFixed(2)} %</span>
                          </div>
                        ) : (
                          <>
                            <div className="flex justify-end mb-1">
                              <span className="italic">Add : CGST</span>
                              <span className="ml-8">@</span>
                              <span className="ml-2 w-16 text-right">{(weightedTaxPercent / 2).toFixed(2)} %</span>
                            </div>
                            <div className="flex justify-end">
                              <span className="italic">Add : SGST</span>
                              <span className="ml-8">@</span>
                              <span className="ml-2 w-16 text-right">{(weightedTaxPercent / 2).toFixed(2)} %</span>
                            </div>
                          </>
                        )}
                      </div>
                      <div className="text-right w-24">
                        {/* Empty placeholder for GST header line */}
                        <div className="mb-1">&nbsp;</div>
                        {isOutState ? (
                          <div className="mb-1">{totalTax.toFixed(2)}</div>
                        ) : (
                          <>
                            <div className="mb-1">{(totalTax / 2).toFixed(2)}</div>
                            <div className="mb-1">{(totalTax / 2).toFixed(2)}</div>
                          </>
                        )}
                      </div>
                    </div>
                  ) : taxGroups ? (
                    <div className="space-y-2">
                      {taxGroups.map((group, idx) => (
                        <div key={idx}>
                          {/* GST Header Line */}
                          <div className="flex justify-end font-bold mb-1">
                            <span>GST @ {group.percent}% on ₹{group.taxableAmount.toFixed(2)}</span>
                          </div>
                          {/* Tax Breakdown */}
                          {isOutState ? (
                            <>
                              <div className="flex justify-end">
                                <span className="italic mr-4">Add : IGST</span>
                                <span className="mr-2">@</span>
                                <span className="w-24 text-right">{group.percent.toFixed(2)} %</span>
                                <span className="w-24 text-right ml-4">{group.igstAmount.toFixed(2)}</span>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="flex justify-end">
                                <span className="italic mr-4">Add : CGST</span>
                                <span className="mr-2">@</span>
                                <span className="w-24 text-right">{(group.percent / 2).toFixed(2)} %</span>
                                <span className="w-24 text-right ml-4">{group.cgstAmount.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-end">
                                <span className="italic mr-4">Add : SGST</span>
                                <span className="mr-2">@</span>
                                <span className="w-24 text-right">{(group.percent / 2).toFixed(2)} %</span>
                                <span className="w-24 text-right ml-4">{group.sgstAmount.toFixed(2)}</span>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <div className="text-right mr-4">
                        {isOutState ? (
                          <div>
                            <span className="italic">Add : IGST</span>
                            <span className="ml-8">@</span>
                            <span className="ml-2">{igstRate.toFixed(2)} %</span>
                          </div>
                        ) : (
                          <>
                            <div className="mb-1">
                              <span className="italic">Add : CGST</span>
                              <span className="ml-8">@</span>
                              <span className="ml-2">
                                {cgstRate.toFixed(2)} %
                              </span>
                            </div>
                            <div>
                              <span className="italic">Add : SGST</span>
                              <span className="ml-8">@</span>
                              <span className="ml-2">
                                {sgstRate.toFixed(2)} %
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                      <div className="text-right w-24">
                        {isOutState ? (
                          <div className="mb-1">{(igstAmount || 0).toFixed(2)}</div>
                        ) : (
                          <>
                            <div className="mb-1">
                              {(cgstAmount || 0).toFixed(2)}
                            </div>
                            <div className="mb-1">
                              {(sgstAmount || 0).toFixed(2)}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Total Tax Amount Row */}
                  <div className="flex justify-end border-t-2 border-black mt-2 pt-1 font-bold text-sm">
                    <div className="text-right mr-4 uppercase">
                      Total Tax Amount
                    </div>
                    <div className="text-right w-24">
                      {adjustedTaxGroups ? (
                        adjustedTaxGroups.reduce((sum, group) => sum + group.totalTax, 0).toFixed(2)
                      ) : isTaxInclusive && hasBeforeTaxAdjustments && weightedTaxPercent > 0 ? (
                        totalTax.toFixed(2)
                      ) : taxGroups ? (
                        taxGroups.reduce((sum, group) => sum + (group.igstAmount || group.cgstAmount + group.sgstAmount), 0).toFixed(2)
                      ) : (
                        totalTax.toFixed(2)
                      )}
                    </div>
                  </div>

                  {/* After Tax Total Amount Row */}
                  <div className="flex justify-end mt-2 pt-1 font-bold">
                    <div className="text-right mr-4">
                      After Tax Total Amount
                    </div>
                    <div className="text-right w-24">
                      {(() => {
                        const taxAmt = adjustedTaxGroups
                          ? adjustedTaxGroups.reduce((sum, group) => sum + group.totalTax, 0)
                          : isTaxInclusive && hasBeforeTaxAdjustments && weightedTaxPercent > 0
                            ? totalTax
                            : taxGroups
                              ? taxGroups.reduce((sum, group) => sum + (group.igstAmount || group.cgstAmount + group.sgstAmount), 0)
                              : totalTax;
                        return (taxableAmt + taxAmt).toFixed(2);
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* After Tax Section */}
            {(afterTaxDiscount1 > 0 ||
              afterTaxDiscount2 > 0 ||
              afterTaxAdjustment !== 0 ||
              afterTaxAddition > 0 ||
              freightAmount > 0) && (
                <div className="border-b-2 border-black p-2 text-sm">
                  <div className="flex justify-end items-start">
                    <div className="text-right mr-4">
                      {afterTaxDiscount1 > 0 && (
                        <div className="mb-1">
                          <span className="italic">
                            Less : After Tax Discount 1
                          </span>
                        </div>
                      )}
                      {afterTaxDiscount2 > 0 && (
                        <div className="mb-1">
                          <span className="italic">
                            Less : After Tax Discount 2
                          </span>
                        </div>
                      )}
                      {afterTaxAdjustment !== 0 && (
                        <div className="mb-1">
                          <span className="italic">
                            Less : After Tax Adjustment
                          </span>
                        </div>
                      )}
                      {afterTaxAddition > 0 && (
                        <div className="mb-1">
                          <span className="italic">Add : After Tax Addition</span>
                        </div>
                      )}
                      {freightAmount > 0 && (
                        <div className="mb-1">
                          <span className="italic">Add : Freight Amount</span>
                        </div>
                      )}
                    </div>
                    <div className="text-right w-24">
                      {afterTaxDiscount1 > 0 && (
                        <div className="mb-1">
                          {(afterTaxDiscount1 || 0).toFixed(2)}
                        </div>
                      )}
                      {afterTaxDiscount2 > 0 && (
                        <div className="mb-1">
                          {(afterTaxDiscount2 || 0).toFixed(2)}
                        </div>
                      )}
                      {afterTaxAdjustment !== 0 && (
                        <div className="mb-1">
                          {Math.abs(afterTaxAdjustment || 0).toFixed(2)}
                        </div>
                      )}
                      {afterTaxAddition > 0 && (
                        <div className="mb-1">
                          {(afterTaxAddition || 0).toFixed(2)}
                        </div>
                      )}
                      {freightAmount > 0 && (
                        <div className="mb-1">
                          {(freightAmount || 0).toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

            {/* Grand Total */}
            <div className="border-b-2 border-black p-2 flex justify-between items-center text-sm">
              <div>
                <span className="font-bold">Grand Total</span>
                <span className="ml-4">
                  {items
                    .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
                    .toFixed(2)}{" "}
                  Pcs.
                </span>
              </div>
              <div className="flex items-center">
                <span className="font-bold mr-1">₹</span>
                <span className="font-bold text-base">
                  {grandTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Tax Summary */}
            <div className="border-b-2 border-black p-2">
              <table className="text-xs w-full">
                <thead>
                  <tr>
                    <th className="text-left pr-2">Tax Rate</th>
                    <th className="text-left pr-2">Taxable Amt.</th>
                    {isOutState ? (
                      <th className="text-left pr-2">IGST Amt.</th>
                    ) : (
                      <>
                        <th className="text-left pr-2">CGST Amt.</th>
                        <th className="text-left pr-2">SGST Amt.</th>
                      </>
                    )}
                    <th className="text-left">Total Tax</th>
                  </tr>
                </thead>
                <tbody>
                  {/* When there are adjustments or global GST override, use adjustedTaxGroups */}
                  {adjustedTaxGroups ? (
                    <>
                      {adjustedTaxGroups.map((group, idx) => (
                        <tr key={idx}>
                          <td className="pr-2">{group.percent}%</td>
                          <td className="pr-2">{group.taxableAmount.toFixed(2)}</td>
                          {isOutState ? (
                            <td className="pr-2">{group.igstAmount.toFixed(2)}</td>
                          ) : (
                            <>
                              <td className="pr-2">{group.cgstAmount.toFixed(2)}</td>
                              <td className="pr-2">{group.sgstAmount.toFixed(2)}</td>
                            </>
                          )}
                          <td>{group.totalTax.toFixed(2)}</td>
                        </tr>
                      ))}
                      <tr className="font-bold border-t-2 border-black">
                        <td className="pr-2">TOTAL</td>
                        <td className="pr-2">
                          {adjustedTaxGroups.reduce((sum, group) => sum + group.taxableAmount, 0).toFixed(2)}
                        </td>
                        {isOutState ? (
                          <td className="pr-2">
                            {adjustedTaxGroups.reduce((sum, group) => sum + group.igstAmount, 0).toFixed(2)}
                          </td>
                        ) : (
                          <>
                            <td className="pr-2">
                              {adjustedTaxGroups.reduce((sum, group) => sum + group.cgstAmount, 0).toFixed(2)}
                            </td>
                            <td className="pr-2">
                              {adjustedTaxGroups.reduce((sum, group) => sum + group.sgstAmount, 0).toFixed(2)}
                            </td>
                          </>
                        )}
                        <td>
                          {adjustedTaxGroups.reduce((sum, group) => sum + group.totalTax, 0).toFixed(2)}
                        </td>
                      </tr>
                    </>
                  ) : isTaxInclusive && hasBeforeTaxAdjustments && weightedTaxPercent > 0 ? (
                    <>
                      <tr>
                        <td className="pr-2">{weightedTaxPercent.toFixed(2)}%</td>
                        <td className="pr-2">{taxableAmt.toFixed(2)}</td>
                        {isOutState ? (
                          <td className="pr-2">{totalTax.toFixed(2)}</td>
                        ) : (
                          <>
                            <td className="pr-2">{(totalTax / 2).toFixed(2)}</td>
                            <td className="pr-2">{(totalTax / 2).toFixed(2)}</td>
                          </>
                        )}
                        <td>{totalTax.toFixed(2)}</td>
                      </tr>
                      <tr className="font-bold border-t-2 border-black">
                        <td className="pr-2">TOTAL</td>
                        <td className="pr-2">{taxableAmt.toFixed(2)}</td>
                        {isOutState ? (
                          <td className="pr-2">{totalTax.toFixed(2)}</td>
                        ) : (
                          <>
                            <td className="pr-2">{(totalTax / 2).toFixed(2)}</td>
                            <td className="pr-2">{(totalTax / 2).toFixed(2)}</td>
                          </>
                        )}
                        <td>{totalTax.toFixed(2)}</td>
                      </tr>
                    </>
                  ) : taxGroups ? (
                    <>
                      {taxGroups.map((group, idx) => (
                        <tr key={idx}>
                          <td className="pr-2">{group.percent}%</td>
                          <td className="pr-2">{group.taxableAmount.toFixed(2)}</td>
                          {isOutState ? (
                            <td className="pr-2">{group.igstAmount.toFixed(2)}</td>
                          ) : (
                            <>
                              <td className="pr-2">{group.cgstAmount.toFixed(2)}</td>
                              <td className="pr-2">{group.sgstAmount.toFixed(2)}</td>
                            </>
                          )}
                          <td>{(group.igstAmount || group.cgstAmount + group.sgstAmount).toFixed(2)}</td>
                        </tr>
                      ))}
                      <tr className="font-bold border-t-2 border-black">
                        <td className="pr-2">TOTAL</td>
                        <td className="pr-2">
                          {taxGroups.reduce((sum, group) => sum + group.taxableAmount, 0).toFixed(2)}
                        </td>
                        {isOutState ? (
                          <td className="pr-2">
                            {taxGroups.reduce((sum, group) => sum + group.igstAmount, 0).toFixed(2)}
                          </td>
                        ) : (
                          <>
                            <td className="pr-2">
                              {taxGroups.reduce((sum, group) => sum + group.cgstAmount, 0).toFixed(2)}
                            </td>
                            <td className="pr-2">
                              {taxGroups.reduce((sum, group) => sum + group.sgstAmount, 0).toFixed(2)}
                            </td>
                          </>
                        )}
                        <td>
                          {taxGroups.reduce((sum, group) => sum + (group.igstAmount || group.cgstAmount + group.sgstAmount), 0).toFixed(2)}
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td className="pr-2">{gstPercent}%</td>
                      <td className="pr-2">{taxableAmt.toFixed(2)}</td>
                      {isOutState ? (
                        <td className="pr-2">{(igstAmount || 0).toFixed(2)}</td>
                      ) : (
                        <>
                          <td className="pr-2">{(cgstAmount || 0).toFixed(2)}</td>
                          <td className="pr-2">{(sgstAmount || 0).toFixed(2)}</td>
                        </>
                      )}
                      <td>{totalTax.toFixed(2)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Amount in Words */}
            <div className="border-b-2 border-black p-2">
              <div className="font-bold text-xs">{displayTotalInWords}</div>
            </div>

            {/* Terms & Signature */}
            <div className="p-2 flex text-xs">
              <div className="w-1/2 pr-2">
                <div className="font-bold mb-1">Notes</div>
                <div className="text-xs space-y-1" style={{ whiteSpace: 'pre-wrap' }}>
                  {endingNote ? <div style={{ whiteSpace: 'pre-wrap' }}>{endingNote}</div> : <></>}
                  {paymentMode && (
                    <div className="mt-1 pt-1 border-t border-gray-300">
                      <div className="font-semibold">
                        Payment Mode: {paymentMode}
                      </div>
                      {bnplTransactionId && (
                        <div>
                          <span className="font-semibold">BNPL Trans. ID:</span> {bnplTransactionId}
                        </div>
                      )}
                      {bnplPaymentDate && (
                        <div>
                          <span className="font-semibold">BNPL Payment Date:</span> {bnplPaymentDate}
                        </div>
                      )}
                    </div>
                  )}
                  {remarks && remarks !== "NA" && (
                    <div className="mt-1">
                      <div className="font-semibold">Remarks: {remarks}</div>
                    </div>
                  )}
                  {salesmanName && (
                    <div className="mt-1">
                      <div className="font-semibold">
                        Salesman: {salesmanName}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="w-1/2 pl-2 text-right">
                <div className="mb-1">
                  <span className="font-bold">Receiver&apos;s Signature</span>
                  <span className="ml-2">:</span>
                </div>
                <div className="mt-8 mb-2 font-bold">for {companyName}</div>
                <div className="font-bold">Authorised Signatory</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @page {
          size: A4 portrait;
          margin: 10mm;
        }
        @media print {
          body {
            margin: 0;
            padding: 0;
            font-family: "Arial", sans-serif;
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
        @media screen {
          #invoice {
            font-family: "Arial", sans-serif;
          }
        }
      `}</style>
    </div>
  );
};
