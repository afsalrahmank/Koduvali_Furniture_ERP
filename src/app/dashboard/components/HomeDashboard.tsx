"use client";

import { DEMO_MODE } from '@/lib/demo/config';
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  Database,
  IndianRupee,
  Sigma,
  RefreshCw,
} from 'lucide-react';
import { authenticatedFetch } from '@/lib/auth';
import { useAuthContext } from '@/context/AuthContext';
import { useDashboardContext, type FilterRange, type CustomDateRange } from '../context/DashboardContext';
import { getVendorCreditReport } from '../credit/services/vendorCreditApi';
import { getCustomerCreditReport } from '../credit/services/customerCreditApi';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

// ─── Date helpers ──────────────────────────────────────────────────────────────

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface Ranges {
  start: string;
  end: string;
  prevStart: string;
  prevEnd: string;
  prevLabel: string;
}

/** Current period (to date) and the same span one period earlier, for trend %. */
function rangesFor(filter: FilterRange, custom?: CustomDateRange): Ranges {
  const t = new Date();
  const today = new Date(t.getFullYear(), t.getMonth(), t.getDate());
  switch (filter) {
    case 'Today':
      return { start: iso(today), end: iso(today), prevStart: iso(addDays(today, -1)), prevEnd: iso(addDays(today, -1)), prevLabel: 'vs yesterday' };
    case 'Yesterday': {
      const y = addDays(today, -1);
      return { start: iso(y), end: iso(y), prevStart: iso(addDays(y, -1)), prevEnd: iso(addDays(y, -1)), prevLabel: 'vs day before' };
    }
    case 'This week': {
      const monday = addDays(today, -((today.getDay() + 6) % 7));
      return { start: iso(monday), end: iso(today), prevStart: iso(addDays(monday, -7)), prevEnd: iso(addDays(today, -7)), prevLabel: 'vs last week' };
    }
    case 'This year': {
      const s = new Date(today.getFullYear(), 0, 1);
      return { start: iso(s), end: iso(today), prevStart: iso(new Date(today.getFullYear() - 1, 0, 1)), prevEnd: iso(new Date(today.getFullYear() - 1, today.getMonth(), today.getDate())), prevLabel: 'vs last year' };
    }
    case 'Custom': {
      if (custom?.startDate && custom?.endDate) {
        const s = new Date(custom.startDate + 'T00:00:00');
        const e = new Date(custom.endDate + 'T00:00:00');
        const len = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
        return { start: custom.startDate, end: custom.endDate, prevStart: iso(addDays(s, -len)), prevEnd: iso(addDays(s, -1)), prevLabel: 'vs previous period' };
      }
    }
    // falls through
    case 'This month':
    default: {
      const s = new Date(today.getFullYear(), today.getMonth(), 1);
      const ps = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastOfPrev = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
      const pe = new Date(ps.getFullYear(), ps.getMonth(), Math.min(today.getDate(), lastOfPrev));
      return { start: iso(s), end: iso(today), prevStart: iso(ps), prevEnd: iso(pe), prevLabel: 'vs last month' };
    }
  }
}

interface RawDashboard {
  totalRevenue: number;
  salesCost: number;
  purchaseCost: number;
  numberOfSales: number;
}

async function fetchRange(start: string, end: string): Promise<RawDashboard | null> {
  try {
    const res = await authenticatedFetch(`${API_BASE}/dashboard?filterType=custom&startDate=${start}&endDate=${end}`, { method: 'GET' });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? json) as RawDashboard;
  } catch {
    return null;
  }
}

// ─── Formatting ────────────────────────────────────────────────────────────────

