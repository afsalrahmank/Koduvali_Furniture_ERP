import { localDate, type Row } from "./seed";
import { num } from "./calc";

export type Query = Record<string, string>;
export interface Range { start: string; end: string }

const DAY = 86400000;

/** Turns any of the app's period names into a local date range. */
export function rangeOf(q: Query, fallback = "all"): Range {
  const start = q.startDate || q.start_date;
  const end = q.endDate || q.end_date;
  if (start || end) return { start: (start || "0000").slice(0, 10), end: (end || "9999").slice(0, 10) };
  const now = new Date();
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const today = localDate(now);
  const from = (a: Date, b = now): Range => ({ start: localDate(a), end: localDate(b) });
  const key = (q.dateFilter || q.filterType || q.filter || q.period || fallback).toLowerCase().replace(/[\s-]+/g, "_").replace(/^this_/, "");
  switch (key) {
    case "today": return { start: today, end: today };
    case "yesterday": { const p = new Date(now.getTime() - DAY); return from(p, p); }
    case "week": return from(new Date(y, m, d - ((now.getDay() + 6) % 7)));
    case "month": return from(new Date(y, m, 1));
    case "last_month": case "previous_month": return from(new Date(y, m - 1, 1), new Date(y, m, 0));
    case "quarter": return from(new Date(y, m - (m % 3), 1));
    case "year": return from(new Date(y, 0, 1));
    case "last_year": case "previous_year": return from(new Date(y - 1, 0, 1), new Date(y - 1, 11, 31));
    case "financial_year": case "fiscal_year": return from(new Date(m >= 3 ? y : y - 1, 3, 1));
    default: return { start: "0000", end: "9999" };
  }
}

/** The local calendar day of a stored date or timestamp. */
export const dayOf = (v?: string | null) => (!v ? "" : v.length === 10 ? v : localDate(new Date(v)));
export const inRange = (v: string | undefined | null, r: Range) => { const d = dayOf(v); return d >= r.start && d <= r.end; };

export const matches = (search: string | undefined, ...fields: unknown[]) => {
  const s = (search || "").trim().toLowerCase();
  return !s || fields.some((f) => String(f ?? "").toLowerCase().includes(s));
};

export function sortRows<T extends Row>(rows: T[], q: Query, dateKey: string): T[] {
  const key = q.sortBy && rows.some((r) => r[q.sortBy] !== undefined) ? q.sortBy : dateKey;
  const dir = (q.sortOrder || "desc").toLowerCase() === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const [x, y] = [a[key], b[key]];
    const c = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""));
    return c * dir;
  });
}

export function paginate<T>(rows: T[], q: Query, defaultLimit = 50) {
  const limit = Math.max(1, num(q.limit) || defaultLimit);
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.max(1, num(q.page) || 1);
  const meta = { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPreviousPage: page > 1 };
  return { data: rows.slice((page - 1) * limit, page * limit), meta };
}
