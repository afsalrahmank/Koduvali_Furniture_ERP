import { computeDoc, num, r2 } from "./calc";
import { accountingReport, balanceOf, journal, live, partyAccounts, partyName, sum, type Entry } from "./books";
import { DEMO_REFRESH_TOKEN, demoSession } from "./config";
import { intelligence } from "./intelligence";
import { dayOf, inRange, matches, paginate, type Query, rangeOf, sortRows } from "./query";
import { accountOpenings, businessReport, creditDetails, creditReport, dashboard, stockReview } from "./reports";
import { createSeed, DB_VERSION, type DemoDb, DEFAULT_MAPPING, localDate, numberSetting, PERMISSIONS, rollForward, type Row } from "./seed";

const KEY = "kf_demo_db";

// ── Storage: each tester's data lives in their own browser ──────────────────
let db: DemoDb | null = null;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage full or blocked: keep working in memory */ }
}
function load(): DemoDb {
  // Re-read each time so two open tabs do not overwrite each other
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const parsed = JSON.parse(raw); if (parsed?.version === DB_VERSION) db = parsed; }
    else db = null;
  } catch { /* fall through to memory or a fresh copy */ }
  if (!db) { db = createSeed(); save(); }
  else if (rollForward(db)) save();
  return db;
}
export function resetDemoData() {
  try { localStorage.removeItem(KEY); } catch { /* nothing stored */ }
  db = null;
}

// ── Helpers ─────────────────────────────────────────────────────────────────
class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
const NO_ROUTE = Symbol("no-route");
const nowIso = () => new Date().toISOString();
const find = (rows: Row[], id: string, what: string): Row => { const r = rows.find((x) => x.id === id); if (!r) throw new HttpError(404, `${what} not found`); return r; };
const remove = (rows: Row[], id: string, what: string) => { find(rows, id, what); rows.splice(rows.findIndex((r) => r.id === id), 1); return { success: true, message: `${what} deleted` }; };
/** Date-only values keep the current time so new bills sort correctly. */
const stamp = (v: unknown): string => {
  if (typeof v !== "string" || !v) return nowIso();
  if (v.length > 10) { const d = new Date(v); return Number.isNaN(d.getTime()) ? nowIso() : d.toISOString(); }
  return v === localDate(new Date()) ? nowIso() : new Date(`${v}T12:00:00`).toISOString();
};

function create(d: DemoDb, prefix: string, body: Row): Row {
  const t = nowIso();
  return { storeId: "demo-store", createdBy: "demo-user", updatedBy: null, isActive: true, ...body, id: `${prefix}-${++d.nextId}`, createdAt: t, updatedAt: t };
}
/** Edited sample rows count as the tester's own and stop moving with the date. */
const touch = (row: Row, body: Row) => { const { id, createdAt } = row; Object.assign(row, body, { id, createdAt, updatedAt: nowIso() }); delete row._s; return row; };

function nextNumber(d: DemoDb, kind: string): string {
  const s = d.numbers[kind]; const n = Math.max(num(s.currentNumber), num(s.startNumber), 1);
  s.currentNumber = String(n + 1);
  return `${s.prefix || ""}${String(n).padStart(num(s.totalLength), s.padWith || "0")}${s.suffix || ""}`;
}
/** Next free barcode in the format saved under Settings > Barcode Options. The saved total length includes the prefix and suffix. */
function nextBarcode(d: DemoDb): string {
  const s: Row = d.barcodeSettings || {}; const prefix = String(s.prefix || ""); const suffix = String(s.suffix || "");
  const digits = Math.max(1, (num(s.totalLength) || 13) - prefix.length - suffix.length); const used = new Set(d.products.map((x: Row) => x.barcode));
  for (let n = Math.max(1, num(s.startNumber)); ; n++) { const code = `${prefix}${String(n).padStart(digits, s.padWith || "0")}${suffix}`; if (!used.has(code)) return code; }
}
const serial = (rows: Row[], key: string, prefix: string) => `${prefix}${String(rows.reduce((m, r) => Math.max(m, num(String(r[key] || "").replace(/\D/g, ""))), 0) + 1).padStart(4, "0")}`;

const paged = (rows: Row[], q: Query, extra: Row = {}) => { const { data, meta } = paginate(rows, q); return { data, ...meta, ...extra }; };
/** The backend sends a plain list unless a page is asked for. */
const listOrPage = (rows: Row[], q: Query) => (q.page ? paged(rows, q) : q.limit ? rows.slice(0, num(q.limit)) : rows);

const productOut = (d: DemoDb, p: Row): Row => {
  const c = d.categories.find((x: Row) => x.id === p.categoryId); const b = d.brands.find((x: Row) => x.id === p.brandId); const v = d.vendors.find((x: Row) => x.id === p.supplierId); const s = String(num(p.stock));
  return {
    ...p, mrp: String(num(p.mrp)), salePrice: String(num(p.salePrice)), purchasePrice: String(num(p.purchasePrice)), minQty: String(num(p.minQty)), qty: num(p.stock), gstRate: String(num(p.gstRate)),
    category: c ? { id: c.id, categoryCode: c.categoryCode, categoryName: c.categoryName } : null, brand: b || null, unit: { id: "unit-1", unitCode: "NOS", unitName: "Numbers", unitSymbol: "Nos" },
    supplier: v ? { id: v.id, vendorCode: v.vendorCode, vendorName: v.vendorName } : null, stocks: [{ quantity: s, availableQuantity: s, averageCost: String(num(p.purchasePrice)), lastPurchasePrice: String(num(p.purchasePrice)) }],
  };
};
const moveStock = (d: DemoDb, doc: Row, sign: 1 | -1) => {
  if (!live([doc]).length) return;
  for (const i of doc.items || []) { const p = d.products.find((x: Row) => x.id === i.productId); if (p && !p.isService) p.stock = r2(num(p.stock) + sign * (num(i.quantity ?? i.returnQuantity) + num(i.freeQuantity))); }
};
const paidIn = (b: Row) => { const split = sum((b.paymentBreakdown || []) as Row[], (p) => (/credit$/i.test(p.method) ? 0 : p.amount)); return b.paidAmount === undefined || b.paidAmount === null ? split : num(b.paidAmount); };

