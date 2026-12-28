# Invoice Settings API Mapping

**Last Updated:** Based on current implementation (after code cleanup and fixes)

## 🎯 Current Implementation Status

### ✅ Fully Implemented
- **Invoice Settings API Integration** - All 22 fields are saved to `/settings/invoice` endpoint
- **Print Settings API Integration** - All 12 fields are saved to `/settings/print` endpoint
- **Individual Discount/Adjustment Toggles** - All 8 toggles (4 Before Tax, 4 After Tax) have UI and are functional
- **Sale Types Management** - Full UI with add/remove functionality
- **Payment Methods** - UI exists, needs integration with `/settings/all.paymentMethods`
- **Print Settings UI** - All fields have UI except `printRepeatHeader` (uses default)

### ⚠️ Partially Implemented
- **GST Percentage** - State exists, value saved to API, but UI field is read-only (needs functionality)
- **Estimate Percentage** - State exists, value saved to API, but no UI field exists
- **Settings Loading** - Save functionality works, but settings are NOT loaded on page mount

### ❌ Not Implemented
- **Settings Loading on Mount** - `getInvoiceSettings()` and `getPrintSettings()` exist but are not called
- **`/settings/all` API Integration** - Main endpoint exists but not used (using separate endpoints)
- **Invoice Format API** - UI exists but no backend API support
- **Invoice Template API** - UI exists but no backend API support

## ✅ Cross-Verification Results

**After analyzing `/settings/all` API:**

| Category | Status | Details |
|----------|--------|---------|
| **Payment Methods** | ✅ **FOUND** | Was marked as missing, but exists in `/settings/all.paymentMethods` |
| **Invoice Format** | ❌ **MISSING** | Not in `/settings/all` - needs backend implementation |
| **Invoice Template** | ❌ **MISSING** | Not in `/settings/all` - needs backend implementation |
| **Invoice Settings** | ✅ **FOUND** | All fields exist in `/settings/all.invoice` |
| **Print Settings** | ✅ **FOUND** | All fields exist in `/settings/all.print` |
| **New Sections** | ✅ **FOUND** | `printCopies`, `invoiceView`, `footer`, `totalTaxes` (not in current UI) |

## 📊 Quick Summary

**Current Status:**
- ✅ **MAIN API FOUND:** `/settings/all` - Contains all settings in one endpoint
- ✅ 2 separate endpoints also exist (`/settings/invoice`, `/settings/print`) - Currently being used
- ✅ **Payment Methods FOUND** - Part of `/settings/all` (not missing!)
- ❌ Invoice format settings - **NOT in API** (truly missing)
- ❌ Invoice template/design settings - **NOT in API** (truly missing)
- ⚠️ **Settings are saved but NOT loaded on page mount** - Critical issue
- ⚠️ 14 UI fields missing from APIs (invoice format, template settings)
- ⚠️ 2 API fields need UI implementation (GST Percent - read-only, Estimate Percent - missing)

**Implementation Coverage:**
- Invoice Settings: 22/22 fields in API, ✅ 20/22 have UI or are saved, ⚠️ 2 need UI (GST/Estimate Percent)
- Print Settings: 12/12 fields in API, ✅ 11/12 have UI, ⚠️ 1 uses default (`printRepeatHeader`)
- Payment Methods: ✅ Found in `/settings/all`, ⚠️ UI exists but not integrated with API
- Missing from API: Invoice format (5 fields), Invoice template (6+ fields)

## 📋 API Endpoints Summary

