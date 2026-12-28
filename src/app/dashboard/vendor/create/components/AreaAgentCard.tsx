'use client';

import React from 'react';
import { FormField, PhoneField } from './FormFields';
import { VendorFormState } from '../types';

interface AreaAgentCardProps {
  data: VendorFormState;
  onChange: (field: keyof VendorFormState, value: string | string[]) => void;
  onPrevious?: () => void;
  onSubmit?: () => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
  readOnly?: boolean;
}

export default function AreaAgentCard({
  data,
  onChange,
  onPrevious,
  onSubmit,
  onCancel,
  isSubmitting = false,
  readOnly = false
}: AreaAgentCardProps) {
  return (
    <div className="flex flex-col gap-10 pt-6">
      <FormField
        label="Agent Name"
        value={data.agentName}
        placeholder="Enter agent name"
        onChange={(value) => onChange('agentName', value)}
        readOnly={readOnly}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <PhoneField
          label="Agent Mobile Number 1"
          value={data.agentPhone1}
          placeholder="Enter phone number"
          onChange={(value) => onChange('agentPhone1', value)}
          readOnly={readOnly}
        />
        <PhoneField
          label="Agent Mobile Number 2"
          value={data.agentPhone2}
          placeholder="Enter alternate phone number"
          onChange={(value) => onChange('agentPhone2', value)}
          readOnly={readOnly}
        />
      </div>

      <FormField
        label="Area"
        value={data.area}
        placeholder="Enter service area or location"
        onChange={(value) => onChange('area', value)}
        readOnly={readOnly}
      />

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
                type="button"
                className="px-8 py-3 rounded-[27px] border border-[rgba(79,70,229,0.2)] bg-[#EEF2FF] text-[#4F46E5] font-semibold text-base -tracking-[0.32px] hover:bg-[#fbd0da] transition-colors"
                onClick={onPrevious}
              >
                Previous
              </button>
            )}
            <button
              type="button"
              onClick={onSubmit}
              disabled={isSubmitting}
              className="px-8 py-3 rounded-[27px] bg-[#4F46E5] text-white font-semibold text-base -tracking-[0.32px] hover:bg-[#4338CA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Saving...' : 'Save and Submit'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