/** Any stored bill, filled out the way the real API returns it. */
function docOut(d: DemoDb, doc: Row): Row {
  const c = computeDoc(doc);
  const items = (c.items as Row[]).map((i) => {
    const p = d.products.find((x: Row) => x.id === i.productId); const cost = num(i.costPrice ?? p?.purchasePrice); const each = i.quantity ? r2(i.totalAmount / i.quantity) : 0;
    return { ...i, saleRate: num(i.saleRate) || each, purchaseRate: num(i.purchaseRate) || i.rateAfterDiscountAdjustment, purchaseCost: num(i.purchaseCost) || each, billCost: num(i.billCost) || cost, billedCost: num(i.billedCost) || cost, purchaseAmount: i.totalAmount, billedAmount: r2((num(i.billedCost) || cost) * i.quantity), saleAmount: r2(num(i.salePrice ?? p?.salePrice) * i.quantity), profitAmount: r2(i.totalAmount - i.taxAmount - cost * i.quantity), productCode: p?.productCode, product: p ? { id: p.id, productCode: p.productCode, productName: p.itemName, itemName: p.itemName, purchasePrice: p.purchasePrice, salePrice: p.salePrice, gstRate: p.gstRate } : undefined };
  });
  const customer = doc.customerId ? d.customers.find((x: Row) => x.id === doc.customerId) : undefined; const vendor = doc.vendorId ? d.vendors.find((x: Row) => x.id === doc.vendorId) : undefined;
  return { gstPercent: 0, estimatePercent: 0, freightAmount: 0, types: [], paymentMethods: [], paymentBreakdown: [], ...doc, ...c, items, ...(customer ? { customer, customerName: customer.customerName, customerCode: customer.customerCode, customerPhone: customer.phoneNumber } : {}), ...(vendor ? { vendor, vendorName: vendor.vendorName, vendorCode: vendor.vendorCode, vendorPhone: vendor.contactNumber } : {}) };
}

/** Request body to stored bill. `billTotal` keeps the total the screen showed. */
function toDoc(d: DemoDb, body: Row, dateKeys: string[]): Row {
  const doc: Row = { ...body, billTotal: num(body.totalAmount) || undefined, status: body.saveAsDraft ? "draft" : body.status && body.status !== "draft" ? body.status : "confirmed", paidAmount: paidIn(body) };
  delete doc.totalAmount; delete doc.saveAsDraft;
  for (const k of dateKeys) doc[k] = stamp(body[k]);
  const customer = d.customers.find((c: Row) => c.id === body.customerId); if (customer) Object.assign(doc, { customerName: customer.customerName, customerCode: customer.customerCode, customerPhone: customer.phoneNumber });
  if (customer && body.customerGstin && !customer.gstin) customer.gstin = body.customerGstin;
  doc.items = ((body.items || []) as Row[]).map((i) => ({ ...i, costPrice: d.products.find((p: Row) => p.id === i.productId)?.purchasePrice ?? num(i.billCost) }));
  if (!doc.items.length) throw new HttpError(400, "Add at least one item");
  return doc;
}

/** Uses a return's leftover value against a new bill. */
function applyReturn(d: DemoDb, doc: Row, returns: Row[]) {
  doc.returnAmountApplied = 0;
  const ret = doc.returnNumber && returns.find((r) => r.returnNumber === doc.returnNumber || r.id === doc.returnNumber); if (!ret) return;
  const c = computeDoc(ret); const use = Math.max(0, Math.min(r2(c.totalAmount - c.paidAmount - num(ret.appliedAmount)), computeDoc(doc).totalAmount));
  doc.returnAmountApplied = use; ret.appliedAmount = r2(num(ret.appliedAmount) + use); ret.isFullyApplied = ret.appliedAmount >= c.totalAmount - c.paidAmount; ret.appliedToInvoiceId = doc.id;
}

function filterDocs(d: DemoDb, rows: Row[], q: Query, dateKey: string, numberKey: string) {
  const range = rangeOf(q);
  return sortRows(rows.filter((r) => inRange(r[dateKey], range) && (!q.status || q.status === "all" || r.status === q.status) && (!(q.customerId || q.customerID) || r.customerId === (q.customerId || q.customerID)) && (!q.vendorId || r.vendorId === q.vendorId)
    && (!q.paymentStatus || q.paymentStatus === "all" || computeDoc(r).paymentStatus === q.paymentStatus.toLowerCase()) && (!q.paymentMethod || q.paymentMethod === "all" || (r.paymentMethods || []).some((m: string) => m.toLowerCase() === q.paymentMethod.toLowerCase()))
    && matches(q.search, r[numberKey], partyName(d, r), r.customerPhone, r.reference)), q, dateKey);
}

/** List / read / create / edit / delete for one kind of bill. */
function bills(d: DemoDb, method: string, id: string | undefined, q: Query, body: Row, o: { rows: Row[]; what: string; prefix: string; dateKey: string; timeKey: string; extraDates?: string[]; numberKey: string; number: () => string; stock: 1 | -1 | 0; returns?: Row[]; summary?: (docs: Row[]) => Row }): unknown {
  const dates = [o.dateKey, o.timeKey, ...(o.extraDates || [])];
  if (method === "GET" && !id) {
    const rows = filterDocs(d, o.rows, q, q.dateField === "createdAt" || o.extraDates?.includes(q.dateField) ? q.dateField : o.dateKey, o.numberKey); const { data, meta } = paginate(rows, q);
    return { data: data.map((r) => docOut(d, r)), ...meta, ...(o.summary ? { summary: o.summary(live(rows).map((r) => computeDoc(r))) } : {}) };
  }
  if (method === "GET") return docOut(d, find(o.rows, id!, o.what));
  if (method === "POST" && !id) {
    const doc = create(d, o.prefix, toDoc(d, body, dates)); doc[o.numberKey] = o.number(); doc.initialPaid = doc.paidAmount;
    if (o.returns) applyReturn(d, doc, o.returns);
    o.rows.push(doc); if (o.stock) moveStock(d, doc, o.stock);
    return docOut(d, doc);
  }
  if ((method === "PUT" || method === "PATCH") && id) {
    const doc = find(o.rows, id, o.what); const number = doc[o.numberKey]; const applied = doc.returnAmountApplied;
    if (o.stock) moveStock(d, doc, (o.stock * -1) as 1 | -1);
    if (body.items?.length) {
      const next = toDoc(d, body, dates); for (const k of dates) if (body[k] === undefined || dayOf(next[k]) === dayOf(doc[k])) next[k] = doc[k] ?? next[k];
      touch(doc, next); doc.initialPaid = Math.max(0, r2(num(doc.paidAmount) - allocated(d, doc.id)));
    } else touch(doc, { ...body, status: body.saveAsDraft === false && doc.status === "draft" ? "confirmed" : body.status || doc.status });
    doc[o.numberKey] = number; doc.returnAmountApplied = applied;
    if (o.stock) moveStock(d, doc, o.stock);
    return docOut(d, doc);
  }
  if (method === "DELETE" && id) { const doc = find(o.rows, id, o.what); if (o.stock) moveStock(d, doc, (o.stock * -1) as 1 | -1); return remove(o.rows, id, o.what); }
  return NO_ROUTE;
}
const allocated = (d: DemoDb, docId: string) => sum([...d.paymentsIn, ...d.paymentsOut].flatMap((p: Row) => (p.allocations || []) as Row[]).filter((a) => a.docId === docId), (a) => a.allocatedAmount);

