import { computeDoc, num, r2 } from "./calc";
import { DEFAULT_MAPPING, type DemoDb, type Row } from "./seed";
import { accountOpenings } from "./reports";
import { dayOf, inRange, matches, type Query, type Range, rangeOf } from "./query";

export const sum = <T,>(rows: T[], f: (r: T) => unknown) => r2(rows.reduce((s, r) => s + num(f(r)), 0));
export const live = (rows: Row[]) => rows.filter((r) => r.status !== "draft" && r.status !== "cancelled");
export const costOf = (db: DemoDb, i: Row) => num(i.costPrice ?? db.products.find((p: Row) => p.id === i.productId)?.purchasePrice) * num(i.quantity);

export interface Entry extends Row { id: string; entryDate: string; lines: Row[]; status: string }

const isBank = (method: string) => !/cash/i.test(method || "cash");

/** Builds the journal from every bill and payment, plus manual entries. */
export function journal(db: DemoDb): Entry[] {
  const map: Row = { ...DEFAULT_MAPPING, ...Object.fromEntries(Object.entries(db.mapping).filter(([, v]) => v)) };
  const account = (code: string): Row => db.accounts.find((a: Row) => a.id === code) || { id: code, code, name: code };
  const out: Entry[] = [];

  const add = (src: Row, type: string, number: string, date: string, narration: string, contactName: string, raw: [string, number, number, string?, string?][]) => {
    const id = `je-${type}-${src.id}`;
    // Merge repeated accounts and drop empty lines
    const lines = raw.filter(([, d, c]) => Math.abs(d - c) > 0.004).map(([code, d, c, partyId, note], i) => {
      const net = r2(d - c);
      const a = account(code);
      return { id: `${id}-${i + 1}`, journalEntryId: id, accountId: a.id, accountCode: a.code, accountName: a.name, debitAmount: net > 0 ? net : 0, creditAmount: net < 0 ? -net : 0, narration: note || null, sortOrder: i, partyId };
    });
    if (!lines.length) return;
    const diff = r2(sum(lines, (l) => l.debitAmount) - sum(lines, (l) => l.creditAmount));
    if (diff && Math.abs(diff) < 1) lines[0][lines[0].debitAmount ? "debitAmount" : "creditAmount"] = r2((lines[0].debitAmount || lines[0].creditAmount) - (lines[0].debitAmount ? diff : -diff));
    out.push({
      id, storeId: "demo-store", entryNumber: "", entryDate: date, narration, entryType: "AUTO", status: "POSTED", sourceType: type, sourceId: src.id, sourceNumber: number,
      totalDebit: sum(lines, (l) => l.debitAmount), totalCredit: sum(lines, (l) => l.creditAmount), contactName, createdBy: "demo-user", updatedBy: null, createdAt: src.createdAt || date, updatedAt: src.updatedAt || date, lines,
    });
  };
  /** Money lines for a payment split; `sign` 1 = received, -1 = paid out. */
  const money = (doc: Row, amount: number, sign: 1 | -1): [string, number, number][] => {
    const parts: Row[] = (doc.paymentBreakdown || []).filter((p: Row) => num(p.amount));
    const total = sum(parts, (p) => p.amount);
    const split = total ? parts.map((p) => [p.method, (num(p.amount) / total) * amount]) : [[doc.paymentMethod || "cash", amount]];
    return split.map(([m, a]) => { const v = r2(a as number); const code = isBank(m as string) ? map.bankAccount : map.cashAccount; return sign > 0 ? [code, v, 0] : [code, 0, v]; });
  };

  const opening = sum(db.products as Row[], (p) => num(p.openingStock) * num(p.purchasePrice));
  const first = db.accounts[0]?.createdAt as string;
  add({ id: "opening", createdAt: first }, "opening_balance", "OPENING", first, "Opening balances", "", [
    ["1500", 250000, 0], ["1200", opening, 0], ["3000", 0, r2(250000 + opening)],
  ]);
  // Cash and bank opening balances from the day book, booked against capital
  for (const o of db.openingBalances as Row[]) {
    const diff = r2(num(o.amount) - (accountOpenings(db, o.date, o).find((a) => a.id === o.accountId)?.opening ?? num(o.amount)));
    add(o, "opening_balance", "OPENING", new Date(`${o.date}T00:00:00`).toISOString(), "Cash and bank opening balance", "", [
      [o.accountId === "cash" ? map.cashAccount : map.bankAccount, Math.max(0, diff), Math.max(0, -diff)], ["3000", Math.max(0, -diff), Math.max(0, diff)],
    ]);
  }

  for (const s of live(db.sales)) {
    const c = computeDoc(s); const cost = sum(c.items as Row[], (i) => costOf(db, i));
    const paid = num(s.initialPaid);
    // A known customer's ledger shows the full bill, then the money taken with it.
    const due: [string, number, number, string?, string?][] = s.customerId && paid
      ? [[map.accountsReceivable, c.netAmount, 0, s.customerId, "Bill amount"], [map.accountsReceivable, 0, paid, s.customerId, "Received with bill"]]
      : [[map.accountsReceivable, r2(c.netAmount - paid), 0, s.customerId]];
    add(s, "sales_invoice", s.invoiceNumber, s.invoiceDate, `Sale ${s.invoiceNumber}`, s.customerName, [
      ...money(s, paid, 1), ...due, [map.customerCreditLiability, num(s.returnAmountApplied), 0],
      [map.salesAccount, 0, r2(c.totalAmount - c.taxAmount)], [map.outputCgst, 0, c.cgstAmount], [map.outputSgst, 0, c.sgstAmount], [map.outputIgst, 0, c.igstAmount],
      [map.cogsAccount, cost, 0], ["1200", 0, cost],
    ]);
  }
  for (const s of live(db.salesReturns)) {
    const c = computeDoc(s); const cost = sum(c.items as Row[], (i) => costOf(db, i));
    add(s, "sales_return", s.returnNumber, s.returnDate, `Sale return ${s.returnNumber}`, s.customerName, [
      [map.salesReturnAccount, r2(c.totalAmount - c.taxAmount), 0], [map.outputCgst, c.cgstAmount, 0], [map.outputSgst, c.sgstAmount, 0], [map.outputIgst, c.igstAmount, 0],
      ...money(s, c.paidAmount, -1), [map.customerCreditLiability, 0, r2(c.totalAmount - c.paidAmount)], ["1200", cost, 0], [map.cogsAccount, 0, cost],
    ]);
  }
  for (const p of live(db.purchases)) {
    const c = computeDoc(p); const paid = num(p.initialPaid);
    const due: [string, number, number, string?, string?][] = p.vendorId && paid
      ? [[map.accountsPayable, 0, c.netAmount, p.vendorId, "Bill amount"], [map.accountsPayable, paid, 0, p.vendorId, "Paid with bill"]]
      : [[map.accountsPayable, 0, r2(c.netAmount - paid), p.vendorId]];
    add(p, "purchase_invoice", p.invoiceNumber, p.invoiceDate, `Purchase ${p.invoiceNumber}`, partyName(db, p), [
      ["1200", r2(c.totalAmount - c.taxAmount), 0], [map.inputCgst, c.cgstAmount, 0], [map.inputSgst, c.sgstAmount, 0], [map.inputIgst, c.igstAmount, 0],
      ...money(p, paid, -1), ...due, [map.vendorCreditReceivable, 0, num(p.returnAmountApplied)],
    ]);
  }
  for (const p of live(db.purchaseReturns)) {
    const c = computeDoc(p);
    add(p, "purchase_return", p.returnNumber, p.returnDate, `Purchase return ${p.returnNumber}`, partyName(db, p), [
      ...money(p, c.paidAmount, 1), [map.vendorCreditReceivable, r2(c.totalAmount - c.paidAmount), 0],
      ["1200", 0, r2(c.totalAmount - c.taxAmount)], [map.inputCgst, 0, c.cgstAmount], [map.inputSgst, 0, c.sgstAmount], [map.inputIgst, 0, c.igstAmount],
    ]);
  }
  for (const n of live(db.creditNotes)) {
    if (n.sourceType === "purchase_return") continue; // already in the books through the return
    const back = sum((n.applications || []) as Row[], (a) => a.appliedAmount);
    add(n, "vendor_credit_note", n.creditNoteNumber, n.creditNoteDate, `Vendor credit note ${n.creditNoteNumber}`, partyName(db, n), [
      ...money({ paymentMethod: n.applications?.[0]?.paymentMethod }, back, 1), [map.vendorCreditReceivable, r2(num(n.totalAmount) - back), 0], [map.purchaseReturnAccount, 0, num(n.totalAmount)],
    ]);
  }
  for (const p of db.paymentsIn as Row[]) add(p, "payment_in", p.paymentNumber, p.paymentTime, `Payment received ${p.paymentNumber}`, partyName(db, p), [
    ...money(p, num(p.amount), 1), [p.vendorId ? map.accountsPayable : map.accountsReceivable, 0, num(p.amount), p.vendorId || p.customerId],
  ]);
  for (const p of db.paymentsOut as Row[]) add(p, "payment_out", p.paymentNumber, p.paymentTime, `Payment made ${p.paymentNumber}`, partyName(db, p), [
    [p.customerId ? map.accountsReceivable : map.accountsPayable, num(p.amount), 0, p.customerId || p.vendorId], ...money(p, num(p.amount), -1),
  ]);
  for (const e of db.expenses as Row[]) {
    const cat = db.expenseCategories.find((c: Row) => c.id === e.categoryId)?.categoryName || "Expense";
    add(e, "expense", e.expenseNumber, e.expenseTime || e.expenseDate, `${cat} ${e.expenseNumber}`, e.recipientName || "", [
      [map.generalExpensesAccount, num(e.amount), 0], ...money(e, num(e.paidAmount), -1), [map.accountsPayable, 0, r2(num(e.amount) - num(e.paidAmount))],
    ]);
  }

  for (const t of db.transfers as Row[]) {
    const code = (id: string) => (id === "cash" ? map.cashAccount : map.bankAccount);
    if (code(t.toAccountId) !== code(t.fromAccountId)) add(t, "transfer", t.number, t.time, `Money moved ${t.number}`, "", [[code(t.toAccountId), num(t.amount), 0], [code(t.fromAccountId), 0, num(t.amount)]]);
  }

  out.sort((a, b) => a.entryDate.localeCompare(b.entryDate) || a.id.localeCompare(b.id));
  out.forEach((e, i) => { e.entryNumber = `JE${String(i + 1).padStart(5, "0")}`; });
  return [...out, ...(db.journals as Entry[])].sort((a, b) => a.entryDate.localeCompare(b.entryDate));
}

