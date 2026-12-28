"use client";

import React from "react";
import Image from "next/image";
import { InvoiceTemplateProps } from "./types";
import { numberToWords } from "./utils/numberToWords";

// Type for invoice item based on InvoiceTemplateProps, extended with all possible fields
type InvoiceItem = NonNullable<InvoiceTemplateProps["items"]>[number] & {
  itemCode?: string;
  barcode?: string;
  hsnCode?: string;
  unit?: string;
  sRate?: number;
  mrp?: number;
  estAmount?: number;
  discountPct?: number;
  discountAmount?: number;
  adjustment?: number;
  taxPercent?: number;
  profitAmount?: number;
  estimatePercent?: number;
  manufactureDate?: string;
  expiryDate?: string;
};

export const Template1: React.FC<InvoiceTemplateProps> = ({
  companyName = "Company Name",
  companyAddress = "123 Business Street, City, State 12345, Country",
  companyPhone = "+1-234-567-8900",
  companyEmail = "contact@company.com",
  companyGstin,
  companyLogo,
  primaryColor,
  orientation,
  invoiceTextSize,
  endingNote,
  visibleColumns = ["itemName", "qty", "rate", "totalAmount"],
  invoiceNumber = "INV-00001",
  invoiceDate = new Date().toLocaleDateString("en-GB"),
  customerName = "",
  customerAddress = "",
  items = [
    { itemName: "Sample Product", quantity: 2.0, rate: 150.0, amount: 300.0 },
  ],
  subTotal = 300.0,
  adjustment = 0.0,
  total = 300.0,
  paymentMade = 0.0,
  balanceDue = 300.0,
  totalInWords = "Three Hundred Only",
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
}) => {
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
  const displayTotalInWords = totalInWords || numberToWords(total);

  // Helper function to format date (handles ISO strings and Date objects)
  const formatDate = (date: string | Date | undefined): string => {
    if (!date) return new Date().toLocaleDateString("en-GB");

    try {
      const dateObj = typeof date === "string" ? new Date(date) : date;
      // Check if date is valid
      if (isNaN(dateObj.getTime())) {
        return new Date().toLocaleDateString("en-GB");
      }
      // Format as DD/MM/YYYY
      return dateObj.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return new Date().toLocaleDateString("en-GB");
    }
  };

  const formattedInvoiceDate = formatDate(invoiceDate);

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
      sRate: "S. Rate",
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
        return item.quantity.toFixed(2);
      case "rate":
        return `₹${item.rate.toFixed(2)}`;
      case "sRate":
        return `₹${(item.sRate || item.rate).toFixed(2)}`;
      case "mrp":
        return `₹${(item.mrp || item.rate * 1.2).toFixed(2)}`;
      case "estAmount":
        return `₹${(item.estAmount || item.amount).toFixed(2)}`;
      case "discountPct":
        return `${(item.discountPct || 0).toFixed(2)}%`;
      case "discountAmount":
        return `₹${(item.discountAmount || 0).toFixed(2)}`;
      case "adjustment":
        return `₹${(item.adjustment || 0).toFixed(2)}`;
      case "taxPct":
        return `${(item.taxPercent || 0).toFixed(2)}%`;
      case "totalAmount":
        return `₹${item.amount.toFixed(2)}`;
      case "profitAmount":
        return `₹${(item.profitAmount || 0).toFixed(2)}`;
      case "estimatePercent":
        return `${(item.estimatePercent || 0).toFixed(2)}%`;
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
      className={`invoice-template template1 ${
        isPortrait ? "portrait" : "landscape"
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
            TAX INVOICE
          </h1>
        </div>
      </div>

      {/* Invoice Details and Bill To Section */}
      <div className="grid grid-cols-2 gap-4 mb-3">
        {/* Left: Invoice Details */}
        <div>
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
          </div>
        </div>

        {/* Right: Empty for now, can add additional info */}
        <div></div>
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
            <div className="mb-2">
              <h4 className="font-semibold mb-0.5 text-xs">Notes:</h4>
              <p className={`${textSizeClass} text-gray-700`}>{endingNote}</p>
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
                ₹{subTotal.toFixed(2)}
              </span>
            </div>

            {/* Before Tax Section */}
            {beforeTaxDiscount1 > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Before Tax Discount 1:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{beforeTaxDiscount1.toFixed(2)}
                </span>
              </div>
            )}
            {beforeTaxDiscount2 > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Before Tax Discount 2:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{beforeTaxDiscount2.toFixed(2)}
                </span>
              </div>
            )}
            {beforeTaxAdjustment !== 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Before Tax Adjustment:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  {beforeTaxAdjustment > 0 ? "(+)" : "(-)"} ₹
                  {Math.abs(beforeTaxAdjustment).toFixed(2)}
                </span>
              </div>
            )}
            {beforeTaxAddition > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Before Tax Addition:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (+) ₹{beforeTaxAddition.toFixed(2)}
                </span>
              </div>
            )}

            {/* Tax Section */}
            {cgstAmount > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  CGST Amount:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  ₹{cgstAmount.toFixed(2)}
                </span>
              </div>
            )}
            {sgstAmount > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  SGST Amount:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  ₹{sgstAmount.toFixed(2)}
                </span>
              </div>
            )}
            {igstAmount > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  IGST Amount:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  ₹{igstAmount.toFixed(2)}
                </span>
              </div>
            )}
            {gstPercent > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>GST:</span>
                <span className={`${textSizeClass} ml-4`}>{gstPercent}%</span>
              </div>
            )}

            {/* After Tax Section */}
            {afterTaxDiscount1 > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  After Tax Discount 1:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{afterTaxDiscount1.toFixed(2)}
                </span>
              </div>
            )}
            {afterTaxDiscount2 > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  After Tax Discount 2:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{afterTaxDiscount2.toFixed(2)}
                </span>
              </div>
            )}
            {afterTaxAdjustment !== 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  After Tax Adjustment:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{Math.abs(afterTaxAdjustment).toFixed(2)}
                </span>
              </div>
            )}
            {afterTaxAddition > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  After Tax Addition:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (+) ₹{afterTaxAddition.toFixed(2)}
                </span>
              </div>
            )}
            {freightAmount > 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Freight Amount:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  ₹{freightAmount.toFixed(2)}
                </span>
              </div>
            )}

            {/* Legacy adjustment field (kept for backward compatibility) */}
            {adjustment !== undefined && adjustment !== 0 && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Adjustment:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  ₹{adjustment.toFixed(2)}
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
                ₹{total.toFixed(2)}
              </span>
            </div>
            {paymentMade !== undefined && (
              <div className="flex justify-between">
                <span className={`${textSizeClass} font-semibold`}>
                  Payment Made:
                </span>
                <span className={`${textSizeClass} ml-4`}>
                  (-) ₹{paymentMade.toFixed(2)}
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
                ₹{balanceDue.toFixed(2)}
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
