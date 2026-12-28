import { PurchaseItem } from '../types/purchaseTypes';

export interface CalculationResult {
  subTotal: number;
  beforeTaxTotal: number;
  afterTaxTotal: number;
  totalBillAmount: number;
  gstAmount: number;
  totalBaseAmount: number;
}

// Helper: Calculate discount percent from discount amount
export const calculateDiscountPercent = (rate: number, discountAmount: number): number => {
  if (rate === 0) return 0;
  return (discountAmount / rate) * 100;
};

// Helper: Calculate discount amount from discount percent
export const calculateDiscountAmount = (rate: number, discountPercent: number): number => {
  return (rate * discountPercent) / 100;
};

// Helper: Calculate tax percent from tax amount
export const calculateTaxPercent = (rateAfterDiscAdj: number, quantity: number, taxAmount: number): number => {
  const base = rateAfterDiscAdj * quantity;
  if (base === 0) return 0;
  return (taxAmount / base) * 100;
};

// Helper: Calculate tax amount from tax percent
// Returns value rounded to 2 decimal places
export const calculateTaxAmountFromPercent = (rateAfterDiscAdj: number, quantity: number, taxPercent: number): number => {
  const taxAmount = (rateAfterDiscAdj * quantity * taxPercent) / 100;
  return Math.round(taxAmount * 100) / 100;
};

// Helper: Calculate estimate percent from estimate amount
// Tax Inclusive: estimateAmount = rateAfterDiscAdj + margin (no tax calculation)
// Tax Exclusive: estimateAmount = (rateAfterDiscAdj + tax) + margin
export const calculateEstimatePercent = (rateAfterDiscAdj: number, quantity: number, estimateAmount: number, taxAmount: number = 0, isTaxInclusive: boolean = false): number => {
  if (isTaxInclusive) {
    // Tax Inclusive: Margin is calculated only on rate after discount
    // Margin amount = estimateAmount - rateAfterDiscAdj
    const marginAmount = estimateAmount - rateAfterDiscAdj;
    if (rateAfterDiscAdj === 0) return 0;
    // Calculate margin percent: (marginAmount / rateAfterDiscAdj) * 100
    return (marginAmount / rateAfterDiscAdj) * 100;
  } else {
    // Tax Exclusive: Calculate margin on (rate after discount + tax)
    // Calculate per-unit tax
    const perUnitTax = quantity > 0 ? taxAmount / quantity : 0;

    // Base amount is rate after discount + tax
    const base = rateAfterDiscAdj + perUnitTax;
    if (base === 0) return 0;

    // Margin amount = estimateAmount - base
    const marginAmount = estimateAmount - base;

    // Calculate margin percent: (marginAmount / base) * 100
    return (marginAmount / base) * 100;
  }
};

// Helper: Calculate estimate amount from estimate percent
export const calculateEstimateAmountFromPercent = (rateAfterDiscAdj: number, quantity: number, estimatePercent: number): number => {
  // Return per-unit margin (not multiplied by quantity)
  return (rateAfterDiscAdj * estimatePercent) / 100;
};

export const calculateItemPRate = (item: PurchaseItem): number => {
  // P.Rate = Total Cost / Total Units Received
  // Total Cost = (Rate - Discount - Adjustment) * quantity
  // Total Units Received = quantity + freeQuantity
  // This reflects the true per-unit cost when free items are included
  const rate = item.rate || 0;
  const discountAmount = item.discountAmount || 0;
  const adjustment = item.adjustment || 0;
  const quantity = item.quantity || 0;
  const freeQuantity = item.freeQuantity || 0;

  const rateAfterDiscAdj = rate - discountAmount - adjustment;
  const totalCost = rateAfterDiscAdj * quantity;
  const totalUnits = quantity + freeQuantity;

  if (totalUnits === 0) return 0;
  return totalCost / totalUnits;
};

