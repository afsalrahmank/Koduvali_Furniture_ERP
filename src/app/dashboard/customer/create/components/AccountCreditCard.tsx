'use client';

import React from 'react';
import { FormField, PhoneField, DateField } from '@/app/dashboard/vendor/create/components/FormFields';
import { CustomerFormState, FieldErrors } from '../types';
import {
  filterDigits,
  filterNumericWithDecimal,
  filterAlphanumeric,
  filterUpiId,
} from '../utils/inputFilters';

interface AccountCreditCardProps {
  data: CustomerFormState;
  onChange: (field: keyof CustomerFormState, value: string | string[]) => void;
  onPrevious?: () => void;
  onCancel?: () => void;
  readOnly?: boolean;
  errors?: FieldErrors;
  focusedFields?: Set<keyof CustomerFormState>;
  onFieldFocus?: (field: keyof CustomerFormState) => void;
  onFieldBlur?: (field: keyof CustomerFormState, value?: string | string[]) => void;
}

export default function AccountCreditCard({
  data,
  onChange,
  onPrevious,
  onCancel,
  readOnly = false,
  errors = {},
  focusedFields = new Set(),
  onFieldFocus,
  onFieldBlur,
}: AccountCreditCardProps) {
  const balanceTypeOptions: Array<'debit' | 'credit'> = ['debit', 'credit'];

  return (
    <div className="flex flex-col gap-10 pt-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <FormField
          label="Opening Balance"
          value={data.openingBalanceAmount}
          placeholder="Enter amount given or owed by the customer"
          onChange={(value) => onChange('openingBalanceAmount', value)}
          readOnly={readOnly}
          error={errors.openingBalanceAmount}
          isFocused={focusedFields.has('openingBalanceAmount')}
          onFocus={() => onFieldFocus?.('openingBalanceAmount')}
          onBlur={() => onFieldBlur?.('openingBalanceAmount', data.openingBalanceAmount)}
          inputFilter={filterNumericWithDecimal}
        />
        <div className="flex flex-col gap-4">
          <p className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
            Type
          </p>
          <div className="flex gap-4">
            {balanceTypeOptions.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => !readOnly && onChange('openingBalanceType', type)}
                disabled={readOnly}
                className={`px-6 py-3 rounded-[25px] text-sm font-semibold transition-colors ${
                  data.openingBalanceType === type
                    ? 'bg-[#4F46E5] text-white'
                    : 'bg-[#EEF2FF] text-[#64748B]'
                } ${readOnly ? 'cursor-not-allowed opacity-60' : ''}`}
              >
                {type === 'debit' ? 'Debit' : 'Credit'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <DateField
          label="Opening Balance Date"
          value={data.openingBalanceDate}
          placeholder="Select the date"
          onChange={(value) => onChange('openingBalanceDate', value)}
          readOnly={readOnly}
          error={errors.openingBalanceDate}
          isFocused={focusedFields.has('openingBalanceDate')}
          onFocus={() => onFieldFocus?.('openingBalanceDate')}
          onBlur={() => onFieldBlur?.('openingBalanceDate', data.openingBalanceDate)}
        />
        <div className="flex flex-col gap-2">
          <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
            Notes
          </label>
          <textarea
            value={data.openingBalanceNote}
            onChange={(e) => onChange('openingBalanceNote', e.target.value)}
            placeholder="Enter Notes (if any)"
            readOnly={readOnly}
            disabled={readOnly}
            className={`min-h-[100px] rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 py-4 text-[16px] placeholder-[#94A3B8] text-[#0F172A] ${
              readOnly 
                ? 'cursor-not-allowed opacity-60' 
                : 'focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20'
            }`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <FormField
          label="Bank Account Number"
          value={data.accountNumber}
          placeholder="Enter account number"
          onChange={(value) => onChange('accountNumber', value)}
          readOnly={readOnly}
          error={errors.accountNumber}
          isFocused={focusedFields.has('accountNumber')}
          onFocus={() => onFieldFocus?.('accountNumber')}
          onBlur={() => onFieldBlur?.('accountNumber', data.accountNumber)}
          inputFilter={filterDigits}
        />
        <FormField
          label="Bank Name"
          value={data.bankName}
          placeholder="Enter bank name"
          onChange={(value) => onChange('bankName', value)}
          readOnly={readOnly}
          inputFilter={(value) => value.replace(/[^a-zA-Z\s]/g, '')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <FormField
          label="Bank Branch"
          value={data.branch}
          placeholder="Enter bank branch"
          onChange={(value) => onChange('branch', value)}
          readOnly={readOnly}
          inputFilter={(value) => value.replace(/[^a-zA-Z\s]/g, '')}
        />
        <FormField
          label="IFSC Code"
          value={data.ifscCode}
          placeholder="Enter IFSC of bank"
          onChange={(value) => onChange('ifscCode', value)}
          readOnly={readOnly}
          error={errors.ifscCode}
          isFocused={focusedFields.has('ifscCode')}
          onFocus={() => onFieldFocus?.('ifscCode')}
          onBlur={() => onFieldBlur?.('ifscCode', data.ifscCode)}
          inputFilter={(value) => filterAlphanumeric(value, 11, true)}
          maxLength={11}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <PhoneField
          label="Bank Linked Mobile Number"
          value={data.accountPhoneNumber}
          placeholder="Enter bank linked phone number"
          onChange={(value) => onChange('accountPhoneNumber', value)}
          readOnly={readOnly}
          error={errors.accountPhoneNumber}
          isFocused={focusedFields.has('accountPhoneNumber')}
          onFocus={() => onFieldFocus?.('accountPhoneNumber')}
          onBlur={() => onFieldBlur?.('accountPhoneNumber', data.accountPhoneNumber)}
        />
        <FormField
          label="UPI ID"
          value={data.upiId}
          placeholder="Enter UPI Address"
          onChange={(value) => onChange('upiId', value)}
          readOnly={readOnly}
          error={errors.upiId}
          isFocused={focusedFields.has('upiId')}
          onFocus={() => onFieldFocus?.('upiId')}
          onBlur={() => onFieldBlur?.('upiId', data.upiId)}
          inputFilter={filterUpiId}
        />
      </div>

      {!readOnly && (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between pt-2">
          <button 
            type="button"
            onClick={onCancel}
            className="px-8 py-3 rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[#94A3B8] font-semibold text-base -tracking-[0.32px] hover:bg-[rgba(148,163,184,0.3)] transition-colors"
          >
            Cancel
          </button>

          {onPrevious && (
            <button
              type="button"
              className="px-8 py-3 rounded-[27px] border border-[rgba(79,70,229,0.2)] bg-[#EEF2FF] text-[#4F46E5] font-semibold text-base -tracking-[0.32px] hover:bg-[#fbd0da] transition-colors"
              onClick={onPrevious}
            >
              Previous
            </button>
          )}
        </div>
      )}
    </div>
  );
}
