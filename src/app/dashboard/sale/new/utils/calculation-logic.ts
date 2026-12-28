import { SaleItem } from "../types/saleTypes";

/**
 * Calculation logic based on calculation-logic.md
 *
 * Field mappings:
 * - item.rate → SaleItem.rate
 * - item.qty → SaleItem.quantity
 * - item.disc (percentage) → SaleItem.discountPercent
 * - item.adj → SaleItem.adjustment
 * - item.tax (percentage) → SaleItem.taxPercent
 * - bx-disc1 → beforeTaxDiscount1Percent (applied first)
 * - bx-disc2 → beforeTaxDiscount2Percent (applied sequentially on result after bx-disc1)
 * - bx-adj → beforeTaxAdjustment
 * - bx-add → beforeTaxAddition
 * - bill-tax → gstPercent
 * - ax-disc1 → afterTaxDiscount1Percent (applied first)
 * - ax-disc2 → afterTaxDiscount2Percent (applied sequentially on result after ax-disc1)
 * - ax-adj → afterTaxAdjustment
 * - ax-add → afterTaxAddition
 */

export interface ItemCalculationResult {
  itemTotal: number;
  itemTotalWithoutTax?: number; // Only for tax.excluded mode
  itemProportion: number;
  sRate: number;
}

export interface BillCalculationResult {
  baseTotal: number;
  baseTotalWithoutTax?: number; // Only for tax.excluded mode
  beforeTaxTotal: number;
  taxIncludedTotal: number;
  totalBillAmount: number; // tba
  items: ItemCalculationResult[];
}

/**
 * Calculate item discount amount from percentage
 * item.disc is a percentage, so: (rate * qty * disc) / 100
 */
function calculateItemDiscountAmount(
  rate: number,
  quantity: number,
  discountPercent: number
): number {
  return (rate * quantity * discountPercent) / 100;
}

/**
 * Calculate item.item-total for tax.included mode
 * item.item-total = ((item.rate * item.qty) - item.disc) + adj
 */
function calculateItemTotalTaxIncluded(
  rate: number,
  quantity: number,
  discountPercent: number,
  adjustment: number
): number {
  const discountAmount = calculateItemDiscountAmount(
    rate,
    quantity,
    discountPercent
  );
  return rate * quantity - discountAmount + adjustment;
}

/**
 * Calculate item.item-total-without-item-tax for tax.excluded mode
 * item.item-total-without-item-tax = ((item.rate * item.qty) - item.disc) + adj
 */
function calculateItemTotalWithoutTax(
  rate: number,
  quantity: number,
  discountPercent: number,
  adjustment: number
): number {
  const discountAmount = calculateItemDiscountAmount(
    rate,
    quantity,
    discountPercent
  );
  return rate * quantity - discountAmount + adjustment;
}

/**
 * Calculate item.item-total for tax.excluded mode
 * item.item-total = (((item.rate * item.qty) - item.disc) + adj) + item.tax
 */
function calculateItemTotalTaxExcluded(
  rate: number,
  quantity: number,
  discountPercent: number,
  adjustment: number,
  taxPercent: number
): number {
  const itemTotalWithoutTax = calculateItemTotalWithoutTax(
    rate,
    quantity,
    discountPercent,
    adjustment
  );
  const taxAmount = (itemTotalWithoutTax * taxPercent) / 100;
  return itemTotalWithoutTax + taxAmount;
}

/**
 * Calculate bill discount amount from percentages (applied sequentially)
 * Apply discount1 first, then discount2 on the result after discount1
 * Returns the total discount amount to subtract
 */
function calculateBillDiscountAmount(
  baseAmount: number,
  discount1Percent: number,
  discount2Percent: number
): number {
  // Apply discount1 first
  const discount1Amount = (baseAmount * discount1Percent) / 100;
  const afterDiscount1 = baseAmount - discount1Amount;

  // Apply discount2 on the result after discount1
  const discount2Amount = (afterDiscount1 * discount2Percent) / 100;

  // Return total discount amount
  return discount1Amount + discount2Amount;
}

/**
 * Calculate after-tax bill discount amount from percentages (applied sequentially)
 * Apply discount1 first, then discount2 on the result after discount1
 * Returns the total discount amount to subtract
 */
