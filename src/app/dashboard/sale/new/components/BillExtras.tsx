'use client';

import React, { useEffect, useRef, useState } from 'react';
import { getCustomerById } from '@/app/dashboard/customer/services/customerApi';
import { DEMO_MODE } from '@/lib/demo/config';
import { addVehicle, cleanVehicle, getVehicles } from '@/lib/vehicles';

export interface BillTypeValue {
  billType?: 'b2b' | 'b2c';
  customerGstin?: string;
}

/** The new bill fields. The live API does not know them yet, so they are sent in the demo only. */
export const billExtras = (d: BillTypeValue & { vehicleNumber?: string }) =>
  DEMO_MODE
    ? { billType: d.billType || ('b2c' as const), customerGstin: d.billType === 'b2b' ? d.customerGstin?.trim() || '' : '', vehicleNumber: d.vehicleNumber || '' }
    : {};

/** Why a B2B bill cannot be saved, or an empty string. */
export const billTypeError = (d: BillTypeValue) =>
  DEMO_MODE && d.billType === 'b2b' && !/^[A-Z0-9]{15}$/.test(d.customerGstin?.trim() || '') ? 'A B2B bill needs the customer\'s 15-character GSTIN' : '';

/** B2B or B2C. Follows the customer: one with a GSTIN starts as B2B. */
export function BillTypePicker({ customerId, value, disabled, onChange }: {
  customerId: string;
  value: BillTypeValue;
  disabled?: boolean;
  onChange: (patch: BillTypeValue) => void;
}) {
  const lastId = useRef('');
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };

  useEffect(() => {
    if (!customerId || customerId === lastId.current) return;
    const opened = !lastId.current && latest.current.value.billType && latest.current.value.customerGstin !== undefined;
    lastId.current = customerId;
    if (opened) return; // a saved bill keeps its own choice
    let alive = true;
    getCustomerById(customerId)
      .then((c) => alive && latest.current.onChange({ billType: c.gstin ? 'b2b' : 'b2c', customerGstin: c.gstin || '' }))
      .catch(() => {});
    return () => { alive = false; };
  }, [customerId]);

  if (!DEMO_MODE) return null;
  const type = value.billType || 'b2c';
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-[16px] font-semibold text-[#1E293B]">Bill type</span>
      <div className="inline-flex rounded-xl bg-[#F1F5F9] p-1">
        {(['b2c', 'b2b'] as const).map((t) => (
          <button key={t} type="button" aria-pressed={type === t} disabled={disabled} onClick={() => onChange({ billType: t })} className={`h-9 rounded-lg px-5 text-sm font-semibold ${type === t ? 'bg-[#4F46E5] text-white' : 'text-[#64748B]'}`}>
            {t.toUpperCase()}
          </button>
        ))}
      </div>
      {type === 'b2b' && (
        <input
          aria-label="Customer GSTIN"
          value={value.customerGstin || ''}
          disabled={disabled}
          maxLength={15}
          onChange={(e) => onChange({ customerGstin: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })}
          placeholder="Customer GSTIN (required)"
          className="h-11 w-[260px] rounded-xl border border-[#E2E8F0] px-4 text-[15px] text-[#1E293B] outline-none focus:border-[#4F46E5]"
        />
      )}
    </div>
  );
}

/** Picks a frequent vehicle, or adds a new one to the list. */
export function VehiclePicker({ value, disabled, onChange }: { value: string; disabled?: boolean; onChange: (v: string) => void }) {
  const [list, setList] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  useEffect(() => setList(getVehicles()), []);

  const add = () => {
    const v = cleanVehicle(text);
    if (v) {
      setList(addVehicle(v));
      onChange(v);
    }
    setAdding(false);
    setText('');
  };

  if (!DEMO_MODE) return null;
  const options = value && !list.includes(value) ? [value, ...list] : list;
  const box = 'h-11 min-w-0 flex-1 rounded-xl border border-[#E2E8F0] bg-white px-4 text-[15px] text-[#1E293B] outline-none focus:border-[#4F46E5]';
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <span className="text-[16px] font-semibold text-[#1E293B]">Vehicle number</span>
      {adding ? (
        <>
          <input autoFocus aria-label="New vehicle number" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} placeholder="KL 57 A 1234" className={`${box} uppercase placeholder:normal-case`} />
          <button type="button" onClick={add} className="h-11 rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white">{text.trim() ? 'Add' : 'Cancel'}</button>
        </>
      ) : (
        <select aria-label="Vehicle number" value={value} disabled={disabled} onChange={(e) => (e.target.value === '+' ? setAdding(true) : onChange(e.target.value))} className={box}>
          <option value="">No vehicle</option>
          {options.map((v) => <option key={v} value={v}>{v}</option>)}
          <option value="+">+ Add new vehicle</option>
        </select>
      )}
    </div>
  );
}
