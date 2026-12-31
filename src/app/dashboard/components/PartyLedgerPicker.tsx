"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { Search, X, Users, Truck, Loader2, ChevronRight, AlertCircle } from 'lucide-react';
import type { LedgerAccount } from '../accounting/chart-of-accounts/services/chartOfAccountsApi';
import { loadAllLedgers, searchLedgers, countMatches, type PartyLedger } from '../accounting/ledger/partyLedgers';

type Kind = 'customer' | 'vendor';

const LIMIT = 60;

export default function PartyLedgerPicker({ kind, onClose }: { kind: Kind; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<PartyLedger[]>([]);
  const [byId, setById] = useState<Map<string, LedgerAccount>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  const isCustomer = kind === 'customer';
  const title = isCustomer ? 'Customer Ledger' : 'Vendor Ledger';

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadAllLedgers()
      .then((all) => {
        if (!alive) return;
        const list = (isCustomer ? all.customers : all.vendors)
          .slice()
          .sort((a, b) => a.displayName.localeCompare(b.displayName));
        setItems(list);
        setById(all.byId);
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : 'Could not load ledgers'))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [isCustomer]);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const results = useMemo(() => searchLedgers(items, query, LIMIT), [items, query]);
  const total = useMemo(() => countMatches(items, query), [items, query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const open = (a: PartyLedger) => {
    onClose();
    router.push(`/dashboard/accounting/ledger/${a.id}`);
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, results.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    if (e.key === 'Enter' && results[active]) { e.preventDefault(); open(results[active]); }
  };

  const parentName = (a: LedgerAccount) => (a.parentId && byId.get(a.parentId)?.name) || '';

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-[#0F172A]/40 backdrop-blur-[2px] px-4 pt-[10vh]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-[560px] bg-white rounded-2xl shadow-2xl border border-[#EEF0F4] overflow-hidden flex flex-col max-h-[75vh]">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 pt-5 pb-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isCustomer ? 'bg-[#EEF2FF]' : 'bg-amber-50'}`}>
            {isCustomer ? <Users className="w-[18px] h-[18px] text-[#4F46E5]" /> : <Truck className="w-[18px] h-[18px] text-amber-600" />}
          </div>
          <div className="flex-1">
            <h3 className="text-[15px] font-semibold text-[#0F172A]">{title}</h3>
            <p className="text-xs text-[#94A3B8]">
              {loading ? 'Loading…' : `${items.length.toLocaleString('en-IN')} ${isCustomer ? 'customers' : 'vendors'} · search by name, mobile or code`}
            </p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A]" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 pb-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onInputKey}
              placeholder={isCustomer ? 'Customer name, mobile number or ledger code…' : 'Vendor name, mobile number or ledger code…'}
              className="w-full h-11 pl-10 pr-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#4F46E5] focus:bg-white"
            />
          </div>
        </div>

        {/* Results */}
        <div ref={listRef} className="flex-1 overflow-y-auto border-t border-[#F1F5F9] px-2 py-2">
          {loading && (
            <div className="flex items-center justify-center py-14 text-[#94A3B8]">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          )}
          {!loading && error && (
            <div className="flex flex-col items-center gap-2 py-12 text-sm text-[#64748B]">
              <AlertCircle className="w-6 h-6 text-[#DC2626]" />
              {error}
            </div>
          )}
          {!loading && !error && results.length === 0 && (
            <div className="py-12 text-center text-sm text-[#94A3B8]">No {isCustomer ? 'customer' : 'vendor'} matches &quot;{query}&quot;</div>
          )}
          {!loading && !error && results.map((a, i) => (
            <button
              key={a.id}
              data-idx={i}
              onMouseEnter={() => setActive(i)}
              onClick={() => open(a)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${i === active ? 'bg-[#EEF2FF]' : ''}`}
            >
              <div className={`w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-bold ${isCustomer ? 'bg-[#EEF2FF] text-[#4F46E5]' : 'bg-amber-50 text-amber-600'} ${i === active ? 'bg-white' : ''}`}>
                {(a.displayName || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-[#0F172A] truncate">{a.displayName}</div>
                <div className="text-xs text-[#94A3B8] truncate">
                  {a.code}{a.alias ? ` · ${a.alias}` : ''}{parentName(a) ? ` · ${parentName(a)}` : ''}
                </div>
              </div>
              <ChevronRight className={`w-4 h-4 flex-shrink-0 ${i === active ? 'text-[#4F46E5]' : 'text-[#CBD5E1]'}`} />
            </button>
          ))}
        </div>

        {!loading && !error && total > results.length && (
          <div className="px-5 py-2.5 border-t border-[#F1F5F9] text-[11px] text-[#94A3B8]">
            Showing {results.length} of {total.toLocaleString('en-IN')} — keep typing to narrow down
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
