# 🧪 Vendor Creation - Testing Guide

## Quick Test Scenarios

### ✅ Test 1: Happy Path (Minimum Required Fields)
**Goal:** Create vendor with only required fields

**Steps:**
1. Navigate to `/dashboard/vendor/create`
2. Fill in Main Vendor Card:
   - Vendor Code: `TEST001`
   - Vendor Name: `Test Vendor Ltd`
   - Phone Number: `+919876543210`
3. Click "Proceed to next"
4. Skip Contact Information (click "Proceed to next")
5. Skip Category & Credit (click "Proceed to next")
6. Click "Save and Submit"

**Expected Result:**
- ✅ Form submits successfully
- ✅ Redirects to `/dashboard/vendors`
- ✅ No validation errors

---

### ✅ Test 2: Full Form Submission
**Goal:** Test all fields including optional ones

**Steps:**
1. Fill Main Vendor Card:
   - Vendor Code: `TEST002`
   - Vendor Name: `Full Test Vendor`
   - Phone: `+919876543211`
   - Email: `test@vendor.com`
   - GSTIN: `33ABCDE1234F1Z5`
   - Trade Name: `Test Trading`

2. Fill Contact Information:
   - Full Address: `123 Test Street`
   - Building: `Block A`
   - Place: `Test Area`
   - Street: `Main Street`
   - City: `Mumbai`
   - State: `Maharashtra`
   - Country: `India`
   - PIN: `400001`
   - Contact Person 1: `John Doe` / `+919876543212`

3. Fill Category & Credit:
   - Select departments: `G`, `DG`
   - Select categories: `General`, `Party wear`
   - Select types: `general`, `local`
   - Opening Balance: `50000`
   - Type: `Credit`
   - Bank Account: `123456789`
   - Bank Name: `Test Bank`
   - Branch: `Mumbai Branch`
   - IFSC: `TEST0001234`
   - UPI: `test@upi`

4. Fill Area & Agent:
   - Agent Name: `Test Agent`
   - Agent Phone 1: `+919876543213`
   - Area: `Mumbai Central`

5. Click "Save and Submit"

**Expected Result:**
- ✅ Form submits successfully
- ✅ All data sent to API correctly
- ✅ Redirects to vendors list

---

### ❌ Test 3: Validation Errors
**Goal:** Test client-side validation

**Scenario A - Empty Required Fields:**
1. Leave all fields empty
2. Try to submit
**Expected:** Error message "Vendor code is required", "Vendor name is required", "Contact number is required"

**Scenario B - Invalid Email:**
1. Enter vendor code, name, phone
2. Enter invalid email: `notanemail`
3. Try to submit
**Expected:** Error message "Invalid email format"

**Scenario C - Invalid GSTIN:**
1. Enter vendor code, name, phone
2. Enter GSTIN with wrong length: `123456`
3. Try to submit
**Expected:** Error message "GSTIN must be 15 characters"

---

### ❌ Test 4: Duplicate Vendor Code
**Goal:** Test server-side conflict error

**Steps:**
1. Create a vendor with code `DUP001`
2. Try to create another vendor with same code `DUP001`

**Expected Result:**
- ❌ Error message: "Vendor code already exists"
- ✅ Form remains on page
- ✅ User can fix and retry

---

### 🔄 Test 5: Cancel Functionality
**Goal:** Test cancel button behavior

**Steps:**
1. Fill in some fields
2. Click "Cancel" button
3. Confirm in popup dialog

**Expected Result:**
- ✅ Shows confirmation dialog
- ✅ Redirects to `/dashboard/vendors` after confirmation
- ✅ No data is saved

---

### 🎯 Test 6: Multi-Select Fields
**Goal:** Test departments, categories, types selection

**Steps:**
1. Navigate to Category Account & Credit section
2. Click on department pills: `G`, `DG`, `GD`
3. Click on category pills: `General`, `Party wear`
4. Click on type pills: `general`, `local`
5. Click a selected pill again to deselect

**Expected Result:**
- ✅ Selected pills show red background
- ✅ Unselected pills show light background
- ✅ Can select multiple
- ✅ Can deselect by clicking again

---

### ⏳ Test 7: Loading State
**Goal:** Test UI during submission

**Steps:**
1. Fill required fields
2. Click "Save and Submit"
3. Observe UI immediately

**Expected Result:**
- ✅ Submit button shows "Saving..." text
- ✅ Submit button is disabled
- ✅ Blue info banner shows "Creating vendor..."
- ✅ Cannot submit again during processing

---

### 🔐 Test 8: Authentication
**Goal:** Test without valid token

**Steps:**
1. Clear localStorage or use invalid token
2. Try to submit form

**Expected Result:**
- ✅ Gets 401 error
- ✅ Automatically redirected to signin page
- ✅ Must login again

---

## API Response Verification

After successful submission, check browser DevTools Network tab:

**Request:**
```json
POST /inventory/vendors
Authorization: Bearer <token>
Content-Type: application/json

{
  "vendorCode": "TEST001",
  "vendorName": "Test Vendor",
  "contactNumber": "+919876543210",
  // ... other fields
}
```

**Response (201 Created):**
```json
{
  "id": "uuid",
  "vendorCode": "TEST001",
  "cardNumber": "1234567890", // ✅ Auto-generated
  "storeId": "uuid", // ✅ From JWT
  "createdBy": "uuid", // ✅ From JWT
  "createdAt": "2025-12-04T...",
  // ... other fields
}
```

---

## Edge Cases to Test

1. **Very long text inputs** - Does UI handle it gracefully?
2. **Special characters** in vendor name or address
3. **Phone number formats** - International numbers
4. **Date picker** - Opening balance date selection
5. **Network errors** - What if API is down?
6. **Slow network** - Does loading state persist?
7. **Browser back button** - Does it work correctly?

---

## Checklist Before Production

- [ ] All required fields validated
- [ ] Error messages are clear and helpful
- [ ] Success redirect works
- [ ] Cancel confirmation works
- [ ] Multi-select pills work correctly
- [ ] Loading states show properly
- [ ] Phone input with country codes works
- [ ] Date picker functions correctly
- [ ] Form data correctly mapped to API fields
- [ ] Arrays (departments, categories, types) sent correctly
- [ ] Opening balance amount converted to number
- [ ] JWT token automatically attached
- [ ] 401 errors trigger logout
- [ ] 409 errors show duplicate message
- [ ] Network errors handled gracefully

---

## Common Issues & Solutions

**Issue:** "Access token not found"
**Solution:** User needs to login again

**Issue:** "Vendor code already exists"
**Solution:** Use a different vendor code

**Issue:** "Validation failed"
**Solution:** Check error messages and fill required fields

**Issue:** Form hangs on submit
**Solution:** Check network tab for API errors, verify backend is running

**Issue:** Multi-select pills not working
**Solution:** Clear browser cache, check console for errors

---

## Need Help?

Check the implementation summary: `IMPLEMENTATION_SUMMARY.md`
