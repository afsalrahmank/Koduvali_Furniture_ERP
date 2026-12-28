'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';
import { FormField } from '@/app/dashboard/vendor/create/components/FormFields';
import type { CustomerFormState } from '../types';

interface AddressInformationCardProps {
  data: CustomerFormState;
  onChange: (field: keyof CustomerFormState, value: string) => void;
  expanded: boolean;
  onToggle: () => void;
}

export function AddressInformationCard({ data, onChange, expanded, onToggle }: AddressInformationCardProps) {
  return (
    <section className="bg-white rounded-2xl border border-[rgba(15,23,42,0.05)] overflow-hidden">
      <div className="flex flex-col gap-12 px-8 py-8">
        <div className="flex items-center justify-between">
          <h3 className="text-[17px] font-semibold text-[#000000]">Address Information</h3>
          <button
            type="button"
            onClick={onToggle}
            className="inline-flex items-center gap-3 text-sm font-medium text-[#000000]"
          >
            <span>{expanded ? 'Collapse' : 'Expand'}</span>
            <ChevronDown
              className={`w-5 h-5 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {expanded && (
          <div className="flex flex-col gap-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <FormField
                label="Building Number"
                value={data.buildingNumber}
                placeholder="Enter building number"
                onChange={(value) => onChange('buildingNumber', value)}
              />
              <FormField
                label="Place/Area"
                value={data.placeArea}
                placeholder="Enter place/area"
                onChange={(value) => onChange('placeArea', value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <FormField
                label="Street"
                value={data.street}
                placeholder="Enter street"
                onChange={(value) => onChange('street', value)}
              />
              <FormField
                label="City"
                value={data.city}
                placeholder="Enter city"
                onChange={(value) => onChange('city', value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <FormField
                label="Country"
                value={data.country}
                placeholder="Enter country"
                onChange={(value) => onChange('country', value)}
              />
              <FormField
                label="State"
                value={data.state}
                placeholder="Enter state"
                onChange={(value) => onChange('state', value)}
              />
              <FormField
                label="PIN Code"
                value={data.pinCode}
                placeholder="Enter PIN code"
                onChange={(value) => onChange('pinCode', value)}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