export function partyName(db: DemoDb, d: Row): string {
  if (d.vendorId) return db.vendors.find((v: Row) => v.id === d.vendorId)?.vendorName || d.vendorName || "";
  return db.customers.find((c: Row) => c.id === d.customerId)?.customerName || d.customerName || "";
}

/** Customer and vendor sub-ledgers that sit under receivables and payables. */
export function partyAccounts(db: DemoDb): Row[] {
  const make = (r: Row, kind: "customer" | "vendor"): Row => ({
    id: `led-${r.id}`, storeId: "demo-store", code: r[`${kind}Code`], name: r[`${kind}Name`], type: kind === "customer" ? "ASSET" : "LIABILITY",
    subType: kind === "customer" ? "ACCOUNTS_RECEIVABLE" : "ACCOUNTS_PAYABLE", isSystem: false, isActive: true, openingBalance: 0,
    openingBalanceType: kind === "customer" ? "DEBIT" : "CREDIT", parentId: kind === "customer" ? "1100" : "2000", description: null,
    createdBy: null, updatedBy: null, partyType: kind, partyId: r.id, createdAt: r.createdAt, updatedAt: r.updatedAt,
  });
  return [...db.customers.map((c: Row) => make(c, "customer")), ...db.vendors.map((v: Row) => make(v, "vendor"))];
}

