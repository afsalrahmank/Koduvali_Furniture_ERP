"use client";

import React from "react";

export type EyeSide = "left" | "right";
export type DistanceType = "far" | "near";
export type PrescriptionField = "sph" | "cyl" | "axis" | "va" | "pdr";

export interface EyePrescriptionRow {
  sph: string;
  cyl: string;
  axis: string;
  va: string;
  pdr: string;
}

export interface EyePrescription {
  far: EyePrescriptionRow;
  near: EyePrescriptionRow;
}

export interface OpticalPrescriptionState {
  left: EyePrescription;
  right: EyePrescription;
}

interface OpticalPrescriptionProps {
  value: OpticalPrescriptionState;
  doctorsName?: string;
  onDoctorsNameChange: (next: string) => void;
  onChange: (
    side: EyeSide,
    distance: DistanceType,
    field: PrescriptionField,
    next: string
  ) => void;
  disabled?: boolean;
  onRegister?: () => Promise<void> | void;
  isRegistering?: boolean;
}

const cellInputClass =
  "w-12 rounded-md border border-gray-200 px-1 py-0.5 text-center text-[11px] focus:outline-none focus:ring-1 focus:ring-rose-400";

function EyeTable({
  label,
  side,
  data,
  onChange,
  disabled,
}: {
  label: string;
  side: EyeSide;
  data: EyePrescription;
  onChange: OpticalPrescriptionProps["onChange"];
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-center text-xs font-semibold tracking-wide text-gray-900">
        {label.toUpperCase()}
      </div>
      <div className="overflow-hidden rounded-[999px] bg-[#4F46E5] px-4 py-1 text-[11px] font-semibold text-white">
        <div className="grid grid-cols-5 gap-4 text-center">
          <span>SPH</span>
          <span>CYL</span>
          <span>AXIS</span>
          <span>VA</span>
          <span>PDR</span>
        </div>
      </div>

      <div className="space-y-1 text-[11px] text-gray-900">
        {["far", "near"].map((distanceKey) => {
          const distance = distanceKey as DistanceType;
          const row = data[distance];
          return (
            <div
              key={distance}
              className="grid grid-cols-[40px_repeat(5,minmax(0,1fr))] items-center gap-2"
            >
              <div className="text-[11px] font-medium capitalize text-gray-800">
                {distance === "near" ? "ADD" : "FAR"}
              </div>
              {(["sph", "cyl", "axis", "va", "pdr"] as PrescriptionField[]).map(
                (field) => (
                  <input
                    key={field}
                    className={cellInputClass}
                    value={row[field]}
                    onChange={(e) =>
                      onChange(side, distance, field, e.target.value)
                    }
                    disabled={disabled}
                  />
                )
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const OpticalPrescription: React.FC<OpticalPrescriptionProps> = ({
  value,
  doctorsName = "",
  onDoctorsNameChange,
  onChange,
  disabled = false,
}) => {
  return (
    <div className="mt-4 rounded-2xl border border-gray-200 bg-white px-6 py-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-900">Service Module</h3>
      </div>
      <div className="mb-4 text-xs font-medium text-gray-600">Service Type: Opticals</div>

      <div className="grid gap-12 md:grid-cols-2">
        <EyeTable label="Right" side="right" data={value.right} onChange={onChange} disabled={disabled} />
        <EyeTable label="Left" side="left" data={value.left} onChange={onChange} disabled={disabled} />
      </div>

      <div className="mt-8 pt-6 border-t border-gray-100">
        <div className="flex items-end justify-between">
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-[#0F172A]">Doctor&apos;s Name</label>
            <div className="bg-[rgba(217,217,217,0.16)] rounded-[14px] w-[350px] h-12 px-6 flex items-center">
              {disabled ? (
                <span className="text-[#1E293B] font-semibold text-base leading-[21px]">
                  {doctorsName || "Not specified"}
                </span>
              ) : (
                <input
                  type="text"
                  className="bg-transparent border-none outline-none w-full text-[#1E293B] font-semibold text-base leading-[21px] placeholder:text-[#94A3B8]"
                  placeholder="Enter doctor's name"
                  value={doctorsName}
                  onChange={(e) => onDoctorsNameChange(e.target.value)}
                />
              )}
            </div>
          </div>

          {!disabled && (
            <></>
          )}
        </div>
      </div>
    </div>
  );
};