function calculateAfterTaxDiscountAmount(
  baseAmount: number,
  discount1Percent: number,
  discount2Percent: number
): number {
  // Apply discount1 first
  const discount1Amount = (baseAmount * discount1Percent) / 100;
  const afterDiscount1 = baseAmount - discount1Amount;

  // Apply discount2 on the result after discount1
  const discount2Amount = (afterDiscount1 * discount2Percent) / 100;

  // Return total discount amount
  return discount1Amount + discount2Amount;
}

/**
 * Main calculation function following calculation-logic.md
 */
export function calculateBillAmount(
  items: SaleItem[],
  isTaxInclusive: boolean,
  beforeTaxDiscount1Percent: number,
  beforeTaxDiscount2Percent: number,
  beforeTaxAdjustment: number,
  beforeTaxAddition: number,
  gstPercent: number,
  afterTaxDiscount1Percent: number,
  afterTaxDiscount2Percent: number,
  afterTaxAdjustment: number,
  afterTaxAddition: number,
  afterTaxDiscount1Amount: number = 0, // Amount-based discount (optional)
  afterTaxDiscount2Amount: number = 0  // Amount-based discount (optional)
): BillCalculationResult {
  if (isTaxInclusive) {
    return calculateBillAmountTaxIncluded(
      items,
      beforeTaxDiscount1Percent,
      beforeTaxDiscount2Percent,
      beforeTaxAdjustment,
      beforeTaxAddition,
      gstPercent,
      afterTaxDiscount1Percent,
      afterTaxDiscount2Percent,
      afterTaxAdjustment,
      afterTaxAddition,
      afterTaxDiscount1Amount, // Pass amount parameters
      afterTaxDiscount2Amount  // Pass amount parameters
    );
  } else {
    return calculateBillAmountTaxExcluded(
      items,
      beforeTaxDiscount1Percent,
      beforeTaxDiscount2Percent,
      beforeTaxAdjustment,
      beforeTaxAddition,
      afterTaxDiscount1Percent,
      afterTaxDiscount2Percent,
      afterTaxAdjustment,
      afterTaxAddition,
      afterTaxDiscount1Amount, // Pass amount parameters
      afterTaxDiscount2Amount  // Pass amount parameters
    );
  }
}

/**
 * Calculate bill amount for tax.included mode
 *
 * For Tax Inclusive:
 *   1. item.item-total = ((item.rate * item.qty) - item.disc) + adj (this includes tax)
 *   2. Extract item base WITHOUT tax: item.item-total / (1 + item.taxPercent/100)
 *   3. base-total-without-tax = SumForItems(item-total-without-tax)
 *   4. Apply before-tax adjustments to base-total-without-tax
 *   5. before-tax-total = base-total-without-tax - bx-disc - bx-adj + bx-add
 *   6. Apply bill-level GST: tax-included-total = before-tax-total * (1 + bill-tax/100)
 *   7. Apply after-tax adjustments
 */
