'use client';

import { DEMO_MODE } from '@/lib/demo/config';
import React, { useState, useEffect } from 'react';
import { createCustomer } from '@/app/dashboard/customer/create/services/customerApi';
import type { CreateCustomerRequest } from '@/app/dashboard/customer/create/types';
import { CustomerApiItem, fetchCustomers } from '../services/customerApi';

import { ChevronDown, X } from 'lucide-react';

interface QuickCreateCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (customer: CustomerApiItem) => void;
  initialName?: string;
  initialPhone?: string;
}

export const QuickCreateCustomerModal: React.FC<QuickCreateCustomerModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialName = '',
  initialPhone = '',
}) => {
  const [customerName, setCustomerName] = useState(initialName);
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);
  const [phoneNumber2, setPhoneNumber2] = useState('');
  const [email, setEmail] = useState('');

  // Billing Address
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('');
  const [pinCode, setPinCode] = useState('');

  // Shipping Address
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingState, setShippingState] = useState('');
  const [shippingCountry, setShippingCountry] = useState('');
  const [shippingPinCode, setShippingPinCode] = useState('');

  // Collapse state
  const [isBillingExpanded, setIsBillingExpanded] = useState(false);
  const [isShippingExpanded, setIsShippingExpanded] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false); // Added for safety
  const [error, setError] = useState<string | null>(null);

  // Update form values when modal opens with new initial values
  useEffect(() => {
    if (isOpen) {
      setCustomerName(initialName);
      setPhoneNumber(initialPhone);
      setEmail('');
      setAddress('');
      setCity('');
      setState('');
      setCountry('');
      setPinCode('');
      setShippingAddress('');
      setShippingCity('');
      setShippingState('');
      setShippingCountry('');
      setShippingPinCode('');
      setIsBillingExpanded(false);
      setIsShippingExpanded(false);
      setError(null);
    }
  }, [isOpen, initialName, initialPhone]);

  if (!isOpen) return null;

  const generateCustomerCode = (name: string): string => {
    // Take first letter of each word, uppercase, limit to 4 characters
    const words = name.trim().split(/\s+/).filter(word => word.length > 0);
    const prefix = words
      .map(word => word.charAt(0).toUpperCase())
      .join('')
      .substring(0, 4) || 'CUST';

    // Append last 6 digits of timestamp
    const timestamp = Date.now().toString().slice(-6);
    return `${prefix}${timestamp}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!customerName.trim()) {
      setError('Customer name is required');
      return;
    }

    if (!phoneNumber.trim()) {
      setError('Phone number is required');
      return;
    }

    // Phone number validation (exactly 10 digits)
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Phone number must be exactly 10 digits');
      return;
    }

    if (phoneNumber2 && phoneNumber2.length !== 10) {
      setError('Second phone number must be exactly 10 digits');
      return;
    }

    // Email format validation (if provided)
    if (email.trim()) {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(email.trim())) {
        setError('Please enter a valid email address');
        return;
      }
    }

    setIsLoading(true);
    setIsSubmitting(true);

    try {
      const customerCode = generateCustomerCode(customerName);

      const customerData: CreateCustomerRequest = {
        customerCode,
        customerName: customerName.trim(),
        phoneNumber: cleanPhone,
        ...(phoneNumber2 && { phoneNumber2 }),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        city: city.trim() || undefined,
        state: state.trim() || undefined,
        country: country.trim() || undefined,
        pinCode: pinCode.trim() || undefined,
        shippingAddress: shippingAddress.trim() || undefined,
        shippingCity: shippingCity.trim() || undefined,
        shippingState: shippingState.trim() || undefined,
        shippingCountry: shippingCountry.trim() || undefined,
        shippingPinCode: shippingPinCode.trim() || undefined,
        isActive: true,
      };

      console.log('[QuickCreate] Creating customer with data:', customerData);
      await createCustomer(customerData);
      console.log('[QuickCreate] Customer created successfully');

      // After successful creation, fetch the created customer to get full details
      // Search by phone number to get the complete customer data
      console.log('[QuickCreate] Fetching customer by phone:', cleanPhone);
      const customers = await fetchCustomers(cleanPhone);
      console.log('[QuickCreate] Fetched customers:', customers);
      const createdCustomer = customers.find(
        (c) => c.phoneNumber === cleanPhone || c.customerCode === customerCode
      );

      if (!createdCustomer) {
        // Fallback: use customerCode as ID for selection
        // This ensures the customer can be selected even if the fetch fails
        const fallbackCustomer: CustomerApiItem = {
          id: customerCode, // Use customerCode as ID
          customerCode: customerCode,
          customerName: customerName.trim(),
          phoneNumber: cleanPhone,
          phoneNumber2,
          address: address.trim() || undefined,
          city: city.trim() || undefined,
          state: state.trim() || undefined,
          country: country.trim() || undefined,
          pinCode: pinCode.trim() || undefined,
          shippingAddress: shippingAddress.trim() || undefined,
          shippingCity: shippingCity.trim() || undefined,
          shippingState: shippingState.trim() || undefined,
          shippingCountry: shippingCountry.trim() || undefined,
          shippingPinCode: shippingPinCode.trim() || undefined,
          isActive: true,
          storeId: '',
          createdBy: '',
          createdAt: new Date().toISOString(),
        };
        console.log('[QuickCreate] Using fallback customer (fetch failed):', fallbackCustomer);
        onSuccess(fallbackCustomer);
      } else {
        console.log('[QuickCreate] Using fetched customer:', createdCustomer);
        onSuccess(createdCustomer);
      }

      handleClose();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create customer';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setCustomerName('');
      setPhoneNumber('');
      setPhoneNumber2('');
      setAddress('');
      setCity('');
      setState('');
      setCountry('');
      setPinCode('');
      setShippingAddress('');
      setShippingCity('');
      setShippingState('');
      setShippingCountry('');
      setShippingPinCode('');
      setIsBillingExpanded(false);
      setIsShippingExpanded(false);
      setError(null);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-3xl shadow-xl w-full max-w-[600px] flex flex-col max-h-[90vh] overflow-hidden m-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-gray-100">
          <h2 className="text-[17px] font-semibold text-[#1E293B]">Quick Create Customer</h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar">
          <form id="quick-create-customer-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* Basic Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-[#0F172A] text-[14px] font-semibold">
                  Customer Name <span className="text-[#4F46E5]">*</span>
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter name"
                  disabled={isLoading}
                  className="h-11 rounded-[12px] bg-[rgba(217,217,217,0.16)] px-5 text-[15px] outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[#0F172A] text-[14px] font-semibold">
                  Phone Number <span className="text-[#4F46E5]">*</span>
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => {
                    const value = e.target.value;
                    const numericValue = value.replace(/\D/g, "").slice(0, 10);
                    setPhoneNumber(numericValue);
                  }}
                  placeholder="10-digit phone number"
                  disabled={isLoading}
                  maxLength={10}
                  className="h-11 rounded-[12px] bg-[rgba(217,217,217,0.16)] px-5 text-[15px] outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                  required
                />
              </div>

              {DEMO_MODE && <div className="flex flex-col gap-2">
                <label className="text-[#0F172A] text-[14px] font-semibold">
                  Second Phone Number
                </label>
                <input
                  type="tel"
                  value={phoneNumber2}
                  onChange={(e) => setPhoneNumber2(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="Optional"
                  disabled={isLoading}
                  className="h-11 rounded-[12px] bg-[rgba(217,217,217,0.16)] px-5 text-[15px] outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                />
              </div>}

              <div className="flex flex-col gap-2">
                <label className="text-[#0F172A] text-[14px] font-semibold">
                  Email ID
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address (e.g. client@example.com)"
                  disabled={isLoading}
                  className="h-11 rounded-[12px] bg-[rgba(217,217,217,0.16)] px-5 text-[15px] outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20"
                />
              </div>
            </div>

            {/* Billing Address Section */}
            <div className="flex flex-col border border-[rgba(15,23,42,0.05)] rounded-[16px] overflow-hidden">
              <button
                type="button"
                onClick={() => setIsBillingExpanded(!isBillingExpanded)}
                className="w-full flex items-center justify-between px-6 py-3.5 bg-[rgba(217,217,217,0.08)] text-left hover:bg-[rgba(217,217,217,0.12)] transition-colors"
              >
                <span className="text-[#0F172A] text-[15px] font-bold">Billed To Address</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isBillingExpanded ? 'rotate-180' : ''}`} />
              </button>
              {isBillingExpanded && (
                <div className="p-5 flex flex-col gap-4 bg-white">
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street/Building"
                    className="h-10 rounded-[10px] bg-[rgba(217,217,217,0.12)] px-4 text-[14px] outline-none border border-transparent focus:border-[#4F46E5]/30"
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="h-10 rounded-[10px] bg-[rgba(217,217,217,0.12)] px-4 text-[14px] outline-none border border-transparent focus:border-[#4F46E5]/30"
                    />
                    <input
                      type="text"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="State"
                      className="h-10 rounded-[10px] bg-[rgba(217,217,217,0.12)] px-4 text-[14px] outline-none border border-transparent focus:border-[#4F46E5]/30"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Country"
                      className="h-10 rounded-[10px] bg-[rgba(217,217,217,0.12)] px-4 text-[14px] outline-none border border-transparent focus:border-[#4F46E5]/30"
                    />
                    <input
                      type="text"
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                      placeholder="PIN Code"
                      className="h-10 rounded-[10px] bg-[rgba(217,217,217,0.12)] px-4 text-[14px] outline-none border border-transparent focus:border-[#4F46E5]/30"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Shipping Address Section */}
            <div className="flex flex-col border border-[rgba(15,23,42,0.05)] rounded-[16px] overflow-hidden">
              <button
                type="button"
                onClick={() => setIsShippingExpanded(!isShippingExpanded)}
                className="w-full flex items-center justify-between px-6 py-3.5 bg-[rgba(217,217,217,0.08)] text-left hover:bg-[rgba(217,217,217,0.12)] transition-colors"
              >
                <span className="text-[#0F172A] text-[15px] font-bold">Shipped To Address</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isShippingExpanded ? 'rotate-180' : ''}`} />
              </button>
              {isShippingExpanded && (
                <div className="p-5 flex flex-col gap-4 bg-white">
                  <input
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Shipping Street/Building"
                    className="h-10 rounded-[10px] bg-[rgba(217,217,217,0.12)] px-4 text-[14px] outline-none border border-transparent focus:border-[#4F46E5]/30"
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <input
                      type="text"
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      placeholder="City"
                      className="h-10 rounded-[10px] bg-[rgba(217,217,217,0.12)] px-4 text-[14px] outline-none border border-transparent focus:border-[#4F46E5]/30"
                    />
                    <input
                      type="text"
                      value={shippingState}
                      onChange={(e) => setShippingState(e.target.value)}
                      placeholder="State"
                      className="h-10 rounded-[10px] bg-[rgba(217,217,217,0.12)] px-4 text-[14px] outline-none border border-transparent focus:border-[#4F46E5]/30"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <input
                      type="text"
                      value={shippingCountry}
                      onChange={(e) => setShippingCountry(e.target.value)}
                      placeholder="Country"
                      className="h-10 rounded-[10px] bg-[rgba(217,217,217,0.12)] px-4 text-[14px] outline-none border border-transparent focus:border-[#4F46E5]/30"
                    />
                    <input
                      type="text"
                      value={shippingPinCode}
                      onChange={(e) => setShippingPinCode(e.target.value)}
                      placeholder="PIN Code"
                      className="h-10 rounded-[10px] bg-[rgba(217,217,217,0.12)] px-4 text-[14px] outline-none border border-transparent focus:border-[#4F46E5]/30"
                    />
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="px-5 py-3 rounded-xl bg-red-50 text-[#4F46E5] text-sm border border-red-100 italic">
                {error}
              </div>
            )}
          </form>
        </div>

        {/* Footer Buttons */}
        <div className="px-8 py-6 border-t border-gray-100 flex gap-4 bg-white">
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 h-12 rounded-[14px] bg-[#F5F5F5] text-[#64748B] font-semibold hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="quick-create-customer-form"
            disabled={isLoading || isSubmitting}
            className="flex-1 h-12 rounded-[14px] bg-[#4F46E5] text-white font-semibold hover:bg-[#4338CA] transition-colors disabled:opacity-50"
          >
            {isLoading || isSubmitting ? 'Creating...' : 'Create Customer'}
          </button>
        </div>
      </div>
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(0,0,0,0.1);
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};

