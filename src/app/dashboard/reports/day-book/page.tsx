'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarDays,
  Download,
  FileText,
  Landmark,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import DashboardLayout from '@/app/dashboard/components/DashboardLayout';
import DashboardHeader from '@/app/dashboard/components/DashboardHeader';
import { useAuthContext } from '@/context/AuthContext';
import { useAuth } from '@/hooks/useAuth';
import AddBankAccountModal from '@/app/dashboard/settings/general/components/AddBankAccountModal';
import { BankChargeModal, MoveMoneyModal } from './components/MoneyModals';
import { OpeningBalanceModal } from './components/OpeningBalanceModal';
import { deleteTransfer, getDayBookAccounts, getDayBookReport, type DayBookAccount, type DayBookReportRow, type DayBookSplit } from './services/dayBookReportApi';
import { generatePDF, generateXLS, type ExportData } from '../utils/exportUtils';

// ─── Dates ─────────────────────────────────────────────────────────────────────

type Period = 'today' | 'yesterday' | 'this_week' | 'this_month' | 'this_year' | 'custom';

const PERIODS: { key: Period; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'this_week', label: 'This week' },
  { key: 'this_month', label: 'This month' },
  { key: 'this_year', label: 'This year' },
  { key: 'custom', label: 'Custom' },
];

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const parseISO = (s: string) => new Date(s + 'T00:00:00');

function periodRange(p: Period, customStart: string, customEnd: string): { start: string; end: string } {
  const n = new Date();
  const today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  switch (p) {
    case 'today': return { start: iso(today), end: iso(today) };
    case 'yesterday': { const y = addDays(today, -1); return { start: iso(y), end: iso(y) }; }
    case 'this_week': return { start: iso(addDays(today, -((today.getDay() + 6) % 7))), end: iso(today) };
    case 'this_year': return { start: iso(new Date(today.getFullYear(), 0, 1)), end: iso(today) };
    case 'custom': return { start: customStart || iso(today), end: customEnd || iso(today) };
    case 'this_month':
    default: return { start: iso(new Date(today.getFullYear(), today.getMonth(), 1)), end: iso(today) };
  }
}

