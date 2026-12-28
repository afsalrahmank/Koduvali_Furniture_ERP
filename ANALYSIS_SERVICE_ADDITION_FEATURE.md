# Service Addition Feature Analysis for Sale Invoices

## Problem Summary
Users can add optical services when **creating** a new sale invoice at `/dashboard/sale/new/page.tsx`, but **cannot** add services when **editing** an existing invoice at `/dashboard/sale/invoice/new/page.tsx`.

## Root Cause Analysis

### 1. **ServiceModal Component Missing in Edit Page**

**Creating New Invoice** (`/dashboard/sale/new/page.tsx`):
- ✅ Imports `ServiceModal` component (line 16)
- ✅ Has state for `isServiceModalOpen` (line 222)
- ✅ Has `onAddService` callback to open modal (line 1833)
- ✅ Renders `<ServiceModal />` component (lines 1930-1941)

**Editing Existing Invoice** (`/dashboard/sale/invoice/new/page.tsx`):
- ❌ Does NOT import `ServiceModal`
- ❌ Does NOT have `isServiceModalOpen` state
- ❌ Does NOT have UI button to add services
- ❌ Does NOT render `<ServiceModal />`

### 2. **API Endpoints and Data Flow**

#### Eye Test/Optical Service APIs:

**Endpoints:**
- Create Eye Test: `POST /eye-test`
- Update Eye Test: `PUT /eye-test/{id}`
- Fetch Invoice: `GET /sales-invoices/{invoiceId}`

**Request Structure** (`CreateEyeTestRequest`):
```typescript
{
  invoiceId?: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  doctorName: string;
  rightSphere?: number;
  rightCylinder?: number;
  rightAxis?: number;
  rightVision?: string;
  // ... ADD values for near vision
  pdRight?: number;
  pdLeft?: number;
  // ... other fields
}
```

#### Invoice Loading & Optical Data Mapping:

When loading an invoice for editing:
1. API fetches invoice with `fetchSaleInvoiceById(invoiceId)`
2. Response includes `eyeTest` object if optical service exists
3. `mapEyeTestToOpticalPrescription()` converts eyeTest fields to OpticalPrescriptionData
4. `setShowOpticalPrescription(true)` displays the prescription form

**Data Mapping:**
```
eyeTest.rightSphere → prescription.right.far.sph
eyeTest.rightCylinder → prescription.right.far.cyl
eyeTest.rightAxis → prescription.right.far.axis
eyeTest.rightVision → prescription.right.far.va
eyeTest.pdRight → prescription.right.far.pdr
eyeTest.rightAddSphere → prescription.right.near.sph
// ... etc for left eye and near vision
```

### 3. **How Services Work in New Invoice Page**

**Flow when adding optical service:**
1. User clicks "Add Service" → opens `ServiceModal`
2. User selects "Optics" service → calls `handleRegisterOpticalService()`
3. Service product is registered
4. `setShowOpticalPrescription(true)` makes prescription form visible
5. User fills prescription data in `OpticalPrescription` component
6. On save, checks if `showOpticalPrescription && !isdraft`
7. Calls `createEyeTest()` with prescription data
8. Eye test is created and linked to invoice
9. Template automatically switches to `template5` for printing

**Key State Variables:**
- `showOpticalPrescription`: Controls visibility of prescription form
- `isRegisteringOptical`: Loading state during service registration
- `isOpticalServiceSaved`: Tracks if service was successfully saved
- `opticalPrescription`: Stores the prescription data in form

### 4. **Invoice Edit Page Current Behavior**

**When loading existing invoice:**
- ✅ Loads eye test data from `invoice.eyeTest`
- ✅ Converts it to `OpticalPrescriptionData` via `mapEyeTestToOpticalPrescription()`
- ✅ Sets `opticalPrescription` in form state
- ✅ Sets `showOpticalPrescription = true` if eye test exists
- ✅ Displays prescription form as read-only (no edit capability)
- ❌ **BUT: No way to ADD a new service if invoice doesn't have one**
- ❌ **AND: No way to MODIFY prescription if trying to edit mode**

## Implementation Requirements

### To Enable Service Addition in Edit Mode:

1. **Import ServiceModal component**
   - Add to imports from `./components`

2. **Add state management:**
   - `isServiceModalOpen` state
   - Service registration states

3. **Add UI controls:**
   - Button to open ServiceModal in edit mode
   - Visibility controlled by mode (read-only vs edit)

4. **Handle service registration:**
   - Link to existing optical service product OR create new one
   - For editing optical: Update via `updateEyeTest()` if exists, create via `createEyeTest()` if doesn't

5. **Manage optical item in items list:**
   - Use `appendOpticalServiceItemIfNeeded()` function (already in new page)
   - Ensures optical service item appears in invoice items

6. **Update save logic:**
   - When saving edited invoice with new optical service:
     - Call `createEyeTest()` if `eyeTestId` is null and `showOpticalPrescription === true`
     - Call `updateEyeTest()` if `eyeTestId` exists and `showOpticalPrescription === true`

## Key Components to Integrate

### ServiceModal
- Allows user to select/register services
- Currently only in `/dashboard/sale/new/components/`

### OpticalPrescription Component
- Displays prescription input form
- Already visible when `showOpticalPrescription === true`
- Needs to be made editable in edit mode

### Eye Test API Functions
- `createEyeTest()`: Create new eye test
- `updateEyeTest()`: Update existing eye test
- Both already imported in invoice edit page

## Current Implementation Location Reference

- **New Invoice Page**: `src/app/dashboard/sale/new/page.tsx`
  - Lines 222-229: State management
  - Lines 1833: onAddService handler
  - Lines 1930-1941: ServiceModal rendering

- **Edit Invoice Page**: `src/app/dashboard/sale/invoice/new/page.tsx`
  - Lines 619-649: Eye test mapping logic
  - Lines 960-970: Invoice loading logic
  - Missing: ServiceModal and service addition UI

- **Eye Test API**: `src/app/dashboard/sale/new/services/eyeTestApi.ts`
  - `createEyeTest()`: Lines 42-59
  - `updateEyeTest()`: Lines 68-81 (already used in invoice edit)

## Template Behavior

When optical service is present:
- Invoice automatically uses `template5` (optical/lens prescription template)
- This is handled in the print logic and save logic
- Prescription data is displayed in a specialized format with FAR/ADD vision tables