export const calculateRateAfterDiscAdj = (item: PurchaseItem): number => {
  // This represents the BILLED COST per unit (what you pay per unit)
  // It should NOT include Free Quantity logic, because you pay for Quantity, not (Qty + Free)
  // P.Rate is the EFFECTIVE COST (which includes free items), but this is the BILLED RATE.
  const rate = item.rate || 0;
  const discountAmount = item.discountAmount || 0;
  const adjustment = item.adjustment || 0;

  return rate - discountAmount - adjustment;
};

// Calculate tax amount - supports both inclusive and exclusive modes
// For item-level taxes, we always calculate based on rate after disc/adj
// Returns value rounded to 2 decimal places
export const calculateTaxAmount = (item: PurchaseItem, isTaxInclusive: boolean = false): number => {
  const rateAfterDiscAdj = calculateRateAfterDiscAdj(item);
  const quantity = item.quantity || 0;
  const taxPercent = item.taxPercent || 0;

  let taxAmount: number;

  if (isTaxInclusive && taxPercent > 0) {
    // Tax Inclusive: Extract tax from the rate
    // If rate is 1000 and tax is 5%, then base = 1000/1.05 = 952.38, tax = 47.62
    const totalAmount = rateAfterDiscAdj * quantity;
    const baseAmount = totalAmount / (1 + taxPercent / 100);
    taxAmount = totalAmount - baseAmount;
  } else {
    // Tax Exclusive: Add tax on top
    taxAmount = (rateAfterDiscAdj * quantity * taxPercent) / 100;
  }

  // Round to 2 decimal places
  return Math.round(taxAmount * 100) / 100;
};

// Calculate Margin Amount (Rate After Margin)
// Tax Inclusive: rate after discount + margin (tax already included in rate, so no separate tax calculation)
// Tax Exclusive: (rate after disc/adj + tax) + margin (margin calculated on rate + tax)
export const calculateEstimateAmount = (item: PurchaseItem, isTaxInclusive: boolean = false): number => {
  const rateAfterDiscAdj = calculateRateAfterDiscAdj(item);
  const quantity = item.quantity || 0;
  const estimatePercent = item.estimatePercent || 0;

  if (isTaxInclusive) {
    // Tax Inclusive: Margin is calculated only on rate after discount (tax is already in the rate)
    const marginAmount = (rateAfterDiscAdj * estimatePercent) / 100;
    // Rate After Margin = rate after discount + margin
    return rateAfterDiscAdj + marginAmount;
  } else {
    // Tax Exclusive: Calculate margin on (rate after discount + tax)
    // Calculate per-unit tax
    const taxAmount = calculateTaxAmount(item, isTaxInclusive);
    const perUnitTax = quantity > 0 ? taxAmount / quantity : 0;

    // Calculate base amount (rate after discount + tax)
    const baseAmount = rateAfterDiscAdj + perUnitTax;

    // Calculate margin amount on the base (rate after discount + tax)
    const marginAmount = (baseAmount * estimatePercent) / 100;

    // Rate After Margin = (rate after disc/adj + tax) + margin
    return baseAmount + marginAmount;
  }
};

// Purchase Cost: total rate of a single product after discount and adjustment
// Tax Inclusive: Same as rate after discount (tax already included in rate)
// Tax Exclusive: Rate after discount without tax
export const calculatePurchaseCost = (item: PurchaseItem): number => {
  const rateAfterDiscAdj = calculateRateAfterDiscAdj(item);

  // In tax inclusive mode, purchase cost = rate after discount (tax is already in the rate)
  // In tax exclusive mode, rate after discount is already without tax
  return rateAfterDiscAdj;
};

