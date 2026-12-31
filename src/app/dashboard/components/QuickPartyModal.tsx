'use client';

import { DEMO_MODE } from '@/lib/demo/config';
import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { createCustomer, getCustomers, type Customer } from '../customers/services/customerApi';
import { createVendor, fetchVendors, type VendorApiItem } from '../vendors/services/vendorApi';

type Party = Customer | VendorApiItem;

interface Props {
  isOpen: boolean;
  kind: 'CUSTOMER' | 'VENDOR';
  initialName?: string;
  initialPhone?: string;
  onClose: () => void;
  onDone: (party: Party, isNew: boolean) => void;
}

const EMPTY = { name: '', phone: '', phone2: '', place: '', gstin: '' };
const digits = (v: string) => v.replace(/\D/g, '').slice(0, 10);

/** Adds a new customer or vendor without leaving the payment form. */
export function QuickPartyModal({ isOpen, kind, initialName = '', initialPhone = '', onClose, onDone }: Props) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [existing, setExisting] = useState<Party | null>(null);
  const [saving, setSaving] = useState(false);
  const isCustomer = kind === 'CUSTOMER';
  const word = isCustomer ? 'customer' : 'vendor';

  useEffect(() => {
    if (isOpen) {
      setForm({ ...EMPTY, name: initialName, phone: initialPhone });
      setError('');
      setExisting(null);
    }
  }, [isOpen, initialName, initialPhone]);

  const search = async (query: string): Promise<Party[]> =>
    isCustomer ? (await getCustomers({ search: query })).data : (await fetchVendors(query)).data;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    const gstin = form.gstin.trim().toUpperCase();
    if (!name) return setError('Enter a name');
    if (form.phone.length !== 10) return setError('Phone number must be 10 digits');
    if (form.phone2 && form.phone2.length !== 10) return setError('Second phone number must be 10 digits');
    if (gstin && !/^[A-Z0-9]{15}$/.test(gstin)) return setError('GSTIN must be 15 letters and numbers');
    setSaving(true);
    setError('');
    setExisting(null);
    const code = Date.now().toString().slice(-7);
    const common = { ...(form.place.trim() && { city: form.place.trim() }), ...(gstin && { gstin }), isActive: true };
    try {
      const match = (await search(form.phone)).find(
        (p) => (('customerCode' in p ? p.phoneNumber : p.contactNumber) || '').replace(/\D/g, '').slice(-10) === form.phone
      );
      if (match) return setExisting(match);

      let party: Party | undefined = isCustomer
        ? await createCustomer({ customerCode: `CUS${code}`, customerName: name, phoneNumber: form.phone, ...(form.phone2 && { phoneNumber2: form.phone2 }), ...common })
        : await createVendor({ vendorCode: `VEN${code}`, vendorName: name, contactNumber: form.phone, ...common });
      // The backend can answer a create with an empty body, so look the party up
      if (!party?.id) {
        party = (await search(form.phone)).find((p) => ('customerCode' in p ? p.customerCode : p.vendorCode).endsWith(code));
      }
      if (!party) throw new Error(`The ${word} was added. Search for the phone number to select it.`);
      onDone(party, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not add the ${word}`);
    } finally {
      setSaving(false);
    }
  };

  const field = (key: keyof typeof EMPTY, label: string, phone = false) => (
    <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#1E293B]">
      {label}
      <input
        value={form[key]}
        type={phone ? 'tel' : 'text'}
        onChange={(e) => setForm((f) => ({ ...f, [key]: phone ? digits(e.target.value) : e.target.value }))}
        className="h-11 rounded-xl border border-[#E2E8F0] px-4 text-[15px] font-normal text-[#0F172A] outline-none focus:border-[#4F46E5]"
      />
    </label>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`New ${word}`} maxWidth="520px">
      <form onSubmit={save} className="flex flex-col gap-4">
        {field('name', 'Name *')}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field('phone', 'Phone number *', true)}
          {isCustomer && DEMO_MODE ? field('phone2', 'Second phone number', true) : field('place', 'Place')}
          {isCustomer && DEMO_MODE && field('place', 'Place')}
          {field('gstin', 'GSTIN')}
        </div>
        {error && <p role="alert" className="text-sm text-[#DC2626]">{error}</p>}
        {existing && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EEF2FF] px-4 py-3 text-sm text-[#1E293B]">
            <span>This number already belongs to <b>{'customerCode' in existing ? existing.customerName : existing.vendorName}</b>.</span>
            <button type="button" onClick={() => onDone(existing, false)} className="font-semibold text-[#4F46E5] hover:text-[#4338CA]">
              Use this {word}
            </button>
          </div>
        )}
        <button type="submit" disabled={saving} className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Add {word}
        </button>
      </form>
    </Modal>
  );
}
