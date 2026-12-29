'use client';

import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { addVehicle, getVehicles, setVehicles } from '@/lib/vehicles';

/** The vehicle numbers offered on the sales bill. */
export function VehicleListCard() {
  const [list, setList] = useState<string[]>([]);
  const [value, setValue] = useState('');
  useEffect(() => setList(getVehicles()), []);

  const remove = (v: string) => {
    const next = list.filter((x) => x !== v);
    setVehicles(next);
    setList(next);
  };

  return (
    <section className="rounded-2xl border border-[#EEF0F4] bg-white p-6">
      <h3 className="text-xl font-bold text-[#1E293B]">Vehicle numbers</h3>
      <p className="mt-1 text-sm text-[#64748B]">Frequently used vehicles, ready to pick on the sales bill.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {list.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5F9] py-1.5 pl-3 pr-1.5 text-sm font-semibold text-[#1E293B]">
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => remove(v)} className="rounded p-1 text-[#94A3B8] hover:text-[#DC2626]"><X size={14} /></button>
          </span>
        ))}
        {!list.length && <span className="text-sm text-[#94A3B8]">No vehicles yet.</span>}
      </div>
      <form className="mt-4 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); setList(addVehicle(value)); setValue(''); }}>
        <input aria-label="New vehicle number" value={value} onChange={(e) => setValue(e.target.value)} placeholder="KL 57 A 1234" className="h-10 min-w-0 flex-1 rounded-xl border border-[#E2E8F0] px-4 text-sm uppercase text-[#0F172A] outline-none placeholder:normal-case focus:border-[#4F46E5]" />
        <button type="submit" disabled={!value.trim()} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"><Plus size={16} /> Add</button>
      </form>
      <p className="mt-2 text-xs text-[#94A3B8]">Kept on this device only.</p>
    </section>
  );
}
