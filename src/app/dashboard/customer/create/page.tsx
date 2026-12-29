'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { ChevronDown, ArrowLeft } from 'lucide-react';
import { MainCustomerCard, AccountCreditCard } from './components';
import type { CustomerFormState, CreateCustomerRequest, FieldErrors } from './types';
import { createCustomer, validateCustomerData, validateField, validateAllFields } from './services/customerApi';
import {
  filterBuildingNumber,
  filterTextWithPunctuation,
  filterLettersAndSpaces,
  filterDigits,
} from './utils/inputFilters';

const initialFormState: CustomerFormState = {
  customerId: '',
  customerCode: '',
  customerName: '',
  phoneNumber: '',
  phoneNumber2: '',
  email: '',
  gstin: '',
  tradeName: '',
  buildingNumber: '',
  placeArea: '',
  street: '',
  city: '',
  country: '',
  state: '',
  pinCode: '',
  shippingAddress: '',
  shippingCity: '',
  shippingState: '',
  shippingCountry: '',
  shippingPinCode: '',

  // Categories and Types
  categories: [],
  types: [],

  // Opening Balance
  openingBalanceAmount: '',
  openingBalanceType: 'debit',
  openingBalanceDate: '',
  openingBalanceNote: '',

  // Bank Account Details
  accountNumber: '',
  bankName: '',
  branch: '',
  ifscCode: '',
  upiId: '',
  accountPhoneNumber: '',

  // Status
  isActive: true,
};