// Bill Cost: total rate of a single product after discount and adjustment (without margin)
// Tax Inclusive: Same as rate after discount (tax already included in rate)
// Tax Exclusive: Rate after discount + tax
export const calculateBilledCost = (item: PurchaseItem, isTaxInclusive: boolean = false): number => {
  const rateAfterDiscAdj = calculateRateAfterDiscAdj(item);

  if (isTaxInclusive) {
    // Tax Inclusive: Billed cost = rate after discount (tax is already in the rate)
    return rateAfterDiscAdj;
  } else {
    // Tax Exclusive: Billed cost = rate after discount + tax
    const quantity = item.quantity || 0;
    const taxAmount = calculateTaxAmount(item, isTaxInclusive);
    const perUnitTax = quantity > 0 ? taxAmount / quantity : 0;
    return rateAfterDiscAdj + perUnitTax;
  }
};

export const calculatePurchaseAmount = (item: PurchaseItem): number => {
  // Purchase Amount should be: purchaseCost (per unit) * quantity
  // If purchaseCost is not set, fall back to calculated purchase cost
  const quantity = item.quantity || 0;
  const perUnitPurchaseCost = item.purchaseCost ?? calculatePurchaseCost(item);
  return perUnitPurchaseCost * quantity;
};

// Billed Amount: Billed Cost * Quantity
export const calculateBilledAmount = (item: PurchaseItem, isTaxInclusive: boolean = false): number => {
  const billedCost = calculateBilledCost(item, isTaxInclusive);
  const quantity = item.quantity || 0;

  return billedCost * quantity;
};

export const calculateSaleAmount = (item: PurchaseItem): number => {
  const salePrice = item.salePrice || 0;
  const quantity = item.quantity || 0;

  return salePrice * quantity;
};

export const calculatePRateProfit = (item: PurchaseItem): number => {
  const salePrice = item.salePrice || 0;
  const pRate = item.pRate || item.rate || 0;

  return salePrice - pRate;
};

export const calculateProfitAmount = (item: PurchaseItem): number => {
  // Profit amount = Sale Price - Rate (per unit, not multiplied by quantity)
  const salePrice = item.salePrice || 0;
  const rate = item.rate || 0;

  return salePrice - rate;
};

export const recalculateItem = (item: PurchaseItem, isTaxInclusive: boolean = false): PurchaseItem => {
  const basePRate = calculateItemPRate(item);
  const qty = item.quantity || 0;
  const perUnitTax = !isTaxInclusive && qty > 0
    ? calculateTaxAmount(item, isTaxInclusive) / qty
    : 0;
  const adjustedPRate = basePRate + perUnitTax;

  return {
    ...item,
    pRate: adjustedPRate,
    rateAfterDiscAdj: calculateRateAfterDiscAdj(item),
    taxAmount: calculateTaxAmount(item, isTaxInclusive),
    estimateAmount: calculateEstimateAmount(item, isTaxInclusive),
    purchaseCost: calculatePurchaseCost(item),
    billedCost: calculateBilledCost(item, isTaxInclusive),
    purchaseAmount: calculatePurchaseAmount(item),
    billedAmount: calculateBilledAmount(item, isTaxInclusive),
    saleAmount: calculateSaleAmount(item),
    pRateProfit: calculatePRateProfit(item),
    profitAmount: calculateProfitAmount(item),
  };
};

// Helper: Calculate bill-level discount percent from amount
export const calculateBillDiscountPercent = (baseAmount: number, discountAmount: number): number => {
  if (baseAmount === 0) return 0;
  return (discountAmount / baseAmount) * 100;
};

// Helper: Calculate bill-level discount amount from percent
export const calculateBillDiscountAmount = (baseAmount: number, discountPercent: number): number => {
  return (baseAmount * discountPercent) / 100;
};