const inr = (n: number, digits = 2) =>
  (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** ₹1,23,456.78 with the paise drawn smaller, like a statement figure. */
function Money({ value, className = '', rupee = true }: { value: number; className?: string; rupee?: boolean }) {
  const [whole, paise] = inr(value).split('.');
  return (
    <span className={`tabular-nums tracking-tight ${className}`}>
      {rupee && <span className="mr-0.5">₹</span>}
      {whole}
      <span className="text-[0.6em] font-semibold opacity-70">.{paise}</span>
    </span>
  );
}

function Trend({ current, previous, label, neutral = false }: { current: number; previous: number | null | undefined; label: string; neutral?: boolean }) {
  if (previous === null || previous === undefined) return <span className="h-5" />;
  if (!previous) {
    return <span className="text-xs text-[#94A3B8]">— {label}</span>;
  }
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  const up = pct >= 0;
  const color = neutral ? 'text-[#64748B]' : up ? 'text-[#059669]' : 'text-[#DC2626]';
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-1 text-xs font-semibold ${color}`} title={label}>
      <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
        <Icon className="w-3.5 h-3.5" strokeWidth={2.4} />
        {Math.abs(pct).toFixed(1)}%
      </span>
      <span className="font-medium text-[#94A3B8] whitespace-nowrap">{label}</span>
    </span>
  );
}

const card = 'bg-white rounded-2xl border border-[#EEF0F4]';

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-[#F1F5F9] ${className}`} />;
}

function IconBubble({ children, size = 'md' }: { children: React.ReactNode; size?: 'md' | 'lg' }) {
  const s = size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  return <div className={`${s} rounded-full bg-[#0F172A] text-white flex items-center justify-center flex-shrink-0`}>{children}</div>;
}

// ─── Main ──────────────────────────────────────────────────────────────────────

