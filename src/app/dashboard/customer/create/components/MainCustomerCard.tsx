'use client';

import { DEMO_MODE } from '@/lib/demo/config';
import React from 'react';
import { FormField, PhoneField } from '@/app/dashboard/vendor/create/components/FormFields';
import type { CustomerFormState, FieldErrors } from '../types';
import {
  filterCustomerId,
  filterTextWithPunctuation,
  filterEmail,
  filterAlphanumeric,
} from '../utils/inputFilters';

interface MainCustomerCardProps {
  data: CustomerFormState;
  onChange: (field: keyof CustomerFormState, value: string) => void;
  onProceed?: () => void;
  readOnly?: boolean;
  errors?: FieldErrors;
  focusedFields?: Set<keyof CustomerFormState>;
  onFieldFocus?: (field: keyof CustomerFormState) => void;
  onFieldBlur?: (field: keyof CustomerFormState, value?: string | string[]) => void;
}

export function MainCustomerCard({ 
  data, 
  onChange, 
  onProceed, 
  readOnly = false,
  errors = {},
  focusedFields = new Set(),
  onFieldFocus,
  onFieldBlur,
}: MainCustomerCardProps) {
  return (
    <section className="bg-white rounded-2xl flex flex-col gap-8 border border-[rgba(15,23,42,0.05)] px-8 py-9">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField
          label="Customer ID"
          value={data.customerId}
          placeholder="Enter customer ID"
          onChange={(value) => onChange('customerId', value)}
          readOnly={readOnly}
          error={errors.customerId}
          isFocused={focusedFields.has('customerId')}
          onFocus={() => onFieldFocus?.('customerId')}
          onBlur={() => onFieldBlur?.('customerId', data.customerId)}
          inputFilter={filterCustomerId}
        />
        <div className="flex flex-col gap-2">
          <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
            Customer Code
          </label>
          <input
            value={data.customerCode}
            placeholder="Auto Generated"
            readOnly
            disabled
            className="h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] cursor-not-allowed opacity-60"
          />
        </div>
      </div>

      <FormField
        label="Customer Name"
        value={data.customerName}
        placeholder="Enter customer name"
        onChange={(value) => onChange('customerName', value)}
        readOnly={readOnly}
        error={errors.customerName}
        isFocused={focusedFields.has('customerName')}
        onFocus={() => onFieldFocus?.('customerName')}
        onBlur={() => onFieldBlur?.('customerName', data.customerName)}
        inputFilter={filterTextWithPunctuation}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <PhoneField
          label="Phone Number"
          value={data.phoneNumber}
          placeholder="Enter customer phone number"
          onChange={(value) => onChange('phoneNumber', value)}
          readOnly={readOnly}
          error={errors.phoneNumber}
          isFocused={focusedFields.has('phoneNumber')}
          onFocus={() => onFieldFocus?.('phoneNumber')}
          onBlur={() => {
            // Pass current value to ensure validation uses latest value
            onFieldBlur?.('phoneNumber', data.phoneNumber);
          }}
        />
        {DEMO_MODE && <PhoneField
          label="Second Phone Number (optional)"
          value={data.phoneNumber2}
          placeholder="Enter another phone number"
          onChange={(value) => onChange('phoneNumber2', value)}
          readOnly={readOnly}
          error={errors.phoneNumber2}
          isFocused={focusedFields.has('phoneNumber2')}
          onFocus={() => onFieldFocus?.('phoneNumber2')}
          onBlur={() => onFieldBlur?.('phoneNumber2', data.phoneNumber2)}
        />}
        <FormField
          label="Email ID"
          value={data.email}
          placeholder="Enter email address"
          onChange={(value) => onChange('email', value)}
          readOnly={readOnly}
          error={errors.email}
          isFocused={focusedFields.has('email')}
          onFocus={() => onFieldFocus?.('email')}
          onBlur={() => onFieldBlur?.('email', data.email)}
          inputFilter={filterEmail}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField
          label="GSTIN (Tax Registration Number)"
          value={data.gstin}
          placeholder="Enter GSTIN number"
          onChange={(value) => onChange('gstin', value)}
          readOnly={readOnly}
          error={errors.gstin}
          isFocused={focusedFields.has('gstin')}
          onFocus={() => onFieldFocus?.('gstin')}
          onBlur={() => onFieldBlur?.('gstin', data.gstin)}
          inputFilter={(value) => filterAlphanumeric(value, 15, true)}
          maxLength={15}
        />
        <FormField
          label="Trade Name"
          value={data.tradeName}
          placeholder="Enter trade name"
          onChange={(value) => onChange('tradeName', value)}
          readOnly={readOnly}
          inputFilter={filterTextWithPunctuation}
        />
      </div>

      {!readOnly && (
        <div className="flex flex-col md:flex-row md:justify-end gap-4">
          <button className="px-8 py-3 rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[#94A3B8] font-semibold text-base -tracking-[0.32px] hover:bg-[rgba(148,163,184,0.35)] transition-colors">
            Cancel
          </button>
          <button
            className="px-8 py-3 rounded-[27px] bg-[#4F46E5] text-white font-semibold text-base -tracking-[0.32px] hover:bg-[#4338CA] transition-colors disabled:opacity-50"
            onClick={onProceed}
            disabled={!onProceed}
          >
            Proceed to next
          </button>
        </div>
      )}
    </section>
  );
}