export default function CreateCustomerPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<CustomerFormState>(initialFormState);
  const [isAddressExpanded, setIsAddressExpanded] = useState(false);
  const [isAccountExpanded, setIsAccountExpanded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [, setTouchedFields] = useState<Set<keyof CustomerFormState>>(new Set());
  const [focusedFields, setFocusedFields] = useState<Set<keyof CustomerFormState>>(new Set());
  const [snackbar, setSnackbar] = useState({
    show: false,
    message: '',
    type: 'error' as 'error' | 'success'
  });

  const addressRef = useRef<HTMLElement | null>(null);
  const accountRef = useRef<HTMLElement | null>(null);

  const showSnackbar = (message: string, type: 'error' | 'success' = 'error') => {
    setSnackbar({
      show: true,
      message,
      type
    });

    // Auto-hide after 3 seconds
    setTimeout(() => {
      setSnackbar(prev => ({ ...prev, show: false }));
    }, 3000);
  };

  const handleChange = (field: keyof CustomerFormState, value: string | string[]) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Clear error when user starts typing
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleFieldFocus = (field: keyof CustomerFormState) => {
    setFocusedFields((prev) => new Set(prev).add(field));
  };

  const handleFieldBlur = (field: keyof CustomerFormState, value?: string | string[]) => {
    setFocusedFields((prev) => {
      const newSet = new Set(prev);
      newSet.delete(field);
      return newSet;
    });
    setTouchedFields((prev) => new Set(prev).add(field));

    // Validate field on blur - use provided value or get from formData
    // Only validate fields that are strings or string arrays (skip boolean fields like isActive)
    const fieldValue = formData[field];
    const valueToValidate = value !== undefined
      ? value
      : (typeof fieldValue === 'string' || Array.isArray(fieldValue)
        ? fieldValue
        : String(fieldValue));

    // Only validate if the field is a string or array type
    if (typeof fieldValue === 'string' || Array.isArray(fieldValue) || value !== undefined) {
      const error = validateField(field, valueToValidate);

      if (error) {
        setFieldErrors((prev) => ({
          ...prev,
          [field]: error,
        }));
      } else {
        setFieldErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[field];
          return newErrors;
        });
      }
    }
  };

  const scrollToSection = (ref: React.RefObject<HTMLElement | null>) => {
    if (ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleMainProceed = () => {
    setIsAddressExpanded(true);
    requestAnimationFrame(() => scrollToSection(addressRef));
  };

  const handleAddressProceed = () => {
    setIsAccountExpanded(true);
    requestAnimationFrame(() => scrollToSection(accountRef));
  };

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? All unsaved changes will be lost.')) {
      router.push('/dashboard/customers');
    }
  };

  // Convert form data to API request format
  const convertToApiRequest = (data: CustomerFormState): CreateCustomerRequest => {
    // Build full address from building number, place/area, and street
    const addressParts = [
      data.buildingNumber,
      data.placeArea,
      data.street,
    ].filter(part => part?.trim());

    const fullAddress = addressParts.length > 0 ? addressParts.join(', ') : undefined;

    const request: CreateCustomerRequest = {
      customerCode: data.customerId, // Customer ID field maps to customerCode in API
      customerName: data.customerName,
      phoneNumber: data.phoneNumber,
    };

    // Add optional fields only if they have values
    if (data.phoneNumber2?.trim()) request.phoneNumber2 = data.phoneNumber2.trim();
    if (data.email?.trim()) request.email = data.email.trim();
    if (data.gstin?.trim()) request.gstin = data.gstin.trim();
    if (data.tradeName?.trim()) request.tradeName = data.tradeName.trim();
    if (fullAddress) request.address = fullAddress;
    if (data.city?.trim()) request.city = data.city.trim();
    if (data.state?.trim()) request.state = data.state.trim();
    if (data.country?.trim()) request.country = data.country.trim();
    if (data.pinCode?.trim()) request.pinCode = data.pinCode.trim();

    if (data.shippingAddress?.trim()) request.shippingAddress = data.shippingAddress.trim();
    if (data.shippingCity?.trim()) request.shippingCity = data.shippingCity.trim();
    if (data.shippingState?.trim()) request.shippingState = data.shippingState.trim();
    if (data.shippingCountry?.trim()) request.shippingCountry = data.shippingCountry.trim();
    if (data.shippingPinCode?.trim()) request.shippingPinCode = data.shippingPinCode.trim();

    if (data.categories.length > 0) request.categories = data.categories;
    if (data.types.length > 0) request.types = data.types;

    if (data.openingBalanceAmount?.trim()) {
      request.openingBalanceAmount = parseFloat(data.openingBalanceAmount);
      request.openingBalanceType = data.openingBalanceType;
    }
    if (data.openingBalanceDate?.trim()) request.openingBalanceDate = data.openingBalanceDate.trim();
    if (data.openingBalanceNote?.trim()) request.openingBalanceNote = data.openingBalanceNote.trim();

    if (data.accountNumber?.trim()) request.accountNumber = data.accountNumber.trim();
    if (data.bankName?.trim()) request.bankName = data.bankName.trim();
    if (data.branch?.trim()) request.branch = data.branch.trim();
    if (data.ifscCode?.trim()) request.ifscCode = data.ifscCode.trim();
    if (data.upiId?.trim()) request.upiId = data.upiId.trim();
    if (data.accountPhoneNumber?.trim()) request.accountPhoneNumber = data.accountPhoneNumber.trim();

    request.isActive = data.isActive;

    return request;
  };

  const handleSubmit = async () => {
    // Mark all fields as touched
    const allFields: (keyof CustomerFormState)[] = [
      'customerId', 'customerName', 'phoneNumber', 'phoneNumber2', 'email', 'gstin',
      'pinCode', 'ifscCode', 'upiId', 'openingBalanceAmount', 'accountNumber',
      'accountPhoneNumber', 'openingBalanceDate'
    ];
    setTouchedFields(new Set(allFields));

    // Validate all fields
    const errors = validateAllFields(formData);
    setFieldErrors(errors);

    // Check if there are any errors
    if (Object.keys(errors).length > 0) {
      const errorMessages = Object.values(errors).filter(Boolean);
      showSnackbar(errorMessages.join(', '), 'error');

      // Scroll to first error field
      const firstErrorField = Object.keys(errors)[0] as keyof CustomerFormState;
      if (firstErrorField === 'customerId' || firstErrorField === 'customerName' || firstErrorField === 'phoneNumber' || firstErrorField === 'phoneNumber2' || firstErrorField === 'email' || firstErrorField === 'gstin') {
        // Scroll to main section
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    // Convert form data to API format
    const apiRequest = convertToApiRequest(formData);

    // Validate required fields (additional API-level validation)
    const validation = validateCustomerData(apiRequest);
    if (!validation.isValid) {
      showSnackbar(validation.errors.join(', '), 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      await createCustomer(apiRequest);

      // Success
      showSnackbar('Customer created successfully! Redirecting...', 'success');

      // Redirect to customers page after a short delay
      setTimeout(() => {
        router.push('/dashboard/customers');
      }, 1500);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create customer';
      showSnackbar(errorMessage, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardHeader />
      <div className="flex flex-col gap-6 pb-10">
        <div className="flex items-center justify-between">
          <h2 className="text-[26px] font-bold text-[#0F172A]">Create Customer</h2>
          <button
            onClick={() => router.push("/dashboard/customers")}
            className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
            aria-label="Go back to customers"
          >
            <ArrowLeft size={18} />
            Go back
          </button>
        </div>

        <MainCustomerCard
          data={formData}
          onChange={handleChange}
          onProceed={handleMainProceed}
          errors={fieldErrors}
          focusedFields={focusedFields}
          onFieldFocus={handleFieldFocus}
          onFieldBlur={handleFieldBlur}
        />

        {/* Address Information Section */}
        <section
          ref={addressRef}
          className="bg-white rounded-2xl border border-[rgba(15,23,42,0.05)] overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setIsAddressExpanded(!isAddressExpanded)}
            className="w-full flex items-center justify-between px-8 py-5 text-left"
          >
            <h3 className="text-[17px] font-semibold text-[#000000]">Address Information</h3>
            <ChevronDown
              className={`w-5 h-5 transition-transform duration-300 ${isAddressExpanded ? 'rotate-180' : ''
                }`}
            />
          </button>

          {isAddressExpanded && (
            <div className="px-8 pb-8">
              <div className="flex flex-col gap-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      Building Number
                    </label>
                    <input
                      value={formData.buildingNumber}
                      onChange={(e) => {
                        const filtered = filterBuildingNumber(e.target.value);
                        handleChange('buildingNumber', filtered);
                      }}
                      onFocus={() => handleFieldFocus('buildingNumber')}
                      onBlur={() => handleFieldBlur('buildingNumber', formData.buildingNumber)}
                      placeholder="Enter building number"
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20 ${fieldErrors.buildingNumber ? 'border-2 border-red-500' : ''
                        }`}
                    />
                    {fieldErrors.buildingNumber && !focusedFields.has('buildingNumber') && (
                      <span className="text-red-500 text-sm mt-1">{fieldErrors.buildingNumber}</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      Place/Area
                    </label>
                    <input
                      value={formData.placeArea}
                      onChange={(e) => {
                        const filtered = filterTextWithPunctuation(e.target.value);
                        handleChange('placeArea', filtered);
                      }}
                      onFocus={() => handleFieldFocus('placeArea')}
                      onBlur={() => handleFieldBlur('placeArea', formData.placeArea)}
                      placeholder="Enter place/area"
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20 ${fieldErrors.placeArea ? 'border-2 border-red-500' : ''
                        }`}
                    />
                    {fieldErrors.placeArea && !focusedFields.has('placeArea') && (
                      <span className="text-red-500 text-sm mt-1">{fieldErrors.placeArea}</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      Street
                    </label>
                    <input
                      value={formData.street}
                      onChange={(e) => {
                        const filtered = filterTextWithPunctuation(e.target.value);
                        handleChange('street', filtered);
                      }}
                      onFocus={() => handleFieldFocus('street')}
                      onBlur={() => handleFieldBlur('street', formData.street)}
                      placeholder="Enter street"
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20 ${fieldErrors.street ? 'border-2 border-red-500' : ''
                        }`}
                    />
                    {fieldErrors.street && !focusedFields.has('street') && (
                      <span className="text-red-500 text-sm mt-1">{fieldErrors.street}</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      City
                    </label>
                    <input
                      value={formData.city}
                      onChange={(e) => {
                        const filtered = filterLettersAndSpaces(e.target.value);
                        handleChange('city', filtered);
                      }}
                      onFocus={() => handleFieldFocus('city')}
                      onBlur={() => handleFieldBlur('city', formData.city)}
                      placeholder="Enter city"
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20 ${fieldErrors.city ? 'border-2 border-red-500' : ''
                        }`}
                    />
                    {fieldErrors.city && !focusedFields.has('city') && (
                      <span className="text-red-500 text-sm mt-1">{fieldErrors.city}</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      Country
                    </label>
                    <input
                      value={formData.country}
                      onChange={(e) => {
                        const filtered = filterLettersAndSpaces(e.target.value);
                        handleChange('country', filtered);
                      }}
                      onFocus={() => handleFieldFocus('country')}
                      onBlur={() => handleFieldBlur('country', formData.country)}
                      placeholder="Enter country"
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20 ${fieldErrors.country ? 'border-2 border-red-500' : ''
                        }`}
                    />
                    {fieldErrors.country && !focusedFields.has('country') && (
                      <span className="text-red-500 text-sm mt-1">{fieldErrors.country}</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      State
                    </label>
                    <input
                      value={formData.state}
                      onChange={(e) => {
                        const filtered = filterLettersAndSpaces(e.target.value);
                        handleChange('state', filtered);
                      }}
                      onFocus={() => handleFieldFocus('state')}
                      onBlur={() => handleFieldBlur('state', formData.state)}
                      placeholder="Enter state"
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20 ${fieldErrors.state ? 'border-2 border-red-500' : ''
                        }`}
                    />
                    {fieldErrors.state && !focusedFields.has('state') && (
                      <span className="text-red-500 text-sm mt-1">{fieldErrors.state}</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
                      PIN Code
                    </label>
                    <input
                      value={formData.pinCode}
                      onChange={(e) => {
                        const filtered = filterDigits(e.target.value, 6);
                        handleChange('pinCode', filtered);
                      }}
                      onFocus={() => handleFieldFocus('pinCode')}
                      onBlur={() => handleFieldBlur('pinCode', formData.pinCode)}
                      placeholder="Enter PIN code"
                      maxLength={6}
                      className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20 ${fieldErrors.pinCode ? 'border-2 border-red-500' : ''
                        }`}
                    />
                    {fieldErrors.pinCode && !focusedFields.has('pinCode') && (
                      <span className="text-red-500 text-sm mt-1">{fieldErrors.pinCode}</span>
                    )}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddressProceed}
                    className="px-8 py-3 rounded-[27px] bg-[#4F46E5] text-white font-semibold text-base -tracking-[0.32px] hover:bg-[#4338CA] transition-colors"
                  >
                    Proceed to next
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Account & Credit Details Section */}
        <section
          ref={accountRef}
          className="bg-white rounded-2xl border border-[rgba(15,23,42,0.05)] overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setIsAccountExpanded(!isAccountExpanded)}
            className="w-full flex items-center justify-between px-8 py-5 text-left"
          >
            <h3 className="text-[17px] font-semibold text-[#000000]">Account & Credit Details</h3>
            <ChevronDown
              className={`w-5 h-5 transition-transform duration-300 ${isAccountExpanded ? 'rotate-180' : ''
                }`}
            />
          </button>

          {isAccountExpanded && (
            <div className="px-8 pb-8">
              <AccountCreditCard
                data={formData}
                onChange={handleChange}
                onPrevious={() => {
                  setIsAddressExpanded(true);
                  scrollToSection(addressRef);
                }}
                onCancel={handleCancel}
                errors={fieldErrors}
                focusedFields={focusedFields}
                onFieldFocus={handleFieldFocus}
                onFieldBlur={handleFieldBlur}
              />
            </div>
          )}
        </section>

        <div className="flex flex-col md:flex-row gap-4 justify-end">
          <button
            type="button"
            onClick={handleCancel}
            className="h-12 rounded-[14px] border border-[#E5E7EB] px-8 text-[16px] font-semibold text-[#1E293B] hover:bg-gray-50 transition-colors"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="h-12 rounded-[14px] bg-[#4F46E5] px-8 text-[16px] font-semibold text-white hover:bg-[#4338CA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Saving...' : 'Save Customer'}
          </button>
        </div>
      </div>

      {/* Snackbar */}
      {snackbar.show && (
        <div
          className={`fixed bottom-8 z-50 px-6 py-4 rounded-lg shadow-lg transition-all duration-500 ease-in-out snackbar-position ${snackbar.type === 'error' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'
            }`}
          style={{
            fontFamily: 'DM Sans, sans-serif',
            fontSize: '16px',
            fontWeight: 500,
            maxWidth: '400px',
            animation: 'slideUpDown 3s ease-in-out forwards'
          }}
        >
          {snackbar.message}
          <style jsx>{`
            @keyframes slideUpDown {
              0% {
                transform: translateX(-50%) translateY(100px);
                opacity: 0;
              }
              15% {
                transform: translateX(-50%) translateY(0);
                opacity: 1;
              }
              85% {
                transform: translateX(-50%) translateY(0);
                opacity: 1;
              }
              100% {
                transform: translateX(-50%) translateY(100px);
                opacity: 0;
              }
            }

            .snackbar-position {
              left: 50%;
            }

            @media (min-width: 768px) {
              .snackbar-position {
                left: 72%;
              }
            }
          `}</style>
        </div>
      )}
    </DashboardLayout>
  );
}