| Endpoint | Method | Purpose | Status | Implementation | Notes |
|----------|--------|---------|--------|----------------|-------|
| `/settings/all` | POST | Save ALL settings | ✅ **MAIN ENDPOINT** | Needs implementation | Contains all sections |
| `/settings/all` | GET | Load ALL settings | ✅ **MAIN ENDPOINT** | Needs implementation | Contains all sections |
| `/settings/invoice` | POST | Save invoice configuration | ✅ Implemented | `saveInvoiceSettings()` | May be alias or separate |
| `/settings/invoice` | GET | Load invoice configuration | ✅ Implemented | `getInvoiceSettings()` | May be alias or separate |
| `/settings/print` | POST | Save print/display settings | ✅ Implemented | `savePrintSettings()` | May be alias or separate |
| `/settings/print` | GET | Load print/display settings | ✅ Implemented | `getPrintSettings()` | May be alias or separate |
| `/settings/invoice-format` | POST | Save invoice number format | ❌ **NOT IN API** | N/A | **Truly missing from backend** |
| `/settings/invoice-format` | GET | Load invoice number format | ❌ **NOT IN API** | N/A | **Truly missing from backend** |
| `/settings/payment-methods` | POST | Save payment methods | ✅ **IN `/settings/all`** | Needs integration | Part of main API |
| `/settings/payment-methods` | GET | Load payment methods | ✅ **IN `/settings/all`** | Needs integration | Part of main API |
| `/settings/invoice-template` | POST | Save template/design | ❌ **NOT IN API** | N/A | **Truly missing from backend** |
| `/settings/invoice-template` | GET | Load template/design | ❌ **NOT IN API** | N/A | **Truly missing from backend** |

## 🎯 `/settings/all` API Structure

The main API endpoint `/settings/all` contains the following sections:

| Section | Status | In Current UI? | Notes |
|---------|--------|---------------|-------|
| `general` | ✅ In API | ❌ No | General application settings (not in invoice-options page) |
| `print` | ✅ In API | ✅ Yes | Print/display settings (matches current `/settings/print`) |
| `printCopies` | ✅ In API | ❌ No | Print copies configuration (NEW - not in current UI) |
| `invoiceView` | ✅ In API | ❌ No | Invoice view settings (NEW - not in current UI) |
| `invoice` | ✅ In API | ✅ Yes | Invoice configuration (matches current `/settings/invoice`) |
| `purchaseInvoice` | ✅ In API | ❌ No | Purchase invoice settings (not in invoice-options page) |
| `paymentMethods` | ✅ **FOUND!** | ✅ Yes | **Was marked as missing - NOW FOUND in API** |
| `footer` | ✅ In API | ⚠️ Partial | Footer settings (NEW - ending note toggle exists, but not content) |
| `totalTaxes` | ✅ In API | ❌ No | Total/taxes display settings (NEW - not in current UI) |
| `invoiceFormat` | ❌ **MISSING** | ✅ Yes | Invoice number format - **NOT in API, needs backend** |
| `invoiceTemplate` | ❌ **MISSING** | ✅ Yes | Template/design settings - **NOT in API, needs backend** |

## ✅ Fields with UI Implementation - `/settings/invoice` API

| API Field | UI State/Field | Status |
|-----------|---------------|--------|
| `invoiceEnableType` | `states.saleTypes` | ✅ Mapped |
| `invoiceDefaultType` | `defaultTypeId` | ✅ Mapped |
| `customTypeNames` | `saleTypes` array | ✅ Mapped |
| `invoiceEnableReference` | `states.reference` | ✅ Mapped |
| `invoiceEnableSalesman` | `states.salesPerson` | ✅ Mapped |
| `invoiceTaxInclusive` | `states.taxInclusive` | ✅ Mapped |
| `invoiceGstType` | `gstType` | ✅ Mapped |
| `invoiceEnableFreightAmount` | `states.freightAmount` | ✅ Mapped |
| `invoiceEnableSaleNote` | `states.saleNote` | ✅ Mapped |
| `invoiceEnableReturnOption` | `states.createReturn` | ✅ Mapped |
| `invoiceEnableReturnRef` | `states.returnRef` | ✅ Mapped |

## ⚠️ Fields with State but No UI (Using Defaults)

