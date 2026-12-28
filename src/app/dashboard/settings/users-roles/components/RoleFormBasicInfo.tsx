"use client";

import React from "react";
import Select, { SingleValue } from "react-select";
import { RoleFormData, RoleFormErrors, roleTypeOptions, RoleType } from "../types/roleTypes";

type Props = {
  formData: RoleFormData;
  errors: RoleFormErrors;
  onInputChange: (field: keyof RoleFormData, value: string | boolean | RoleType | null) => void;
};

export default function RoleFormBasicInfo({ formData, errors, onInputChange }: Props) {
  return (
    <div className="flex flex-col gap-6">
      {/* Row: Role Name and Role Type */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Role Name */}
        <div className="flex flex-col gap-1">
          <label className="text-[16px] font-semibold text-[#111] tracking-[-0.02em]" style={{ fontFamily: "DM Sans" }}>
            Role Name
          </label>
          <input
            className="h-12 rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] placeholder:font-normal border border-transparent focus:border-black focus:outline-none transition-all"
            placeholder="Enter role name"
            value={formData.name}
            onChange={(e) => onInputChange("name", e.target.value)}
            style={{ fontFamily: "DM Sans" }}
          />
          {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
        </div>

        {/* Role Type */}
        <div className="flex flex-col gap-1">
          <label className="text-[16px] font-semibold text-[#111] tracking-[-0.02em]" style={{ fontFamily: "DM Sans" }}>
            Role Type
          </label>
          <Select<{ value: string; label: string }, false>
            options={roleTypeOptions}
            value={formData.type ? roleTypeOptions.find(opt => opt.value === formData.type) : null}
            onChange={(option: SingleValue<{ value: string; label: string }>) => {
              onInputChange("type", option ? option.value as RoleType : null);
            }}
            placeholder="Search and select role type"
            instanceId="role-type-select"
            styles={{
              control: (base, state) => ({
                ...base,
                minHeight: 48,
                height: 48,
                borderRadius: 12,
                border: state.isFocused ? "1px solid #000000" : "1px solid transparent",
                backgroundColor: "rgba(217, 217, 217, 0.16)",
                boxShadow: "none",
                paddingLeft: 16,
                paddingRight: 16,
                fontFamily: "DM Sans",
                "&:hover": {
                  borderColor: state.isFocused ? "#000000" : "transparent",
                },
              }),
              valueContainer: (base) => ({
                ...base,
                padding: 0,
              }),
              input: (base) => ({
                ...base,
                margin: 0,
                padding: 0,
                fontFamily: "DM Sans",
              }),
              placeholder: (base) => ({
                ...base,
                color: "#94A3B8",
                fontSize: "16px",
                fontFamily: "DM Sans",
              }),
              singleValue: (base) => ({
                ...base,
                color: "#1E293B",
                fontSize: "16px",
                fontFamily: "DM Sans",
              }),
              menu: (base) => ({
                ...base,
                borderRadius: 12,
                overflow: "hidden",
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
              }),
              option: (base, state) => ({
                ...base,
                backgroundColor: state.isFocused ? "#f3f4f6" : "#ffffff",
                color: "#111827",
                cursor: "pointer",
                fontSize: "16px",
                padding: "12px 16px",
                fontFamily: "DM Sans",
              }),
              dropdownIndicator: (base) => ({
                ...base,
                color: "#64748B",
                paddingRight: 0,
              }),
              indicatorSeparator: () => ({ display: "none" }),
            }}
            theme={(theme) => ({
              ...theme,
              borderRadius: 12,
              colors: {
                ...theme.colors,
                primary: "#000000",
                primary25: "#f3f4f6",
              },
            })}
          />
          {errors.type && <p className="text-red-500 text-xs mt-1">{errors.type}</p>}
        </div>
      </div>

      {/* Description */}
      <div className="flex flex-col gap-1">
        <label className="text-[16px] font-semibold text-[#111] tracking-[-0.02em]" style={{ fontFamily: "DM Sans" }}>
          Description
        </label>
        <input
          className="h-12 rounded-[12px] bg-[rgba(217,217,217,0.16)] px-6 text-[16px] placeholder-[#94A3B8] placeholder:font-normal border border-transparent focus:border-black focus:outline-none transition-all"
          placeholder="Enter role description"
          value={formData.description}
          onChange={(e) => onInputChange("description", e.target.value)}
          style={{ fontFamily: "DM Sans" }}
        />
        {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
      </div>

      {/* Allow creating Sub Roles Toggle */}
      <div className="flex items-center gap-[15px]">
        {/* Toggle Switch */}
        <button
          type="button"
          onClick={() => onInputChange("canCreateSubRoles", !formData.canCreateSubRoles)}
          className="relative inline-flex shrink-0 cursor-pointer transition-colors duration-300 ease-in-out focus:outline-none"
          style={{
            width: "36px",
            height: "18px",
            borderRadius: "38.57px",
            backgroundColor: formData.canCreateSubRoles ? "#4F46E5" : "#D1D5DB",
          }}
          role="switch"
          aria-checked={formData.canCreateSubRoles}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none inline-block transform rounded-full bg-white shadow-lg ring-0 transition-all duration-300 ease-in-out absolute"
            style={{
              width: "14.14285659790039px",
              height: "14.14285659790039px",
              top: "1.93px",
              left: formData.canCreateSubRoles ? "19.93px" : "1.93px",
            }}
          />
        </button>
        
        {/* Label */}
        <span
          className="text-[16px] font-medium text-[#2B3674] tracking-[-0.02em]"
          style={{ fontFamily: "DM Sans", lineHeight: "24px" }}
        >
          Allow creating Sub Roles
        </span>
      </div>
    </div>
  );
}