// ── Payments ────────────────────────────────────────────────────────────────
function paymentOut(d: DemoDb, p: Row): Row {
  const party = p.vendorId ? d.vendors.find((v: Row) => v.id === p.vendorId) : d.customers.find((c: Row) => c.id === p.customerId); const name = party?.vendorName || party?.customerName || p.partyName || ""; const phone = party?.contactNumber || party?.phoneNumber || p.partyPhone || ""; const code = party?.vendorCode || party?.customerCode || "";
  const link = (rows: Row[]) => { const doc = rows.find((r) => (p.allocations || []).some((a: Row) => a.docId === r.id)); if (!doc) return undefined; const c = computeDoc(doc); return { id: doc.id, invoiceNumber: doc.invoiceNumber, totalAmount: c.totalAmount, balanceAmount: c.balanceAmount, status: doc.status, paymentStatus: c.paymentStatus, invoiceDate: doc.invoiceDate }; };
  const sale = link(d.sales); const pur = link(d.purchases);
  return { ...p, partyName: name, partyPhone: phone, partyCode: code, resolvedPartyName: name, resolvedPartyNumber: phone, resolvedPartyCode: code, partyType: p.vendorId ? "vendor" : "customer", ...(p.vendorId ? { vendor: party, vendorName: name, vendorPhone: phone } : { customer: party && { ...party, contactNumber: phone }, customerName: name, customerPhone: phone }), salesInvoice: sale, salesInvoiceId: sale?.id, purchaseInvoice: pur, purchaseInvoiceId: pur?.id, allocations: (p.allocations || []).map((a: Row) => ({ ...a, paymentInId: p.id })) };
}
function unallocate(d: DemoDb, p: Row) { for (const a of p.allocations || []) { const doc = [...d.sales, ...d.purchases].find((x: Row) => x.id === a.docId); if (doc) doc.paidAmount = r2(num(doc.paidAmount) - num(a.allocatedAmount)); } p.allocations = []; }
/** Puts a payment against one bill, or the party's oldest unpaid bills. */
function allocate(d: DemoDb, p: Row, incoming: boolean) {
  p.allocations = [];
  if (incoming ? p.vendorId : p.customerId) return; // refunds stay on account
  if (p.isAdvance) return; // kept aside until a bill needs it
  const rows: Row[] = incoming ? d.sales : d.purchases; const only = incoming ? p.salesInvoiceId : p.purchaseInvoiceId; let left = num(p.amount);
  for (const doc of live(rows).filter((r) => (only ? r.id === only : incoming ? r.customerId === p.customerId : r.vendorId === p.vendorId)).sort((a, b) => a.invoiceDate.localeCompare(b.invoiceDate))) {
    const use = Math.min(left, computeDoc(doc).balanceAmount); if (use <= 0) continue;
    doc.paidAmount = r2(num(doc.paidAmount) + use); left = r2(left - use); p.allocations.push({ id: `${p.id}-a${p.allocations.length + 1}`, docId: doc.id, allocatedAmount: use });
  }
}
function payments(d: DemoDb, method: string, rest: string[], q: Query, body: Row, incoming: boolean): unknown {
  const rows: Row[] = incoming ? d.paymentsIn : d.paymentsOut; const id = rest[0]; const action = ["bulk", "vendor", "customer"].includes(id || "");
  if (method === "GET" && !id) {
    const range = rangeOf(q);
    const list = sortRows(rows.filter((p) => inRange(p.paymentTime || p.paymentDate, range) && (!q.customerId || p.customerId === q.customerId) && (!q.vendorId || p.vendorId === q.vendorId) && (!q.paymentMethod || q.paymentMethod === "all" || (p.paymentMethods || [p.paymentMethod]).includes(q.paymentMethod)) && matches(q.search, p.paymentNumber, partyName(d, p))), q, "paymentTime");
    const { data, meta } = paginate(list, q); return { data: data.map((p) => paymentOut(d, p)), pagination: meta };
  }
  if (method === "GET") return paymentOut(d, find(rows, id, "Payment"));
  const clean = (): Row => { const amount = num(body.amount); if (amount <= 0) throw new HttpError(400, "Enter an amount"); const m = body.paymentMethod || body.paymentMethods?.[0] || body.paymentBreakdown?.[0]?.method || "cash"; const day = String(body.paymentDate || "").slice(0, 10) || localDate(new Date()); return { ...body, amount, paymentMethod: m, paymentMethods: body.paymentMethods?.length ? body.paymentMethods : [m], paymentBreakdown: body.paymentBreakdown?.length ? body.paymentBreakdown : [{ method: m, amount }], paymentDate: day, paymentTime: stamp(day) }; };
  if (method === "POST" && (!id || action)) { const p = create(d, incoming ? "pay-in" : "pay-out", clean()); p.paymentNumber = serial(rows, "paymentNumber", incoming ? "PIN" : "POUT"); allocate(d, p, incoming); rows.push(p); return paymentOut(d, p); }
  if (method === "PUT") { const p = find(rows, id, "Payment"); const next = clean(); unallocate(d, p); touch(p, next); allocate(d, p, incoming); return paymentOut(d, p); }
  return NO_ROUTE;
}