| API Field | State Variable | Default Value | Status | Notes |
|-----------|---------------|---------------|--------|-------|
| `invoiceShowBeforeTax` | `showBeforeTax` | `true` | ✅ **SAVED** | No UI toggle, but value is saved to API |
| `invoiceShowAfterTax` | `showAfterTax` | `true` | ✅ **SAVED** | No UI toggle, but value is saved to API |
| `invoiceEnableBeforeTaxDiscount1` | `enableBeforeTaxDiscount1` | `false` | ✅ **HAS UI** | Toggle exists in "Discount and Adjustment – Before Tax" section |
| `invoiceEnableBeforeTaxDiscount2` | `enableBeforeTaxDiscount2` | `false` | ✅ **HAS UI** | Toggle exists in "Discount and Adjustment – Before Tax" section |
| `invoiceEnableBeforeTaxAdjustment` | `enableBeforeTaxAdjustment` | `false` | ✅ **HAS UI** | Toggle exists in "Discount and Adjustment – Before Tax" section |
| `invoiceEnableBeforeTaxAddition` | `enableBeforeTaxAddition` | `false` | ✅ **HAS UI** | Toggle exists in "Discount and Adjustment – Before Tax" section |
| `invoiceEnableAfterTaxDiscount1` | `enableAfterTaxDiscount1` | `false` | ✅ **HAS UI** | Toggle exists in "Discount and Adjustment – After Tax" section |
| `invoiceEnableAfterTaxDiscount2` | `enableAfterTaxDiscount2` | `false` | ✅ **HAS UI** | Toggle exists in "Discount and Adjustment – After Tax" section |
| `invoiceEnableAfterTaxAdjustment` | `enableAfterTaxAdjustment` | `false` | ✅ **HAS UI** | Toggle exists in "Discount and Adjustment – After Tax" section |
| `invoiceEnableAfterTaxAddition` | `enableAfterTaxAddition` | `false` | ✅ **HAS UI** | Toggle exists in "Discount and Adjustment – After Tax" section |
| `invoiceEnableInstantPurchase` | `enableInstantPurchase` | `false` | ✅ **SAVED** | No UI toggle, but value is saved to API |

## ⚠️ Fields with UI but No State (Needs Implementation)

| API Field | UI Location | Status | Notes |
|-----------|-------------|--------|-------|
| `invoiceGstPercent` | Tax & Additions card - "GST Percentage" field | ⚠️ **READ-ONLY** | State exists (`gstPercent`) but no setter - field is read-only dropdown. Value is saved to API with default `0`. |
| `invoiceEstimatePercent` | Not found in UI | ⚠️ **MISSING UI** | State exists (`estimatePercent`) with default `0` and is saved to API, but no UI input field exists. |

## 📝 Notes

1. ✅ **"Discount and Adjustment" toggles**: **IMPLEMENTED** - The UI now has individual toggles for:
   - Discount 1 (Before Tax) - `enableBeforeTaxDiscount1`
   - Discount 2 (Before Tax) - `enableBeforeTaxDiscount2`
   - Adjustment (Before Tax) - `enableBeforeTaxAdjustment`
   - Addition (Before Tax) - `enableBeforeTaxAddition`
   - Discount 1 (After Tax) - `enableAfterTaxDiscount1`
   - Discount 2 (After Tax) - `enableAfterTaxDiscount2`
   - Adjustment (After Tax) - `enableAfterTaxAdjustment`
   - Addition (After Tax) - `enableAfterTaxAddition`
   
   These appear as sub-toggles when "Discount and Adjustment – Before Tax" or "Discount and Adjustment – After Tax" are enabled.

2. ⚠️ **GST Percentage**: The field exists in the UI but is read-only (dropdown with no functionality). 
   - State variable exists (`gstPercent`) with default value `0`
   - Value is saved to API
   - **Needs**: Input field functionality or working dropdown

3. ⚠️ **Estimate Percentage**: This field is completely missing from the UI.
   - State variable exists (`estimatePercent`) with default value `0`
   - Value is saved to API
   - **Needs**: UI input field to be added

4. **Print Settings API** (`/settings/print`): ✅ **IMPLEMENTED**
   
   | API Field | UI State/Field | Status |
   |-----------|---------------|--------|
   | `printCompanyName` | `companyName` (if `printSettings.companyName` is true) | ✅ Mapped |
   | `printCompanyLogo` | `companyLogo` file converted to base64 | ✅ Mapped |
   | `printCompanyAddress` | `companyAddress` (if `printSettings.companyAddress` is true) | ✅ Mapped |
   | `printCompanyEmail` | `companyEmail` (if `printSettings.companyEmail` is true) | ✅ Mapped |
   | `printCompanyPhone` | `companyPhone` (if `printSettings.companyPhone` is true) | ✅ Mapped |
   | `printCompanyGstNumber` | `companyGstin` (if `printSettings.companyGstin` is true) | ✅ Mapped |
   | `printPaperSize` | `paperSize` | ✅ Mapped |
   | `printOrientation` | `paperOrientation` | ✅ Mapped |
   | `printCompanyNameTextSize` | `companyNameSize` (mapped via `mapTextSizeToApi`) | ✅ Mapped |
   | `printInvoiceTextSize` | `invoiceTextSize` (mapped via `mapTextSizeToApi`) | ✅ Mapped |
   | `printRepeatHeader` | Default: `true` | ⚠️ Not in UI, using default |
   | `printRegularPrinterDefault` | `makeRegularDefault` | ✅ Mapped |
   
   **Note**: Logo is converted to base64 string before sending. Text sizes are mapped from UI format ("small", "medium", "large", "xlarge") to API format ("very_small", "small", "medium", "large", "very_large").

