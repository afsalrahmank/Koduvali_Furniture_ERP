import { authenticatedFetch } from '@/lib/auth';
import {
    getLedgerAccounts,
    type LedgerAccount,
} from '../chart-of-accounts/services/chartOfAccountsApi';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || '';

/** Ledger + a human name (vendor sub-ledgers are often auto-named "Vendor 2001-0001"). */
export type PartyLedger = LedgerAccount & {
    displayName: string;
    /** Secondary line, e.g. vendor code / trade name. */
    alias?: string;
    /** Lower-cased haystack for search: name, code, alias, phone. */
    searchText: string;
};

interface VendorRecord {
    id: string;
    vendorName?: string | null;
    vendorCode?: string | null;
    tradeName?: string | null;
    contactNumber?: string | null;
}

async function fetchVendors(): Promise<Map<string, VendorRecord>> {
    try {
        const res = await authenticatedFetch(`${API_BASE}/inventory/vendors?limit=1000`, { method: 'GET' });
        if (!res.ok) return new Map();
        const json = await res.json();
        const list: VendorRecord[] = Array.isArray(json) ? json : json?.data || json?.vendors || [];
        return new Map(list.map((v) => [v.id, v]));
    } catch {
        return new Map();
    }
}

interface CustomerRecord {
    id: string;
    phoneNumber?: string | null;
    phoneNumber2?: string | null;
}

async function fetchCustomers(): Promise<Map<string, CustomerRecord>> {
    try {
        // Without page / limit the endpoint returns every customer.
        const res = await authenticatedFetch(`${API_BASE}/customers`, { method: 'GET' });
        if (!res.ok) return new Map();
        const json = await res.json();
        const list: CustomerRecord[] = Array.isArray(json) ? json : json?.data || [];
        return new Map(list.map((c) => [c.id, c]));
    } catch {
        return new Map();
    }
}

const PLACEHOLDER = /^(vendor|customer)\s+\d/i;
const clean = (s?: string | null) => (s || '').trim();

/**
 * The accounts endpoint has no server-side search, so the full chart (main
 * ledgers + every customer / vendor sub-ledger) is fetched once and cached for
 * the browser session. Ledger search and the Customer / Vendor ledger pickers
 * share this cache.
 */

export interface AllLedgers {
    main: LedgerAccount[];
    customers: PartyLedger[];
    vendors: PartyLedger[];
    byId: Map<string, PartyLedger | LedgerAccount>;
}

const CACHE_MS = 5 * 60 * 1000;
let cached: { at: number; promise: Promise<AllLedgers> } | null = null;

export function loadAllLedgers(force = false): Promise<AllLedgers> {
    if (!force && cached && Date.now() - cached.at < CACHE_MS) return cached.promise;

    const promise = Promise.all([
        getLedgerAccounts({ includeInactive: false, includeParties: true }),
        fetchVendors(),
        fetchCustomers(),
    ]).then(([data, vendorsById, customersById]) => {
        const list = Array.isArray(data) ? data : ((data as { data?: LedgerAccount[] })?.data || []);
        const enrich = (a: LedgerAccount): PartyLedger => {
            const v = a.partyType === 'vendor' && a.partyId ? vendorsById.get(a.partyId) : undefined;
            const c = a.partyType === 'customer' && a.partyId ? customersById.get(a.partyId) : undefined;
            const phones = [clean(c?.phoneNumber), clean(c?.phoneNumber2), clean(v?.contactNumber)].filter(Boolean);
            const vendorName = clean(v?.vendorName);
            const useVendorName = !!vendorName && (PLACEHOLDER.test(a.name) || !clean(a.name));
            const displayName = useVendorName ? vendorName : clean(a.name) || vendorName || a.code;
            const aliasParts = [clean(v?.vendorCode), clean(v?.tradeName), clean(c?.phoneNumber)].filter((x) => x && x.toLowerCase() !== displayName.toLowerCase());
            const alias = aliasParts.join(' · ') || undefined;
            const searchText = [displayName, a.name, a.code, alias, ...phones, ...phones.map((p) => p.replace(/\D/g, ''))].filter(Boolean).join(' ').toLowerCase();
            return { ...a, displayName, alias, searchText };
        };
        const main = list.filter((a) => !a.partyType && !a.partyId);
        const customers = list.filter((a) => a.partyType === 'customer').map(enrich);
        const vendors = list.filter((a) => a.partyType === 'vendor').map(enrich);
        const byId = new Map<string, PartyLedger | LedgerAccount>([
            ...main.map((a) => [a.id, a] as const),
            ...customers.map((a) => [a.id, a] as const),
            ...vendors.map((a) => [a.id, a] as const),
        ]);
        return { main, customers, vendors, byId };
    });
    cached = { at: Date.now(), promise };
    promise.catch(() => { cached = null; });
    return promise;
}

/** Lower-cases the query; a typed phone number loses its spaces, dashes and +91. */
function normalizeQuery(query: string): string {
    const q = query.trim().toLowerCase();
    if (!/^\+?[\d\s-]+$/.test(q)) return q;
    const digits = q.replace(/\D/g, '');
    if (q.startsWith('+91')) return digits.slice(2);
    if (digits.length < 10) return /[\s+]/.test(q) ? digits : q; // may be a ledger code such as 1100-0001
    return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
}

/** Case-insensitive match on name, code, alias or phone; prefix matches rank first. */
export function searchLedgers(list: PartyLedger[], query: string, limit = 50): PartyLedger[] {
    const q = normalizeQuery(query);
    if (!q) return list.slice(0, limit);
    const starts: PartyLedger[] = [];
    const contains: PartyLedger[] = [];
    for (const a of list) {
        const name = a.displayName.toLowerCase();
        const code = (a.code || '').toLowerCase();
        if (name.startsWith(q) || code.startsWith(q)) starts.push(a);
        else if (a.searchText.includes(q)) contains.push(a);
        if (starts.length >= limit) break;
    }
    return [...starts, ...contains].slice(0, limit);
}

export function countMatches(list: PartyLedger[], query: string): number {
    const q = normalizeQuery(query);
    if (!q) return list.length;
    let n = 0;
    for (const a of list) if (a.searchText.includes(q)) n++;
    return n;
}

/** Real display name for any ledger id (falls back to the ledger's own name). */
export async function resolveLedgerName(id: string): Promise<string | null> {
    try {
        const all = await loadAllLedgers();
        const a = all.byId.get(id);
        return a ? ('displayName' in a ? a.displayName : a.name) : null;
    } catch {
        return null;
    }
}
