# New Purchase Page

## Overview
The New Purchase Page allows users to create, edit, and manage purchase invoices with vendor details, tax calculations, discounts, and multiple payment methods.

## Route
- **Path**: `/dashboard/purchase/new`
- **Access**: Click the "Add Purchase" button in the dashboard header

## Features

### 1. Purchase Header
- **Type Selection**: General/Local purchase type
- **Date & Time Display**: Auto-populated with current date and time
- **Purchase Date & Time**: Editable date and time fields
- **Vendor Information**:
  - Vendor ID (searchable by ID or mobile number)
  - Vendor Name (auto-populated)
- **Sales Person**: ID or code entry
- **Reference**: Optional reference field

### 2. Item Management
- **Upload from File**: Bulk import items from file
- **Print All Barcode**: Generate barcodes for all items
- **Unknown Items**: Add items without pre-existing records

### 3. Item Table Columns
The table includes 31 columns as specified:
1. Item name *
2. Item code
3. Barcode *
4. HSN code
5. Unit (NOS, MTR, LTR, KGS, PCS) *
6. QTY *
7. Free QTY (not affecting rate/price)
8. Min QTY (minimum quantity threshold)
9. Rate *
10. P.Rate (Purchase Rate after adjustments) *
11. Discount amount
12. Discount %
13. Adjustment
14. Rate After Disc & adj
15. Tax % *
16. Tax amount
17. Est % *
18. Est Amount
19. Purchase Cost
20. Billed Cost *
21. MRP *
22. Sale price *
23. Profit amount (Sale price - Billed cost)
24. Purchase amount *
25. Billed amount
26. Sale amount *
27. Batch
28. Manufacture date
29. Expiry date
30. Category (defaulted to "general")
31. Action (delete button)

### 4. Pricing & Calculations

#### Before Tax Section
- Tax Inclusive checkbox
- Sub Total display
- Discount 1 (% or amount)
- Discount 2 (% or amount)
- Adjustments (reduction amount)
- Additions (if any)

#### After Tax Section
- GST % selection
- Discount 1 (% or amount)
- Discount 2 (% or amount)
- Adjustments
- Additions
- Freight Amount

#### Total
- Total Bill Amount (large, prominent display)

### 5. Payment & Additional Details
- **Create a Return**: Link return invoice
- **Return Reference**: Reference number entry
- **Payment Methods**: UPI, Card, Cash, Cheque, Both
- **Fully Paid**: Yes/No selection
- **Vendor Note**: Text area for additional notes

### 6. Action Buttons
- **Cancel**: Discard and return
- **Save as Draft**: Save without finalizing
- **Save and Print**: Finalize and print invoice

## API Structure

### Request Format
```typescript
{
  vendorId: string;
  vendorCode: string;
  reference: string;
  orderDate: string;
  orderTime: string;
  purchaseDate: string;
  salesmanId: string;
  salesmanCode: string;
  salesmanName: string;
  types: ["general", "local"];
  isTaxInclusive: boolean;
  showBeforeTax: boolean;
  showAfterTax: boolean;
  beforeTaxDiscount1Percent: number;
  beforeTaxDiscount1Amount: number;
  beforeTaxDiscount2Percent: number;
  beforeTaxDiscount2Amount: number;
  beforeTaxAdjustment: number;
  beforeTaxAddition: number;
  gstPercent: number;
  estimatePercent: number;
  afterTaxDiscount1Percent: number;
  afterTaxDiscount1Amount: number;
  afterTaxDiscount2Percent: number;
  afterTaxDiscount2Amount: number;
  afterTaxAdjustment: number;
  afterTaxAddition: number;
  freightAmount: number;
  paymentMethods: ["upi", "cash"];
  paymentBreakdown: [
    {
      method: "upi";
      amount: 500;
      transactionId: "UPI123456";
    }
  ];
  isFullyPaid: boolean;
  paidAmount: number;
  vendorNote: string;
  items: PurchaseItem[];
  storeId: string;
  createdBy: string;
}
```

## File Structure
```
src/app/dashboard/purchase/new/
├── page.tsx                 # Main page component
├── layout.tsx              # Layout wrapper
├── components/
│   ├── PurchaseHeader.tsx  # Header with vendor details
│   ├── ActionButtons.tsx   # Upload and print buttons
│   ├── PurchaseItemsTable.tsx  # Items table with all columns
│   ├── PurchaseSummary.tsx     # Tax and discount calculations
│   ├── PaymentDetails.tsx      # Payment method selection
│   ├── FooterActions.tsx       # Save/Cancel buttons
│   └── index.ts               # Component exports
└── types/
    └── purchaseTypes.ts    # TypeScript type definitions
```

## Design Specifications
- Based on Figma design: AiBillo_V2 (Node ID: 856-1640)
- **Colors**:
  - Primary: #E11D48 (red)
  - Secondary: #264653 (teal)
  - Text Primary: #404040
  - Text Secondary: #626262
  - Background: #FFFFFF
  - Background Alt: #FEFAFB
- **Typography**: DM Sans
- **Border Radius**: 14px (inputs), 20px (cards)
- **Spacing**: Following exact Figma measurements

## Next Steps
1. Implement item calculations logic
2. Connect to backend API
3. Add form validation
4. Implement file upload functionality
5. Add barcode generation
6. Implement search functionality for vendors and products
7. Add error handling and loading states
8. Implement draft save functionality
9. Add print functionality
10. Connect to outlet configuration settings