// Helper: Calculate item values after distributing before-tax bill adjustments
// Returns both the adjusted base amount and the adjusted tax amount
export const calculateAdjustedItemValues = (
  item: PurchaseItem,
  totalBaseAmount: number,
  beforeTaxDiscount1: number,
  beforeTaxDiscount2: number,
  beforeTaxAdjustment: number,
  beforeTaxAddition: number,
  isTaxInclusive: boolean
): { adjustedBase: number; adjustedTax: number } => {
  // Use RateAfterDiscAdj (Billed Rate) for value distribution, not P.Rate
  const itemBilledRate = calculateRateAfterDiscAdj(item);
  const quantity = item.quantity || 0;
  const itemBaseAmount = itemBilledRate * quantity;

  // Handle case where total base is 0 to avoid division by zero
  const itemShare = totalBaseAmount !== 0 ? itemBaseAmount / totalBaseAmount : 0;

  // Calculate proportional shares of adjustments
  const beforeTaxDiscShare1 = beforeTaxDiscount1 * itemShare;
  const beforeTaxDiscShare2 = beforeTaxDiscount2 * itemShare;
  const beforeTaxAdjShare = beforeTaxAdjustment * itemShare;
  const beforeTaxAddShare = beforeTaxAddition * itemShare;

  // Calculate adjusted base amount
  let adjustedBase = itemBaseAmount;
  adjustedBase -= beforeTaxDiscShare1;
  adjustedBase -= beforeTaxDiscShare2;
  adjustedBase -= beforeTaxAdjShare;
  adjustedBase += beforeTaxAddShare;

  // Calculate tax on adjusted base
  // We need a temporary item with the adjusted rate to use calculateTaxAmount
  // adjustedRate = adjustedBase / quantity
  // If quantity is 0, rate is 0
  const adjustedRate = quantity > 0 ? adjustedBase / quantity : 0;

  // Create a proxy item with the adjusted rate
  // We clear discount/adjustment on proxy because we've already applied them (net) into the rate
  const proxyItem = {
    ...item,
    rate: adjustedRate,
    discountAmount: 0,
    adjustment: 0
  };

  const adjustedTax = calculateTaxAmount(proxyItem, isTaxInclusive);

  return { adjustedBase, adjustedTax };
};