## ✅ Found in `/settings/all` API

### Payment Methods Configuration
**Status:** ✅ **FOUND in `/settings/all` API**

**API Structure:**
```json
{
  "paymentMethods": {
    "paymentMethodEnableUPI": true,
    "paymentMethodEnableCard": true,
    "paymentMethodEnableCash": true,
    "paymentMethodEnableCheque": true,
    "paymentMethodEnableBNPL": true,
    "paymentMethodCustomMethods": ["Credit Card", "Debit Card", "Wallet"]
  }
}
```

**UI Fields Mapping:**
- `paymentMethods` array → Maps to enabled methods + `paymentMethodCustomMethods`
- `paymentSelection` → Maps to individual `paymentMethodEnable*` booleans

**Action Required:** Update save handler to use `/settings/all` API or integrate payment methods section.

## ❌ Truly Missing from API - UI Fields Without Backend Support

The following UI fields exist but **DO NOT** have corresponding API support in `/settings/all`. These need backend implementation:

### 1. Invoice Number Format Settings
**Status:** ❌ **NOT IN `/settings/all` API**

**UI Fields:**
- `formatMode` ("manual" | "auto")
- `formatPrefix` (string)
- `formatStart` (string)
- `formatMinDigits` (string)
- `formatSuffix` (string)

**Backend Action Required:** Add to `/settings/all` API:
```json
{
  "invoiceFormat": {
    "invoiceFormatMode": "auto" | "manual",
    "invoiceFormatPrefix": "string",
    "invoiceFormatStart": "string",
    "invoiceFormatMinDigits": "string",
    "invoiceFormatSuffix": "string"
  }
}
```

### 2. Invoice Template/Design Settings
**Status:** ❌ **NOT IN `/settings/all` API**

**UI Fields:**
- `invoiceTypeIndex` / `selectedTemplate` (template selection: Type 1-5)
- `primaryColor` (hex color string)
- `paperType` ("regular" | "thermal") - Note: `paperType` exists in UI but not in print API
- `extraSpaceTop` (number)
- `endingNote` (string - content, not just toggle in footer)
- `printTableColumns` (Record<string, boolean>)

**Backend Action Required:** Add to `/settings/all` API:
```json
{
  "invoiceTemplate": {
    "invoiceTemplate": "template1" | "template2" | "template3" | "template4" | "template5",
    "primaryColor": "#00C0E8",
    "paperType": "regular" | "thermal",
    "extraSpaceTop": 0,
    "endingNote": "string",
    "printTableColumns": {
      "itemName": true,
      "itemCode": true,
      ...
    }
  }
}
```

### 3. Sales Table Columns Configuration
**UI Fields:**
- `salesColumns` (array of column definitions with checked state)

**Note:** Similar to `purchaseInvoiceItemColumnVisibility` in purchase invoice section, but for sales invoice columns.

## ⚠️ Current UI Issues - Fields That Need API Mapping

### 1. Generic Discount/Adjustment Toggles
**Current UI:** Generic toggles `discountBefore` and `discountAfter`
**API Requires:** Separate toggles for:
- `invoiceEnableBeforeTaxDiscount1`
- `invoiceEnableBeforeTaxDiscount2`
- `invoiceEnableBeforeTaxAdjustment`
- `invoiceEnableBeforeTaxAddition`
- `invoiceEnableAfterTaxDiscount1`
- `invoiceEnableAfterTaxDiscount2`
- `invoiceEnableAfterTaxAdjustment`
- `invoiceEnableAfterTaxAddition`