// ── Sections ────────────────────────────────────────────────────────────────
const parties = (d: DemoDb, method: string, id: string | undefined, q: Query, body: Row, kind: "customer" | "vendor"): unknown => {
  const rows: Row[] = d[`${kind}s`]; const What = kind === "customer" ? "Customer" : "Vendor"; const docs: Row[] = kind === "customer" ? d.sales : d.purchases;
  const out = (p: Row): Row => { const mine = live(docs).filter((x) => x[`${kind}Id`] === p.id).map((x) => ({ date: x.invoiceDate as string, c: computeDoc(x) })).sort((a, b) => a.date.localeCompare(b.date)); const last = mine[mine.length - 1]; const total = sum(mine, (m) => m.c.totalAmount); return { ...p, numberOfPurchases: mine.length, totalPurchaseAmount: total, lastPurchaseAmount: last?.c.totalAmount || 0, lastPurchaseDate: last?.date || null, noOfPurchases: mine.length, totalPurAmount: total, pendingAmount: sum(mine, (m) => m.c.balanceAmount), createdOn: p.createdAt }; };
  if (method === "GET" && !id) return listOrPage(sortRows(rows.filter((p) => matches(q.search, p[`${kind}Name`], p[`${kind}Code`], p.phoneNumber, p.phoneNumber2, p.contactNumber, p.city) && (!q.isActive || String(p.isActive) === q.isActive)), q, "createdAt").map(out), q);
  if (method === "GET") { const p = out(find(rows, id!, What)); return kind === "vendor" ? { ...p, vendorDetails: p } : p; }
  if (method === "POST") { if (!body[`${kind}Name`]) throw new HttpError(400, `${What} name is required`); const code = body[`${kind}Code`] || serial(rows, `${kind}Code`, kind === "customer" ? "CUS" : "VEN"); if (rows.some((r) => r[`${kind}Code`] === code)) throw new HttpError(409, `${What} code already exists`); const p = create(d, kind.slice(0, 3), { ...body, [`${kind}Code`]: code }); rows.push(p); return out(p); }
  if (method === "PUT") return out(touch(find(rows, id!, What), body));
  if (method === "DELETE") { if (docs.some((x) => x[`${kind}Id`] === id)) throw new HttpError(400, `${What} has bills and cannot be deleted`); return remove(rows, id!, What); }
  return NO_ROUTE;
};

function convert(d: DemoDb, order: Row, sale: boolean): Row {
  if (order.status === "converted") throw new HttpError(400, "Already converted to an invoice");
  const rows: Row[] = sale ? d.sales : d.purchases; const c = computeDoc(order); const t = nowIso();
  const doc = create(d, sale ? "sal" : "pur", { ...order, _s: undefined, status: "confirmed", invoiceDate: t, invoiceTime: t, purchaseDate: t, returnAmountApplied: 0, billTotal: c.totalAmount, initialPaid: num(order.paidAmount), invoiceNumber: sale ? nextNumber(d, "invoice") : serial(rows, "invoiceNumber", "PUR") });
  rows.push(doc); moveStock(d, doc, sale ? -1 : 1); touch(order, { status: "converted", convertedToInvoiceId: doc.id, convertedToInvoiceNumber: doc.invoiceNumber });
  return docOut(d, doc);
}

function inventory(d: DemoDb, method: string, p: string[], q: Query, body: Row): unknown {
  const [area, id] = p;
  if (area === "vendors") return parties(d, method, id, q, body, "vendor");
  if (area === "categories") { if (method === "GET") return d.categories; const c = create(d, "cat", { ...body, categoryCode: body.categoryCode || `CAT${d.categories.length + 1}` }); d.categories.push(c); return c; }
  if (area === "products") {
    if (method === "GET" && !id) { const rows = (d.products as Row[]).filter((x) => matches(q.search, x.itemName, x.productCode, x.barcode) && (!q.category || x.categoryId === q.category)); const { data, meta } = paginate(rows, q, 200); return { products: data.map((x) => productOut(d, x)), ...meta }; }
    if (method === "GET") return productOut(d, find(d.products, id, "Product"));
    if (method === "POST") {
      if (!body.itemName) throw new HttpError(400, "Product name is required");
      const n = d.products.length + 1; const code = body.productCode || `KF${String(n).padStart(3, "0")}`; if (d.products.some((x: Row) => x.productCode === code)) throw new HttpError(409, "Product code already exists");
      const x = create(d, "prd", { gstRate: 18, brandId: null, hsnCode: "94036000", ...body, productCode: code, barcode: body.barcode || nextBarcode(d), stock: num(body.qty), openingStock: num(body.qty), categoryId: body.categoryId || null }); d.products.push(x); return productOut(d, x);
    }
    if (method === "PUT") { const x = find(d.products, id, "Product"); const next = { ...body }; if (body.currentStock !== undefined || body.qty !== undefined) { next.stock = num(body.currentStock ?? body.qty); next.openingStock = num(x.openingStock) + next.stock - num(x.stock); } for (const k of ["category", "brand", "supplier", "unit", "stocks"]) delete next[k]; touch(x, next); return { success: true, message: "Product updated", ...productOut(d, x) }; }
    if (method === "DELETE") return remove(d.products, id, "Product");
  }
  if (area === "barcodes") {
    if (id === "search") return { results: (d.products as Row[]).filter((x) => matches(q.q, x.barcode, x.itemName, x.productCode)).slice(0, 25).map((x) => ({ id: `bc-${x.id}`, barcode: x.barcode, productId: x.id, product: productOut(d, x), storeId: "demo-store", createdAt: x.createdAt })) };
    if (id === "print-settings") { if (method !== "GET") d.barcodePrint = { ...(method === "PATCH" ? d.barcodePrint : {}), ...(body.settings || body) }; return d.barcodePrint; }
    if (id === "settings") { if (method === "GET") { if (!d.barcodeSettings) throw new HttpError(404, "Barcode settings not set"); return d.barcodeSettings; } d.barcodeSettings = { ...(d.barcodeSettings || {}), ...body }; return d.barcodeSettings; }
  }
  return NO_ROUTE;
}