function calculateBillAmountTaxIncluded(
  items: SaleItem[],
  beforeTaxDiscount1Percent: number,
  beforeTaxDiscount2Percent: number,
  beforeTaxAdjustment: number,
  beforeTaxAddition: number,
  gstPercent: number,
  afterTaxDiscount1Percent: number,
  afterTaxDiscount2Percent: number,
  afterTaxAdjustment: number,
  afterTaxAddition: number,
  afterTaxDiscount1Amount: number = 0, // Amount-based discount (optional)
  afterTaxDiscount2Amount: number = 0  // Amount-based discount (optional)
): BillCalculationResult {
  // SPECIAL CASE: Tax Inclusive with Global GST (gstPercent > 0)
  // When global GST is set, ignore item-level taxes and behave like tax-exclusive
  // but apply the global GST percentage on top
  if (gstPercent > 0) {
    // Step 1: Calculate item totals WITHOUT any tax (use rates as-is)
    const itemTotalsWithoutTax = items.map((item) => {
      const rate = item.rate || 0;
      const quantity = item.quantity || 0;
      const discountPercent = item.discountPercent || 0;
      const adjustment = item.adjustment || 0;

      const itemTotalWithoutTax = rate * quantity * (1 - discountPercent / 100) + adjustment;

      return {
        item,
        itemTotal: itemTotalWithoutTax, // For this mode, itemTotal = base (no tax yet)
        itemTotalWithoutTax,
      };
    });

    // Step 2: Calculate base total
    const baseTotal = itemTotalsWithoutTax.reduce(
      (sum, { itemTotalWithoutTax }) => sum + itemTotalWithoutTax,
      0
    );

    // Step 3: Apply before-tax adjustments
    const bxDiscAmount = calculateBillDiscountAmount(
      baseTotal,
      beforeTaxDiscount1Percent,
      beforeTaxDiscount2Percent
    );
    const beforeTaxTotal = baseTotal - bxDiscAmount - beforeTaxAdjustment + beforeTaxAddition;

    // Step 4: Apply global GST
    const billTaxAmount = (beforeTaxTotal * gstPercent) / 100;
    const taxIncludedTotal = beforeTaxTotal + billTaxAmount;

    // Step 5: Apply after-tax adjustments
    // Use amount-based discounts if provided (non-zero), otherwise use percentage-based
    let axDiscAmount: number;
    if (afterTaxDiscount1Amount > 0 || afterTaxDiscount2Amount > 0) {
      // Use amount-based discounts (like print invoice)
      axDiscAmount = afterTaxDiscount1Amount + afterTaxDiscount2Amount;
    } else {
      // Fall back to percentage-based calculation
      axDiscAmount = calculateAfterTaxDiscountAmount(
        taxIncludedTotal,
        afterTaxDiscount1Percent,
        afterTaxDiscount2Percent
      );
    }
    const totalBillAmount =
      taxIncludedTotal - axDiscAmount - afterTaxAdjustment + afterTaxAddition;

    // Step 6: Calculate item proportions and S.Rate
    const itemProportions = itemTotalsWithoutTax.map(({ itemTotalWithoutTax }) => {
      return baseTotal === 0 ? 0 : itemTotalWithoutTax / baseTotal;
    });

    const itemResults: ItemCalculationResult[] = items.map((item, index) => {
      const proportion = itemProportions[index];
      const quantity = item.quantity || 0;
      const sRate = quantity === 0 ? 0 : (totalBillAmount * proportion) / quantity;

      return {
        itemTotal: itemTotalsWithoutTax[index].itemTotal,
        itemTotalWithoutTax: itemTotalsWithoutTax[index].itemTotalWithoutTax,
        itemProportion: proportion,
        sRate,
      };
    });

    return {
      baseTotal,
      baseTotalWithoutTax: baseTotal, // Same as baseTotal in this mode
      beforeTaxTotal,
      taxIncludedTotal,
      totalBillAmount,
      items: itemResults,
    };
  }

  // NORMAL TAX INCLUSIVE MODE (gstPercent = 0)
  // Use item-level taxes and group by tax rate
  // Step 1: Calculate item.item-total for each item (includes tax)
  // Also calculate item total WITHOUT tax by extracting using item-level taxPercent
  const itemTotals = items.map((item) => {
    const rate = item.rate || 0;
    const quantity = item.quantity || 0;
    const discountPercent = item.discountPercent || 0;
    const adjustment = item.adjustment || 0;
    const taxPercent = item.taxPercent || 0;

    // Item total WITH tax (the rate already includes tax)
    const itemTotal = calculateItemTotalTaxIncluded(
      rate,
      quantity,
      discountPercent,
      adjustment
    );

    // Extract item total WITHOUT tax (full precision, no rounding)
    // If gstPercent > 0: bill-level GST overrides item tax, so use rate × quantity directly
    // If gstPercent = 0 and taxPercent > 0: extract base from item-level tax
    // If taxPercent = 0: no extraction needed
    let itemTotalWithoutTax: number;
    if (gstPercent > 0) {
      // Bill-level GST overrides item-level tax - use rate × quantity directly
      itemTotalWithoutTax = rate * quantity * (1 - discountPercent / 100) + adjustment;
    } else if (taxPercent > 0) {
      // No bill-level GST - extract base from item-level tax
      itemTotalWithoutTax = itemTotal / (1 + taxPercent / 100);
    } else {
      itemTotalWithoutTax = itemTotal;
    }

    return {
      item,
      itemTotal,
      itemTotalWithoutTax,
      taxPercent,
    };
  });

  // Step 2: Calculate base-total (with tax) for display
  const baseTotal = itemTotals.reduce(
    (sum, { itemTotal }) => sum + itemTotal,
    0
  );

  // Step 3: Calculate base-total-without-tax for before-tax adjustments
  const baseTotalWithoutTax = itemTotals.reduce(
    (sum, { itemTotalWithoutTax }) => sum + itemTotalWithoutTax,
    0
  );

  // Step 4: Check if there are any before-tax adjustments
  const hasBeforeTaxAdjustments =
    beforeTaxDiscount1Percent > 0 ||
    beforeTaxDiscount2Percent > 0 ||
    beforeTaxAdjustment !== 0 ||
    beforeTaxAddition !== 0;

  // Step 5: Calculate before-tax-total
  // If NO adjustments: beforeTaxTotal = baseTotal (unchanged, 430 stays 430)
  // If adjustments exist: extract tax, apply adjustments to base without tax, then add item-level tax back
  let beforeTaxTotal: number;

  if (!hasBeforeTaxAdjustments) {
    // No adjustments - keep the original total with tax
    beforeTaxTotal = baseTotal;
  } else {
    // Apply bx-disc1 first, then bx-disc2 sequentially on the BASE WITHOUT TAX
    const bxDiscAmount = calculateBillDiscountAmount(
      baseTotalWithoutTax,
      beforeTaxDiscount1Percent,
      beforeTaxDiscount2Percent
    );
    const _adjustedBaseWithoutTax =
      baseTotalWithoutTax - bxDiscAmount - beforeTaxAdjustment + beforeTaxAddition;
    void _adjustedBaseWithoutTax; // Suppress unused variable warning - kept for potential future use

    // Group items by tax rate to match print template logic
    // This eliminates rounding differences by calculating per tax group instead of per item
    const taxGroups: Record<number, { baseAmount: number; items: number[] }> = {};

    itemTotals.forEach((_, index) => {
      const item = items[index];
      const taxPercent = item.taxPercent || 0;
      const itemTotalWithoutTax = itemTotals[index].itemTotalWithoutTax;

      if (!taxGroups[taxPercent]) {
        taxGroups[taxPercent] = { baseAmount: 0, items: [] };
      }
      taxGroups[taxPercent].baseAmount += itemTotalWithoutTax;
      taxGroups[taxPercent].items.push(index);
    });

    // Calculate proportions per tax group
    const totalAdjustment = bxDiscAmount + beforeTaxAdjustment - beforeTaxAddition;

    beforeTaxTotal = Object.entries(taxGroups).reduce((sum, [taxPercentStr, groupData]) => {
      const taxPercent = parseFloat(taxPercentStr);

      // Calculate proportion for this tax group
      const proportion = baseTotalWithoutTax === 0 ? 0 : groupData.baseAmount / baseTotalWithoutTax;

      // Distribute adjustment to this group
      const adjustmentForGroup = totalAdjustment * proportion;
      const adjustedGroupBase = groupData.baseAmount - adjustmentForGroup;

      // Apply tax to the adjusted group base
      const groupTotalWithTax = adjustedGroupBase * (1 + taxPercent / 100);

      return sum + groupTotalWithTax;
    }, 0);
  }

  // Step 6: Apply bill-level GST (additional global tax) to get tax-included-total
  // Note: This is ADDITIONAL tax on top of item-level tax, only when gstPercent > 0
  const billTaxAmount = (beforeTaxTotal * gstPercent) / 100;
  const taxIncludedTotal = beforeTaxTotal + billTaxAmount;

  // Step 7: Calculate item proportions based on original item totals (with tax)
  const itemProportions = itemTotals.map(({ itemTotal }) => {
    return baseTotal === 0 ? 0 : itemTotal / baseTotal;
  });

  // Step 8: Apply after-tax adjustments
  // Apply ax-disc1 first, then ax-disc2 sequentially on the result
  const axDiscAmount = calculateAfterTaxDiscountAmount(
    taxIncludedTotal,
    afterTaxDiscount1Percent,
    afterTaxDiscount2Percent
  );
  const totalBillAmount =
    taxIncludedTotal - axDiscAmount - afterTaxAdjustment + afterTaxAddition;

  // Step 8: Calculate item.s-rate = tba * item.item-proportion / item.qty
  const itemResults: ItemCalculationResult[] = items.map((item, index) => {
    const quantity = item.quantity || 0;
    const proportion = itemProportions[index];
    const sRate =
      quantity === 0 ? 0 : (totalBillAmount * proportion) / quantity;

    return {
      itemTotal: itemTotals[index].itemTotal,
      itemTotalWithoutTax: itemTotals[index].itemTotalWithoutTax,
      itemProportion: proportion,
      sRate,
    };
  });

  return {
    baseTotal,
    baseTotalWithoutTax,
    beforeTaxTotal,
    taxIncludedTotal,
    totalBillAmount,
    items: itemResults,
  };
}


