import { SaleItem } from "../types/saleTypes";

export interface CalculationResult {
  subTotal: number; // Display subtotal from base items
  baseTotal: number; // Items total with item-level taxes (for discount calculations)
  baseTotalWithoutTax: number; // Base total WITHOUT tax (for before-tax adjustments in tax inclusive mode)
  beforeTaxTotal: number;
  afterTaxTotal: number;
  totalBillAmount: number; // Final total (equals sum of S.Rate × Qty for all items)
  distributedTotal: number; // Sum of table Total Amounts (S.Rate × Qty)
}

// Helper: Calculate discount percent from discount amount
export const calculateDiscountPercent = (
  rate: number,
  discountAmount: number
): number => {
  if (rate === 0) return 0;
  return (discountAmount / rate) * 100;
};

// Helper: Calculate discount amount from discount percent
export const calculateDiscountAmount = (
  rate: number,
  discountPercent: number
): number => {
  return (rate * discountPercent) / 100;
};

// Helper: Calculate tax percent from tax amount
export const calculateTaxPercent = (
  rateAfterDiscAdj: number,
  quantity: number,
  taxAmount: number
): number => {
  const base = rateAfterDiscAdj * quantity;
  if (base === 0) return 0;
  return (taxAmount / base) * 100;
};

// Helper: Calculate tax amount from tax percent
export const calculateTaxAmountFromPercent = (
  rateAfterDiscAdj: number,
  quantity: number,
  taxPercent: number
): number => {
  return (rateAfterDiscAdj * quantity * taxPercent) / 100;
};

// Helper: Calculate estimate percent from estimate amount
export const calculateEstimatePercent = (
  rateAfterDiscAdj: number,
  quantity: number,
  estimateAmount: number
): number => {
  // Treat estimateAmount as per-unit margin; compute percent against unit rate
  const base = rateAfterDiscAdj;
  if (base === 0) return 0;
  return (estimateAmount / base) * 100;
};

// Helper: Calculate estimate amount from estimate percent
export const calculateEstimateAmountFromPercent = (
  rateAfterDiscAdj: number,
  quantity: number,
  estimatePercent: number
): number => {
  // Return per-unit margin (not multiplied by quantity)
  return (rateAfterDiscAdj * estimatePercent) / 100;
};

export const calculateItemPRate = (item: SaleItem): number => {
  const rate = item.rate || 0;
  const discountAmount = item.discountAmount || 0;
  const quantity = item.quantity || 0;
  const adjustment = item.adjustment || 0;

  // backend adds flat adjustment: total = rate * qty - discount + adjustment
  // so per-unit adjustment = adjustment / quantity
  const perUnitAdjustment = quantity > 0 ? adjustment / quantity : 0;

  return rate - discountAmount + perUnitAdjustment;
};

export const calculateRateAfterDiscAdj = (item: SaleItem): number => {
  return calculateItemPRate(item);
};

export const calculateTaxAmount = (
  item: SaleItem,
  isTaxInclusive: boolean = false
): number => {
  const rateAfterDiscAdj = calculateRateAfterDiscAdj(item);
  const quantity = item.quantity || 0;
  const taxPercent = item.taxPercent || 0;

  if (isTaxInclusive) {
    // When tax inclusive: Total = 299, Tax% = 5%
    // Base = Total / (1 + Tax%) = 299 / 1.05 = 284.76
    // Tax = Total - Base = 299 - 284.76 = 14.24
    const totalWithTax = rateAfterDiscAdj * quantity;
    const base = totalWithTax / (1 + taxPercent / 100);
    return totalWithTax - base;
  } else {
    // When tax exclusive: Base = 299, Tax% = 5%
    // Tax = Base * Tax% = 299 * 0.05 = 14.95
    // Total = Base + Tax = 299 + 14.95 = 313.95
    return (rateAfterDiscAdj * quantity * taxPercent) / 100;
  }
};

export const calculateEstimateAmount = (item: SaleItem): number => {
  const rateAfterDiscAdj = calculateRateAfterDiscAdj(item);
  const estimatePercent = item.estimatePercent || 0;
  // Return per-unit margin amount
  return (rateAfterDiscAdj * estimatePercent) / 100;
};

export const calculatePurchaseCost = (
  item: SaleItem,
  isTaxInclusive: boolean = false
): number => {
  const rateAfterDiscAdj = calculateRateAfterDiscAdj(item);
  const taxAmount = calculateTaxAmount(item, isTaxInclusive);
  const quantity = item.quantity || 0;

  if (isTaxInclusive) {
    // When inclusive, the rate already includes tax
    return rateAfterDiscAdj;
  } else {
    // When exclusive, add tax to the rate
    return rateAfterDiscAdj + taxAmount / (quantity || 1);
  }
};