function hrm(d: DemoDb, method: string, p: string[], q: Query, body: Row): unknown {
  const role = (r: Row): Row => ({ ...r, rolePermissions: PERMISSIONS.filter((x) => (r.permissionIds || []).includes(x.id)).map((x) => ({ id: `rp-${x.id}`, permission: x })) });
  const user = (u: Row): Row => { const r = d.roles.find((x: Row) => x.id === u.roleId); return { ...u, role: r && role(r), employee: d.employees.find((e: Row) => e.id === u.employeeId) }; };
  const uniqueName = (n: string) => { if (d.users.some((u: Row) => u.username === n)) throw new HttpError(409, "Username already exists"); };
  if (p[0] === "permissions") return PERMISSIONS;
  if (p[0] === "employees" && p[1] === "search") return (d.employees as Row[]).filter((e) => e.isActive && matches(q.q, e.name, e.employeeCode));
  if (p[0] === "employees" && p[1] === "complete") {
    uniqueName(body.username); const { roleId, username, counterCode, ...rest } = body; delete rest.password; // passwords are never kept in the demo
    const e = create(d, "emp", { ...rest, employeeId: body.employeeCode }); d.employees.push(e); const u = create(d, "user", { username, roleId, counterCode, employeeId: e.id }); d.users.push(u); return { employee: e, hrmUser: u };
  }
  if (p[0] === "roles" && p[1] === "assign") { uniqueName(body.username); const { employeeId, roleId, username, counterCode } = body; const u = create(d, "user", { employeeId, roleId, username, counterCode }); d.users.push(u); return user(u); }
  if (p[0] === "roles" && p[1] === "users") {
    if (p[2] === "with-roles") { const rows = (d.users as Row[]).map(user).filter((u) => matches(q.search, u.username, u.employee?.name) && (!q.roleId || u.roleId === q.roleId) && (!q.isActive || String(u.isActive) === q.isActive)); const { data, meta } = paginate(rows, q); return { data, pagination: meta }; }
    if (p[3] === "password") return { success: true, message: "Demo mode: passwords are not changed" };
    const u = find(d.users, p[2], "User");
    if (p[3] === "role") return user(touch(u, { roleId: body.roleId }));
    if (p[3] === "activate" || p[3] === "deactivate") return user(touch(u, { isActive: p[3] === "activate" }));
  }
  if (p[0] === "roles") {
    if (!p[1]) { if (method === "GET") return d.roles.map(role); const r = create(d, "role", { ...body, permissionIds: [] }); d.roles.push(r); return role(r); }
    if (method === "DELETE") { if (d.users.some((u: Row) => u.roleId === p[1])) throw new HttpError(400, "This role is in use"); return remove(d.roles, p[1], "Role"); }
    const r = find(d.roles, p[1], "Role"); if (p[2] === "permissions") return role(touch(r, { permissionIds: body.permissionIds || [] })); return role(method === "PUT" ? touch(r, body) : r);
  }
  return NO_ROUTE;
}

function accounting(d: DemoDb, method: string, p: string[], q: Query, body: Row): unknown {
  const [area, id, action] = p;
  if (area === "account-mapping") { if (method === "PUT") Object.assign(d.mapping, body); if (id === "reset") d.mapping = { ...DEFAULT_MAPPING }; return d.mapping; }
  if (area === "reports") return accountingReport(d, id, q) ?? NO_ROUTE;
  if (area === "accounts") {
    const all: Row[] = d.accounts; const subs = partyAccounts(d);
    const out = (a: Row): Row => { const isGroup = all.some((x) => x.parentId === a.id); return { ...a, isGroup, partyChildCount: subs.filter((s) => s.parentId === a.id).length, partyType: a.partyType || null, balance: a.partyType ? undefined : balanceOf(d, a.id) }; };
    const list = () => all.filter((a) => (q.includeInactive === "true" || a.isActive) && (!q.type || q.type === "ALL" || a.type === q.type)).sort((a, b) => a.code.localeCompare(b.code));
    if (id === "tree") { const kids = (pid: string | null): Row[] => list().filter((a) => (a.parentId || null) === pid).map((a) => ({ ...out(a), children: [...kids(a.id), ...(q.includeParties === "true" ? subs.filter((s) => s.parentId === a.id) : [])] })); return kids(null); }
    if (method === "GET" && !id) return [...list().map(out), ...(q.includeParties === "true" ? subs.filter((s) => !q.type || s.type === q.type) : [])];
    if (method === "POST") { if (all.some((a) => a.code === body.code)) throw new HttpError(409, "Account code already exists"); const a = create(d, "acc", { isSystem: false, parentId: null, description: null, ...body }); a.id = body.code; all.push(a); return out(a); }
    if (method === "GET") return out(find([...all, ...subs], id, "Account"));
    if (method === "PUT") return out(touch(find(all, id, "Account"), body));
  }
  if (area === "journal-entries") {
    const own: Entry[] = d.journals; const strs = (e: Row): Row => ({ ...e, totalDebit: num(e.totalDebit).toFixed(2), totalCredit: num(e.totalCredit).toFixed(2), lines: e.lines.map((l: Row) => ({ ...l, debitAmount: num(l.debitAmount).toFixed(2), creditAmount: num(l.creditAmount).toFixed(2) })) });
    const build = (jid: string): Row => { const lines = ((body.lines || []) as Row[]).map((l, i) => { const a = d.accounts.find((x: Row) => x.id === l.accountId) || partyAccounts(d).find((x) => x.id === l.accountId); if (!a) throw new HttpError(400, "Choose an account for every line"); const parent = a.partyId ? d.accounts.find((x: Row) => x.id === a.parentId) : a; return { id: `${jid}-${i + 1}`, journalEntryId: jid, accountId: parent.id, accountCode: parent.code, accountName: a.name, debitAmount: num(l.debitAmount), creditAmount: num(l.creditAmount), narration: l.narration || null, sortOrder: i, partyId: a.partyId }; }); const [dr, cr] = [sum(lines, (l) => l.debitAmount), sum(lines, (l) => l.creditAmount)]; if (!lines.length || Math.abs(dr - cr) > 0.01) throw new HttpError(400, "Debit and credit must be equal"); return { entryDate: stamp(body.entryDate), narration: body.narration || "", lines, totalDebit: dr, totalCredit: cr }; };
    if (!id && method === "GET") { const range = rangeOf(q); return journal(d).filter((e) => inRange(e.entryDate, range) && (!q.entryType || e.entryType === q.entryType) && (!q.status || e.status === q.status) && (!q.sourceType || e.sourceType === q.sourceType) && (!q.accountId || e.lines.some((l) => l.accountId === q.accountId)) && matches(q.search, e.entryNumber, e.narration, e.sourceNumber)).reverse().map(strs); }
    if (!id) { const e = create(d, "jrn", { entryType: "MANUAL", status: "DRAFT", sourceType: "manual", sourceId: null, sourceNumber: null, entryNumber: serial(own, "entryNumber", "MJ") }); Object.assign(e, build(e.id)); own.push(e as Entry); return strs(e); }
    const e = find(method === "GET" ? journal(d) : own, id, "Journal entry");
    if (action === "activity-logs") return [{ journalEntryId: id, storeId: "demo-store", action: "CREATED", description: "Journal entry created", performedBy: "demo-user", performedByName: "Demo User", createdAt: e.createdAt }];
    if (method === "GET") return strs(e);
    if (action === "post" || action === "void") return strs(touch(e, { status: action === "post" ? "POSTED" : "VOID" }));
    if (method === "PATCH") return strs(touch(e, build(id)));
    if (method === "DELETE") return remove(own, id, "Journal entry");
  }
  return NO_ROUTE;
}