interface Posting { e: Entry; l: Row }
const isDebitType = (t: string) => t === "ASSET" || t === "EXPENSE";
const TYPE_LABEL: Record<string, string> = { ASSET: "Assets", LIABILITY: "Liabilities", EQUITY: "Equity", INCOME: "Income", EXPENSE: "Expenses" };
const label = (s: string) => s.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const side = (n: number) => (n >= 0 ? "DEBIT" : "CREDIT");

export function accountingReport(db: DemoDb, name: string, q: Query): unknown {
  const range = rangeOf(q);
  const entries = journal(db).filter((e) => e.status === "POSTED");
  const contact = q.contactId || q.customerId || q.vendorId;
  const accounts: Row[] = db.accounts;
  const party = q.accountId?.startsWith("led-") ? q.accountId.slice(4) : contact;
  const postings: Posting[] = entries.flatMap((e) => e.lines.map((l) => ({ e, l }))).filter(({ l }) =>
    (!party || l.partyId === party) && (!q.accountId || q.accountId.startsWith("led-") || l.accountId === q.accountId));
  const net = (rows: Posting[]) => r2(rows.reduce((s, { l }) => s + num(l.debitAmount) - num(l.creditAmount), 0));
  const before = (rows: Posting[]) => rows.filter(({ e }) => dayOf(e.entryDate) < range.start);
  const within = (rows: Posting[]) => rows.filter(({ e }) => inRange(e.entryDate, range));
  const upto = (rows: Posting[]) => rows.filter(({ e }) => dayOf(e.entryDate) <= range.end);
  const of = (id: string) => postings.filter(({ l }) => l.accountId === id);
  const head = { startDate: range.start === "0000" ? "" : range.start, endDate: range.end === "9999" ? dayOf(new Date().toISOString()) : range.end, basis: "Accrual" };
  const item = (a: Row, amount: number) => ({ accountId: a.id, accountCode: a.code, accountName: a.name, accountSubType: a.subType, amount: r2(amount) });
  const txn = ({ e, l }: Posting) => {
    const d = num(l.debitAmount); const c = num(l.creditAmount);
    return { date: e.entryDate, account: l.accountName, accountId: l.accountId, transactionDetails: e.contactName || e.narration, transactionType: label(e.sourceType || "manual"), transactionNumber: e.sourceNumber || e.entryNumber, referenceNumber: e.entryNumber, journalEntryNumber: e.entryNumber, journalEntryId: e.id, debit: d || null, credit: c || null, amount: d || c, amountType: d ? "Dr" : "Cr" };
  };
  const list = entries.filter((e) => inRange(e.entryDate, range) && matches(q.search, e.entryNumber, e.narration, e.contactName, e.sourceNumber)
    && (!q.sourceType || q.sourceType === "all" || e.sourceType === q.sourceType) && (!party || e.lines.some((l) => l.partyId === party)));

  const profit = (rows: Posting[]) => {
    const pick = (test: (a: Row) => boolean, sign: number) => accounts.filter(test).map((a) => item(a, sign * net(rows.filter(({ l }) => l.accountId === a.id)))).filter((x) => x.amount);
    const revenue = pick((a) => a.type === "INCOME" && !/RETURN|DISCOUNT/.test(a.subType), -1);
    const contraRevenue = pick((a) => /SALES_(RETURN|DISCOUNT)/.test(a.subType), 1);
    const cogs = pick((a) => a.subType === "COGS", 1);
    const contraCogs = pick((a) => a.subType === "PURCHASE_RETURN", -1);
    const expenses = pick((a) => a.type === "EXPENSE" && !/COGS|PURCHASE_RETURN/.test(a.subType), 1);
    const t = (x: { amount: number }[]) => sum(x, (i) => i.amount);
    const grossProfit = r2(t(revenue) - t(contraRevenue) - t(cogs) + t(contraCogs));
    return { ...head, revenue, contraRevenue, cogs, contraCogs, expenses, totalRevenue: t(revenue), totalContraRevenue: t(contraRevenue), totalCogs: t(cogs), totalContraCogs: t(contraCogs), grossProfit, totalExpenses: t(expenses), netProfit: r2(grossProfit - t(expenses)) };
  };
  const sheet = () => {
    const bal = (type: string, sign: number) => accounts.filter((a) => a.type === type).map((a) => item(a, sign * net(upto(of(a.id))))).filter((x) => x.amount);
    const assets = bal("ASSET", 1); const liabilities = bal("LIABILITY", -1);
    const earned = profit(upto(postings)).netProfit;
    const equity = [...bal("EQUITY", -1), { accountId: "retained", accountCode: "3900", accountName: "Retained Earnings", accountSubType: "RETAINED_EARNINGS", amount: earned }];
    const [ta, tl, te] = [assets, liabilities, equity].map((x) => sum(x, (i) => i.amount));
    return { assets, liabilities, equity, ta, tl, te };
  };

  switch (name) {
    case "dashboard": {
      const s = sheet();
      const low = db.products.filter((p: Row) => num(p.stock) <= num(p.minQty)).length;
      return { totalAssets: s.ta, totalLiabilities: s.tl, netProfit: profit(within(postings)).netProfit, periodStatus: "Open", criticalAlerts: low ? [{ id: "low", title: "Low stock", message: `${low} products need restocking`, severity: "warning" }] : [], criticalAlertsCount: low ? 1 : 0, pendingReconciliationCount: 0 };
    }
    case "trial-balance":
      return accounts.map((a) => {
        const open = net(before(of(a.id))); const cur = within(of(a.id));
        const pd = sum(cur, (p) => p.l.debitAmount); const pc = sum(cur, (p) => p.l.creditAmount); const close = r2(open + pd - pc);
        return { accountId: a.id, accountCode: a.code, accountName: a.name, accountType: a.type, accountSubType: a.subType, openingDebit: Math.max(open, 0), openingCredit: Math.max(-open, 0), periodDebit: pd, periodCredit: pc, closingDebit: Math.max(close, 0), closingCredit: Math.max(-close, 0) };
      }).filter((r) => r.openingDebit || r.openingCredit || r.periodDebit || r.periodCredit);
    case "general-ledger": {
      const a = [...accounts, ...partyAccounts(db)].find((x) => x.id === q.accountId) || accounts[0];
      const mine = q.accountId ? postings : of(a.id);
      const opening = net(before(mine)); let run = opening;
      const lines = within(mine).map(({ e, l }) => {
        const d = num(l.debitAmount); const c = num(l.creditAmount); run = r2(run + d - c);
        return { id: l.id, date: e.entryDate, type: label(e.sourceType || "manual"), contact: e.contactName, contactName: e.contactName, accountName: a.name, journalEntryId: e.id, entryNumber: e.entryNumber, entryDate: e.entryDate, narration: e.narration, lineNarration: l.narration, sourceType: e.sourceType, sourceNumber: e.sourceNumber, debit: d, credit: c, debitAmount: d, creditAmount: c, balance: Math.abs(run), runningBalance: Math.abs(run), runningBalanceType: side(run) };
      });
      return { accountId: a.id, accountCode: a.code, accountName: a.name, accountType: a.type, accountSubType: a.subType, openingBalance: Math.abs(opening), openingBalanceType: side(opening), totalDebit: sum(lines, (l) => l.debit), totalCredit: sum(lines, (l) => l.credit), closingBalance: Math.abs(run), closingBalanceType: side(run), lines, entries: lines };
    }
    case "profit-and-loss": case "profit-loss": return profit(within(postings));
    case "balance-sheet": {
      const s = sheet(); const by = (rows: Row[], re: RegExp) => rows.filter((r) => re.test(r.accountSubType));
      const fixed = by(s.assets, /FIXED/); const tax = by(s.assets, /TAX/); const taxL = by(s.liabilities, /TAX/); const long = by(s.liabilities, /LONG|LOAN/);
      return {
        asOfDate: head.endDate, assets: s.assets, liabilities: s.liabilities, currentAssets: s.assets.filter((x) => !fixed.includes(x) && !tax.includes(x)), fixedAssets: fixed, taxAssets: tax, otherAssets: [], totalAssets: s.ta,
        currentLiabilities: s.liabilities.filter((x) => !taxL.includes(x) && !long.includes(x)), taxLiabilities: taxL, longTermLiabilities: long, otherLiabilities: [], totalLiabilities: s.tl,
        equity: s.equity, totalEquity: s.te, totalLiabilitiesAndEquity: r2(s.tl + s.te), isBalanced: Math.abs(s.ta - s.tl - s.te) < 1,
      };
    }
    case "journal-entries": {
      const rows = list.map((e) => ({ journalEntryId: e.id, id: e.id, entryNumber: e.entryNumber, entryDate: e.entryDate, entryType: e.entryType, sourceType: e.sourceType, transactionType: label(e.sourceType || "manual"), sourceNumber: e.sourceNumber, referenceNo: e.sourceNumber, contactName: e.contactName || "", narration: e.narration, totalDebit: num(e.totalDebit), totalCredit: num(e.totalCredit), debit: num(e.totalDebit), credit: num(e.totalCredit), status: e.status }));
      return { ...head, rows, totalDebit: sum(rows, (r) => r.totalDebit), totalCredit: sum(rows, (r) => r.totalCredit) };
    }
    case "detailed-journal-entries": {
      const groups = list.map((e) => ({ journalEntryId: e.id, entryNumber: e.entryNumber, entryDate: e.entryDate, entryType: e.entryType, sourceType: e.sourceType, transactionType: label(e.sourceType || "manual"), sourceNumber: e.sourceNumber, contactName: e.contactName || "", narration: e.narration, lines: e.lines.map((l) => ({ accountCode: l.accountCode, accountName: l.accountName, narration: l.narration || "", debit: num(l.debitAmount) || null, credit: num(l.creditAmount) || null })), totalDebit: num(e.totalDebit), totalCredit: num(e.totalCredit) }));
      return { ...head, groups, grandTotalDebit: sum(groups, (g) => g.totalDebit), grandTotalCredit: sum(groups, (g) => g.totalCredit) };
    }
    case "account-transactions": {
      const rows = within(postings).filter(({ e }) => matches(q.search, e.narration, e.contactName, e.sourceNumber)).map(txn);
      return { ...head, rows, totalDebit: sum(rows, (r) => r.debit), totalCredit: sum(rows, (r) => r.credit) };
    }
    case "detailed-general-ledger":
      return { ...head, groups: accounts.map((a) => {
        const open = net(before(of(a.id))); const close = net(upto(of(a.id)));
        return { accountId: a.id, accountCode: a.code, accountName: a.name, accountType: a.type, subType: a.subType, openingBalance: Math.abs(open), openingBalanceType: side(open), closingBalance: Math.abs(close), closingBalanceType: side(close), rows: within(of(a.id)).map(txn) };
      }).filter((g) => g.rows.length || g.openingBalance) };
    case "account-type-summary": case "account-type-transactions": {
      const subs = [...new Set(accounts.map((a) => `${a.type}|${a.subType}`))].map((k) => {
        const [accountType, subType] = k.split("|"); const ids = accounts.filter((a) => a.type === accountType && a.subType === subType).map((a) => a.id);
        return { accountType, subType, rows: postings.filter(({ l }) => ids.includes(l.accountId)) };
      });
      if (name === "account-type-transactions") return { ...head, groups: subs.map((s) => {
        const open = net(before(s.rows)); const close = net(upto(s.rows));
        return { subType: s.subType, subTypeLabel: label(s.subType), accountType: s.accountType, openingBalance: Math.abs(open), openingBalanceType: side(open), closingBalance: Math.abs(close), closingBalanceType: side(close), rows: within(s.rows).map(txn) };
      }).filter((g) => g.rows.length) };
      return { ...head, groups: Object.keys(TYPE_LABEL).map((t) => {
        const lines = subs.filter((s) => s.accountType === t).map((s) => ({ subType: s.subType, subTypeLabel: label(s.subType), debit: sum(within(s.rows), (p) => p.l.debitAmount), credit: sum(within(s.rows), (p) => p.l.creditAmount) })).filter((l) => l.debit || l.credit);
        return { accountType: t, accountTypeLabel: TYPE_LABEL[t], lines, totalDebit: sum(lines, (l) => l.debit), totalCredit: sum(lines, (l) => l.credit) };
      }).filter((g) => g.lines.length) };
    }
  }
  return undefined;
}

export const balanceOf = (db: DemoDb, accountId: string, range: Range = { start: "0000", end: "9999" }) => {
  const a = db.accounts.find((x: Row) => x.id === accountId);
  const n = journal(db).filter((e) => e.status === "POSTED" && inRange(e.entryDate, range)).flatMap((e) => e.lines).filter((l) => l.accountId === accountId).reduce((s, l) => s + num(l.debitAmount) - num(l.creditAmount), 0);
  return r2(a && isDebitType(a.type) ? n : -n);
};