export const calculatePurchaseAmount = (
  item: SaleItem,
  isTaxInclusive: boolean = false
): number => {
  const rateAfterDiscAdj = calculateRateAfterDiscAdj(item);
  const quantity = item.quantity || 0;
  const taxAmount = calculateTaxAmount(item, isTaxInclusive);

  if (isTaxInclusive) {
    // When inclusive, total = rate * qty (tax already in rate)
    return rateAfterDiscAdj * quantity;
  } else {
    // When exclusive, total = (rate * qty) + tax
    return rateAfterDiscAdj * quantity + taxAmount;
  }
};

export const calculateBilledAmount = (item: SaleItem): number => {
  const billedCost = item.billedCost || 0;
  const quantity = item.quantity || 0;

  return billedCost * quantity;
};

export const calculateSaleAmount = (item: SaleItem): number => {
  const salePrice = item.salePrice || 0;
  const quantity = item.quantity || 0;

  return salePrice * quantity;
};

export const calculateProfitAmount = (
  item: SaleItem,
  isTaxInclusive: boolean = false
): number => {
  const saleAmount = calculateSaleAmount(item);
  const purchaseAmount = calculatePurchaseAmount(item, isTaxInclusive);

  return saleAmount - purchaseAmount;
};

export const recalculateItem = (
  item: SaleItem,
  isTaxInclusive: boolean = false
): SaleItem => {
  return {
    ...item,
    pRate: calculateItemPRate(item),
    rateAfterDiscAdj: calculateRateAfterDiscAdj(item),
    taxAmount: calculateTaxAmount(item, isTaxInclusive),
    estimateAmount: calculateEstimateAmount(item),
    purchaseCost: calculatePurchaseCost(item, isTaxInclusive),
    purchaseAmount: calculatePurchaseAmount(item, isTaxInclusive),
    billedAmount: calculateBilledAmount(item),
    saleAmount: calculateSaleAmount(item),
    profitAmount: calculateProfitAmount(item, isTaxInclusive),
  };
};

// Helper: Calculate bill-level discount percent from amount
export const calculateBillDiscountPercent = (
  baseAmount: number,
  discountAmount: number
): number => {
  if (baseAmount === 0) return 0;
  return (discountAmount / baseAmount) * 100;
};

// Helper: Calculate bill-level discount amount from percent
export const calculateBillDiscountAmount = (
  baseAmount: number,
  discountPercent: number
): number => {
  return (baseAmount * discountPercent) / 100;
};

export const calculateTotals = (
  items: SaleItem[],
  isTaxInclusive: boolean,
  beforeTaxDiscount1: number,
  beforeTaxDiscount2: number,
  beforeTaxAdjustment: number,
  beforeTaxAddition: number,
  gstPercent: number,
  afterTaxDiscount1: number,
  afterTaxDiscount2: number,
  afterTaxAdjustment: number,
  afterTaxAddition: number,
  freightAmount: number
): CalculationResult => {
  // Calculate subtotal for display and base total for calculations
  // Both use ONLY table items (no bill-level adjustments yet)
  let subTotal = 0;
  let baseTotal = 0;

  items.forEach((item) => {
    // Use rateAfterDiscAdj (includes item-level discounts/adjustments only)
    const rateAfterItemDiscAdj = item.rateAfterDiscAdj || 0;
    const quantity = item.quantity || 0;
    const baseAmount = rateAfterItemDiscAdj * quantity;
    const taxPercent = item.taxPercent || 0;
    // `estimateAmount` stored on item is per-unit margin; multiply by quantity for totals
    const estimateAmount = (item.estimateAmount || 0) * quantity;

    let itemTotal = 0;

    if (isTaxInclusive) {
      // Tax Inclusive: Total Amount in table = baseAmount (tax is included in this value)
      // To extract tax: Tax = baseAmount - (baseAmount / (1 + taxPercent/100))
      itemTotal = baseAmount - estimateAmount;

      // For baseTotal calculation, we keep it as is (already includes tax)
      baseTotal += itemTotal;
    } else {
      // Tax Exclusive: Total Amount in table = baseAmount + tax
      const taxAmount = (baseAmount * taxPercent) / 100;
      itemTotal = baseAmount + taxAmount - estimateAmount;

      // For baseTotal calculation
      baseTotal += itemTotal;
    }

    // SubTotal = sum of Total Amounts from table
    subTotal += itemTotal;
  });

  // Apply bill-level "Before Tax" adjustments
  let beforeTaxTotal = baseTotal;
  beforeTaxTotal -= beforeTaxDiscount1;
  beforeTaxTotal -= beforeTaxDiscount2;
  beforeTaxTotal -= beforeTaxAdjustment;
  beforeTaxTotal += beforeTaxAddition;

  // Apply bill-level GST %
  // When tax inclusive is enabled, bill-level GST should be applied
  // When tax exclusive, bill-level GST should not be applied
  const billLevelGstAmount =
    isTaxInclusive && gstPercent > 0 ? (beforeTaxTotal * gstPercent) / 100 : 0;
  const afterBillGstTotal = beforeTaxTotal + billLevelGstAmount;

  // Apply "After Tax" adjustments
  let afterTaxTotal = afterBillGstTotal;
  afterTaxTotal -= afterTaxDiscount1;
  afterTaxTotal -= afterTaxDiscount2;
  afterTaxTotal -= afterTaxAdjustment;
  afterTaxTotal += afterTaxAddition;

  // Add freight to get final total
  const totalBillAmount = afterTaxTotal + freightAmount;

  return {
    subTotal, // Display value - from table only, conditional on checkbox
    baseTotal, // Items total with item-level taxes (always, for discount calculations)
    baseTotalWithoutTax: baseTotal, // For legacy compatibility - use calculation-logic.ts for tax inclusive mode
    beforeTaxTotal, // After applying before-tax adjustments
    afterTaxTotal, // After applying GST and after-tax adjustments
    totalBillAmount, // Final amount including freight
    distributedTotal: totalBillAmount, // Same as totalBillAmount (for consistency)
  };
};

