'use client';

import React from 'react';
import { FormField, PhoneField, DateField } from './FormFields';
import { VendorFormState } from '../types';

interface CategoryAccountCreditCardProps {
  data: VendorFormState;
  onChange: (field: keyof VendorFormState, value: string | string[]) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  onCancel?: () => void;
  readOnly?: boolean;
}

const departmentOptions = ['G', 'DG', 'GD', 'Sales', 'Procurement', 'Operations'];
const categoryOptions = ['Party wear', 'Silk wear', 'General', 'Electronics', 'FMCG', 'Textiles'];
const typeOptions = ['general', 'local', 'type1', 'international', 'wholesale'];

export default function CategoryAccountCreditCard({
  data,
  onChange,
  onPrevious,
  onNext,
  onCancel,
  readOnly = false,
}: CategoryAccountCreditCardProps) {
  const balanceTypeOptions: Array<'debit' | 'credit'> = ['debit', 'credit'];

  const toggleArrayItem = (field: 'departments' | 'categories' | 'types', item: string) => {
    if (readOnly) return;
    const currentArray = data[field] || [];
    const newArray = currentArray.includes(item)
      ? currentArray.filter(i => i !== item)
      : [...currentArray, item];
    onChange(field, newArray);
  };

  return (
    <div className="flex flex-col gap-10 pt-6">
      {/* Departments */}
      <div className="flex flex-col gap-4">
        <p className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
          Departments
        </p>
        <div className="flex flex-wrap gap-3">
          {departmentOptions.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => toggleArrayItem('departments', dept)}
              disabled={readOnly}
              className={`px-5 py-2.5 rounded-[20px] text-sm font-semibold transition-colors ${data.departments.includes(dept)
                ? 'bg-[#4F46E5] text-white'
                : 'bg-[#EEF2FF] text-[#64748B]'
                } ${readOnly ? 'cursor-not-allowed opacity-60' : ''}`}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      {/* Categories */}
      <div className="flex flex-col gap-4">
        <p className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
          Categories
        </p>
        <div className="flex flex-wrap gap-3">
          {categoryOptions.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => toggleArrayItem('categories', cat)}
              disabled={readOnly}
              className={`px-5 py-2.5 rounded-[20px] text-sm font-semibold transition-colors ${data.categories.includes(cat)
                ? 'bg-[#4F46E5] text-white'
                : 'bg-[#EEF2FF] text-[#64748B]'
                } ${readOnly ? 'cursor-not-allowed opacity-60' : ''}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Types */}
      <div className="flex flex-col gap-4">
        <p className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
          Vendor Types
        </p>
        <div className="flex flex-wrap gap-3">
          {typeOptions.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => toggleArrayItem('types', type)}
              disabled={readOnly}
              className={`px-5 py-2.5 rounded-[20px] text-sm font-semibold transition-colors ${data.types.includes(type)
                ? 'bg-[#4F46E5] text-white'
                : 'bg-[#EEF2FF] text-[#64748B]'
                } ${readOnly ? 'cursor-not-allowed opacity-60' : ''}`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <FormField
          label="Opening Balance"
          value={data.openingBalanceAmount}
          placeholder="Enter amount given or owed by the vendor"
          onChange={(value) => onChange('openingBalanceAmount', value)}
          readOnly={readOnly}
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
                className={`px-6 py-3 rounded-[25px] text-sm font-semibold transition-colors ${data.openingBalanceType === type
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
            className={`min-h-[100px] rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 py-4 text-[16px] placeholder-[#94A3B8] text-[#0F172A] ${readOnly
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
        />
        <FormField
          label="Bank Name"
          value={data.bankName}
          placeholder="Enter bank name"
          onChange={(value) => onChange('bankName', value)}
          readOnly={readOnly}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <FormField
          label="Bank Branch"
          value={data.branch}
          placeholder="Enter bank branch"
          onChange={(value) => onChange('branch', value)}
          readOnly={readOnly}
        />
        <FormField
          label="IFSC Code"
          value={data.ifscCode}
          placeholder="Enter IFSC of bank"
          onChange={(value) => onChange('ifscCode', value)}
          readOnly={readOnly}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <PhoneField
          label="Bank Linked Mobile Number"
          value={data.accountPhoneNumber}
          placeholder="Enter bank linked phone number"
          onChange={(value) => onChange('accountPhoneNumber', value)}
          readOnly={readOnly}
        />
        <FormField
          label="UPI ID"
          value={data.upiId}
          placeholder="Enter UPI Address"
          onChange={(value) => onChange('upiId', value)}
          readOnly={readOnly}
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

          <div className="flex flex-col sm:flex-row gap-4">
            {onPrevious && (
              <button
                className="px-8 py-3 rounded-[27px] border border-[rgba(79,70,229,0.2)] bg-[#EEF2FF] text-[#4F46E5] font-semibold text-base -tracking-[0.32px] hover:bg-[#fbd0da] transition-colors"
                onClick={onPrevious}
              >
                Previous
              </button>
            )}
            {onNext && (
              <button
                className="px-8 py-3 rounded-[27px] bg-[#4F46E5] text-white font-semibold text-base -tracking-[0.32px] hover:bg-[#4338CA] transition-colors"
                onClick={onNext}
              >
                Proceed to next
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


