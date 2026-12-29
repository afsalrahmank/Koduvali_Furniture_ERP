'use client';

import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '@/components/Modal';
import { createExpense, createExpenseCategory, fetchExpenseCategories } from '../../../expenses/services/expenseApi';
import { moveMoney, type DayBookAccount } from '../services/dayBookReportApi';

export const FIELD = 'h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 text-[15px] font-normal text-[#0F172A] outline-none focus:border-[#4F46E5]';

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-[#1E293B]">{label}{children}</label>;
}

export function Actions({ error, saving, label, onCancel }: { error: string; saving: boolean; label: string; onCancel: () => void }) {
  return (
    <>
      {error && <p role="alert" className="text-sm text-[#DC2626]">{error}</p>}
      <div className="mt-1 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="h-11 rounded-xl border border-[#E2E8F0] px-5 font-semibold text-[#334155]">Cancel</button>
        <button type="submit" disabled={saving} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4F46E5] px-5 font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} {label}
        </button>
      </div>
    </>
  );
}

interface Props {
  isOpen: boolean;
  today: string;
  accounts: DayBookAccount[];
  onClose: () => void;
  onSaved: () => void;
}

/** Amount, date and note, shared by both forms. */
function useEntry(isOpen: boolean, today: string) {
  const [entry, setEntry] = useState({ amount: '', date: today, note: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    setEntry({ amount: '', date: today, note: '' });
    setError('');
  }, [isOpen, today]);
  const submit = async (run: (amount: number) => Promise<unknown>, done: () => void) => {
    const amount = Number(entry.amount);
    if (!(amount > 0)) return setError('Enter an amount');
    if (!entry.date) return setError('Choose a date');
    setSaving(true);
    setError('');
    try {
      await run(amount);
      done();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };
  const set = (key: keyof typeof entry) => (e: React.ChangeEvent<HTMLInputElement>) => setEntry((v) => ({ ...v, [key]: e.target.value }));
  const amountAndDate = (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Amount"><input type="number" min="0" step="0.01" value={entry.amount} onChange={set('amount')} className={FIELD} /></Field>
      <Field label="Date"><input type="date" max={today} value={entry.date} onChange={set('date')} className={FIELD} /></Field>
    </div>
  );
  const note = (placeholder: string) => <Field label="Note (optional)"><input value={entry.note} onChange={set('note')} placeholder={placeholder} className={FIELD} /></Field>;
  return { entry, error, saving, submit, amountAndDate, note };
}

function AccountSelect({ label, value, accounts, onChange }: { label: string; value: string; accounts: DayBookAccount[]; onChange: (id: string) => void }) {
  return (
    <Field label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={FIELD}>
        {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
    </Field>
  );
}

const CATEGORY = 'Bank Charges';

/** Saves the fee as an expense, so it also counts in Profit & Loss. */
export function BankChargeModal({ isOpen, today, accounts, onClose, onSaved }: Props) {
  const form = useEntry(isOpen, today);
  const [bank, setBank] = useState('');
  const bankId = accounts.some((a) => a.id === bank) ? bank : accounts[0]?.id ?? '';

  const save = async (amount: number) => {
    const existing = (await fetchExpenseCategories()).find((c) => c.categoryName.toLowerCase() === CATEGORY.toLowerCase());
    const category = existing ?? (await createExpenseCategory({ categoryName: CATEGORY, isActive: true }));
    await createExpense({
      amount, paidAmount: amount, categoryId: category.id, expenseDate: form.entry.date,
      paymentMethod: 'bank_transfer', paymentMethods: ['bank_transfer'], paymentBreakdown: [{ method: 'bank_transfer', amount, bankAccountId: bankId }],
      recipientName: form.entry.note.trim() || 'Bank charges', remarks: form.entry.note.trim() || undefined,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Bank / card charges" maxWidth="480px">
      <form onSubmit={(e) => { e.preventDefault(); form.submit(save, onSaved); }} className="flex flex-col gap-4">
        <p className="text-sm text-[#64748B]">Card machine (MDR), UPI, SMS or monthly fees the bank took. Shown as money out and as an expense in Profit &amp; Loss.</p>
        {form.amountAndDate}
        <AccountSelect label="Taken from" value={bankId} accounts={accounts} onChange={setBank} />
        {form.note('e.g. Card swipe charges 10 Dec')}
        <Actions error={form.error} saving={form.saving} label="Add charge" onCancel={onClose} />
      </form>
    </Modal>
  );
}

/** Cash deposited in a bank, cash withdrawn, or money sent between banks. */
export function MoveMoneyModal({ isOpen, today, accounts, onClose, onSaved }: Props) {
  const form = useEntry(isOpen, today);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const fromId = accounts.some((a) => a.id === from) ? from : accounts[0]?.id ?? '';
  const targets = accounts.filter((a) => a.id !== fromId);
  const toId = targets.some((a) => a.id === to) ? to : targets[0]?.id ?? '';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Move money" maxWidth="480px">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          form.submit((amount) => moveMoney({ fromAccountId: fromId, toAccountId: toId, amount, date: form.entry.date, note: form.entry.note.trim() || undefined }), onSaved);
        }}
        className="flex flex-col gap-4"
      >
        <p className="text-sm text-[#64748B]">Cash put in the bank, cash taken out, or money sent between banks. It does not count as income or expense.</p>
        <AccountSelect label="From" value={fromId} accounts={accounts} onChange={setFrom} />
        <AccountSelect label="To" value={toId} accounts={targets} onChange={setTo} />
        {form.amountAndDate}
        {form.note('e.g. Cash deposit')}
        <Actions error={form.error} saving={form.saving} label="Move money" onCancel={onClose} />
      </form>
    </Modal>
  );
}