**Action Required:** Split the generic toggles into individual toggles in the UI.

### 2. Ending Note
**Current:** `endingNote` is stored as content in UI, but only the toggle (`printSettings.endingNote`) is in the print API.
**Issue:** The actual ending note content is not saved to any API.
**Action Required:** Add `endingNote` content to `/settings/print` API or create a separate field.

## 📊 Complete Field Mapping Summary

### `/settings/invoice` API Coverage
- ✅ **22/22 fields** have state variables
- ✅ **8/22 fields** have UI toggles (discount/adjustment toggles - **IMPLEMENTED**)
- ⚠️ **3/22 fields** use defaults without UI toggles (`showBeforeTax`, `showAfterTax`, `enableInstantPurchase`) - **Values are saved to API**
- ⚠️ **2/22 fields** need UI implementation (GST Percent - read-only, Estimate Percent - missing UI)

### `/settings/print` API Coverage
- ✅ **12/12 fields** mapped
- ⚠️ **1/12 fields** missing UI (`printRepeatHeader`)

### Missing API Endpoints
- ❌ Invoice format settings (5 fields)
- ❌ Payment methods (2 fields)
- ❌ Invoice template/design (6+ fields)
- ❌ Sales table columns configuration

## 🔄 Next Steps - Priority Order

### Critical Priority (Core Functionality)
1. ⚠️ **TODO:** **Load settings on page mount** - Currently settings are never loaded
   - ✅ `getInvoiceSettings()` function exists
   - ✅ `getPrintSettings()` function exists
   - ❌ **NOT CALLED** - Need to add `useEffect` to load settings on component mount
   - ❌ Need to populate all UI state from API response
   - ❌ Need to handle loading states and errors
2. ⚠️ **TODO:** **Implement `/settings/all` API integration** - Main endpoint that contains all settings
   - Create `saveAllSettings()` function
   - Create `getAllSettings()` function
   - Update save handler to use `/settings/all` instead of separate endpoints (or use both)
   - Load all settings on page mount using GET `/settings/all`
3. ⚠️ **TODO:** **Integrate Payment Methods** - Found in `/settings/all.paymentMethods` ✅
   - Map UI `paymentMethods` and `paymentSelection` to API format
   - Update save handler to include payment methods section
   - Currently payment methods are saved locally but not to API

### High Priority (Core Functionality)
4. ✅ **DONE:** Individual discount/adjustment toggles - **IMPLEMENTED**
   - ✅ All 8 individual toggles exist in UI (4 for Before Tax, 4 for After Tax)
   - ✅ Toggles appear as sub-options when parent toggle is enabled
   - ✅ All values are saved to API correctly
5. ⚠️ **TODO:** Make GST Percentage field functional with state binding
   - Current: Read-only dropdown, state exists (`gstPercent`) but no setter (removed to fix warnings)
   - Value: Default `0` is saved to API
   - Needs: Functional dropdown or number input with state setter
6. ⚠️ **TODO:** Add Estimate Percentage field to the UI
   - Current: State exists (`estimatePercent`) with default `0`, value is saved to API
   - Needs: UI input field in Tax & Additions section
7. ⚠️ **OPTIONAL:** Add UI toggles for `invoiceShowBeforeTax`, `invoiceShowAfterTax`, `invoiceEnableInstantPurchase`
   - Current: Values are saved to API with defaults (`true`, `true`, `false`)
   - Setters removed to fix warnings (values are constants)
   - Priority: Low (functionality works without UI toggles)

### Medium Priority (User Experience)
8. ⚠️ **TODO:** Add `printRepeatHeader` toggle to UI (currently using default)
9. ⚠️ **TODO:** Consider if `/settings/invoice` and `/settings/print` are separate endpoints or aliases
   - If separate, keep current implementation
   - If aliases, migrate to `/settings/all` only

### Low Priority (Backend Requirements)
10. ⚠️ **TODO:** **Request Backend:** Add `invoiceFormat` section to `/settings/all` API
    - Invoice number format configuration (5 fields) - Currently NOT in API
