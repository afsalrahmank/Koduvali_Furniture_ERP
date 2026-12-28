'use client';

import React from 'react';
import { FormField, PhoneField } from './FormFields';
import { VendorFormState } from '../types';

interface ContactInformationCardProps {
  data: VendorFormState;
  onChange: (field: keyof VendorFormState, value: string | string[]) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  onCancel?: () => void;
  readOnly?: boolean;
}

export default function ContactInformationCard({
  data,
  onChange,
  onPrevious,
  onNext,
  onCancel,
  readOnly = false,
}: ContactInformationCardProps) {
  return (
    <div className="flex flex-col gap-10 pt-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <FormField
          label="Full Address"
          value={data.address}
          placeholder="Enter full address"
          onChange={(value) => onChange('address', value)}
          readOnly={readOnly}
        />
        <FormField
          label="Building Number"
          value={data.buildingNumber}
          placeholder="Enter building number"
          onChange={(value) => onChange('buildingNumber', value)}
          readOnly={readOnly}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <FormField
          label="Place"
          value={data.place}
          placeholder="Enter place/area"
          onChange={(value) => onChange('place', value)}
          readOnly={readOnly}
        />
        <FormField
          label="Street"
          value={data.street}
          placeholder="Enter street name"
          onChange={(value) => onChange('street', value)}
          readOnly={readOnly}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-16 gap-y-8">
        <FormField
          label="City"
          value={data.city}
          placeholder="Enter city"
          onChange={(value) => onChange('city', value)}
          readOnly={readOnly}
        />
        <FormField
          label="State"
          value={data.state}
          placeholder="Enter state"
          onChange={(value) => onChange('state', value)}
          readOnly={readOnly}
        />
        <FormField
          label="Country"
          value={data.country}
          placeholder="Enter country"
          onChange={(value) => onChange('country', value)}
          readOnly={readOnly}
        />
      </div>

      <FormField
        label="PIN Code"
        value={data.pinCode}
        placeholder="Enter PIN Code"
        onChange={(value) => onChange('pinCode', value)}
        readOnly={readOnly}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <FormField
          label="Contact Person 1 Name"
          value={data.contactPerson1Name}
          placeholder="Enter contact person name"
          onChange={(value) => onChange('contactPerson1Name', value)}
          readOnly={readOnly}
        />
        <PhoneField
          label="Contact Person 1 Phone"
          value={data.contactPerson1Phone}
          placeholder="Enter phone number"
          onChange={(value) => onChange('contactPerson1Phone', value)}
          readOnly={readOnly}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <FormField
          label="Contact Person 2 Name"
          value={data.contactPerson2Name}
          placeholder="Enter contact person name"
          onChange={(value) => onChange('contactPerson2Name', value)}
          readOnly={readOnly}
        />
        <PhoneField
          label="Contact Person 2 Phone"
          value={data.contactPerson2Phone}
          placeholder="Enter phone number"
          onChange={(value) => onChange('contactPerson2Phone', value)}
          readOnly={readOnly}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <FormField
          label="Contact Person 3 Name"
          value={data.contactPerson3Name}
          placeholder="Enter contact person name"
          onChange={(value) => onChange('contactPerson3Name', value)}
          readOnly={readOnly}
        />
        <PhoneField
          label="Contact Person 3 Phone"
          value={data.contactPerson3Phone}
          placeholder="Enter phone number"
          onChange={(value) => onChange('contactPerson3Phone', value)}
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