const fmtDay = (s: string) =>
  parseISO(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// ─── Money ─────────────────────────────────────────────────────────────────────

const inr = (n: number) =>
  '₹' + (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signedInr = (n: number) => (n < 0 ? '−' : '') + inr(Math.abs(n));

// ─── Types ─────────────────────────────────────────────────────────────────────

const TYPE_META: Record<string, { label: string; cls: string }> = {
  sales: { label: 'Sale', cls: 'bg-emerald-50 text-emerald-700' },
  sales_return: { label: 'Sale return', cls: 'bg-orange-50 text-orange-700' },
  purchase_invoice: { label: 'Purchase', cls: 'bg-indigo-50 text-indigo-700' },
  purchase_return: { label: 'Purchase return', cls: 'bg-sky-50 text-sky-700' },
  payment_in: { label: 'Payment in', cls: 'bg-teal-50 text-teal-700' },
  payment_out: { label: 'Payment out', cls: 'bg-rose-50 text-rose-700' },
  bank_charge: { label: 'Bank charge', cls: 'bg-yellow-50 text-yellow-800' },
  transfer: { label: 'Money moved', cls: 'bg-slate-100 text-slate-700' },
  expense: { label: 'Expense', cls: 'bg-amber-50 text-amber-700' },
};
const typeMeta = (t: string) =>
  TYPE_META[t] ?? { label: t.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()), cls: 'bg-slate-100 text-slate-700' };

const METHOD_LABEL: Record<string, string> = {
  cash: 'Cash', upi: 'UPI', card: 'Card', both: 'Cash + UPI', bnpl: 'Pay later',
  cheque: 'Cheque', bank_transfer: 'Bank transfer', online: 'Online',
};
const accountLabel = (methods?: string[]) =>
  !methods || methods.length === 0 ? 'On credit' : methods.map((m) => METHOD_LABEL[m] ?? m).join(', ');

type Row = DayBookReportRow & {
  paymentMethods?: string[];
  key: string;
  cashIn: number;
  cashOut: number;
  bankIn: number;
  bankOut: number;
  splits: DayBookSplit[];
};

/** 'all', 'bank' (every bank together) or one account's id */
type AccountFilter = string;

const rowKey = (r: DayBookReportRow) => `${r.typeOf}|${r.invoiceNumber}|${r.dateTime}`;

/** Fetch every row of a range (API caps a page; loop until done). */
async function fetchAllRows(start: string, end: string, paymentMethod?: string) {
  const out: (DayBookReportRow & { paymentMethods?: string[] })[] = [];
  let page = 1;
  for (;;) {
    const res = await getDayBookReport({ dateFilter: 'custom', startDate: start, endDate: end, paymentMethod, page, limit: 5000, sortBy: 'date', sortOrder: 'desc' });
    out.push(...res.data);
    if (!res.pagination?.hasNextPage || page >= 20) break;
    page++;
  }
  return out;
}

async function fetchBalance(end: string, paymentMethod?: string) {
  const res = await getDayBookReport({ dateFilter: 'custom', startDate: '2000-01-01', endDate: end, paymentMethod, page: 1, limit: 1 });
  return res.summary.totalMoneyIn - res.summary.totalMoneyOut;
}

const TOOL = 'h-10 px-4 rounded-xl border border-[#E2E8F0] bg-white inline-flex items-center gap-2 text-sm font-semibold text-[#334155] hover:border-[#4F46E5] hover:text-[#4F46E5] disabled:opacity-50';

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function DayBookPage() {
  const { isInitialized } = useAuthContext();
  const { store } = useAuth();

  const [period, setPeriod] = useState<Period>('today');
  const todayISO = iso(new Date());
  const [customStart, setCustomStart] = useState(todayISO);
  const [customEnd, setCustomEnd] = useState(todayISO);
  const { start, end } = useMemo(() => periodRange(period, customStart, customEnd), [period, customStart, customEnd]);

  const [rows, setRows] = useState<Row[]>([]);
  const [opening, setOpening] = useState<{ total: number; cash: number } | null>(null);
  const [accounts, setAccounts] = useState<DayBookAccount[]>([]);
  // Only when the API keeps a list of accounts
  const [canEditAccounts, setCanEditAccounts] = useState(false);
  const [editOpening, setEditOpening] = useState(false);
  const [addBank, setAddBank] = useState(false);
  const [addCharge, setAddCharge] = useState(false);
  const [moving, setMoving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [account, setAccount] = useState<AccountFilter>('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [visible, setVisible] = useState(100);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getDayBookAccounts(start);
      if (list) {
        const all = await fetchAllRows(start, end);
        setRows(all.map((r) => {
          const splits = r.splits ?? [];
          // Moving money between own accounts is neither income nor spending
          if (r.typeOf === 'transfer') return { ...r, key: rowKey(r), splits, cashIn: 0, cashOut: 0, bankIn: 0, bankOut: 0 };
          const cash = splits.find((s) => s.accountId === 'cash');
          const cashIn = cash?.in ?? 0;
          const cashOut = cash?.out ?? 0;
          return { ...r, key: rowKey(r), splits, cashIn, cashOut, bankIn: Math.max(0, r.moneyIn - cashIn), bankOut: Math.max(0, r.moneyOut - cashOut) };
        }));
        setAccounts(list);
        setCanEditAccounts(true);
        setOpening({ total: list.reduce((s, a) => s + a.opening, 0), cash: list.find((a) => a.id === 'cash')?.opening ?? 0 });
        setVisible(100);
        return;
      }
      const before = iso(addDays(parseISO(start), -1));
      const [all, cashRows, openTotal, openCash] = await Promise.all([
        fetchAllRows(start, end),
        fetchAllRows(start, end, 'cash'),
        fetchBalance(before),
        fetchBalance(before, 'cash'),
      ]);
      // The cash-filtered call returns only the cash portion of split bills,
      // so bank = row total − cash portion.
      const cashByKey = new Map(cashRows.map((r) => [rowKey(r), r]));
      setRows(all.map((r) => {
        const c = cashByKey.get(rowKey(r));
        const cashIn = c?.moneyIn ?? 0;
        const cashOut = c?.moneyOut ?? 0;
        const bankIn = Math.max(0, r.moneyIn - cashIn);
        const bankOut = Math.max(0, r.moneyOut - cashOut);
        const splits = [{ accountId: 'cash', in: cashIn, out: cashOut }, { accountId: 'other', in: bankIn, out: bankOut }].filter((s) => s.in || s.out);
        return { ...r, key: rowKey(r), cashIn, cashOut, bankIn, bankOut, splits };
      }));
      setAccounts([['cash', 'Cash', openCash] as const, ['other', 'Bank & UPI', openTotal - openCash] as const].map(([id, name, opening]) => ({ id, name, opening, typedAmount: 0, typedDate: '' })));
      setCanEditAccounts(false);
      setOpening({ total: openTotal, cash: openCash });
      setVisible(100);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the day book');
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => {
    if (!isInitialized) return;
    load();
  }, [isInitialized, load]);

  const removeTransfer = async (id: string) => {
    if (!window.confirm('Remove this money movement?')) return;
    try {
      await deleteTransfer(id);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not remove the entry');
    }
  };

  // ── Totals for the period (unfiltered) ──
  const totals = useMemo(() => {
    const t = { in: 0, out: 0, cashIn: 0, cashOut: 0, bankIn: 0, bankOut: 0 };
    for (const r of rows) {
      t.in += r.moneyIn; t.out += r.moneyOut;
      t.cashIn += r.cashIn; t.cashOut += r.cashOut;
      t.bankIn += r.bankIn; t.bankOut += r.bankOut;
    }
    return t;
  }, [rows]);

  const openCash = opening?.cash ?? 0;
  const openBank = (opening?.total ?? 0) - openCash;

  const byAccount = useMemo(() => accounts.map((a) => {
    const mine = rows.flatMap((r) => r.splits).filter((s) => s.accountId === a.id);
    const i = mine.reduce((s, x) => s + x.in, 0);
    const x = mine.reduce((s, y) => s + y.out, 0);
    return { id: a.id, name: a.name, o: a.opening, i, x, c: a.opening + i - x };
  }), [accounts, rows]);
  const closeCash = byAccount.find((a) => a.id === 'cash')?.c ?? 0;
  const closeBank = byAccount.reduce((s, a) => s + (a.id === 'cash' ? 0 : a.c), 0);
  const banks = accounts.filter((a) => a.id !== 'cash');
  /** Payment method, plus the bank it went through when there are several. */
  const rowAccount = (r: Row) => {
    if (r.typeOf === 'transfer') return { method: 'Between accounts', bank: '' };
    const names = banks.length > 1 ? r.splits.map((s) => banks.find((b) => b.id === s.accountId)?.name).filter(Boolean) : [];
    return { method: accountLabel(r.paymentMethods), bank: names.join(', ') };
  };

  // ── At a glance ──
  const glance = useMemo(() => {
    const by = (t: string) => rows.filter((r) => r.typeOf === t);
    const sum = (list: Row[], f: (r: Row) => number) => list.reduce((s, r) => s + f(r), 0);
    const sales = by('sales');
    const purchases = by('purchase_invoice');
    const returns = [...by('sales_return'), ...by('purchase_return')];
    return {
      sales: sum(sales, (r) => r.total), salesCount: sales.length,
      unpaid: sum(sales, (r) => Math.max(0, r.total - r.moneyIn)),
      purchases: sum(purchases, (r) => r.total), purchaseCount: purchases.length,
      expenses: sum(by('expense'), (r) => r.moneyOut),
      charges: sum(by('bank_charge'), (r) => r.moneyOut),
      paymentsIn: sum(by('payment_in'), (r) => r.moneyIn),
      paymentsOut: sum(by('payment_out'), (r) => r.moneyOut),
      returns: sum(returns, (r) => r.total), returnCount: returns.length,
    };
  }, [rows]);

  // ── Filtered table ──
  const { inOf, outOf } = useMemo(() => {
    const mine = (r: Row) => r.splits.filter((s) => (account === 'bank' ? s.accountId !== 'cash' : s.accountId === account));
    return {
      inOf: (r: Row) => (account === 'all' ? r.moneyIn : mine(r).reduce((s, x) => s + x.in, 0)),
      outOf: (r: Row) => (account === 'all' ? r.moneyOut : mine(r).reduce((s, x) => s + x.out, 0)),
    };
  }, [account]);
  const types = useMemo(() => Array.from(new Set(rows.map((r) => r.typeOf))), [rows]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows
      .filter((r) => typeFilter === 'all' || r.typeOf === typeFilter)
      .filter((r) => account === 'all' || inOf(r) + outOf(r) > 0)
      .filter((r) => !q || r.name?.toLowerCase().includes(q) || r.invoiceNumber?.toLowerCase().includes(q) || typeMeta(r.typeOf).label.toLowerCase().includes(q));
  }, [rows, search, typeFilter, account, inOf, outOf]);

  const fTotals = useMemo(
    () => filtered.reduce((t, r) => ({ total: t.total + r.total, in: t.in + inOf(r), out: t.out + outOf(r) }), { total: 0, in: 0, out: 0 }),
    [filtered, inOf, outOf]
  );

  // ── Money by type ──
  const byType = useMemo(() => {
    const m = new Map<string, { in: number; out: number; count: number }>();
    for (const r of rows) {
      if (r.typeOf === 'transfer') continue;
      const v = m.get(r.typeOf) ?? { in: 0, out: 0, count: 0 };
      v.in += r.moneyIn; v.out += r.moneyOut; v.count++;
      m.set(r.typeOf, v);
    }
    return Array.from(m.entries()).sort((a, b) => (b[1].in + b[1].out) - (a[1].in + a[1].out));
  }, [rows]);

  // ── Export ──
  const exportAs = (kind: 'pdf' | 'xls') => {
    const data: ExportData = {
      storeName: store?.storeName || 'Koduvali Furniture',
      dateRange: start === end ? fmtDay(start) : `${fmtDay(start)} – ${fmtDay(end)}`,
      summary: [
        { label: 'Opening balance', value: signedInr(opening?.total ?? 0) },
        { label: 'Total money in', value: inr(totals.in) },
        { label: 'Total money out', value: inr(totals.out) },
        { label: 'Closing balance', value: signedInr(closeCash + closeBank) },
      ],
      columns: [
        { key: 'date', label: 'Date & time' },
        { key: 'number', label: 'Number' },
        { key: 'name', label: 'Name' },
        { key: 'type', label: 'Type' },
        { key: 'account', label: 'Account' },
        { key: 'total', label: 'Bill total' },
        { key: 'in', label: 'Money in' },
        { key: 'out', label: 'Money out' },
      ],
      rows: filtered.map((r) => ({
        date: new Date(r.dateTime).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }),
        number: r.invoiceNumber,
        name: r.name,
        type: typeMeta(r.typeOf).label,
        account: [rowAccount(r).method, rowAccount(r).bank].filter(Boolean).join(' - '),
        total: inr(r.total),
        in: inOf(r) ? inr(inOf(r)) : '—',
        out: outOf(r) ? inr(outOf(r)) : '—',
      })),
    };
    const file = `DayBook_${start}_to_${end}`;
    if (kind === 'pdf') generatePDF(data, file, 'Day Book');
    else generateXLS(data, file);
  };

  return (
    <DashboardLayout>
      <DashboardHeader />

      <div className="flex flex-col gap-5 pb-10">
        {/* Title */}
        <div className="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl lg:text-2xl font-bold text-[#0F172A] tracking-[-0.02em]">Day Book</h2>
            <p className="text-sm text-[#64748B] mt-1">Every rupee in and out, with opening and closing balance</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canEditAccounts && (
              <>
                <button onClick={() => setEditOpening(true)} disabled={loading} className={TOOL}><Wallet className="w-4 h-4" /> Opening balance</button>
                <button onClick={() => setAddCharge(true)} disabled={loading || banks.length === 0} className={TOOL}><Landmark className="w-4 h-4" /> Bank charges</button>
                <button onClick={() => setMoving(true)} disabled={loading || accounts.length < 2} className={TOOL}><ArrowLeftRight className="w-4 h-4" /> Move money</button>
              </>
            )}
            <button onClick={load} disabled={loading} className="h-10 w-10 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-center text-[#64748B] hover:text-[#4F46E5] disabled:opacity-50" title="Refresh">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={() => exportAs('xls')} disabled={loading || rows.length === 0} className="h-10 px-4 rounded-xl border border-[#E2E8F0] bg-white inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] hover:border-[#4F46E5] hover:text-[#4F46E5] disabled:opacity-50">
              <Download className="w-4 h-4" /> Excel
            </button>
            <button onClick={() => exportAs('pdf')} disabled={loading || rows.length === 0} className="h-10 px-4 rounded-xl border border-[#E2E8F0] bg-white inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] hover:border-[#4F46E5] hover:text-[#4F46E5] disabled:opacity-50">
              <FileText className="w-4 h-4" /> PDF
            </button>
          </div>
        </div>

        {/* Period chips */}
        <div className="flex flex-wrap items-center gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`h-10 px-4 rounded-full border text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                period === p.key ? 'bg-[#EEF2FF] border-[#4F46E5] text-[#4F46E5]' : 'bg-white border-[#E2E8F0] text-[#334155] hover:border-[#C7D2FE]'
              }`}
            >
              {p.key === 'custom' && <CalendarDays className="w-4 h-4" />}
              {p.label}
            </button>
          ))}
          {period === 'custom' && (
            <div className="flex items-center gap-2 bg-white border border-[#E2E8F0] rounded-full h-10 px-4 text-sm">
              <input type="date" value={customStart} max={customEnd} onChange={(e) => setCustomStart(e.target.value)} className="bg-transparent focus:outline-none text-[#0F172A]" />
              <span className="text-[#94A3B8]">to</span>
              <input type="date" value={customEnd} min={customStart} max={todayISO} onChange={(e) => setCustomEnd(e.target.value)} className="bg-transparent focus:outline-none text-[#0F172A]" />
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-5 py-4 text-sm text-[#B91C1C] flex items-center justify-between">
            {error}
            <button onClick={load} className="font-semibold underline">Try again</button>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <SummaryCard tone="slate" icon={<Wallet className="w-5 h-5" />} title="Opening balance" date={`on ${fmtDay(start)}`} loading={loading} value={opening?.total ?? 0} cash={openCash} bank={openBank} onEdit={canEditAccounts ? () => setEditOpening(true) : undefined} />
          <SummaryCard tone="green" icon={<ArrowDownLeft className="w-5 h-5" />} title="Total money in" loading={loading} value={totals.in} cash={totals.cashIn} bank={totals.bankIn} />
          <SummaryCard tone="red" icon={<ArrowUpRight className="w-5 h-5" />} title="Total money out" loading={loading} value={totals.out} cash={totals.cashOut} bank={totals.bankOut} />
          <SummaryCard tone="indigo" icon={<Scale className="w-5 h-5" />} title="Closing balance" date={`on ${fmtDay(end)}`} loading={loading} value={closeCash + closeBank} cash={closeCash} bank={closeBank} />
        </div>

        {/* At a glance */}
        <div className="bg-white rounded-2xl border border-[#EEF0F4] px-5 py-4 flex flex-wrap items-center gap-x-7 gap-y-2 text-sm">
          <span className="text-[#94A3B8]">At a glance:</span>
          <Glance label="Sales" value={glance.sales} count={glance.salesCount} loading={loading} />
          <Glance label="Unpaid on sales" value={glance.unpaid} loading={loading} danger={glance.unpaid > 0} />
          <Glance label="Purchases" value={glance.purchases} count={glance.purchaseCount} loading={loading} />
          <Glance label="Expenses paid" value={glance.expenses} loading={loading} />
          <Glance label="Bank charges" value={glance.charges} loading={loading} />
          <Glance label="Payments in" value={glance.paymentsIn} loading={loading} />
          <Glance label="Payments out" value={glance.paymentsOut} loading={loading} />
          <Glance label="Returns" value={glance.returns} count={glance.returnCount} loading={loading} />
        </div>

        {/* Transactions */}
        <div className="bg-white rounded-2xl border border-[#EEF0F4] p-5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setVisible(100); }}
              placeholder="Search by name, bill number or type"
              className="w-full h-12 pl-11 pr-10 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#4F46E5] focus:bg-white"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A]"><X className="w-4 h-4" /></button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            {[['all', 'All accounts'], ['cash', 'Cash'], ...(banks.length > 1 ? [['bank', 'All banks']] : []), ...banks.map((b) => [b.id, b.name])].map(([k, label]) => (
              <button
                key={k}
                onClick={() => { setAccount(k); setVisible(100); }}
                className={`h-9 px-4 rounded-full text-sm font-medium transition-colors ${account === k ? 'bg-[#0F172A] text-white' : 'bg-[#F1F5F9] text-[#334155] hover:bg-[#E2E8F0]'}`}
              >
                {label}
              </button>
            ))}
            <span className="w-px h-6 bg-[#E2E8F0] mx-1" />
            <select
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setVisible(100); }}
              className="h-9 px-3 rounded-full bg-[#F1F5F9] text-sm font-medium text-[#334155] focus:outline-none cursor-pointer"
            >
              <option value="all">All types</option>
              {types.map((t) => <option key={t} value={t}>{typeMeta(t).label}</option>)}
            </select>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[900px] text-[13px]">
              <thead>
                <tr className="bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="text-left px-3 py-3 rounded-l-xl">Date &amp; time</th>
                  <th className="text-left px-3 py-3">Number</th>
                  <th className="text-left px-3 py-3">Name &amp; details</th>
                  <th className="text-left px-3 py-3">Type</th>
                  <th className="text-left px-3 py-3">Account</th>
                  <th className="text-right px-3 py-3">Bill total</th>
                  <th className="text-right px-3 py-3">Money in</th>
                  <th className="text-right px-3 py-3 rounded-r-xl">Money out</th>
                </tr>
              </thead>
              <tbody>
                {loading && Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-[#F1F5F9]">
                    {Array.from({ length: 8 }).map((__, j) => <td key={j} className="px-3 py-4"><Bar className="h-4 w-full" /></td>)}
                  </tr>
                ))}
                {!loading && filtered.length === 0 && (
                  <tr><td colSpan={8} className="py-14 text-center text-[#94A3B8]">No transactions {search ? `matching "${search}"` : 'in this period'}.</td></tr>
                )}
                {!loading && filtered.slice(0, visible).map((r) => {
                  const d = new Date(r.dateTime);
                  const meta = typeMeta(r.typeOf);
                  const mi = inOf(r);
                  const mo = outOf(r);
                  return (
                    <tr key={r.key} className="border-b border-[#F1F5F9] hover:bg-[#FAFBFF]">
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <div className="font-semibold text-[#0F172A]">{d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                        <div className="text-xs text-[#94A3B8]">{d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</div>
                      </td>
                      <td className="px-3 py-3.5 font-semibold text-[#4F46E5] whitespace-nowrap">{r.invoiceNumber}</td>
                      <td className="px-3 py-3.5 text-[#0F172A] max-w-[220px]">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate" title={r.name}>{r.name || '—'}</span>
                          {r.typeOf === 'transfer' && r.id && (
                            <button onClick={() => removeTransfer(r.id!)} aria-label="Remove this entry" title="Remove" className="p-1 text-[#94A3B8] hover:text-[#DC2626]"><Trash2 className="w-3.5 h-3.5" /></button>
                          )}
                        </div>
                        {r.total > 0 && r.typeOf === 'sales' && r.moneyIn < r.total && (
                          <div className="text-xs text-[#DC2626]">Balance {inr(r.total - r.moneyIn)}</div>
                        )}
                      </td>
                      <td className="px-3 py-3.5"><span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${meta.cls}`}>{meta.label}</span></td>
                      <td className="px-3 py-3.5 text-[#64748B] whitespace-nowrap">
                        {rowAccount(r).method}
                        {rowAccount(r).bank && <div className="text-xs text-[#94A3B8]">{rowAccount(r).bank}</div>}
                      </td>
                      <td className="px-3 py-3.5 text-right text-[#334155] tabular-nums whitespace-nowrap">{inr(r.total)}</td>
                      <td className="px-3 py-3.5 text-right font-semibold tabular-nums whitespace-nowrap">{mi > 0 ? <span className="text-[#059669]">{inr(mi)}</span> : <span className="text-[#CBD5E1]">—</span>}</td>
                      <td className="px-3 py-3.5 text-right font-semibold tabular-nums whitespace-nowrap">{mo > 0 ? <span className="text-[#DC2626]">{inr(mo)}</span> : <span className="text-[#CBD5E1]">—</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
              {!loading && filtered.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-[#E2E8F0] font-bold">
                    <td colSpan={5} className="px-3 py-4 text-[#0F172A]">Total ({filtered.length.toLocaleString('en-IN')} entries)</td>
                    <td className="px-3 py-4 text-right tabular-nums text-[#0F172A]">{inr(fTotals.total)}</td>
                    <td className="px-3 py-4 text-right tabular-nums text-[#059669]">{inr(fTotals.in)}</td>
                    <td className="px-3 py-4 text-right tabular-nums text-[#DC2626]">{inr(fTotals.out)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          {!loading && filtered.length > visible && (
            <div className="flex justify-center mt-4">
              <button onClick={() => setVisible((v) => v + 200)} className="h-9 px-4 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-[#334155] hover:border-[#4F46E5] hover:text-[#4F46E5]">
                Show more ({(filtered.length - visible).toLocaleString('en-IN')} left)
              </button>
            </div>
          )}
        </div>

        {/* Bottom: accounts + by type */}
        <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_1fr] gap-5">
          <div className="bg-white rounded-2xl border border-[#EEF0F4] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[17px] font-semibold text-[#0F172A]">Cash &amp; bank accounts</h3>
              {canEditAccounts && (
                <button onClick={() => setAddBank(true)} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3 text-sm font-semibold text-[#334155] hover:border-[#4F46E5] hover:text-[#4F46E5]">
                  <Plus className="w-4 h-4" /> Add bank
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[13px] whitespace-nowrap">
              <thead>
                <tr className="bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="text-left px-4 py-3 rounded-l-xl">Account</th>
                  <th className="text-right px-2 py-3">Opening</th>
                  <th className="text-right px-2 py-3">In</th>
                  <th className="text-right px-2 py-3">Out</th>
                  <th className="text-right px-4 py-3 rounded-r-xl">Closing</th>
                </tr>
              </thead>
              <tbody>
                {byAccount.map((a) => (
                  <tr key={a.id} className="border-b border-[#F1F5F9]">
                    <td className="px-4 py-3.5 text-[#0F172A] font-medium">{a.name}</td>
                    <td className="px-2 py-3.5 text-right tabular-nums">{loading ? <Bar className="h-4 w-20 ml-auto" /> : signedInr(a.o)}</td>
                    <td className="px-2 py-3.5 text-right tabular-nums text-[#059669]">{loading ? <Bar className="h-4 w-16 ml-auto" /> : inr(a.i)}</td>
                    <td className="px-2 py-3.5 text-right tabular-nums text-[#DC2626]">{loading ? <Bar className="h-4 w-16 ml-auto" /> : inr(a.x)}</td>
                    <td className="px-4 py-3.5 text-right tabular-nums font-semibold text-[#0F172A]">{loading ? <Bar className="h-4 w-20 ml-auto" /> : signedInr(a.c)}</td>
                  </tr>
                ))}
              </tbody>
              {!loading && (
                <tfoot>
                  <tr className="border-t-2 border-[#E2E8F0] font-bold text-[#0F172A]">
                    <td className="px-4 py-3.5">Total</td>
                    <td className="px-2 py-3.5 text-right tabular-nums">{signedInr(openCash + openBank)}</td>
                    <td className="px-2 py-3.5 text-right tabular-nums">{inr(byAccount.reduce((s, a) => s + a.i, 0))}</td>
                    <td className="px-2 py-3.5 text-right tabular-nums">{inr(byAccount.reduce((s, a) => s + a.x, 0))}</td>
                    <td className="px-4 py-3.5 text-right tabular-nums">{signedInr(closeCash + closeBank)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
            </div>
            <p className="text-[11px] text-[#94A3B8] mt-3">Split cash + UPI bills are divided into their cash and UPI parts. {canEditAccounts ? 'Each day opens with the previous day\'s closing balance. In and Out here include money moved between accounts.' : 'Opening balance is the running total of every day book entry before the start date.'}</p>
          </div>

          <div className="bg-white rounded-2xl border border-[#EEF0F4] p-5">
            <h3 className="text-[17px] font-semibold text-[#0F172A] mb-4">Where the money came from and went</h3>
            <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="text-left px-4 py-3 rounded-l-xl">Type</th>
                  <th className="text-right px-3 py-3">Entries</th>
                  <th className="text-right px-3 py-3">In</th>
                  <th className="text-right px-4 py-3 rounded-r-xl">Out</th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={4} className="py-8 text-center"><Loader2 className="w-5 h-5 animate-spin text-[#94A3B8] inline" /></td></tr>}
                {!loading && byType.length === 0 && <tr><td colSpan={4} className="py-8 text-center text-[#94A3B8]">No entries</td></tr>}
                {!loading && byType.map(([t, v]) => (
                  <tr key={t} className="border-b border-[#F1F5F9]">
                    <td className="px-4 py-3.5"><span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${typeMeta(t).cls}`}>{typeMeta(t).label}</span></td>
                    <td className="px-3 py-3.5 text-right text-[#64748B] tabular-nums">{v.count}</td>
                    <td className="px-3 py-3.5 text-right tabular-nums">{v.in > 0 ? <span className="text-[#059669] font-semibold">{inr(v.in)}</span> : <span className="text-[#CBD5E1]">—</span>}</td>
                    <td className="px-4 py-3.5 text-right tabular-nums">{v.out > 0 ? <span className="text-[#DC2626] font-semibold">{inr(v.out)}</span> : <span className="text-[#CBD5E1]">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      </div>

      <OpeningBalanceModal
        isOpen={editOpening}
        today={todayISO}
        accounts={accounts}
        onClose={() => setEditOpening(false)}
        onSaved={() => { setEditOpening(false); load(); }}
      />
      <BankChargeModal isOpen={addCharge} today={todayISO} accounts={banks} onClose={() => setAddCharge(false)} onSaved={() => { setAddCharge(false); load(); }} />
      <MoveMoneyModal isOpen={moving} today={todayISO} accounts={accounts} onClose={() => setMoving(false)} onSaved={() => { setMoving(false); load(); }} />
      <AddBankAccountModal isOpen={addBank} onClose={() => setAddBank(false)} onSuccess={() => load()} />
    </DashboardLayout>
  );
}

// ─── Bits ──────────────────────────────────────────────────────────────────────

function Bar({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-[#E2E8F0]/70 ${className}`} />;
}

const TONES = {
  slate: { card: 'bg-white border-[#EEF0F4]', icon: 'bg-[#F1F5F9] text-[#64748B]' },
  green: { card: 'bg-[#ECFDF5] border-[#A7F3D0]', icon: 'bg-[#D1FAE5] text-[#059669]' },
  red: { card: 'bg-[#FEF2F2] border-[#FECACA]', icon: 'bg-[#FEE2E2] text-[#DC2626]' },
  indigo: { card: 'bg-[#EEF2FF] border-[#C7D2FE]', icon: 'bg-[#E0E7FF] text-[#4F46E5]' },
} as const;

function SummaryCard({ tone, icon, title, date, loading, value, cash, bank, onEdit }: {
  tone: keyof typeof TONES; icon: React.ReactNode; title: string; date?: string;
  loading: boolean; value: number; cash: number; bank: number; onEdit?: () => void;
}) {
  const t = TONES[tone];
  return (
    <div className={`rounded-2xl border p-5 flex flex-col min-w-0 ${t.card}`}>
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${t.icon}`}>{icon}</div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#334155]">{title}</p>
          {date && <p className="text-[11px] text-[#94A3B8]">{date}</p>}
        </div>
        {onEdit && (
          <button onClick={onEdit} disabled={loading} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3 text-xs font-semibold text-[#4F46E5] hover:border-[#4F46E5] disabled:opacity-50">
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
        )}
      </div>
      {loading ? <Bar className="h-8 w-40 mt-3" /> : (
        <p className={`mt-3 text-[22px] 2xl:text-[26px] leading-tight font-bold tabular-nums tracking-tight ${value < 0 ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}>{signedInr(value)}</p>
      )}
      <div className="mt-3 pt-3 border-t border-black/5 flex flex-col gap-1 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#64748B]">Cash</span>
          <span className="font-semibold text-[#0F172A] tabular-nums">{loading ? '…' : signedInr(cash)}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#64748B]">Bank &amp; UPI</span>
          <span className="font-semibold text-[#0F172A] tabular-nums">{loading ? '…' : signedInr(bank)}</span>
        </div>
      </div>
    </div>
  );
}

function Glance({ label, value, count, loading, danger }: { label: string; value: number; count?: number; loading: boolean; danger?: boolean }) {
  return (
    <span className="text-[#334155] whitespace-nowrap">
      {label}{' '}
      <span className={`font-bold tabular-nums ${danger ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}>{loading ? '…' : inr(value)}</span>
      {count !== undefined && !loading && <span className="text-[#94A3B8]"> ({count})</span>}
    </span>
  );
}