export const calculateTotals = (
  items: PurchaseItem[],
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
  // Calculate total base amount for distribution (Sum of all item base amounts)
  const totalBaseAmount = items.reduce((sum, item) => {
    // Use RateAfterDiscAdj (Billed Rate) for base amount calculation
    const billedRate = calculateRateAfterDiscAdj(item);
    const quantity = item.quantity || 0;
    return sum + (billedRate * quantity);
  }, 0);

  // Calculate subtotal (Gross) and beforeTaxTotal (Net)
  // SubTotal = Sum(Raw Item Base + Raw Item Tax)
  // BeforeTaxTotal = Sum(Adjusted Item Base + Adjusted Item Tax)
  let subTotal = 0;
  let beforeTaxTotal = 0;

  items.forEach(item => {
    const quantity = item.quantity || 0;
    // Use RateAfterDiscAdj (Billed Rate) for subtotal calculation
    const billedRate = calculateRateAfterDiscAdj(item);
    const rawBase = billedRate * quantity;
    const rawTax = calculateTaxAmount(item, isTaxInclusive);

    if (isTaxInclusive) {
      // Tax Inclusive: Subtotal is just the full amount (Base including tax)
      // RawBase here is calculated from Rate (which includes tax). 
      // Note: calculateItemPRate uses item.rate. If inclusive, item.rate includes tax.
      subTotal += rawBase;
    } else {
      // Tax Exclusive: Subtotal is Base + Tax
      subTotal += rawBase + rawTax;
    }

    // Calculate Adjusted Values
    const { adjustedBase, adjustedTax } = calculateAdjustedItemValues(
      item,
      totalBaseAmount,
      beforeTaxDiscount1,
      beforeTaxDiscount2,
      beforeTaxAdjustment,
      beforeTaxAddition,
      isTaxInclusive
    );

    if (isTaxInclusive) {
      // For inclusive, the adjusted base represents the net amount (including tax)
      // because we started with inclusive rate.
      // Wait, calculateAdjustedItemValues calculates adjustedBase by reducing the Base Amount (which is Rate*Qty).
      // If Rate is Inclusive, adjustedBase is also Inclusive.
      // So beforeTaxTotal = adjustedBase.
      beforeTaxTotal += adjustedBase;
    } else {
      // For exclusive, adjustedBase is ex-tax. Tax is added on top.
      beforeTaxTotal += adjustedBase + adjustedTax;
    }
  });

  // GST calculation - applied on amount after all before-tax adjustments
  // GST should not affect P.Rate, only shown at bill level
  let gstAmount = 0;

  if (isTaxInclusive && gstPercent > 0) {
    // Tax Inclusive: Add GST on top of beforeTaxTotal (after before-tax adjustments)
    // GST is added to the value after Before Tax Discount and Adjustment section
    gstAmount = (beforeTaxTotal * gstPercent) / 100;
  } else if (gstPercent > 0) {
    // Tax Exclusive: Add GST on top of beforeTaxTotal
    gstAmount = (beforeTaxTotal * gstPercent) / 100;
  }

  // After GST total (GST is applied on beforeTaxTotal)
  // For tax inclusive: GST is added to the value after Before Tax Discount and Adjustment section
  let afterGstTotal = 0;
  if (isTaxInclusive && gstPercent > 0) {
    // Tax Inclusive: Add GST to beforeTaxTotal (after before-tax adjustments)
    // GST is added to the value after the Before Tax Discount and Adjustment section
    afterGstTotal = beforeTaxTotal + gstAmount;
  } else {
    // Tax Exclusive: GST is NOT added here - it's already calculated in the table itself
    // GST should not be part of the bottom section (after-tax section)
    afterGstTotal = beforeTaxTotal;
  }

  // After tax calculations
  // For tax inclusive: after-tax adjustments are applied to (beforeTaxTotal + GST)
  // GST amount is shown in after-tax additions section
  // For tax exclusive: after-tax adjustments are applied without GST (GST already in table)
  let afterTaxTotal = afterGstTotal;
  afterTaxTotal -= afterTaxDiscount1;
  afterTaxTotal -= afterTaxDiscount2;
  afterTaxTotal -= afterTaxAdjustment;
  // GST is already included in afterGstTotal for tax inclusive, so just add after-tax additions
  // The GST amount is displayed in the after-tax additions section but already included in the total
  // For tax exclusive, GST is already in the table, so no need to add it here
  afterTaxTotal += afterTaxAddition;

  // Add freight
  const totalBillAmount = afterTaxTotal + freightAmount;

  return {
    subTotal,
    beforeTaxTotal,
    afterTaxTotal,
    totalBillAmount,
    gstAmount,
    totalBaseAmount,
  };
};