// Calculate proportional S.Rate for each item based on bill-level adjustments
// S.Rate = Final selling rate per unit after ALL adjustments (for return purposes)
export const calculateItemSRateWithBillAdjustments = (
  item: SaleItem,
  items: SaleItem[],
  isTaxInclusive: boolean,
  beforeTaxDiscount1: number,
  beforeTaxDiscount2: number,
  beforeTaxAdjustment: number,
  beforeTaxAddition: number,
  gstPercent: number,
  afterTaxDiscount1: number,
  afterTaxDiscount2: number,
  afterTaxAdjustment: number,
  afterTaxAddition: number,
  freightAmount: number
): number => {
  const itemQuantity = item.quantity || 0;
  if (itemQuantity === 0) return 0;

  // Step 1: Calculate item's total amount based on tax inclusive mode
  const rateAfterDiscAdj = item.rateAfterDiscAdj || 0;
  const baseAmount = rateAfterDiscAdj * itemQuantity;
  const itemTaxPercent = item.taxPercent || 0;
  const estimateAmountTotal = (item.estimateAmount || 0) * itemQuantity;

  let itemTotalAmount = 0;
  if (isTaxInclusive) {
    // Tax is included in baseAmount
    itemTotalAmount = baseAmount - estimateAmountTotal;
  } else {
    // Tax is added on top
    const itemTaxAmount = (baseAmount * itemTaxPercent) / 100;
    itemTotalAmount = baseAmount + itemTaxAmount - estimateAmountTotal;
  }

  // Step 2: Calculate total amount for all items
  const totalAmount = items.reduce((sum, i) => {
    const iRate = i.rateAfterDiscAdj || 0;
    const iQty = i.quantity || 0;
    const iBase = iRate * iQty;
    const iTaxPercent = i.taxPercent || 0;
    const iEstTotal = (i.estimateAmount || 0) * iQty;
    if (isTaxInclusive) {
      return sum + (iBase - iEstTotal);
    }
    const iTax = (iBase * iTaxPercent) / 100;
    return sum + (iBase + iTax - iEstTotal);
  }, 0);

  if (totalAmount === 0) return rateAfterDiscAdj;

  // Step 3: Calculate item's proportional share
  const itemShare = itemTotalAmount / totalAmount;

  // Step 4: Start with item's base amount (with item-level tax)
  let itemFinalAmount = itemTotalAmount;

  // Step 5: Apply proportional before-tax bill-level adjustments
  itemFinalAmount -= beforeTaxDiscount1 * itemShare;
  itemFinalAmount -= beforeTaxDiscount2 * itemShare;
  itemFinalAmount -= beforeTaxAdjustment * itemShare;
  itemFinalAmount += beforeTaxAddition * itemShare;

  // Step 6: Apply proportional bill-level GST
  if (isTaxInclusive && gstPercent > 0) {
    const billGstShare = (itemFinalAmount * gstPercent) / 100;
    itemFinalAmount += billGstShare;
  }

  // Step 7: Apply proportional after-tax bill-level adjustments
  itemFinalAmount -= afterTaxDiscount1 * itemShare;
  itemFinalAmount -= afterTaxDiscount2 * itemShare;
  itemFinalAmount -= afterTaxAdjustment * itemShare;
  itemFinalAmount += afterTaxAddition * itemShare;

  // Step 8: Apply proportional freight
  itemFinalAmount += freightAmount * itemShare;

  // Step 9: Calculate final S.Rate (per unit)
  const finalSRate = itemFinalAmount / itemQuantity;

  return finalSRate;
};
