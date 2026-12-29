'use client';

import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/Modal';
import { saveOpeningBalances, type DayBookAccount } from '../services/dayBookReportApi';
import { Actions, Field, FIELD } from './MoneyModals';

interface Props {
  isOpen: boolean;
  today: string;
  accounts: DayBookAccount[];
  onClose: () => void;
  onSaved: () => void;
}

/** What cash and each bank held on the day the shop started using the app. */
export function OpeningBalanceModal({ isOpen, today, accounts, onClose, onSaved }: Props) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [date, setDate] = useState(today);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const savedDate = accounts.find((a) => a.typedDate)?.typedDate || '';

  useEffect(() => {
    if (!isOpen) return;
    setValues(Object.fromEntries(accounts.map((a) => [a.id, a.typedAmount ? String(a.typedAmount) : ''])));
    setDate(savedDate || today);
    setError('');
  }, [isOpen, accounts, savedDate, today]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return setError('Choose a date');
    // A new date moves every account; otherwise only the edited ones change
    const changed = accounts
      .map((a) => ({ accountId: a.id, amount: Number(values[a.id]) || 0, before: a.typedAmount }))
      .filter((a) => date !== savedDate || a.amount !== a.before)
      .map(({ accountId, amount }) => ({ accountId, amount }));
    if (!changed.length) return onClose();
    setSaving(true);
    try {
      await saveOpeningBalances(date, changed);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the opening balance');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Opening balance" maxWidth="480px">
      <form onSubmit={save} className="flex flex-col gap-4">
        <p className="text-sm text-[#64748B]">The money you had on the day you started using the app. After that, every day opens with the previous day&apos;s closing balance automatically.</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {accounts.map((a) => (
            <Field key={a.id} label={a.id === 'cash' ? 'Cash in drawer' : a.name}>
              <input type="number" step="0.01" placeholder="0" value={values[a.id] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [a.id]: e.target.value }))} className={FIELD} />
            </Field>
          ))}
        </div>
        <Field label="As on date"><input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={FIELD} /></Field>
        <p className="text-xs text-[#94A3B8]">Saving again replaces the old opening balance. Save 0 to remove it.</p>
        <Actions error={error} saving={saving} label="Save opening balance" onCancel={onClose} />
      </form>
    </Modal>
  );
}
