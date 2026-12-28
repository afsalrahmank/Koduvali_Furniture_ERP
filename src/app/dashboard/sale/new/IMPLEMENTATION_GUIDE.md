# Purchase Page - Dynamic Table and Summary Implementation Guide

## Overview
This document outlines the complete implementation for making the purchase table editable with product search and dynamic calculations that reflect in the Purchase Summary.

## Features Implemented

### 1. Dummy Product Data
- **File**: `data/dummyProducts.ts`
- Contains 10 sample products
- Includes `searchProducts()` function for filtering
- Product structure matches API response format

### 2. Calculation Utilities
- **File**: `utils/calculations.ts`
- All calculation functions for individual items
- Purchase summary total calculations
- Includes:
  - `calculateItemPRate()` - Rate - Discount + Adjustment
  - `calculateTaxAmount()` - Based on quantity and tax%
  - `calculatePurchaseAmount()` - Final purchase amount per item
  - `recalculateItem()` - Recalculates all derived fields
  - `calculateTotals()` - Overall summary calculations

### 3. Fixed UI Elements
- **+/- Buttons**: Replaced line drawings with proper SVG icons
- Adjustments: Shows minus (-) icon
- Additions: Shows plus (+) icon

## Implementation Steps Needed

### Step 1: Update PurchaseItemsTable Component

The table needs to be enhanced with:

1. **Product Search in Item Name Column**:
```typescript
// Add search state
const [searchQuery, setSearchQuery] = useState('');
const [searchResults, setSearchResults] = useState<ProductSearchResult[]>([]);
const [showDropdown, setShowDropdown] = useState(false);

// In Item Name input:
<input
  type="text"
  value={searchQuery}
  onChange={(e) => {
    setSearchQuery(e.target.value);
    const results = searchProducts(e.target.value);
    setSearchResults(results.products);
    setShowDropdown(true);
  }}
  onFocus={() => setShowDropdown(true)}
/>

// Show dropdown with results
{showDropdown && searchResults.length > 0 && (
  <div className="absolute z-10 bg-white shadow-lg rounded-lg max-h-60 overflow-y-auto">
    {searchResults.map(product => (
      <div onClick={() => handleProductSelect(product)}>
        {product.itemName} - {product.productCode}
      </div>
    ))}
  </div>
)}
```

2. **Handle Product Selection**:
```typescript
const handleProductSelect = (product: ProductSearchResult) => {
  const newItem: PurchaseItem = {
    id: product.id,
    productId: product.productCode,
    itemName: product.itemName,
    barcode: product.barcode,  // Not editable
    rate: product.purchasePrice,
    salePrice: product.salePrice,
    quantity: 1,
    // All other fields default to 0
    freeQuantity: 0,
    discountAmount: 0,
    discountPercent: 0,
    adjustment: 0,
    taxPercent: 0,
    estimatePercent: 0,
    billedCost: product.purchasePrice,
    mrp: product.salePrice,
    // ... rest of fields
  };
  
  const recalculated = recalculateItem(newItem);
  onItemsChange([...items, recalculated]);
};
```

3. **Make Columns Editable** (except barcode):
```typescript
const handleFieldChange = (index: number, field: keyof PurchaseItem, value: any) => {
  const updatedItems = [...items];
  updatedItems[index] = {
    ...updatedItems[index],
    [field]: value
  };
  
  // Recalculate derived fields
  updatedItems[index] = recalculateItem(updatedItems[index]);
  
  onItemsChange(updatedItems);
};

// In renderCell:
<input
  value={item[column.key]}
  onChange={(e) => handleFieldChange(index, column.key, e.target.value)}
  disabled={column.key === 'barcode'}  // Barcode not editable
/>
```

### Step 2: Update Purchase Summary Component

Make all fields controlled and connected to parent state:

```typescript
interface PurchaseSummaryProps {
  // ... existing props
  beforeTaxDiscount1: number;
  beforeTaxDiscount2: number;
  beforeTaxAdjustment: number;
  beforeTaxAddition: number;
  // ... similar for after tax
  onBeforeTaxDiscount1Change: (value: number) => void;
  onBeforeTaxDiscount2Change: (value: number) => void;
  onBeforeTaxAdjustmentChange: (value: number) => void;
  onBeforeTaxAdditionChange: (value: number) => void;
  // ... similar for after tax
}

// For +/- buttons:
<button onClick={() => onBeforeTaxAdjustmentChange(beforeTaxAdjustment - 10)}>
  {/* - icon */}
</button>

<button onClick={() => onBeforeTaxAdditionChange(beforeTaxAddition + 10)}>
  {/* + icon */}
</button>

// For input fields:
<input
  value={beforeTaxDiscount1}
  onChange={(e) => onBeforeTaxDiscount1Change(parseFloat(e.target.value) || 0)}
/>
```

### Step 3: Update Main Page Component

Connect everything together:

```typescript
// Add states for all summary fields
const [beforeTaxDiscount1, setBeforeTaxDiscount1] = useState(0);
const [beforeTaxDiscount2, setBeforeTaxDiscount2] = useState(0);
const [beforeTaxAdjustment, setBeforeTaxAdjustment] = useState(0);
const [beforeTaxAddition, setBeforeTaxAddition] = useState(0);
const [gstPercent, setGstPercent] = useState(0);
const [afterTaxDiscount1, setAfterTaxDiscount1] = useState(0);
const [afterTaxDiscount2, setAfterTaxDiscount2] = useState(0);
const [afterTaxAdjustment, setAfterTaxAdjustment] = useState(0);
const [afterTaxAddition, setAfterTaxAddition] = useState(0);
const [freightAmount, setFreightAmount] = useState(0);

// Calculate totals
const totals = calculateTotals(
  formData.items,
  formData.isTaxInclusive,
  beforeTaxDiscount1,
  beforeTaxDiscount2,
  beforeTaxAdjustment,
  beforeTaxAddition,
  gstPercent,
  afterTaxDiscount1,
  afterTaxDiscount2,
  afterTaxAdjustment,
  afterTaxAddition,
  freightAmount
);

// Pass to PurchaseSummary:
<PurchaseSummary
  subTotal={totals.subTotal}
  totalBillAmount={totals.totalBillAmount}
  beforeTaxDiscount1={beforeTaxDiscount1}
  onBeforeTaxDiscount1Change={setBeforeTaxDiscount1}
  // ... all other props
/>
```

## Calculation Flow

1. **User adds product** → Product selected from search dropdown
2. **New row added** → All fields initialized (rate from product, others to 0)
3. **User edits any field** → `recalculateItem()` updates all derived fields:
   - P.Rate = Rate - Discount + Adjustment
   - Rate After Disc & adj = P.Rate
   - Tax amount = (Rate After Disc & adj × Quantity × Tax%) / 100
   - Purchase Cost = Rate After Disc & adj + (Tax amount / Quantity)
   - Purchase amount = (Rate After Disc & adj × Quantity) + Tax amount
   - Billed amount = Billed Cost × Quantity
   - Sale amount = Sale price × Quantity
   - Profit amount = Sale amount - Purchase amount

4. **Table updates** → `calculateTotals()` runs:
   - Sub total = Sum of all purchase amounts
   - Apply before-tax discounts/adjustments
   - Add GST
   - Apply after-tax discounts/adjustments
   - Add freight
   - Final = Total Bill Amount

5. **Summary displays** → All calculations reflected in real-time

## Key Points

- **Barcode**: Not editable (comes from product API)
- **Calculated Fields**: Auto-update, shown as disabled inputs
- **Editable Fields**: All except barcode and calculated fields
- **+/- Buttons**: Increment/decrement by 10 (customizable)
- **Type Toggles**: % vs ₹ for discount fields
- **Real-time**: All changes immediately reflected across components

## Files Modified/Created

✅ Created:
- `data/dummyProducts.ts` - Product search data
- `utils/calculations.ts` - All calculation logic
- This README.md

🔄 Need Updates:
- `components/PurchaseItemsTable.tsx` - Add search & edit functionality
- `components/PurchaseSummary.tsx` - Connect all inputs to parent state
- `page.tsx` - Add state management for all summary fields

## Next Steps

1. Update `PurchaseItemsTable.tsx` with search dropdown
2. Make all table cells editable (except barcode)
3. Update `PurchaseSummary.tsx` to use controlled inputs
4. Connect all states in `page.tsx`
5. Test calculation flow end-to-end