function creditNotes(d: DemoDb, method: string, id: string | undefined, q: Query, body: Row): unknown {
  const rows: Row[] = d.creditNotes; const out = (n: Row): Row => { const v = d.vendors.find((x: Row) => x.id === n.vendorId); return { items: [], applications: [], gstPercent: 0, ...n, vendor: v, vendorName: v?.vendorName, vendorCode: v?.vendorCode, vendorPhone: v?.contactNumber, availableAmount: r2(num(n.totalAmount) - num(n.appliedAmount)) }; };
  if (method === "GET" && !id) { const range = rangeOf(q); const { data, meta } = paginate(sortRows(rows.filter((n) => inRange(n.creditNoteDate, range) && (!q.vendorId || n.vendorId === q.vendorId) && matches(q.search, n.creditNoteNumber, partyName(d, n))), q, "creditNoteDate").map(out), q); return { data, ...meta }; }
  if (method === "GET") return out(find(rows, id!, "Credit note"));
  if (method === "POST") {
    const a = body.immediateAction as Row | undefined; const n = create(d, "vcn", { ...body, status: body.saveAsDraft ? "draft" : "confirmed", creditNoteDate: stamp(body.creditNoteDate), creditNoteNumber: nextNumber(d, "vendorNote"), appliedAmount: num(a?.appliedAmount) }); delete n.immediateAction;
    n.items = ((body.items || []) as Row[]).map((i, k) => ({ id: `${n.id}-${k + 1}`, ...i })); n.applications = a?.appliedAmount ? [create(d, "vca", { creditNoteId: n.id, type: a.type, purchaseInvoiceId: null, purchaseInvoiceNumber: null, appliedAmount: num(a.appliedAmount), paymentMethod: a.paymentMethods?.[0] || "cash", paymentMethods: a.paymentMethods || null, appliedDate: a.appliedDate, transactionId: a.transactionId || null, checkNumber: a.checkNumber || null, notes: a.notes || null })] : [];
    rows.push(n); return out(n);
  }
  return NO_ROUTE;
}

function expenses(d: DemoDb, method: string, p: string[], q: Query, body: Row): unknown {
  const cats: Row[] = d.expenseCategories; const rows: Row[] = d.expenses;
  if (p[0] === "categories") {
    if (method === "GET") return cats;
    if (method === "POST") { const c = create(d, "exc", { description: "", hasBudgetLimit: false, monthlyLimit: "0", budgetPeriod: "monthly", alertThreshold: 80, ...body }); cats.push(c); return c; }
    if (method === "PUT") return touch(find(cats, p[1], "Category"), body);
    if (rows.some((e) => e.categoryId === p[1])) throw new HttpError(400, "This category has expenses and cannot be deleted");
    return remove(cats, p[1], "Category");
  }
  const out = (e: Row): Row => { const bal = Math.max(0, r2(num(e.amount) - num(e.paidAmount))); return { ...e, amount: String(e.amount), paidAmount: String(e.paidAmount), balanceAmount: String(bal), isFullyPaid: !bal, paymentStatus: !bal ? "paid" : num(e.paidAmount) ? "partial" : "unpaid", categoryName: cats.find((c) => c.id === e.categoryId)?.categoryName || "" }; };
  const input = (): Row => { const m = body.paymentMethod || body.paymentMethods?.[0] || "cash"; const amount = num(body.amount); if (amount <= 0) throw new HttpError(400, "Enter an amount"); const paid = body.paidAmount === undefined ? amount : num(body.paidAmount); const day = String(body.expenseDate || localDate(new Date())).slice(0, 10); return { ...body, amount, paidAmount: paid, paymentMethod: m, paymentMethods: body.paymentMethods || [m], paymentBreakdown: body.paymentBreakdown || [{ method: m, amount: paid }], expenseDate: day, expenseTime: stamp(day) }; };
  if (method === "GET" && !p[0]) { const range = rangeOf(q); return sortRows(rows.filter((e) => inRange(e.expenseDate, range) && (!q.categoryId || e.categoryId === q.categoryId)).map(out).filter((e) => (!q.paymentStatus || q.paymentStatus === "all" || e.paymentStatus === q.paymentStatus) && (!q.paymentMethod || q.paymentMethod === "all" || e.paymentMethods.includes(q.paymentMethod)) && matches(q.search, e.expenseNumber, e.recipientName, e.categoryName, e.remarks)), q, "expenseTime"); }
  if (method === "GET") return out(find(rows, p[0], "Expense"));
  if (method === "POST") { const e = create(d, "exp", { recipientName: null, recipientPhone: null, recipientAddress: null, remarks: null, isRecurring: false, ...input() }); e.expenseNumber = serial(rows, "expenseNumber", "EXP"); rows.push(e); return out(e); }
  if (method === "PUT") return out(touch(find(rows, p[0], "Expense"), input()));
  if (method === "DELETE") return remove(rows, p[0], "Expense");
  return NO_ROUTE;
}