export default function HomeDashboard() {
  const { isInitialized } = useAuthContext();
  const { dashboardData, isLoading, error, fetchDashboardData, filterState } = useDashboardContext();

  const ranges = useMemo(
    () => rangesFor(filterState.globalFilter, filterState.customDateRange),
    [filterState.globalFilter, filterState.customDateRange]
  );

  // Previous period (trend %)
  const [prev, setPrev] = useState<RawDashboard | null | undefined>(undefined);
  useEffect(() => {
    if (!isInitialized) return;
    let alive = true;
    setPrev(undefined);
    fetchRange(ranges.prevStart, ranges.prevEnd).then((d) => alive && setPrev(d));
    return () => { alive = false; };
  }, [isInitialized, ranges.prevStart, ranges.prevEnd]);

  // Gross profit for the last 6 months (sparkline) — independent of the filter
  const [months, setMonths] = useState<{ label: string; value: number }[] | null>(null);
  useEffect(() => {
    if (!isInitialized) return;
    let alive = true;
    const t = new Date();
    const spans = Array.from({ length: 6 }, (_, i) => {
      const s = new Date(t.getFullYear(), t.getMonth() - 5 + i, 1);
      const e = i === 5 ? t : new Date(s.getFullYear(), s.getMonth() + 1, 0);
      return { label: MONTHS[s.getMonth()], start: iso(s), end: iso(e) };
    });
    Promise.all(spans.map((m) => fetchRange(m.start, m.end))).then((rows) => {
      if (!alive) return;
      setMonths(spans.map((m, i) => ({ label: m.label, value: Math.max(0, rows[i]?.totalRevenue ?? 0) })));
    });
    return () => { alive = false; };
  }, [isInitialized]);

  // Payment settlement (customer / vendor credit summaries for the period)
  type Settle = { total: number; paid: number; pending: number; parties: number } | 'error' | null;
  const [sale, setSale] = useState<Settle>(null);
  const [purchase, setPurchase] = useState<Settle>(null);
  useEffect(() => {
    if (!isInitialized) return;
    let alive = true;
    setSale(null);
    setPurchase(null);
    const p = { startDate: ranges.start, endDate: ranges.end, page: 1, limit: 1 };
    getCustomerCreditReport(p)
      .then((r) => alive && setSale({ total: r.dashboard.totalSales, paid: r.dashboard.paidAmount, pending: r.dashboard.unpaidAmount, parties: r.dashboard.numberOfUnpaidCustomers }))
      .catch(() => alive && setSale('error'));
    getVendorCreditReport(p)
      .then((r) => alive && setPurchase({ total: r.dashboard.totalPurchase, paid: r.dashboard.paidAmount, pending: r.dashboard.unpaidAmount, parties: r.dashboard.numberOfUnpaidVendors }))
      .catch(() => alive && setPurchase('error'));
    return () => { alive = false; };
  }, [isInitialized, ranges.start, ranges.end]);

  const loading = isLoading && !dashboardData;
  const sa = dashboardData?.sales_activity;
  const pd = dashboardData?.payment_details;
  const inv = dashboardData?.inventory_summary;
  const top = dashboardData?.top_selling_items ?? [];

  if (error && !dashboardData) {
    return (
      <div className={`${card} p-10 flex flex-col items-center gap-3 text-center`}>
        <p className="text-sm text-[#64748B]">{error}</p>
        <button onClick={fetchDashboardData} className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA]">
          <RefreshCw className="w-4 h-4" /> Try again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 lg:gap-6 w-full">
      {/* ── KPI row ── */}
      <div className="grid grid-cols-2 xl:grid-cols-[1.35fr_0.85fr_1fr_1fr] gap-4 lg:gap-5">
        {/* Gross profit */}
        <div className={`${card} p-5 lg:p-6 flex items-center gap-4 col-span-2 xl:col-span-1`}>
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-semibold text-[#334155]">Gross Profit</p>
            <div className="mt-3 flex items-center gap-3">
              <IconBubble><Database className="w-5 h-5" /></IconBubble>
              {loading ? <Skeleton className="h-8 w-36" /> : <Money value={sa?.total_revenue ?? 0} className="text-[26px] xl:text-[28px] font-bold text-[#0F172A]" />}
            </div>
            <div className="mt-2 min-h-5">
              {!loading && <Trend current={sa?.total_revenue ?? 0} previous={prev === undefined ? undefined : prev?.totalRevenue ?? null} label={ranges.prevLabel} />}
            </div>
          </div>
          <MiniBars data={months} />
        </div>

        {/* Sales count */}
        <div className={`${card} p-4 sm:p-5 lg:p-6 flex flex-col col-span-2 sm:col-span-1`}>
          <p className="text-[15px] font-semibold text-[#334155] whitespace-nowrap">Sales Count</p>
          <div className="flex-1 flex items-center mt-3">
            {loading ? <Skeleton className="h-10 w-16" /> : (
              <span className="text-[40px] leading-none font-bold text-[#0F172A] tabular-nums">{(sa?.number_of_sales ?? 0).toLocaleString('en-IN')}</span>
            )}
          </div>
          <div className="mt-2 min-h-5">
            {!loading && <Trend current={sa?.number_of_sales ?? 0} previous={prev === undefined ? undefined : prev?.numberOfSales ?? null} label={ranges.prevLabel} />}
          </div>
        </div>

        {/* Total sales */}
        <KpiMoney
          title={DEMO_MODE ? 'Total Sales (excl. GST)' : 'Total Sales'}
          loading={loading}
          value={sa?.sales_cost ?? 0}
          prev={prev === undefined ? undefined : prev?.salesCost ?? null}
          label={ranges.prevLabel}
        />

        {/* COGS */}
        <KpiMoney
          title="Cost of Goods Sold"
          loading={loading}
          value={sa?.purchase_cost ?? 0}
          prev={prev === undefined ? undefined : prev?.purchaseCost ?? null}
          label={ranges.prevLabel}
          neutral
        />
      </div>

      {/* ── Second row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-5">
        <PaymentDetailsCard loading={loading} cash={pd?.cash_amount ?? 0} online={pd?.upi_amount ?? 0} cheque={pd?.cheque_amount ?? 0} periodLabel={filterState.globalFilter} />
        <InventoryCard loading={loading} stock={inv?.stock_amount ?? 0} stockSale={inv?.stock_sale_amount ?? 0} />
        <SettlementCard sale={sale} purchase={purchase} periodLabel={filterState.globalFilter} />
      </div>

      {/* ── Top selling ── */}
      <TopSellers loading={loading} items={top} />
    </div>
  );
}

// ─── KPI money card ────────────────────────────────────────────────────────────

function KpiMoney({ title, loading, value, prev, label, neutral }: {
  title: string; loading: boolean; value: number; prev: number | null | undefined; label: string; neutral?: boolean;
}) {
  return (
    <div className={`${card} p-4 sm:p-5 lg:p-6 flex flex-col min-w-0 last:sm:max-xl:col-span-2`}>
      <p className="text-[13px] sm:text-[15px] font-semibold text-[#334155]">{title}</p>
      <div className="mt-3 flex items-center gap-3 min-w-0">
        <div className="hidden sm:block xl:hidden 2xl:block"><IconBubble><Database className="w-5 h-5" /></IconBubble></div>
        {loading ? <Skeleton className="h-8 w-32" /> : <Money value={value} className="text-[18px] sm:text-[22px] xl:text-[24px] font-bold text-[#0F172A] truncate" />}
      </div>
      <div className="mt-2 min-h-5">
        {!loading && <Trend current={value} previous={prev} label={label} neutral={neutral} />}
      </div>
    </div>
  );
}

// ─── Gross profit mini bars ────────────────────────────────────────────────────

function MiniBars({ data }: { data: { label: string; value: number }[] | null }) {
  if (!data) {
    return (
      <div className="hidden sm:flex items-end gap-1.5 h-[88px] w-[150px]">
        {[40, 70, 55, 80, 50, 65].map((h, i) => <div key={i} className="flex-1 rounded-md bg-[#F1F5F9] animate-pulse" style={{ height: `${h}%` }} />)}
      </div>
    );
  }
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="hidden sm:flex flex-col w-[150px] flex-shrink-0">
      <div className="flex items-end gap-1.5 h-[72px]">
        {data.map((d, i) => {
          const last = i === data.length - 1;
          return (
            <div
              key={d.label}
              title={`${d.label}: ₹${inr(d.value, 0)}`}
              className={`flex-1 rounded-md transition-all ${last ? 'bg-[#4F46E5]' : 'bg-[#C7D2FE]'}`}
              style={{ height: `${Math.max(6, (d.value / max) * 100)}%` }}
            />
          );
        })}
      </div>
      <div className="flex gap-1.5 mt-1.5">
        {data.map((d) => <span key={d.label} className="flex-1 text-center text-[10px] text-[#94A3B8]">{d.label}</span>)}
      </div>
    </div>
  );
}

