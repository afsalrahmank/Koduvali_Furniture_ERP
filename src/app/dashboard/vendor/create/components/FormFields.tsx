'use client';

import React, { useMemo } from 'react';
import Image from 'next/image';
import { Calendar, ChevronDown } from 'lucide-react';
import PhoneInput from 'react-phone-number-input';
import { getCountryCallingCode, type CountryCode } from 'libphonenumber-js';
import 'react-phone-number-input/style.css';
import { CustomDateInput } from '@/components/CustomDateInput';

interface BaseFieldProps {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  error?: string;
  isFocused?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  inputFilter?: (value: string) => string;
  maxLength?: number;
}

export function FormField({
  label,
  value,
  placeholder,
  onChange,
  readOnly = false,
  error,
  isFocused = false,
  onFocus,
  onBlur,
  inputFilter,
  maxLength,
}: BaseFieldProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newValue = e.target.value;
    if (inputFilter) {
      newValue = inputFilter(newValue);
    }
    if (maxLength) {
      newValue = newValue.slice(0, maxLength);
    }
    onChange(newValue);
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
        {label}
      </label>
      <input
        value={value}
        onChange={handleChange}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder={placeholder}
        readOnly={readOnly}
        disabled={readOnly}
        maxLength={maxLength}
        className={`h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] text-[#0F172A] ${readOnly
            ? 'cursor-not-allowed opacity-60'
            : 'focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20'
          } ${error ? 'border-2 border-red-500' : ''}`}
      />
      {error && !isFocused && (
        <span className="text-red-500 text-sm mt-1">{error}</span>
      )}
    </div>
  );
}

type PhoneFieldProps = BaseFieldProps;