11. ⚠️ **TODO:** **Request Backend:** Add `invoiceTemplate` section to `/settings/all` API
    - Template selection, primary color, paper type, etc. (6+ fields) - Currently NOT in API
12. ⚠️ **TODO:** **Request Backend:** Add `endingNote` content to print/footer section
    - Currently only toggles exist, not the actual note content

## 🔍 Detailed Field Analysis

### ✅ Found in `/settings/all` API - New Sections

#### 1. `printCopies` Section (NEW)
```json
{
  "printCopies": {
    "printEnableMultipleCopies": true,
    "printSalesInvoiceCopies": 10,
    "printSalesOrderCopies": 10,
    "printQuotationCopies": 10,
    "printPurchaseInvoiceCopies": 10,
    "printPurchaseOrderCopies": 10
  }
}
```
**Status:** Not in current invoice-options UI - May be in other settings pages

#### 2. `invoiceView` Section (NEW)
```json
{
  "invoiceView": {
    "invoiceShowSalesmanName": true,
    "invoiceShowSalesmanCode": true
  }
}
```
**Status:** Not in current invoice-options UI - May be in other settings pages

#### 3. `footer` Section (NEW)
```json
{
  "footer": {
    "footerEnablePrintDescription": true,
    "footerPrintDescriptionSalesInvoice": true,
    "footerPrintDescriptionSalesOrder": true,
    "footerPrintDescriptionQuotation": true,
    "footerPrintDescriptionSaleReturn": true,
    "footerPrintDescriptionDeliveryChallan": true,
    "footerPrintDescriptionPurchaseInvoice": true,
    "footerPrintDescriptionPurchaseOrder": true,
    "footerPrintDescriptionPurchaseReturn": true,
    "footerAuthorizedSignatory": "string",
    "footerSignaturePath": "string"
  }
}
```
**Status:** Not in current invoice-options UI - May be in other settings pages
**Note:** `endingNote` content might be related to `footerPrintDescription*` fields

#### 4. `totalTaxes` Section (NEW)
```json
{
  "totalTaxes": {
    "totalShowItemQuantity": true,
    "totalShowAmountWithDecimal": true,
    "totalShowReceivedAmount": true,
    "totalShowBalanceAmount": true,
    "totalShowCurrentBalanceOfParty": true,
    "totalShowTaxDetails": true,
    "totalShowYouSaved": true,
    "totalPrintAmountWithGrouping": true,
    "totalShowAmountInWords": true
  }
}
```
**Status:** Not in current invoice-options UI - May be in other settings pages

### Missing in `/settings/all` API - Invoice Section (UI has these, but API doesn't)
All invoice section fields are present in `/settings/all.invoice` ✅

### Missing in `/settings/all` API - Print Section (UI has these, but API doesn't)
1. **`endingNote` content** - Only toggle exists in footer section, not the actual note text
2. **`printTableColumns`** - Column selection for printing (similar to `purchaseInvoiceItemColumnVisibility`)
3. **`primaryColor`** - Template primary color
4. **`extraSpaceTop`** - Extra spacing configuration
5. **`paperType`** - Regular vs Thermal paper selection (only in UI, not in API)

### Missing in `/settings/all` API - Completely Missing Sections
1. **`invoiceFormat`** - Invoice number format configuration (5 fields)
2. **`invoiceTemplate`** - Template/design settings (6+ fields)

