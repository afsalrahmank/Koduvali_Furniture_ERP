'use client';

import React, { useEffect, useState } from 'react';
import { DEFAULT_INVOICE_MESSAGE, MESSAGE_FIELDS, getInvoiceMessage, setInvoiceMessage } from '@/lib/whatsapp';

/** Wording used by the WhatsApp button in the sales invoice list. */
export function WhatsAppMessageCard() {
  const [text, setText] = useState(DEFAULT_INVOICE_MESSAGE);
  const [saved, setSaved] = useState(false);
  useEffect(() => setText(getInvoiceMessage()), []);

  const change = (value: string) => { setText(value); setSaved(false); };

  return (
    <section className="rounded-2xl border border-[#EEF0F4] bg-white p-6">
      <h3 className="text-xl font-bold text-[#1E293B]">WhatsApp message</h3>
      <p className="mt-1 text-sm text-[#64748B]">Sent from the WhatsApp button in the sales invoice list. Tap a field to add it to the end.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {MESSAGE_FIELDS.map((f) => (
          <button key={f} type="button" onClick={() => change(`${text}{${f}}`)} className="rounded-lg bg-[#EEF2FF] px-3 py-1.5 text-sm font-medium text-[#4F46E5] hover:bg-[#E0E7FF]">{`{${f}}`}</button>
        ))}
      </div>
      <textarea
        aria-label="WhatsApp message"
        value={text}
        onChange={(e) => change(e.target.value)}
        rows={12}
        className="mt-3 w-full rounded-xl border border-[#E2E8F0] p-4 text-sm text-[#0F172A] outline-none focus:border-[#4F46E5]"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" disabled={!text.trim()} onClick={() => { setInvoiceMessage(text); setSaved(true); }} className="h-10 rounded-xl bg-[#4F46E5] px-5 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60">Save message</button>
        <button type="button" onClick={() => change(DEFAULT_INVOICE_MESSAGE)} className="h-10 rounded-xl border border-[#E2E8F0] px-5 text-sm font-semibold text-[#334155]">Use default wording</button>
        <span className="text-xs text-[#94A3B8]">{saved ? 'Saved on this device.' : 'Kept on this device only.'}</span>
      </div>
    </section>
  );
}