/**
 * Calculate bill amount for tax.excluded mode
 *
 * else {
 *   item.item-total-without-item-tax = ((item.rate * item.qty) - item.disc) + adj
 *   base-total-without-item-tax = SumForItems(item-total)
 *   base-total-without-item-tax-after-disc-adj = (base-total-without-item-tax - bx-disc) - bx-adj + bx-add
 *   item.item-total = (((item.rate * item.qty) - item.disc) + adj) + item.tax
 *   base-total = SumForItems(item-total)
 *   item.item-proportion = item-total/base-total
 *   tax-included-total = SumForItems((base-total-without-item-tax-after-disc-adj * item-total-without-item-tax/base-total-without-item-tax) * (1 + item.tax/100))
 * }
 */
function calculateBillAmountTaxExcluded(
  items: SaleItem[],
  beforeTaxDiscount1Percent: number,
  beforeTaxDiscount2Percent: number,
  beforeTaxAdjustment: number,
  beforeTaxAddition: number,
  afterTaxDiscount1Percent: number,
  afterTaxDiscount2Percent: number,
  afterTaxAdjustment: number,
  afterTaxAddition: number,
  afterTaxDiscount1Amount: number = 0, // Amount-based discount (optional)
  afterTaxDiscount2Amount: number = 0  // Amount-based discount (optional)
): BillCalculationResult {
  // Step 1: Calculate item.item-total-without-item-tax for each item
  const itemTotalsWithoutTax = items.map((item) => {
    const rate = item.rate || 0;
    const quantity = item.quantity || 0;
    const discountPercent = item.discountPercent || 0;
    const adjustment = item.adjustment || 0;

    const itemTotalWithoutTax = calculateItemTotalWithoutTax(
      rate,
      quantity,
      discountPercent,
      adjustment
    );

    return {
      item,
      itemTotalWithoutTax,
    };
  });

  // Step 2: Calculate base-total-without-item-tax = SumForItems(item-total)
  const baseTotalWithoutTax = itemTotalsWithoutTax.reduce(
    (sum, { itemTotalWithoutTax }) => sum + itemTotalWithoutTax,
    0
  );

  // Step 3: Calculate base-total-without-item-tax-after-disc-adj
  // Apply bx-disc1 first, then bx-disc2 sequentially on the result
  // before-tax-after-disc1 = base-total-without-item-tax * (1 - bx-disc1/100)
  // before-tax-after-disc2 = before-tax-after-disc1 * (1 - bx-disc2/100)
  // base-total-without-item-tax-after-disc-adj = before-tax-after-disc2 - bx-adj + bx-add
  const bxDiscAmount = calculateBillDiscountAmount(
    baseTotalWithoutTax,
    beforeTaxDiscount1Percent,
    beforeTaxDiscount2Percent
  );
  const baseTotalWithoutTaxAfterDiscAdj =
    baseTotalWithoutTax -
    bxDiscAmount -
    beforeTaxAdjustment +
    beforeTaxAddition;

  // Step 4: Calculate item.item-total = (((item.rate * item.qty) - item.disc) + adj) + item.tax
  const itemTotals = items.map((item, index) => {
    const rate = item.rate || 0;
    const quantity = item.quantity || 0;
    const discountPercent = item.discountPercent || 0;
    const adjustment = item.adjustment || 0;
    const taxPercent = item.taxPercent || 0;

    const itemTotal = calculateItemTotalTaxExcluded(
      rate,
      quantity,
      discountPercent,
      adjustment,
      taxPercent
    );

    return {
      item,
      itemTotal,
      itemTotalWithoutTax: itemTotalsWithoutTax[index].itemTotalWithoutTax,
    };
  });

  // Step 5: Calculate base-total = SumForItems(item-total)
  const baseTotal = itemTotals.reduce(
    (sum, { itemTotal }) => sum + itemTotal,
    0
  );

  // Step 6: Calculate item.item-proportion = item-total/base-total
  const itemProportions = itemTotals.map(({ itemTotal }) => {
    return baseTotal === 0 ? 0 : itemTotal / baseTotal;
  });

  // Step 7: Calculate tax-included-total
  // Group items by tax rate to match print template logic (same as tax-inclusive mode)
  // This eliminates rounding differences by calculating per tax group instead of per item
  const taxGroups: Record<number, { baseAmount: number; items: number[] }> = {};

  itemTotalsWithoutTax.forEach((itemData, index) => {
    const item = items[index];
    const taxPercent = item.taxPercent || 0;
    const itemTotalWithoutTax = itemData.itemTotalWithoutTax;

    if (!taxGroups[taxPercent]) {
      taxGroups[taxPercent] = { baseAmount: 0, items: [] };
    }
    taxGroups[taxPercent].baseAmount += itemTotalWithoutTax;
    taxGroups[taxPercent].items.push(index);
  });

  // Calculate total adjustment
  const totalAdjustment = bxDiscAmount + beforeTaxAdjustment - beforeTaxAddition;

  const taxIncludedTotal = Object.entries(taxGroups).reduce((sum, [taxPercentStr, groupData]) => {
    const taxPercent = parseFloat(taxPercentStr);

    // Calculate proportion for this tax group
    const proportion = baseTotalWithoutTax === 0 ? 0 : groupData.baseAmount / baseTotalWithoutTax;

    // Distribute adjustment to this group
    const adjustmentForGroup = totalAdjustment * proportion;
    const adjustedGroupBase = groupData.baseAmount - adjustmentForGroup;

    // Apply tax to the adjusted group base
    const groupTotalWithTax = adjustedGroupBase * (1 + taxPercent / 100);

    return sum + groupTotalWithTax;
  }, 0);

  // Step 8: Calculate tba
  // Use amount-based discounts if provided (non-zero), otherwise use percentage-based
  let axDiscAmount: number;
  if (afterTaxDiscount1Amount > 0 || afterTaxDiscount2Amount > 0) {
    // Use amount-based discounts (like print invoice)
    axDiscAmount = afterTaxDiscount1Amount + afterTaxDiscount2Amount;
  } else {
    // Fall back to percentage-based calculation
    axDiscAmount = calculateAfterTaxDiscountAmount(
      taxIncludedTotal,
      afterTaxDiscount1Percent,
      afterTaxDiscount2Percent
    );
  }

  const totalBillAmount =
    taxIncludedTotal - axDiscAmount - afterTaxAdjustment + afterTaxAddition;

  // Step 9: Calculate item.s-rate = tba * item.item-proportion / item.qty
  const itemResults: ItemCalculationResult[] = items.map((item, index) => {
    const quantity = item.quantity || 0;
    const proportion = itemProportions[index];
    const sRate =
      quantity === 0 ? 0 : (totalBillAmount * proportion) / quantity;

    return {
      itemTotal: itemTotals[index].itemTotal,
      itemTotalWithoutTax: itemTotals[index].itemTotalWithoutTax,
      itemProportion: proportion,
      sRate,
    };
  });

  return {
    baseTotal,
    baseTotalWithoutTax,
    beforeTaxTotal: baseTotalWithoutTaxAfterDiscAdj,
    taxIncludedTotal,
    totalBillAmount,
    items: itemResults,
  };
}