### Missing in UI (API has these, but UI doesn't)
1. **`invoiceShowBeforeTax`** - Toggle to show/hide before tax section (✅ **SAVED** - value sent to API, no UI toggle)
2. **`invoiceShowAfterTax`** - Toggle to show/hide after tax section (✅ **SAVED** - value sent to API, no UI toggle)
3. ✅ **`invoiceEnableBeforeTaxDiscount1`** - **HAS UI** - Individual toggle in "Discount and Adjustment – Before Tax" section
4. ✅ **`invoiceEnableBeforeTaxDiscount2`** - **HAS UI** - Individual toggle in "Discount and Adjustment – Before Tax" section
5. ✅ **`invoiceEnableBeforeTaxAdjustment`** - **HAS UI** - Individual toggle in "Discount and Adjustment – Before Tax" section
6. ✅ **`invoiceEnableBeforeTaxAddition`** - **HAS UI** - Individual toggle in "Discount and Adjustment – Before Tax" section
7. ✅ **`invoiceEnableAfterTaxDiscount1`** - **HAS UI** - Individual toggle in "Discount and Adjustment – After Tax" section
8. ✅ **`invoiceEnableAfterTaxDiscount2`** - **HAS UI** - Individual toggle in "Discount and Adjustment – After Tax" section
9. ✅ **`invoiceEnableAfterTaxAdjustment`** - **HAS UI** - Individual toggle in "Discount and Adjustment – After Tax" section
10. ✅ **`invoiceEnableAfterTaxAddition`** - **HAS UI** - Individual toggle in "Discount and Adjustment – After Tax" section
11. **`invoiceEnableInstantPurchase`** - Instant purchase toggle (✅ **SAVED** - value sent to API, no UI toggle)
12. **`invoiceGstPercent`** - GST percentage input (⚠️ **READ-ONLY** - UI exists but non-functional, value saved with default `0`)
13. **`invoiceEstimatePercent`** - Estimate percentage input (⚠️ **MISSING UI** - state exists, value saved with default `0`, needs input field)
14. **`printRepeatHeader`** - Repeat header on each page toggle (✅ **SAVED** - default `true` sent to API, no UI toggle)

## 📝 API Request/Response Examples

### `/settings/all` POST Request (Main Endpoint)
```json
{
  "general": {
    "financialYearStart": "2024-04-01",
    "financialYearEnd": "2025-03-31",
    "currency": "INR",
    "stopSaleOnNegativeStock": true,
    "separateCashCounter": true
  },
  "print": {
    "printCompanyName": "Company Name",
    "printCompanyLogo": "base64_string_here",
    "printCompanyAddress": "123 Business Street",
    "printCompanyEmail": "contact@company.com",
    "printCompanyPhone": "+1-234-567-8900",
    "printCompanyGstNumber": "GST123456",
    "printPaperSize": "A4",
    "printOrientation": "portrait",
    "printCompanyNameTextSize": "medium",
    "printInvoiceTextSize": "medium",
    "printRepeatHeader": true,
    "printRegularPrinterDefault": false
  },
  "printCopies": {
    "printEnableMultipleCopies": true,
    "printSalesInvoiceCopies": 1,
    "printSalesOrderCopies": 1,
    "printQuotationCopies": 1,
    "printPurchaseInvoiceCopies": 1,
    "printPurchaseOrderCopies": 1
  },
  "invoiceView": {
    "invoiceShowSalesmanName": true,
    "invoiceShowSalesmanCode": true
  },
  "invoice": {
    "invoiceEnableType": true,
    "invoiceDefaultType": "general",
    "customTypeNames": {
      "type1": "Silks",
      "type2": "Saree"
    },
    "invoiceEnableReference": true,
    "invoiceEnableSalesman": true,
    "invoiceTaxInclusive": false,
    "invoiceShowBeforeTax": true,
    "invoiceEnableBeforeTaxDiscount1": false,
    "invoiceEnableBeforeTaxDiscount2": false,
    "invoiceEnableBeforeTaxAdjustment": false,
    "invoiceEnableBeforeTaxAddition": false,
    "invoiceGstType": "state",
    "invoiceGstPercent": 18,
    "invoiceEstimatePercent": 100,
    "invoiceShowAfterTax": true,
    "invoiceEnableAfterTaxDiscount1": false,
    "invoiceEnableAfterTaxDiscount2": false,
    "invoiceEnableAfterTaxAdjustment": false,
    "invoiceEnableAfterTaxAddition": false,
    "invoiceEnableFreightAmount": false,
    "invoiceEnableSaleNote": true,
    "invoiceEnableReturnOption": true,
    "invoiceEnableInstantPurchase": false,
    "invoiceEnableReturnRef": false
  },
  "paymentMethods": {
    "paymentMethodEnableUPI": true,
    "paymentMethodEnableCard": true,
    "paymentMethodEnableCash": true,
    "paymentMethodEnableCheque": false,
    "paymentMethodEnableBNPL": false,
    "paymentMethodCustomMethods": ["Credit Card", "Debit Card"]
  },
  "footer": {
    "footerEnablePrintDescription": true,
    "footerPrintDescriptionSalesInvoice": true,
    "footerPrintDescriptionSalesOrder": false,
    "footerPrintDescriptionQuotation": false,
    "footerPrintDescriptionSaleReturn": false,
    "footerPrintDescriptionDeliveryChallan": false,
    "footerPrintDescriptionPurchaseInvoice": false,
    "footerPrintDescriptionPurchaseOrder": false,
    "footerPrintDescriptionPurchaseReturn": false,
    "footerAuthorizedSignatory": "John Doe",
    "footerSignaturePath": "path/to/signature.png"
  },
  "totalTaxes": {
    "totalShowItemQuantity": true,
    "totalShowAmountWithDecimal": true,
    "totalShowReceivedAmount": true,
    "totalShowBalanceAmount": true,
    "totalShowCurrentBalanceOfParty": false,
    "totalShowTaxDetails": true,
    "totalShowYouSaved": false,
    "totalPrintAmountWithGrouping": true,
    "totalShowAmountInWords": true
  }
}
```