// Calculate proportional P.Rate for each item based on bill-level adjustments
export const calculateItemPRateWithBillAdjustments = (
  item: PurchaseItem,
  items: PurchaseItem[],
  beforeTaxDiscount1: number,
  beforeTaxDiscount2: number,
  beforeTaxAdjustment: number,
  beforeTaxAddition: number,
  gstPercent: number,
  afterTaxDiscount1: number,
  afterTaxDiscount2: number,
  afterTaxAdjustment: number,
  afterTaxAddition: number,
  freightAmount: number,
  isTaxInclusive: boolean = false
): number => {
  // Step 1: Base Amounts
  // Item Billed Rate (Rate - Disc - Adj)
  const itemBilledRate = calculateRateAfterDiscAdj(item);
  const itemQuantity = item.quantity || 0;
  const itemBaseAmount = itemBilledRate * itemQuantity;

  // Total Billed Base (Sum of all items at their billed rate)
  const totalBilledBase = items.reduce((sum, i) => {
    const rate = calculateRateAfterDiscAdj(i);
    const qty = i.quantity || 0;
    return sum + (rate * qty);
  }, 0);

  if (totalBilledBase === 0) return itemBilledRate;

  // Initial Proportion (Share of the raw billed base)
  const itemBaseShare = itemBaseAmount / totalBilledBase;

  // Step 2: Distribute Before-Tax Adjustments
  const beforeTaxDiscShare1 = beforeTaxDiscount1 * itemBaseShare;
  const beforeTaxDiscShare2 = beforeTaxDiscount2 * itemBaseShare;
  const beforeTaxAdjShare = beforeTaxAdjustment * itemBaseShare;
  const beforeTaxAddShare = beforeTaxAddition * itemBaseShare;

  let itemAdjustedBase = itemBaseAmount;
  itemAdjustedBase -= beforeTaxDiscShare1;
  itemAdjustedBase -= beforeTaxDiscShare2;
  itemAdjustedBase -= beforeTaxAdjShare;
  itemAdjustedBase += beforeTaxAddShare;

  // Step 3: Item-Level Tax (Exclusive only)
  // For exclusive mode, tax is calculated on the adjusted base
  let itemAdjustedTax = 0;
  if (!isTaxInclusive) {
    const taxPercent = item.taxPercent || 0;
    itemAdjustedTax = (itemAdjustedBase * taxPercent) / 100;
  }

  // Step 4: Before-Tax Total (Net Value after Item Tax)
  // This value is the basis for Bill-level GST distribution
  const itemBeforeTaxTotal = isTaxInclusive ? itemAdjustedBase : (itemAdjustedBase + itemAdjustedTax);

  // Total "Before-Tax Total" for all items (Denominator for GST distribution)
  const totalBeforeTaxTotal = items.reduce((sum, i) => {
    const qty = i.quantity || 0;
    const billedR = calculateRateAfterDiscAdj(i);
    const rawB = billedR * qty;
    const share = rawB / totalBilledBase;

    let adjB = rawB;
    adjB -= beforeTaxDiscount1 * share;
    adjB -= beforeTaxDiscount2 * share;
    adjB -= beforeTaxAdjustment * share;
    adjB += beforeTaxAddition * share;

    if (isTaxInclusive) {
      return sum + adjB;
    } else {
      const taxP = i.taxPercent || 0;
      const adjT = (adjB * taxP) / 100;
      return sum + adjB + adjT;
    }
  }, 0);

  // Step 5: Distribute Bill-Level GST
  let itemGstShare = 0;
  if (totalBeforeTaxTotal > 0 && gstPercent > 0) {
    const totalGstAmount = (totalBeforeTaxTotal * gstPercent) / 100;
    const itemBeforeTaxShare = itemBeforeTaxTotal / totalBeforeTaxTotal;
    itemGstShare = totalGstAmount * itemBeforeTaxShare;
  }

  // Step 6: Distribute After-Tax Adjustments
  // Basis: (Before-Tax Total + Bill GST)
  const itemAfterGstBase = itemBeforeTaxTotal + itemGstShare;
  const totalAfterGstBase = totalBeforeTaxTotal + (totalBeforeTaxTotal * gstPercent / 100);

  let itemAmountAfterAfterTax = itemAfterGstBase;
  if (totalAfterGstBase > 0) {
    const itemShareOfAfterGst = itemAfterGstBase / totalAfterGstBase;

    const afterTaxDiscShare1 = afterTaxDiscount1 * itemShareOfAfterGst;
    const afterTaxDiscShare2 = afterTaxDiscount2 * itemShareOfAfterGst;
    const afterTaxAdjShare = afterTaxAdjustment * itemShareOfAfterGst;
    const afterTaxAddShare = afterTaxAddition * itemShareOfAfterGst;

    itemAmountAfterAfterTax -= afterTaxDiscShare1;
    itemAmountAfterAfterTax -= afterTaxDiscShare2;
    itemAmountAfterAfterTax -= afterTaxAdjShare;
    itemAmountAfterAfterTax += afterTaxAddShare;
  }

  // Step 7: Distribute Freight
  // Freight is usually distributed by base value share
  const freightShare = freightAmount * itemBaseShare;
  const finalItemTotalAmount = itemAmountAfterAfterTax + freightShare;

  // Step 8: Final P.Rate (Per total units received)
  const totalUnits = itemQuantity + (item.freeQuantity || 0);
  if (totalUnits === 0) return 0;

  return finalItemTotalAmount / totalUnits;
};