function balanceSheet(d: DemoDb, q: Query): Row {
  const r = accountingReport(d, "balance-sheet", q) as Row; const range = rangeOf(q);
  const auto = (rows: Row[]) => rows.map((x) => ({ ledgerName: x.accountName, amount: x.amount, isAutoCalculated: true }) as Row); const own = (side: string, re: RegExp) => (d.sheetEntries as Row[]).filter((e) => e.side === side && re.test(e.category) && dayOf(e.entryDate) <= range.end);
  const section = (displayName: string, entries: Row[]) => ({ displayName, entries, total: sum(entries, (e) => e.amount) }); const A = (re: RegExp) => own("asset", re); const L = (re: RegExp) => own("liability", re);
  const l = { capital: section("Capital", [...auto(r.equity), ...L(/capital/i)]), currentLiability: section("Current Liability", [...auto(r.liabilities), ...L(/current/i)]), loans: section("Loans", L(/loan/i)) };
  const a = { currentAssets: section("Current Assets", [...auto([...r.currentAssets, ...r.taxAssets]), ...A(/current/i)]), fixedAssets: section("Fixed Assets", [...auto(r.fixedAssets), ...A(/fixed/i)]), investments: section("Investments", A(/invest/i)), loansAdvance: section("Loans & Advances", A(/loan/i)) };
  const lt = sum(Object.values(l), (s) => s.total); const at = sum(Object.values(a), (s) => s.total);
  return { currency: "INR", asOf: r.asOfDate, liabilities: { ...l, total: lt }, assets: { ...a, total: at }, balanceCheck: { liabilitiesTotal: lt, assetsTotal: at, difference: r2(at - lt), isBalanced: Math.abs(at - lt) < 1 } };
}

const totals = (key: string) => (c: Row[]): Row => ({ [key]: sum(c, (x) => x.totalAmount), totalNetAmount: sum(c, (x) => x.netAmount), totalPaidAmount: sum(c, (x) => x.paidAmount), totalBalanceAmount: sum(c, (x) => x.balanceAmount) });