export function PhoneField({
  label,
  value,
  placeholder,
  onChange,
  readOnly = false,
  error,
  isFocused = false,
  onFocus,
  onBlur,
}: PhoneFieldProps) {
  const [selectedCountry, setSelectedCountry] = React.useState<CountryCode>('IN');

  const handleCountryChange = (country: CountryCode | undefined) => {
    if (country) {
      setSelectedCountry(country);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow digits (0-9)
    const inputValue = e.target.value;
    const digitsOnly = inputValue.replace(/\D/g, '');
    // Limit to 10 digits
    const limitedDigits = digitsOnly.slice(0, 10);
    onChange(limitedDigits);
  };

  const flagSrc = useMemo(
    () => `https://flagcdn.com/w20/${selectedCountry.toLowerCase()}.png`,
    [selectedCountry]
  );
  const countryCode = useMemo(
    () => `+${getCountryCallingCode(selectedCountry)}`,
    [selectedCountry]
  );

  return (
    <div className="flex flex-col gap-2">
      <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
        {label}
      </label>
      <div className={`phone-field-container ${error ? 'error-border' : ''}`}>
        {/* Left section with flag selector and country code */}
        <div className="phone-left-section">
          <div className="phone-flag-wrapper">
            <Image
              src={flagSrc}
              alt={`${selectedCountry} flag`}
              width={24}
              height={16}
              className="phone-flag-img"
              priority={false}
            />
            <PhoneInput
              international
              defaultCountry={selectedCountry}
              country={selectedCountry}
              onChange={() => { }}
              onCountryChange={handleCountryChange}
              className="phone-country-selector"
            />
          </div>
          <span className="phone-country-code">{countryCode}</span>
        </div>

        {/* Vertical separator */}
        <div className="phone-separator"></div>

        {/* Input field */}
        <input
          type="tel"
          value={value}
          onChange={handleInputChange}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          readOnly={readOnly}
          disabled={readOnly}
          maxLength={10}
          className={`phone-input-field ${readOnly ? 'cursor-not-allowed opacity-60' : ''}`}
        />
      </div>
      {error && !isFocused && (
        <span className="text-red-500 text-sm mt-1">{error}</span>
      )}
      <style jsx global>{`
        .phone-field-container {
          position: relative;
          width: 100%;
          max-width: 465px;
          height: 48px;
          background: rgba(217, 217, 217, 0.16);
          border-radius: 14px;
          display: flex;
          align-items: center;
        }
        
        .phone-field-container:focus-within {
          box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.2);
        }
        
        .phone-field-container.error-border {
          border: 2px solid #ef4444 !important;
        }
        
        /* Left section - Frame 244 */
        .phone-left-section {
          display: flex;
          flex-direction: row;
          justify-content: center;
          align-items: center;
          padding: 11px 10px 11px 15px;
          gap: 6px;
          width: 98px;
          height: 48px;
          background: rgba(148, 163, 184, 0.2);
          border-radius: 14px 0px 0px 14px;
          position: absolute;
          left: 0;
          top: 0;
          z-index: 1;
        }
        
        /* Flag wrapper - rounded rectangle */
        .phone-flag-wrapper {
          width: 24px;
          height: 16px;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 2px;
          overflow: hidden;
          background: transparent;
        }

        .phone-flag-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: inherit;
          display: block;
          pointer-events: none;
        }
        
        /* Country selector - confined to flag only */
        .phone-country-selector {
          width: 100% !important;
          height: 100% !important;
          display: flex !important;
          position: absolute !important;
          inset: 0;
          align-items: center !important;
          justify-content: center !important;
          padding: 0 !important;
          margin: 0 !important;
          opacity: 0;
        }
        
        .phone-country-selector .PhoneInputCountry {
          width: 100% !important;
          height: 100% !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          padding: 0 !important;
          margin: 0 !important;
          background: transparent !important;
          border: none !important;
        }

        .phone-country-selector .PhoneInputCountryIcon,
        .phone-country-selector .PhoneInputCountryIcon img {
          width: 100% !important;
          height: 100% !important;
          box-shadow: none !important;
          border: none !important;
          display: block !important;
          object-fit: cover !important;
          border-radius: 0 !important;
        }

        .phone-country-selector .PhoneInputCountrySelect {
          border: none !important;
          background: transparent !important;
          cursor: pointer !important;
          padding: 0 !important;
          margin: 0 !important;
          width: 100% !important;
          height: 100% !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }
        
        .phone-country-selector .PhoneInputCountrySelectArrow {
          display: none !important;
        }
        
        /* Completely hide the input from PhoneInput */
        .phone-country-selector .PhoneInputInput {
          display: none !important;
          visibility: hidden !important;
          width: 0 !important;
          height: 0 !important;
          position: absolute !important;
          pointer-events: none !important;
        }
        
        /* Country code display (+91) */
        .phone-country-code {
          display: block;
          width: auto;
          min-width: 23px;
          height: 21px;
          font-family: 'Poppins', sans-serif;
          font-style: normal;
          font-weight: 400;
          font-size: 14px;
          line-height: 21px;
          color: #1E293B;
          flex-shrink: 0;
        }
        
        /* Vertical separator - Line 16 */
        .phone-separator {
          position: absolute;
          width: 0.5px;
          height: 28px;
          left: 100px;
          top: 10px;
          background: #94A3B8;
          z-index: 2;
        }
        
        /* Input field */
        .phone-input-field {
          position: absolute;
          left: 116px;
          top: 13px;
          width: calc(100% - 116px - 24px);
          height: 21px;
          border: none;
          outline: none;
          background: transparent;
          font-family: 'DM Sans', sans-serif;
          font-style: normal;
          font-weight: 400;
          font-size: 16px;
          line-height: 21px;
          color: #0F172A;
          padding: 0;
          z-index: 0;
        }
        
        .phone-input-field::placeholder {
          color: #94A3B8;
        }
      `}</style>
    </div>
  );
}

type DateFieldProps = BaseFieldProps;

export function DateField({
  label,
  value,
  placeholder,
  onChange,
  readOnly = false,
  error,
  isFocused = false,
  onFocus,
  onBlur,
}: DateFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
        {label}
      </label>
      <div className="relative">
        <CustomDateInput
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          readOnly={readOnly}
          disabled={readOnly}
          className={`custom-date-input w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 pr-12 text-[16px] text-[#0F172A] ${readOnly
              ? 'cursor-not-allowed opacity-60'
              : 'focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20'
            } ${error ? 'border-2 border-red-500' : ''}`}
        />
        {!value && (
          <span className="date-placeholder">{placeholder}</span>
        )}
        <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8]" />
      </div>
      {error && !isFocused && (
        <span className="text-red-500 text-sm mt-1">{error}</span>
      )}
    </div>
  );
}

interface SelectFieldProps extends BaseFieldProps {
  options: { label: string; value: string }[];
}

export function SelectField({ label, value, placeholder, onChange, options, readOnly = false }: SelectFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[#0F172A] text-[16px] font-semibold leading-[21px] tracking-[-0.02em]">
        {label}
      </label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={readOnly}
          className={`appearance-none w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-12 text-[16px] text-[#0F172A] ${readOnly
              ? 'cursor-not-allowed opacity-60'
              : 'focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-opacity-20'
            }`}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
      </div>
    </div>
  );
}