// ─── Payment details ───────────────────────────────────────────────────────────

function PaymentDetailsCard({ loading, cash, online, cheque, periodLabel }: {
  loading: boolean; cash: number; online: number; cheque: number; periodLabel: string;
}) {
  const total = cash + online + cheque;
  const tiles = [
    { label: 'Online', value: online },
    { label: 'Cash', value: cash },
    { label: 'Cheque', value: cheque },
  ];
  return (
    <div className={`${card} p-5 lg:p-6 flex flex-col`}>
      <div className="flex items-center justify-between">
        <h3 className="text-[17px] font-semibold text-[#0F172A]">Payment Details</h3>
        <span className="text-xs font-medium text-[#94A3B8]">{periodLabel}</span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 mt-5">
        {tiles.map((t) => {
          const pct = total > 0 ? (t.value / total) * 100 : 0;
          return (
            <div key={t.label} className="rounded-xl bg-[#F8FAFC] border border-[#F1F5F9] px-3 py-3 flex flex-col items-center text-center">
              {loading ? <Skeleton className="h-5 w-14" /> : (
                <span className="text-[15px] font-bold text-[#0F172A] tabular-nums">{inr(t.value, 0)}</span>
              )}
              <span className="text-xs text-[#64748B] mt-0.5">{t.label}</span>
              <div className="w-full h-1.5 rounded-full bg-[#E2E8F0] mt-2.5 overflow-hidden">
                <div className="h-full rounded-full bg-[#10B981] transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className={`text-[11px] font-semibold mt-1.5 tabular-nums ${pct > 0 ? 'text-[#059669]' : 'text-[#CBD5E1]'}`}>{Math.round(pct)}%</span>
            </div>
          );
        })}
      </div>

      <Link href="/dashboard/reports/sale" className="mt-auto pt-6 flex items-center gap-4 group">
        <IconBubble size="lg"><IndianRupee className="w-6 h-6" /></IconBubble>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-[#64748B]">Received Amount</p>
          {loading ? <Skeleton className="h-8 w-40 mt-1" /> : <Money value={total} rupee={false} className="text-[28px] font-bold text-[#0F172A]" />}
        </div>
        <ChevronRight className="w-5 h-5 text-[#CBD5E1] group-hover:text-[#4F46E5] transition-colors" />
      </Link>
    </div>
  );
}

// ─── Inventory ─────────────────────────────────────────────────────────────────

function InventoryCard({ loading, stock, stockSale }: { loading: boolean; stock: number; stockSale: number }) {
  const margin = stockSale - stock;
  const rows = [
    { label: 'Stock Amount', hint: 'At purchase cost', value: stock },
    { label: 'Stock Sale Amount', hint: DEMO_MODE ? 'At selling price, excl. GST' : 'At selling price', value: stockSale },
  ];
  return (
    <div className={`${card} p-5 lg:p-6 flex flex-col`}>
      <h3 className="text-[17px] font-semibold text-[#0F172A]">Inventory Summary</h3>
      <div className="flex flex-col gap-2 mt-4">
        {rows.map((r) => (
          <Link key={r.label} href="/dashboard/stock-review" className="flex items-center gap-4 rounded-xl px-2 py-3 -mx-2 hover:bg-[#F8FAFC] group">
            <IconBubble><Sigma className="w-5 h-5" /></IconBubble>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-[#64748B]">{r.label}</p>
              {loading ? <Skeleton className="h-7 w-36 mt-1" /> : <Money value={r.value} rupee={false} className="text-[22px] font-bold text-[#0F172A]" />}
            </div>
            <ChevronRight className="w-5 h-5 text-[#CBD5E1] group-hover:text-[#4F46E5] transition-colors" />
          </Link>
        ))}
      </div>
      {!loading && stock > 0 && (
        <div className="mt-auto pt-4 border-t border-[#F1F5F9] flex items-center justify-between text-sm">
          <span className="text-[#64748B]">Potential margin on stock</span>
          <span className="font-semibold text-[#059669] tabular-nums">
            ₹{inr(margin, 0)} <span className="text-xs text-[#94A3B8] font-medium">({((margin / stock) * 100).toFixed(1)}%)</span>
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Payment settlement ────────────────────────────────────────────────────────

type SettleData = { total: number; paid: number; pending: number; parties: number } | 'error' | null;

function SettlementCard({ sale, purchase, periodLabel }: { sale: SettleData; purchase: SettleData; periodLabel: string }) {
  const [tab, setTab] = useState<'sale' | 'purchase'>('sale');
  const d = tab === 'sale' ? sale : purchase;
  const paidPct = d && d !== 'error' && d.total > 0 ? (d.paid / d.total) * 100 : 0;

  return (
    <div className={`${card} p-5 lg:p-6 flex flex-col lg:col-span-2 xl:col-span-1`}>
      <div className="flex items-center justify-between">
        <h3 className="text-[17px] font-semibold text-[#0F172A]">Payment Settlement</h3>
        <span className="text-xs font-medium text-[#94A3B8]">{periodLabel}</span>
      </div>

      <div className="grid grid-cols-2 p-1 mt-4 rounded-xl bg-[#F1F5F9]">
        {(['sale', 'purchase'] as const).map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`h-9 rounded-lg text-sm font-semibold transition-colors ${tab === k ? 'bg-[#4F46E5] text-white shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'}`}
          >
            {k === 'sale' ? 'Sale' : 'Purchase'}
          </button>
        ))}
      </div>

      {d === 'error' ? (
        <div className="flex-1 flex items-center justify-center py-8 text-sm text-[#94A3B8] text-center">
          Couldn&apos;t load {tab === 'sale' ? 'customer' : 'vendor'} settlements right now.
        </div>
      ) : (
        <>
          <Link href="/dashboard/credit" className="flex items-center gap-4 mt-5 group">
            <IconBubble size="lg"><Sigma className="w-6 h-6" /></IconBubble>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-[#64748B]">{tab === 'sale' ? 'Sale' : 'Purchase'} bills to settle (incl. GST)</p>
              {!d ? <Skeleton className="h-8 w-40 mt-1" /> : <Money value={d.total} rupee={false} className="text-[28px] font-bold text-[#0F172A]" />}
            </div>
            <ChevronRight className="w-5 h-5 text-[#CBD5E1] group-hover:text-[#4F46E5] transition-colors" />
          </Link>

          <div className="mt-5">
            <div className="h-2 rounded-full bg-[#FEE2E2] overflow-hidden">
              <div className="h-full bg-[#10B981] rounded-full transition-all" style={{ width: `${paidPct}%` }} />
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div>
                <p className="text-xs text-[#64748B] flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#10B981]" />{tab === 'sale' ? 'Received' : 'Paid'}</p>
                {!d ? <Skeleton className="h-5 w-24 mt-1" /> : <p className="text-[15px] font-bold text-[#0F172A] tabular-nums mt-0.5">₹{inr(d.paid, 0)}</p>}
              </div>
              <div>
                <p className="text-xs text-[#64748B] flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#DC2626]" />Pending</p>
                {!d ? <Skeleton className="h-5 w-24 mt-1" /> : (
                  <p className={`text-[15px] font-bold tabular-nums mt-0.5 ${d.pending > 0 ? 'text-[#DC2626]' : 'text-[#94A3B8]'}`}>₹{inr(d.pending, 0)}</p>
                )}
              </div>
            </div>
            {d && d.parties > 0 && (
              <p className="text-xs text-[#94A3B8] mt-3">{d.parties} {tab === 'sale' ? 'customers' : 'vendors'} with pending balance</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Top selling items ─────────────────────────────────────────────────────────

function TopSellers({ loading, items }: {
  loading: boolean;
  items: { product_name: string; product_code: string; sku?: string; quantity_sold: number; total_amount_earned: number }[];
}) {
  const [showAll, setShowAll] = useState(false);
  const list = showAll ? items : items.slice(0, 6);
  const max = Math.max(1, ...items.map((i) => i.total_amount_earned));

  return (
    <div className={`${card} p-5 lg:p-6`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[17px] font-semibold text-[#0F172A]">Top Selling Items</h3>
        <Link href="/dashboard/reports/product-wise" className="text-xs font-semibold text-[#4F46E5] hover:underline">View report</Link>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
      ) : items.length === 0 ? (
        <p className="text-sm text-[#94A3B8] py-8 text-center">No sales in this period.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
            {list.map((it, i) => (
              <div key={`${it.product_code}-${i}`} className="flex items-center gap-3 py-3 border-b border-[#F1F5F9]">
                <span className="w-6 text-sm font-semibold text-[#94A3B8] tabular-nums">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] truncate">{it.product_name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="h-1.5 flex-1 max-w-[160px] rounded-full bg-[#EEF2FF] overflow-hidden">
                      <div className="h-full bg-[#818CF8] rounded-full" style={{ width: `${(it.total_amount_earned / max) * 100}%` }} />
                    </div>
                    <span className="text-[11px] text-[#94A3B8] truncate">SKU {it.sku || it.product_code}</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-[#0F172A] tabular-nums">₹{inr(it.total_amount_earned, 0)}</p>
                  <p className="text-[11px] text-[#94A3B8]">{it.quantity_sold.toLocaleString('en-IN')} units</p>
                </div>
              </div>
            ))}
          </div>
          {items.length > 6 && (
            <button onClick={() => setShowAll((v) => !v)} className="mt-3 text-xs font-semibold text-[#64748B] hover:text-[#4F46E5]">
              {showAll ? 'Show less' : `Show all ${items.length}`}
            </button>
          )}
        </>
      )}
    </div>
  );
}