// ── Router ──────────────────────────────────────────────────────────────────
function route(d: DemoDb, method: string, p: string[], q: Query, body: Row): unknown {
  const [a, b, c, e] = p;
  switch (a) {
    case "auth":
      if (b === "refresh") { if (body.refreshToken !== DEMO_REFRESH_TOKEN) throw new HttpError(401, "Please sign in"); return demoSession(); }
      if (b === "logout") return { success: true };
      if (b === "profile") return { id: "user-1", userId: "user-1", fullName: "Demo User", username: "demo", email: "demo@example.com", phone: d.settings.printCompanyPhone, store: { ...demoSession().store, storeLocation: d.settings.printCompanyAddress, country: "India" } };
      return NO_ROUTE;
    case "dashboard": return dashboard(d, q);
    case "stock-review": return stockReview(d, q);
    case "intelligence": return intelligence(d, p.slice(1), q) ?? NO_ROUTE;
    case "customers": return parties(d, method, b, q, body, "customer");
    case "inventory": return inventory(d, method, p.slice(1), q, body);
    case "hrm": return hrm(d, method, p.slice(1), q, body);
    case "accounting": return accounting(d, method, p.slice(1), q, body);
    case "expenses": return expenses(d, method, p.slice(1), q, body);
    case "eye-test": return { ...body, id: b || "demo-eye-test" };
    case "sales-invoices": return bills(d, method, b, q, body, { rows: d.sales, what: "Sales invoice", prefix: "sal", dateKey: "invoiceDate", timeKey: "invoiceTime", numberKey: "invoiceNumber", number: () => nextNumber(d, "invoice"), stock: -1, returns: d.salesReturns, summary: totals("totalAmount") });
    case "sales-orders": if (c === "convert-to-invoice") return convert(d, find(d.salesOrders, b, "Sales order"), true); return bills(d, method, b, q, body, { rows: d.salesOrders, what: "Sales order", prefix: "so", dateKey: "orderDate", timeKey: "orderTime", numberKey: "orderNumber", number: () => nextNumber(d, "order"), stock: 0 });
    case "sales-quotations": if (c === "convert-to-invoice") return convert(d, find(d.quotations, b, "Quotation"), true); return bills(d, method, b, q, body, { rows: d.quotations, what: "Quotation", prefix: "qt", dateKey: "quotationDate", timeKey: "quotationTime", numberKey: "quotationNumber", number: () => nextNumber(d, "quotation"), stock: 0 });
    case "sales-returns": {
      const r = bills(d, method, b, q, body, { rows: d.salesReturns, what: "Sales return", prefix: "sr", dateKey: "returnDate", timeKey: "returnTime", numberKey: "returnNumber", number: () => serial(d.salesReturns, "returnNumber", "SR"), stock: 1 }) as Row;
      const extra = (x: Row): Row => { const n = d.sales.find((s: Row) => s.id === x.salesInvoiceId)?.invoiceNumber || ""; return { appliedAmount: 0, isFullyApplied: false, appliedToInvoiceId: null, returnNote: null, ...x, invoiceNumber: n, salesInvoiceNumber: n }; };
      return typeof r === "symbol" ? r : Array.isArray(r.data) ? { ...r, data: r.data.map(extra) } : r.returnNumber ? extra(r) : r;
    }
    case "purchase-invoices":
      if (b === "return-summary") {
        const rows = live(filterDocs(d, d.purchases, q, "invoiceDate", "invoiceNumber")); const { data, meta } = paginate(rows, q);
        const back = (inv: string, pid: string) => sum(live(d.purchaseReturns).filter((r) => r.originalPurchaseInvoiceId === inv).flatMap((r) => r.items as Row[]).filter((i) => i.productId === pid), (i) => i.returnQuantity ?? i.quantity);
        return { data: data.map((x) => { const o = docOut(d, x); return { ...o, items: o.items.map((i: Row) => { const done = back(x.id, i.productId); return { ...i, proId: i.productId, proCode: i.productCode, proName: i.itemName, alreadyReturnedQuantity: done, remainingReturnableQuantity: Math.max(0, i.quantity - done) }; }) }; }), ...meta };
      }
      return bills(d, method, b, q, body, { rows: d.purchases, what: "Purchase invoice", prefix: "pur", dateKey: "invoiceDate", timeKey: "invoiceTime", extraDates: ["purchaseDate"], numberKey: "invoiceNumber", number: () => serial(d.purchases, "invoiceNumber", "PUR"), stock: 1, returns: d.purchaseReturns, summary: totals("totalPurchaseAmount") });
    case "purchase":
      if (b === "credit-note-number-settings") return numbers(d, "vendorNote", method, body);
      if (b === "credit-notes") return creditNotes(d, method, c, q, body);
      if (b === "vendor-credits") return c === "vendor" ? creditDetails(d, e, q, "vendor") : creditReport(d, q, "vendor");
      if (b === "orders") { if (e === "convert-to-invoice") return convert(d, find(d.purchaseOrders, c, "Purchase order"), false); return bills(d, method, c, q, body, { rows: d.purchaseOrders, what: "Purchase order", prefix: "po", dateKey: "orderDate", timeKey: "orderTime", numberKey: "orderNumber", number: () => serial(d.purchaseOrders, "orderNumber", "PO"), stock: 0 }); }
      if (b === "returns") {
        // The return form sends the returned count separately from the billed one
        const fixed = body.items ? { ...body, items: body.items.map((i: Row) => ({ ...i, quantity: num(i.returnQuantity ?? i.quantity), freeQuantity: 0 })) } : body;
        return bills(d, method, c, q, fixed, { rows: d.purchaseReturns, what: "Purchase return", prefix: "pr", dateKey: "returnDate", timeKey: "returnTime", numberKey: "returnNumber", number: () => serial(d.purchaseReturns, "returnNumber", "PR"), stock: -1, summary: (x) => ({ totalReturnValue: sum(x, (r) => r.totalAmount), amountRefunded: sum(x, (r) => r.paidAmount), balanceDueFromVendor: sum(x, (r) => r.balanceAmount) }) });
      }
      return NO_ROUTE;
    case "sales":
      if (b === "customer-credits") return c === "customer" ? creditDetails(d, e, q, "customer") : creditReport(d, q, "customer");
      if (b?.endsWith("-number-settings")) return numbers(d, b.split("-")[0], method, body);
      return NO_ROUTE;
    case "payments":
      if (b === "payment-in" || b === "payment-out") return payments(d, method, p.slice(2), q, body, b === "payment-in");
      if (b === "bank-accounts") { if (method === "GET") return d.bankAccounts; const x = create(d, "bank", { ...body, currentBalance: num(body.openingBalance) }); d.bankAccounts.push(x); if (num(x.openingBalance)) d.openingBalances.push(create(d, "opb", { accountId: x.id, date: localDate(new Date()), amount: num(x.openingBalance) })); return x; }
      return NO_ROUTE;
    case "balance-sheet": {
      const rows: Row[] = d.sheetEntries;
      if (method === "GET") return paged(rows, q); if (method === "POST") { const x = create(d, "bse", { ...body, amount: num(body.amount) }); rows.push(x); return x; }
      return method === "PUT" ? touch(find(rows, c, "Entry"), body) : remove(rows, c, "Entry");
    }
    case "reports":
      if (b === "day-book" && c === "accounts") {
        const day = (method === "GET" ? q.startDate : body.date) || localDate(new Date());
        // One opening balance per account; zero removes it
        if (method !== "GET") for (const o of (body.balances || []) as Row[]) {
          d.openingBalances = (d.openingBalances as Row[]).filter((x) => x.accountId !== o.accountId);
          if (num(o.amount)) d.openingBalances.push(create(d, "opb", { accountId: o.accountId, date: day, amount: num(o.amount) }));
        }
        return accountOpenings(d, day);
      }
      if (b === "day-book" && c === "transfers") {
        const rows: Row[] = d.transfers;
        if (method === "DELETE") return remove(rows, e, "Transfer");
        if (num(body.amount) <= 0) throw new HttpError(400, "Enter an amount");
        if (!body.fromAccountId || !body.toAccountId || body.fromAccountId === body.toAccountId) throw new HttpError(400, "Choose two different accounts");
        const x = create(d, "trf", { ...body, amount: num(body.amount), number: serial(rows, "number", "TRF"), time: stamp(body.date) }); rows.push(x); return x;
      }
      return b === "balance-sheet" ? balanceSheet(d, q) : businessReport(d, b, q) ?? NO_ROUTE;
    case "settings":
      if (method !== "GET") {
        const flat = b === "all" ? Object.assign({}, ...Object.values(body).filter((v) => v && typeof v === "object" && !Array.isArray(v))) : body;
        if (b === "general") { if (body.financialYearFrom) flat.financialYearStart = body.financialYearFrom; if (body.financialYearTo) flat.financialYearEnd = body.financialYearTo; }
        for (const [k, v] of Object.entries(flat)) if (v !== undefined) d.settings[k] = v;
        return { success: true, message: "Settings saved", data: d.settings };
      }
      return b === "sale-invoice" ? { success: true, data: d.settings } : d.settings;
  }
  return NO_ROUTE;
}
function numbers(d: DemoDb, kind: string, method: string, body: Row) {
  if (method !== "GET") { const cur = d.numbers[kind] || numberSetting(`num-${kind}`, "", 1); const start = num(body.startNumber) || 1; d.numbers[kind] = { ...cur, ...body, startNumber: String(start), currentNumber: String(Math.max(start, start === num(cur.startNumber) ? num(cur.currentNumber) : start)) }; }
  return d.numbers[kind];
}

/** Answers one API request from the sample data. */
export function handleDemoRequest(method: string, url: URL, body: Row): { status: number; json: unknown } {
  const d = load(); const p = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  try {
    const json = route(d, method, p, Object.fromEntries(url.searchParams), body);
    if (json === NO_ROUTE) { console.warn(`[demo] No sample data for ${method} ${url.pathname}`); return { status: 404, json: { message: "Not available in the demo" } }; }
    if (method !== "GET") save();
    return { status: method === "POST" ? 201 : 200, json };
  } catch (err) {
    db = null; // drop any half-made change; the next call reloads the saved copy
    if (err instanceof HttpError) return { status: err.status, json: { message: err.message } };
    console.error(`[demo] ${method} ${url.pathname} failed`, err);
    return { status: 500, json: { message: "The demo hit an error" } };
  }
}