### `/settings/invoice` POST Request (Separate Endpoint - May be Alias)
```json
{
  "invoiceEnableType": true,
  "invoiceDefaultType": "general",
  "customTypeNames": {
    "type1": "Silks",
    "type2": "Saree"
  },
  "invoiceEnableReference": true,
  "invoiceEnableSalesman": true,
  "invoiceTaxInclusive": false,
  "invoiceShowBeforeTax": true,
  "invoiceEnableBeforeTaxDiscount1": false,
  "invoiceEnableBeforeTaxDiscount2": false,
  "invoiceEnableBeforeTaxAdjustment": false,
  "invoiceEnableBeforeTaxAddition": false,
  "invoiceGstType": "state",
  "invoiceGstPercent": 18,
  "invoiceEstimatePercent": 100,
  "invoiceShowAfterTax": true,
  "invoiceEnableAfterTaxDiscount1": false,
  "invoiceEnableAfterTaxDiscount2": false,
  "invoiceEnableAfterTaxAdjustment": false,
  "invoiceEnableAfterTaxAddition": false,
  "invoiceEnableFreightAmount": false,
  "invoiceEnableSaleNote": true,
  "invoiceEnableReturnOption": true,
  "invoiceEnableInstantPurchase": false,
  "invoiceEnableReturnRef": false
}
```

### `/settings/print` POST Request
```json
{
  "printCompanyName": "Company Name",
  "printCompanyLogo": "base64_string_here",
  "printCompanyAddress": "123 Business Street",
  "printCompanyEmail": "contact@company.com",
  "printCompanyPhone": "+1-234-567-8900",
  "printCompanyGstNumber": "GST123456",
  "printPaperSize": "A4",
  "printOrientation": "portrait",
  "printCompanyNameTextSize": "medium",
  "printInvoiceTextSize": "medium",
  "printRepeatHeader": true,
  "printRegularPrinterDefault": false
}
```

### `/settings/payment-methods` Section (Found in `/settings/all`)
```json
{
  "paymentMethods": {
    "paymentMethodEnableUPI": true,
    "paymentMethodEnableCard": true,
    "paymentMethodEnableCash": true,
    "paymentMethodEnableCheque": false,
    "paymentMethodEnableBNPL": false,
    "paymentMethodCustomMethods": ["Credit Card", "Debit Card", "Wallet"]
  }
}
```

### Suggested Addition to `/settings/all` - Invoice Format Section
**Status:** ❌ **NOT IN API - Needs Backend Implementation**
```json
{
  "invoiceFormat": {
    "invoiceFormatMode": "auto",
    "invoiceFormatPrefix": "INV",
    "invoiceFormatStart": "1",
    "invoiceFormatMinDigits": "4",
    "invoiceFormatSuffix": ""
  }
}
```

### Suggested Addition to `/settings/all` - Invoice Template Section
**Status:** ❌ **NOT IN API - Needs Backend Implementation**
```json
{
  "invoiceTemplate": "template1",
  "primaryColor": "#E11D48",
  "paperType": "regular",
  "extraSpaceTop": 0,
  "endingNote": "Thank you for your business!",
  "printTableColumns": {
    "itemName": true,
    "qty": true,
    "rate": true,
    "totalAmount": true
  }
}
```

