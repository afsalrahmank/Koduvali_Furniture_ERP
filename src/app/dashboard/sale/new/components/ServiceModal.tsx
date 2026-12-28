'use client';

import React from 'react';

interface ServiceModalProps {
  open: boolean;
  serviceType: 'opticals' | '';
  onServiceTypeChange: (value: 'opticals' | '') => void;
  onClose: () => void;
  onSave: () => void;
}

export const ServiceModal: React.FC<ServiceModalProps> = ({
  open,
  serviceType,
  onServiceTypeChange,
  onClose,
  onSave,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white px-10 py-8 shadow-xl">
        {/* Header */}
        <h2
          className="mb-6 text-[17px] font-semibold leading-5 text-black"
          style={{ fontFamily: 'DM Sans', letterSpacing: '-0.02em' }}
        >
          Service Module
        </h2>

        {/* Service Type field */}
        <div className="mb-8 flex flex-col gap-2">
          <label
            className="text-[16px] font-semibold leading-[21px] text-[#0F172A]"
            style={{ fontFamily: 'DM Sans', letterSpacing: '-0.02em' }}
          >
            Service Type
          </label>
          <div className="relative h-[48px] w-[369px] rounded-[14px] bg-[rgba(217,217,217,0.16)]">
            <select
              className="absolute inset-y-0 left-0 w-full appearance-none rounded-[14px] bg-transparent px-6 pr-10 text-[16px] leading-[21px] text-[#0F172A] outline-none"
              style={{ fontFamily: 'DM Sans' }}
              value={serviceType}
              onChange={(e) => onServiceTypeChange(e.target.value as 'opticals' | '')}
            >
              <option value="" disabled className="text-[#94A3B8]">
                Opticals
              </option>
              <option value="opticals">Opticals</option>
            </select>
            {/* Dropdown icon */}
            <span className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2">
              <svg width="12" height="8" viewBox="0 0 12 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M1 1.5L6 6.5L11 1.5" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
        </div>

        {/* LEFT / RIGHT prescription preview */}
        {serviceType === 'opticals' && (
          <>
            <div className="mb-1 flex justify-between px-10 text-[16px] font-semibold text-black">
              <span>LEFT</span>
              <span>RIGHT</span>
            </div>

            <div className="mb-6 grid gap-6 px-4 md:grid-cols-2">
              {/* LEFT table */}
              <div className="relative h-[131px] w-full max-w-[333px] rounded-[16px] bg-white">
                <div className="absolute left-0 top-0 h-[29px] w-full rounded-t-[16px] bg-[#4F46E5]" />
                <div className="absolute left-[53px] top-[5.83px] flex h-[21px] w-[254px] items-center justify-between text-[14px] font-medium text-white">
                  <span>SPH</span>
                  <span>CYL</span>
                  <span>AXIS</span>
                  <span>VA</span>
                  <span>PDR</span>
                </div>
                {/* Rows */}
                <div className="absolute left-0 top-[34.67px] flex h-[18px] w-full items-center text-[14px] text-black">
                  <span className="w-[53px] pl-0">Far</span>
                  <span className="w-[54px] text-center">100</span>
                  <span className="w-[54px] text-center">0</span>
                  <span className="w-[56px] text-center">0</span>
                  <span className="w-[54px] text-center">0</span>
                  <span className="w-[54px] text-center">0</span>
                </div>
                <div className="absolute left-0 top-[69.33px] flex h-[18px] w-full items-center text-[14px] text-black">
                  <span className="w-[53px] pl-0">Near</span>
                  <span className="w-[54px] text-center">100</span>
                  <span className="w-[54px] text-center">0</span>
                  <span className="w-[56px] text-center">0</span>
                  <span className="w-[54px] text-center">0</span>
                  <span className="w-[54px] text-center">0</span>
                </div>
              </div>

              {/* RIGHT table */}
              <div className="relative h-[131px] w-full max-w-[333px] rounded-[16px] bg-white">
                <div className="absolute left-0 top-0 h-[29px] w-full rounded-t-[16px] bg-[#4F46E5]" />
                <div className="absolute left-[53px] top-[5.83px] flex h-[21px] w-[254px] items-center justify-between text-[14px] font-medium text-white">
                  <span>SPH</span>
                  <span>CYL</span>
                  <span>AXIS</span>
                  <span>VA</span>
                  <span>PDR</span>
                </div>
                {/* Rows */}
                <div className="absolute left-0 top-[34.67px] flex h-[18px] w-full items-center text-[14px] text-black">
                  <span className="w-[53px] pl-0">Far</span>
                  <span className="w-[54px] text-center">100</span>
                  <span className="w-[54px] text-center">0</span>
                  <span className="w-[56px] text-center">0</span>
                  <span className="w-[54px] text-center">0</span>
                  <span className="w-[54px] text-center">0</span>
                </div>
                <div className="absolute left-0 top-[69.33px] flex h-[18px] w-full items-center text-[14px] text-black">
                  <span className="w-[53px] pl-0">Near</span>
                  <span className="w-[54px] text-center">100</span>
                  <span className="w-[54px] text-center">0</span>
                  <span className="w-[56px] text-center">0</span>
                  <span className="w-[54px] text-center">0</span>
                  <span className="w-[54px] text-center">0</span>
                </div>
              </div>
            </div>

            {/* Service reminder row */}
            <div className="mb-8 flex items-center gap-2 px-2">
              <input
                id="service-reminder"
                type="checkbox"
                className="h-4 w-4 rounded border border-[#94A3B8] text-[#94A3B8] focus:ring-0"
              />
              <label
                htmlFor="service-reminder"
                className="text-[14px] font-normal leading-[18px] text-black"
                style={{ fontFamily: 'DM Sans' }}
              >
                Service Reminder
              </label>
            </div>
          </>
        )}

        {/* Footer buttons */}
        <div className="mt-4 flex justify-end gap-3 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-gray-200 px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={serviceType === ''}
            onClick={onSave}
            className="flex items-center justify-center gap-2 rounded-[27px] bg-[#0F172A] px-8 py-2.5 text-[16px] font-semibold leading-5 text-[#F6F7FB] disabled:cursor-not-allowed disabled:bg-gray-300"
            style={{ fontFamily: 'DM Sans', letterSpacing: '-0.02em' }}
          >
            Save and Add
          </button>
        </div>
      </div>
    </div>
  );
};
