/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
export const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Totals for any bill (sale, purchase, order, quotation, return), following the
 * same rules as the bill screens' own calculations.ts.
 */
export function computeDoc(doc: Row): Row {
  const inclusive = !!doc.isTaxInclusive;
  let sub = 0;
  let itemTax = 0;
  const items = ((doc.items as Row[]) || []).map((raw, i) => {
    const quantity = num(raw.quantity ?? raw.returnQuantity);
    const rate = num(raw.rate);
    const discountAmount = num(raw.discountAmount) || (rate * num(raw.discountPercent)) / 100;
    const unit = rate - discountAmount + (quantity ? num(raw.adjustment) / quantity : 0);
    const taxPercent = num(raw.taxPercent);
    const gross = unit * quantity;
    const taxAmount = inclusive ? gross - gross / (1 + taxPercent / 100) : (gross * taxPercent) / 100;
    const estimateAmount = (unit * num(raw.estimatePercent)) / 100;
    const totalAmount = (inclusive ? gross : gross + taxAmount) - estimateAmount * quantity;
    sub += totalAmount;
    itemTax += taxAmount;
    return {
      ...raw, id: raw.id || `${doc.id || "doc"}-i${i + 1}`, quantity, rate, discountAmount: r2(discountAmount),
      discountPercent: num(raw.discountPercent) || (rate ? r2((discountAmount / rate) * 100) : 0), adjustment: num(raw.adjustment), taxPercent,
      rateAfterDiscountAdjustment: r2(unit), taxAmount: r2(taxAmount), taxableAmount: r2(totalAmount - taxAmount), estimateAmount: r2(estimateAmount),
      totalAmount: r2(totalAmount), sequenceNumber: raw.sequenceNumber ?? i + 1, isActive: true,
    } as Row;
  });

  const discount = (key: string, base: number) => num(doc[`${key}Amount`]) || (base * num(doc[`${key}Percent`])) / 100;
  const b1 = discount("beforeTaxDiscount1", sub);
  const b2 = discount("beforeTaxDiscount2", sub - b1);
  const before = sub - b1 - b2 - num(doc.beforeTaxAdjustment) + num(doc.beforeTaxAddition);
  const billGst = inclusive ? (before * num(doc.gstPercent)) / 100 : 0;
  const a1 = discount("afterTaxDiscount1", before + billGst);
  const a2 = discount("afterTaxDiscount2", before + billGst - a1);
  const after = before + billGst - a1 - a2 - num(doc.afterTaxAdjustment) + num(doc.afterTaxAddition);
  const totalAmount = r2(num(doc.billTotal) || after + num(doc.freightAmount));
  const tax = r2(itemTax + billGst);
  const igst = doc.gstType === "IGST";
  const paidAmount = r2(num(doc.paidAmount));
  const netAmount = r2(totalAmount - num(doc.returnAmountApplied));
  const balanceAmount = Math.max(0, r2(netAmount - paidAmount));

  return {
    items, beforeTaxSubTotal: r2(sub), beforeTaxDiscount1Amount: r2(b1), beforeTaxDiscount2Amount: r2(b2),
    afterTaxDiscount1Amount: r2(a1), afterTaxDiscount2Amount: r2(a2),
    taxAmount: tax, cgstAmount: igst ? 0 : r2(tax / 2), sgstAmount: igst ? 0 : r2(tax - r2(tax / 2)), igstAmount: igst ? tax : 0,
    totalAmount, netAmount, paidAmount, balanceAmount, isFullyPaid: balanceAmount <= 0.5,
    paymentStatus: balanceAmount <= 0.5 ? "paid" : paidAmount > 0 ? "partial" : "unpaid",
  };
}
