"use client";

import React from "react";
import Image from "next/image";
import { InvoiceTemplateProps } from "./types";
import { numberToWords } from "./utils/numberToWords";

// Type for invoice item based on InvoiceTemplateProps, extended with all possible fields
type InvoiceItem = NonNullable<InvoiceTemplateProps["items"]>[number] & {
  profitAmount?: number;
  estimatePercent?: number;
  manufactureDate?: string;
  expiryDate?: string;
};

export const Template1: React.FC<InvoiceTemplateProps> = ({
  companyName = "",
  companyAddress = "",
  companyPhone = "",
  companyEmail = "",
  companyGstin,
  companyLogo,
  primaryColor,
  orientation,
  invoiceTextSize,
  endingNote,
  visibleColumns = ["itemName", "qty", "rate", "totalAmount"],
  invoiceNumber = "",
  invoiceDate,
  customerName = "",
  customerAddress = "",
  customerGstin = "",
  customerShippingAddress,
  items = [],
  subTotal = 0,

  total = 0,
  paymentMade = 0.0,
  balanceDue = 0,
  totalInWords = "",
  // Tax-related fields
  cgstAmount = 0.0,
  sgstAmount = 0.0,
  igstAmount = 0.0,
  gstPercent = 0.0,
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
  gstType = "inState",
  bnplTransactionId,
  bnplPaymentDate,
  paymentMode,
  remarks,
  documentTitle = "TAX INVOICE",
}) => {
  // Check if there are any before-tax adjustments
  const hasBeforeTaxAdjustments =
    (beforeTaxDiscount1 || 0) > 0 ||
    (beforeTaxDiscount2 || 0) > 0 ||
    (beforeTaxAdjustment || 0) !== 0 ||
    (beforeTaxAddition || 0) > 0;

  // Calculate base without tax for before-tax adjustments (Tax Inclusive mode)
  const baseTotalWithoutTax = isTaxInclusive
    ? items.reduce((sum, item) => {
      // Special case: Tax Inclusive with Global GST
      if (gstPercent && gstPercent > 0) {
        // Use rate × quantity (like tax-exclusive)
        const rate = Number(item.rate) || 0;
        const quantity = Number(item.quantity) || 0;
        return sum + (rate * quantity);
      }

      // Normal case: Tax Inclusive without Global GST
      const itemTaxPercent = Number(item.taxPercent) || 0;
      const itemAmount = Number(item.amount) || 0;
      // Extract base without tax from item amount (use item-level tax, not bill-level gstPercent)
      const itemBaseWithoutTax = itemTaxPercent > 0
        ? itemAmount / (1 + itemTaxPercent / 100)
        : itemAmount;
      return sum + itemBaseWithoutTax;
    }, 0)
    : Number(subTotal || 0);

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
      percent: parseFloat(percent),
      ...data,
    }));

    return result.length > 0 ? result : null;
  }, [items, isTaxInclusive, gstPercent, gstType]);

  // Set defaults for optional fields
  const defaultPrimaryColor = primaryColor || "#4F46E5";
  const defaultOrientation = orientation || "portrait";
  const defaultInvoiceTextSize = invoiceTextSize || "medium";

  const isPortrait = defaultOrientation === "portrait";
  const textSizeClass =
    defaultInvoiceTextSize === "small"
      ? "text-xs"
      : defaultInvoiceTextSize === "large"
        ? "text-lg"
        : "text-sm";

  // Calculate totalInWords dynamically if not provided
  const displayTotalInWords = totalInWords || numberToWords(Number(total || 0));

  // Helper function to format date (handles ISO strings and Date objects)
  const formatDate = (date: string | Date | undefined): string => {
    if (!date) return "";

    try {
      const dateObj = typeof date === "string" ? new Date(date) : date;
      // Check if date is valid
      if (isNaN(dateObj.getTime())) {
        return "";
      }
      // Format as DD/MM/YYYY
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

  const bnplInfo = React.useMemo(() => {
    if (!bnplTransactionId && !bnplPaymentDate) return null;
    return (
      <div className="mt-2 pt-2 border-t border-gray-200">
        <p className={`${textSizeClass} text-gray-700`}>
          <span className="font-semibold text-gray-900">BNPL Details:</span>
        </p>
        {bnplTransactionId && (
          <p className={`${textSizeClass} text-gray-700`}>
            ID: {bnplTransactionId}
          </p>
        )}
        {bnplPaymentDate && (
          <p className={`${textSizeClass} text-gray-700`}>
            Payment Date: {bnplPaymentDate}
          </p>
        )}
      </div>
    );
  }, [bnplTransactionId, bnplPaymentDate, textSizeClass]);

  // Determine ordered columns based on API order or fallback to visibleColumns
  // visibleColumns comes from printTableColumns (Invoice Table Columns) - this is the primary source
  // visibleColumns already contains the columns in the user's selection order
  const getOrderedColumns = (): string[] => {
    // visibleColumns is the primary source - it comes from printTableColumns (Invoice Table Columns)
    // visibleColumns already maintains the selection order, so use it directly
    // For Invoice Table Columns, we should NOT use salesInvoiceItemColumnVisibility for ordering
    // as that's for Sales Table Columns, not Invoice Table Columns
    if (!visibleColumns || visibleColumns.length === 0) {
      return [];
    }

    // Always use visibleColumns as-is - it already has the correct selection order
    // salesInvoiceItemColumnVisibility is for Sales Table Columns, not Invoice Table Columns
    return visibleColumns;
  };

  const orderedColumns = getOrderedColumns();

  // Helper function to get column header label
  const getColumnHeader = (columnKey: string): string => {
    const headers: Record<string, string> = {
      itemName: "Item & Description",
      itemCode: "Item Code",
      barcode: "Barcode",
      hsn: "HSN Code",
      unit: "Unit",
      qty: "Qty",
      rate: "Rate",
      sRate: documentTitle?.toUpperCase() === "PURCHASE RETURN" ? "P. Rate" : "S. Rate",
      mrp: "MRP",
      estAmount: "Est. Amount",
      discountPct: "Discount %",
      discountAmount: "Discount Amt",
      adjustment: "Adjustment",
      taxPct: "Tax %",
      totalAmount: "Amount",
      profitAmount: "Profit Amount",
      estimatePercent: "Estimate %",
      manufactureDate: "Manufacture Date",
      expiryDate: "Expiry Date",
    };
    return headers[columnKey] || columnKey;
  };

  // Helper function to get column alignment
  const getColumnAlignment = (columnKey: string): string => {
    const rightAlignColumns = [
      "qty",
      "rate",
      "sRate",
      "mrp",
      "estAmount",
      "discountPct",
      "discountAmount",
      "adjustment",
      "taxPct",
      "totalAmount",
      "profitAmount",
      "estimatePercent",
    ];
    if (rightAlignColumns.includes(columnKey)) return "text-right";
    if (columnKey === "unit") return "text-center";
    return "text-left";
  };

  // Helper function to render column cell value
  const renderColumnCell = (
    columnKey: string,
    item: InvoiceItem
  ): React.ReactNode => {
    switch (columnKey) {
      case "itemName":
        return item.itemName;
      case "itemCode":
        return item.itemCode || "CODE001";
      case "barcode":
        return item.barcode || "123456789";
      case "hsn":
        return item.hsnCode || "12345678";
      case "unit":
        return item.unit || "PCS";
      case "qty":
        return Number(item.quantity).toFixed(2);
      case "rate":
        return `₹${Number(item.rate).toFixed(2)}`;
      case "sRate":
        return `₹${Number(item.sRate || item.rate).toFixed(2)}`;
      case "mrp":
        return `₹${Number(item.mrp || item.rate * 1.2).toFixed(2)}`;
      case "estAmount":
        return `₹${Number(item.estAmount || item.amount).toFixed(2)}`;
      case "discountPct":
        return `${Number(item.discountPct || 0).toFixed(2)}%`;
      case "discountAmount":
        return `₹${Number(item.discountAmount || 0).toFixed(2)}`;
      case "adjustment":
        return `₹${Number(item.adjustment || 0).toFixed(2)}`;
      case "taxPct":
        return `${Number(item.taxPercent || 0).toFixed(2)}%`;
      case "totalAmount":
        return `₹${Number(item.amount).toFixed(2)}`;
      case "profitAmount":
        return `₹${Number(item.profitAmount || 0).toFixed(2)}`;
      case "estimatePercent":
        return `${Number(item.estimatePercent || 0).toFixed(2)}%`;
      case "manufactureDate":
        return item.manufactureDate || "-";
      case "expiryDate":
        return item.expiryDate || "-";
      default:
        return "-";
    }
  };

  return (
    <div
      className={`invoice-template template1 ${isPortrait ? "portrait" : "landscape"
        } bg-white`}
      style={{
        fontFamily: "DM Sans",
        color: "#000",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        fontSize: isPortrait ? "0.7rem" : "0.65rem",
        padding: isPortrait ? "0.75rem" : "0.5rem",
        overflow: "hidden",
      }}
    >
      {/* Header Section */}
      <div className="flex justify-between items-start mb-3">
        {/* Left: Logo and Company Info */}
        <div className="flex-1">
          {companyLogo && (
            <div className="mb-2">
              <Image
                src={companyLogo}
                alt="Company Logo"
                width={120}
                height={40}
                className="h-10 w-auto object-contain"
              />
            </div>
          )}
          {companyName && (
            <h2
              className="text-base font-bold mb-1"
              style={{ color: defaultPrimaryColor }}
            >
              {companyName}
            </h2>
          )}
          {companyAddress && (
            <p className={`${textSizeClass} text-gray-700 mb-1`}>
              {companyAddress}
            </p>
          )}
          {companyPhone && (
            <p className={`${textSizeClass} text-gray-700 mb-1`}>
              Phone: {companyPhone}
            </p>
          )}
          {companyEmail && (
            <p className={`${textSizeClass} text-gray-700 mb-1`}>
              Email: {companyEmail}
            </p>
          )}
          {companyGstin && (
            <p className={`${textSizeClass} text-gray-700`}>
              GSTIN: {companyGstin}
            </p>
          )}
        </div>

        {/* Right: Invoice Title */}
        <div className="text-right">
          <h1
            className="text-xl font-bold mb-2"
            style={{ color: defaultPrimaryColor }}
          >
            {documentTitle}
          </h1>
        </div>
      </div>

      {/* Invoice Details and Bill To Section */}
      <div className="grid grid-cols-2 gap-4 mb-3">
        {/* Left: Invoice Details */}
        <div>
          <div>
            <p><span className="italic font-medium">Remarks:</span> <span className="italic">{remarks}</span></p>
            <p><span className="font-medium">Payment Mode :</span> {paymentMode}</p>
            {bnplTransactionId && (
              <p><span className="font-medium">BNPL Trans. ID :</span> {bnplTransactionId}</p>
            )}
            {bnplPaymentDate && (
              <p><span className="font-medium">BNPL Payment Date :</span> {bnplPaymentDate}</p>
            )}
          </div>
          <div className="mb-4">
            <p className={`${textSizeClass} mb-1`}>
              <span className="font-semibold">Invoice Number:</span>{" "}
              {invoiceNumber}
            </p>
            <p className={`${textSizeClass} mb-1`}>
              <span className="font-semibold">Invoice Date:</span>{" "}
              {formattedInvoiceDate}
            </p>
            <p className={`${textSizeClass} mb-1`}>
              <span className="font-semibold">Terms:</span> Due on Receipt
            </p>
            <p className={`${textSizeClass} mb-1`}>
              <span className="font-semibold">Due Date:</span>{" "}
              {formattedInvoiceDate}
            </p>
            <p className={`${textSizeClass}`}>
              <span className="font-semibold">P.O.#:</span> 6747
            </p>
          </div>

          {/* Bill To */}
          <div>
            <h3 className="font-bold mb-2" style={{ color: primaryColor }}>
              Bill To
            </h3>
            {customerName && (
              <p className={`${textSizeClass} mb-1 font-semibold`}>
                {customerName}
              </p>
            )}
            {customerAddress && (
              <p className={`${textSizeClass} text-gray-700`}>
                {customerAddress}
              </p>
            )}
            {customerGstin && (
              <p className={`${textSizeClass} text-gray-700`}>
                GSTIN: {customerGstin}
              </p>
            )}
            {paymentMode && (
              <p className={`${textSizeClass} text-gray-700 mt-2`}>
                <span className="font-semibold text-gray-900">Payment Mode:</span> {paymentMode}
              </p>
            )}
            {bnplInfo}
          </div>
        </div>

        {/* Right: Ship To */}
        <div>
          <h3 className="font-bold mb-2" style={{ color: primaryColor }}>
            Ship To
          </h3>
          {customerName && (
            <p className={`${textSizeClass} mb-1 font-semibold`}>
              {customerName}
            </p>
          )}
          {customerShippingAddress ? (
            <p className={`${textSizeClass} text-gray-700`}>
              {customerShippingAddress}
            </p>
          ) : (
            customerAddress && (
              <p className={`${textSizeClass} text-gray-700`}>
                {customerAddress}
              </p>
            )
          )}
          {customerGstin && (
            <p className={`${textSizeClass} text-gray-700`}>
              GSTIN: {customerGstin}
            </p>
          )}
        </div>
      </div>

      {/* Items Table */}
      <div className="mb-3 flex-1 min-h-0">
        <table className="w-full border-collapse">
          <thead>
            <tr
              className="border-b-2"
              style={{
                borderColor: defaultPrimaryColor,
                backgroundColor: `${defaultPrimaryColor}15`,
              }}
            >
              <th className="text-left py-1 px-1.5 font-semibold">#</th>
              {orderedColumns.map((columnKey) => (
                <th
                  key={columnKey}
                  className={`${getColumnAlignment(
                    columnKey
                  )} py-1 px-1.5 font-semibold`}
                >
                  {getColumnHeader(columnKey)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index} className="border-b">
                <td className="py-1 px-1.5">{index + 1}</td>
                {orderedColumns.map((columnKey) => (
                  <td
                    key={columnKey}
                    className={`${getColumnAlignment(columnKey)} py-1 px-1.5`}
                  >
                    {renderColumnCell(columnKey, item)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Financial Summary and Total in Words */}
      <div className="grid grid-cols-2 gap-4 mb-3">
        {/* Left: Total in Words and Notes */}
        <div>
          {displayTotalInWords && (
            <p className={`${textSizeClass} italic mb-2 text-gray-700`}>
              <span className="font-semibold">Total In Words:</span>{" "}
              {displayTotalInWords}
            </p>
          )}
          {endingNote && (
            <div className="mb-2" style={{ whiteSpace: 'pre-wrap' }}>
              <h4 className="font-semibold mb-0.5 text-xs">Notes:</h4>
              <p className={`${textSizeClass} text-gray-700`} style={{ whiteSpace: 'pre-wrap' }}>{endingNote}</p>
            </div>
          )}
        </div>

        {/* Right: Financial Summary */}
        <div className="text-right">
          <div className="space-y-1 mb-2">
            <div className="flex justify-between">
              <span className={`${textSizeClass} font-semibold`}>
                Sub Total:
              </span>
              <span className={`${textSizeClass} ml-4`}>
                ₹{Number(isTaxInclusive && hasBeforeTaxAdjustments ? baseTotalWithoutTax : subTotal).toFixed(2)}
              </span>
            </div>

            {/* Before Tax Section */}
            {(Number(beforeTaxDiscount1) || 0) > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Before Tax Discount 1:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{Number(beforeTaxDiscount1).toFixed(2)}
                </span>
              </div>
            )}
            {(Number(beforeTaxDiscount2) || 0) > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Before Tax Discount 2:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{Number(beforeTaxDiscount2).toFixed(2)}
                </span>
              </div>
            )}
            {(Number(beforeTaxAdjustment) || 0) !== 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Before Tax Adjustment:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  {Number(beforeTaxAdjustment) > 0 ? "(+)" : "(-)"} ₹
                  {Math.abs(Number(beforeTaxAdjustment)).toFixed(2)}
                </span>
              </div>
            )}
            {(Number(beforeTaxAddition) || 0) > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Before Tax Addition:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (+) ₹{Number(beforeTaxAddition).toFixed(2)}
                </span>
              </div>
            )}

            {/* Tax Section */}
            {taxGroups ? (
              <div className="space-y-2 mb-2">
                {taxGroups.map((group, idx) => (
                  <div key={idx} className="border-b border-gray-100 pb-2 last:border-0 last:pb-0">
                    <div className="flex justify-between font-bold text-[10px] mb-1">
                      <span>GST @ {Number(group.percent).toFixed(2)}% on ₹{Number(group.taxableAmount).toFixed(2)}</span>
                    </div>
                    {gstType === "outState" ? (
                      <div className="flex justify-between">
                        <span className={`${textSizeClass} italic`}>
                          Add : IGST @ {Number(group.percent).toFixed(2)} %
                        </span>
                        <span className={`${textSizeClass} ml-4`}>
                          ₹{Number(group.igstAmount).toFixed(2)}
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between">
                          <span className={`${textSizeClass} italic`}>
                            Add : CGST @ {(Number(group.percent) / 2).toFixed(2)} %
                          </span>
                          <span className={`${textSizeClass} ml-4`}>
                            ₹{Number(group.cgstAmount).toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className={`${textSizeClass} italic`}>
                            Add : SGST @ {(Number(group.percent) / 2).toFixed(2)} %
                          </span>
                          <span className={`${textSizeClass} ml-4`}>
                            ₹{Number(group.sgstAmount).toFixed(2)}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <>
                {(Number(cgstAmount) || 0) > 0 && (
                  <div className="flex justify-between">
                    <span className={`${textSizeClass} font-semibold`}>
                      CGST Amount:
                    </span>
                    <span className={`${textSizeClass} ml-4`}>
                      ₹{Number(cgstAmount).toFixed(2)}
                    </span>
                  </div>
                )}
                {(Number(sgstAmount) || 0) > 0 && (
                  <div className="flex justify-between">
                    <span className={`${textSizeClass} font-semibold`}>
                      SGST Amount:
                    </span>
                    <span className={`${textSizeClass} ml-4`}>
                      ₹{Number(sgstAmount).toFixed(2)}
                    </span>
                  </div>
                )}
                {(Number(igstAmount) || 0) > 0 && (
                  <div className="flex justify-between">
                    <span className={`${textSizeClass} font-semibold`}>
                      IGST Amount:
                    </span>
                    <span className={`${textSizeClass} ml-4`}>
                      ₹{Number(igstAmount).toFixed(2)}
                    </span>
                  </div>
                )}
                {(Number(gstPercent) || 0) > 0 && (
                  <div className="flex justify-between">
                    <span className={`${textSizeClass} font-semibold`}>GST:</span>
                    <span className={`${textSizeClass} ml-4`}>{Number(gstPercent).toFixed(2)}%</span>
                  </div>
                )}
              </>
            )}

            {/* Total Tax Amount Row - Only shown if there are taxes */}
            {(Number(cgstAmount) > 0 || Number(sgstAmount) > 0 || Number(igstAmount) > 0 || Number(gstPercent) > 0) && (
              <>
                <div className="flex justify-between border-t border-gray-200 mt-1 pt-1 font-bold text-xs">
                  <span className="uppercase">Total Tax Amount:</span>
                  <span>₹{Number(igstAmount || (Number(cgstAmount) || 0) + (Number(sgstAmount) || 0)).toFixed(2)}</span>
                </div>

                {/* After Tax Total Amount Row */}
                <div className="flex justify-between mt-1 pt-1 font-bold">
                  <span className={textSizeClass}>After Tax Total Amount:</span>
                  <span className={textSizeClass}>
                    ₹{(() => {
                      const taxAmt = Number(igstAmount || (Number(cgstAmount) || 0) + (Number(sgstAmount) || 0));
                      // Calculate taxable amount (subTotal after before-tax adjustments)
                      const taxableAmount = Number(isTaxInclusive && hasBeforeTaxAdjustments ? baseTotalWithoutTax : subTotal)
                        - (Number(beforeTaxDiscount1) || 0)
                        - (Number(beforeTaxDiscount2) || 0)
                        - (Number(beforeTaxAdjustment) || 0)
                        + (Number(beforeTaxAddition) || 0);
                      return Number(taxableAmount + taxAmt).toFixed(2);
                    })()}
                  </span>
                </div>
              </>
            )}

            {/* After Tax Section */}
            {(Number(afterTaxDiscount1) || 0) > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  After Tax Discount 1:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{Number(afterTaxDiscount1).toFixed(2)}
                </span>
              </div>
            )}
            {(Number(afterTaxDiscount2) || 0) > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  After Tax Discount 2:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{Number(afterTaxDiscount2).toFixed(2)}
                </span>
              </div>
            )}
            {(Number(afterTaxAdjustment) || 0) !== 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  After Tax Adjustment:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{Math.abs(Number(afterTaxAdjustment)).toFixed(2)}
                </span>
              </div>
            )}
            {(Number(afterTaxAddition) || 0) > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  After Tax Addition:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (+) ₹{Number(afterTaxAddition).toFixed(2)}
                </span>
              </div>
            )}
            {(Number(freightAmount) || 0) > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Freight Amount:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  ₹{Number(freightAmount).toFixed(2)}
                </span>
              </div>
            )}

            <div
              className="flex justify-between pt-2 border-t-2"
              style={{ borderColor: defaultPrimaryColor }}
            >
              <span className={`${textSizeClass} font-bold`}>Total:</span>
              <span
                className={`${textSizeClass} ml-4 font-bold`}
                style={{ color: defaultPrimaryColor }}
              >
                ₹{Number(total).toFixed(2)}
              </span>
            </div>
            {paymentMade !== undefined && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Payment Made:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{Number(paymentMade).toFixed(2)}
                </span>
              </div>
            )}
            <div
              className="flex justify-between pt-2 border-t-2"
              style={{ borderColor: defaultPrimaryColor }}
            >
              <span className={`${textSizeClass} font-bold`}>Balance Due:</span>
              <span
                className={`${textSizeClass} ml-4 font-bold`}
                style={{ color: defaultPrimaryColor }}
              >
                ₹{Number(balanceDue).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Signature */}
      <div className="mt-2 text-right">
        <div
          className="border-t-2 pt-2 inline-block"
          style={{ borderColor: defaultPrimaryColor }}
        >
          <p className={`${textSizeClass} font-semibold`}>
            Authorized Signature
          </p>
        </div>
      </div>
    </div>
  );
};
