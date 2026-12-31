import { computeDoc, num, r2 } from "./calc";
import { costOf, live, partyName, sum } from "./books";
import { dayOf, inRange, matches, paginate, type Query, rangeOf, sortRows } from "./query";
import type { DemoDb, Row } from "./seed";

const METHODS = ["cash", "card", "upi", "check"] as const;
const methodOf = (d: Row) => (d.paymentBreakdown || []).map((p: Row) => p.method).join(", ") || d.paymentMethod || "credit";
const hasMethod = (d: Row, q: Query) => !q.paymentMethod || q.paymentMethod === "all" || methodOf(d).toLowerCase().includes(q.paymentMethod.toLowerCase().replace("cheque", "check"));
const wants = (v: string | undefined, value: string) => !v || v === "all" || v === "both" || v === value;

/** Paid / unpaid totals with a split by payment method. */
const payDash = (docs: Row[]) => ({
  paidAmount: sum(docs, (d) => d.c.paidAmount), unpaidAmount: sum(docs, (d) => d.c.balanceAmount), total: sum(docs, (d) => d.c.totalAmount),
  ...Object.fromEntries(METHODS.map((m) => {
    const parts = docs.flatMap((d) => (d.paymentBreakdown || []) as Row[]).filter((p) => p.method === m);
    return [m, { count: parts.length, amount: sum(parts, (p) => p.amount) }];
  })),
});

const calc = (rows: Row[]) => live(rows).map((d) => ({ ...d, c: computeDoc(d) }) as Row);

export interface Txn extends Row { dateTime: string; invoiceNumber: string; name: string; typeOf: string; total: number; moneyIn: number; moneyOut: number; balance: number }

/** How a bill's money divides between cash and each bank account. */
function splitsOf(db: DemoDb, d: Row, moneyIn: number, moneyOut: number): Row[] {
  if (!moneyIn && !moneyOut) return [];
  const banks = db.bankAccounts as Row[];
  const main = banks.find((b) => b.id === db.settings.bankAccountId)?.id || banks[0]?.id || "cash";
  const used = ((d.paymentBreakdown || []) as Row[]).filter((p) => num(p.amount));
  const parts = used.length ? used : [{ method: d.paymentMethod || "cash", amount: 1 }];
  const total = sum(parts, (p) => p.amount);
  const out = new Map<string, Row>();
  for (const p of parts) {
    const id = /cash/i.test(p.method || "cash") ? "cash" : banks.some((b) => b.id === p.bankAccountId) ? p.bankAccountId : main;
    const row = out.get(id) || { accountId: id, in: 0, out: 0 };
    row.in = r2(row.in + (moneyIn * num(p.amount)) / total); row.out = r2(row.out + (moneyOut * num(p.amount)) / total);
    out.set(id, row);
  }
  return [...out.values()];
}

/**
 * Cash and each bank with its balance at the start of a day: the opening
 * balance typed for it, plus everything since. `skip` leaves one out.
 */
export function accountOpenings(db: DemoDb, start: string, skip?: Row): { id: string; name: string; opening: number; typedAmount: number; typedDate: string }[] {
  const txns = transactions(db);
  const accounts: Row[] = [{ id: "cash", name: "Cash" }, ...(db.bankAccounts as Row[]).map((b) => ({ id: b.id, name: `${b.accountName} (${b.bankName})` }))];
  return accounts.map((a) => {
    const mine = (db.openingBalances as Row[]).find((o) => o !== skip && o.accountId === a.id);
    const typed = mine && mine.date <= start ? mine : undefined;
    const moved = sum(txns.filter((t) => { const day = dayOf(t.dateTime); return day < start && day >= (typed?.date || "0000"); }).flatMap((t) => t.splits as Row[]).filter((s) => s.accountId === a.id), (s) => s.in - s.out);
    return { id: a.id, name: a.name, opening: r2(num(typed?.amount) + moved), typedAmount: num(mine?.amount), typedDate: mine?.date || "" };
  });
}

function transactions(db: DemoDb): Txn[] {
  const chargeCategory = (db.expenseCategories as Row[]).find((c) => /^bank charges$/i.test(c.categoryName))?.id || "";
  const row = (d: Row, typeOf: string, number: string, date: string, total: number, moneyIn: number, moneyOut: number, balance: number, name = partyName(db, d)): Txn => ({
    dateTime: date, invoiceNumber: number, name, typeOf, total: r2(total), moneyIn: r2(moneyIn), moneyOut: r2(moneyOut), balance: r2(balance), paymentMethods: d.paymentMethods || [], methods: methodOf(d), splits: splitsOf(db, d, moneyIn, moneyOut),
    party: d.vendorId ? "vendor" : d.customerId ? "customer" : "other",
    phones: (() => { const p = (d.vendorId ? db.vendors : db.customers).find((x: Row) => x.id === (d.vendorId || d.customerId)); return [p?.phoneNumber, p?.phoneNumber2, p?.contactNumber, d.customerPhone].filter(Boolean).join(" "); })(),
  });
  return [
    ...calc(db.sales).map((d) => row(d, "sales", d.invoiceNumber, d.invoiceDate, d.c.totalAmount, num(d.initialPaid), 0, d.c.balanceAmount)),
    ...calc(db.salesReturns).map((d) => row(d, "sales_return", d.returnNumber, d.returnDate, d.c.totalAmount, 0, d.c.paidAmount, 0)),
    ...calc(db.purchases).map((d) => row(d, "purchase_invoice", d.invoiceNumber, d.invoiceDate, d.c.totalAmount, 0, num(d.initialPaid), d.c.balanceAmount)),
    ...calc(db.purchaseReturns).map((d) => row(d, "purchase_return", d.returnNumber, d.returnDate, d.c.totalAmount, d.c.paidAmount, 0, 0)),
    ...(db.paymentsIn as Row[]).map((d) => row(d, "payment_in", d.paymentNumber, d.paymentTime, num(d.amount), num(d.amount), 0, 0)),
    ...(db.paymentsOut as Row[]).map((d) => row(d, "payment_out", d.paymentNumber, d.paymentTime, num(d.amount), 0, num(d.amount), 0)),
    ...(db.expenses as Row[]).map((d) => row(d, d.categoryId === chargeCategory ? "bank_charge" : "expense", d.expenseNumber, d.expenseTime || d.expenseDate, num(d.amount), 0, num(d.paidAmount), num(d.amount) - num(d.paidAmount), d.recipientName || "Expense")),
    ...(db.transfers as Row[]).map((t) => {
      const name = (id: string) => (id === "cash" ? "Cash" : (db.bankAccounts as Row[]).find((b) => b.id === id)?.accountName || "Bank");
      return { ...row(t, "transfer", t.number, t.time, num(t.amount), 0, 0, 0, `${name(t.fromAccountId)} to ${name(t.toAccountId)}${t.note ? ` - ${t.note}` : ""}`), id: t.id,
        splits: [{ accountId: t.fromAccountId, in: 0, out: num(t.amount) }, { accountId: t.toAccountId, in: num(t.amount), out: 0 }] };
    }),
  ];
}

export function dashboard(db: DemoDb, q: Query): Row {
  const range = rangeOf(q, "this-month");
  const sales = calc(db.sales).filter((s) => inRange(s.invoiceDate, range));
  const products = db.products as Row[];
  const low = products.filter((p) => num(p.stock) <= num(p.minQty));
  const d = payDash(sales) as Row;
  const sold = new Map<string, Row>();
  sales.flatMap((s) => s.c.items as Row[]).forEach((i) => {
    const t = sold.get(i.productId) || { productId: i.productId, itemName: i.itemName, barcode: i.barcode || "", totalQuantity: 0, totalSaleAmount: 0 };
    t.totalQuantity += i.quantity; t.totalSaleAmount = r2(t.totalSaleAmount + i.taxableAmount); sold.set(i.productId, t);
  });
  // The home screen shows these as Gross Profit, Total Sales and Cost of Goods Sold.
  // Sales figures leave GST out; payments stay as the money actually received.
  const net = sum(sales, (s) => s.c.totalAmount - s.c.taxAmount);
  const cost = sum(sales, (s) => sum(s.c.items as Row[], (i) => costOf(db, i)));
  return {
    totalRevenue: r2(net - cost), salesCost: net, purchaseCost: cost, numberOfSales: sales.length,
    paymentStatus: { cash: d.cash.amount, check: d.check.amount, online: r2(d.upi.amount + d.card.amount) },
    stockStatus: {
      totalItems: products.length, lowStockItems: low.length, lowStockPercentage: r2((low.length / Math.max(1, products.length)) * 100),
      lowStockItemsList: low.map((p) => ({ productId: p.id, productName: p.itemName, currentStock: num(p.stock), minQty: num(p.minQty), reorderPoint: num(p.minQty) })),
    },
    topSellingItems: [...sold.values()].sort((a, b) => b.totalSaleAmount - a.totalSaleAmount).slice(0, 8).map((t) => ({ ...t, averageSalePrice: r2(t.totalSaleAmount / t.totalQuantity) })),
    stockAmount: sum(products, (p) => Math.max(0, num(p.stock)) * num(p.purchasePrice)), stockSaleAmount: sum(products, (p) => (Math.max(0, num(p.stock)) * num(p.salePrice)) / (1 + num(p.gstRate) / 100)),
    period: range,
  };
}

export function stockReview(db: DemoDb, q: Query): Row {
  const now = Date.now();
  const days = (iso?: string) => (iso ? Math.floor((now - new Date(iso).getTime()) / 86400000) : null);
  const last = (docs: Row[], id: string) => live(docs).filter((d) => d.items.some((i: Row) => i.productId === id)).map((d) => d.invoiceDate as string).sort().pop();
  const name = (list: Row[], id: string, key: string) => list.find((x) => x.id === id)?.[key] || "";
  const all = (db.products as Row[]).filter((p) => !p.isService).map((p) => {
    const stock = num(p.stock); const lp = last(db.purchases, p.id); const ls = last(db.sales, p.id);
    return {
      productId: p.id, productCode: p.productCode, itemName: p.itemName, barcode: p.barcode || "", category: name(db.categories, p.categoryId, "categoryName"), brand: name(db.brands, p.brandId, "brandName"),
      unit: "Nos", currentStock: stock, reservedStock: 0, availableStock: stock, minQty: num(p.minQty), maxQty: num(p.minQty) * 5, reorderPoint: num(p.minQty), purchasePrice: num(p.purchasePrice), purchaseRate: num(p.purchasePrice),
      salePrice: num(p.salePrice), mrp: num(p.mrp), stockValue: r2(Math.max(0, stock) * num(p.purchasePrice)), stockSaleValue: r2(Math.max(0, stock) * num(p.salePrice)), lastPurchaseDate: lp || null, lastSaleDate: ls || null,
      daysInStock: days(lp || p.createdAt) || 0, daysSinceLastSale: days(ls), isLowStock: stock > 0 && stock <= num(p.minQty), isOutOfStock: stock <= 0,
      supplierName: name(db.vendors, p.supplierId, "vendorName"), supplierCode: name(db.vendors, p.supplierId, "vendorCode"), status: p.status || "active", requiresBatch: false, expiringBatches: 0,
    } as Row;
  });
  const yes = (v?: string) => v === "true";
  const rows = sortRows(all.filter((p) => matches(q.search, p.itemName, p.productCode, p.barcode) && (!q.category || p.category === q.category || p.category === name(db.categories, q.category, "categoryName"))
    && (!q.brand || p.brand === q.brand) && (!q.supplierId || p.supplierCode === name(db.vendors, q.supplierId, "vendorCode")) && (!yes(q.lowStockOnly) || p.isLowStock) && (!yes(q.outOfStockOnly) || p.isOutOfStock)
    && (!yes(q.inStockOnly) || p.currentStock > 0) && (!q.minQuantity || p.currentStock >= num(q.minQuantity)) && (!q.maxQuantity || p.currentStock <= num(q.maxQuantity))
    && (!q.minStockValue || p.stockValue >= num(q.minStockValue)) && (!q.maxStockValue || p.stockValue <= num(q.maxStockValue))), { ...q, sortOrder: q.sortOrder || "asc" }, "itemName");
  const { data, meta } = paginate(rows, q);
  const group = (key: string) => [...new Set(rows.map((r) => r[key]))].map((k) => { const g = rows.filter((r) => r[key] === k); return { name: k, count: g.length, value: sum(g, (r) => r.stockValue) }; });
  return {
    items: data, ...meta,
    dashboard: {
      totalProducts: rows.length, totalStockValue: sum(rows, (r) => r.stockValue), totalStockSaleValue: sum(rows, (r) => r.stockSaleValue), lowStockCount: rows.filter((r) => r.isLowStock).length, outOfStockCount: rows.filter((r) => r.isOutOfStock).length,
      totalQuantity: sum(rows, (r) => r.currentStock), averageStockValue: r2(sum(rows, (r) => r.stockValue) / Math.max(1, rows.length)), categoryBreakdown: group("category"), brandBreakdown: group("brand"),
      topProductsByValue: [...rows].sort((a, b) => b.stockValue - a.stockValue).slice(0, 5), lowStockProducts: rows.filter((r) => r.isLowStock),
    },
  };
}

/** Receivables (sale) or payables (purchase) by party. */
export function creditReport(db: DemoDb, q: Query, kind: "customer" | "vendor"): Row {
  const range = rangeOf(q);
  const docs = calc(kind === "customer" ? db.sales : db.purchases).filter((d) => inRange(d.invoiceDate, range));
  // Advances: money on account that is not yet used against a bill
  const advances = (kind === "customer" ? db.paymentsIn : db.paymentsOut as Row[]).filter((p: Row) => p[`${kind}Id`]).map((p: Row) => ({ party: p[`${kind}Id`], left: num(p.amount) - sum((p.allocations || []) as Row[], (a) => a.allocatedAmount) }));
  const spare = [...advances, ...(kind === "customer" ? calc(db.salesReturns).map((r) => ({ party: r.customerId, left: r.c.totalAmount - r.c.paidAmount - num(r.appliedAmount) })) : live(db.creditNotes).map((n) => ({ party: n.vendorId, left: num(n.totalAmount) - num(n.appliedAmount) })))];
  const total = kind === "customer" ? "totalSaleAmount" : "totalPurchaseAmount";
  const id = `${kind}Id`;
  const rows = (db[`${kind}s`] as Row[]).filter((p) => !q[id] || p.id === q[id]).map((p) => {
    const mine = docs.filter((d) => d[id] === p.id);
    const pending = sum(mine, (d) => d.c.balanceAmount); const credit = sum(spare.filter((s) => s.party === p.id), (s) => Math.max(0, s.left)); const net = r2(pending - credit);
    return {
      [id]: p.id, [`${kind}Name`]: p[`${kind}Name`], [`${kind}Code`]: p[`${kind}Code`], phoneNumber: p.phoneNumber || p.contactNumber || "", [total]: sum(mine, (d) => d.c.totalAmount), totalPaidAmount: sum(mine, (d) => d.c.paidAmount), totalPendingAmount: pending,
      totalCredits: credit, availableCredits: credit, totalDebts: pending, availableDebts: pending, netPosition: net, isDebit: net > 0, isCredit: net < 0, debitAmount: Math.max(0, net), creditAmount: Math.max(0, -net), hasCredit: credit > 0, bills: mine.length,
    } as Row;
  }).filter((r) => (r.bills || r.hasCredit) && matches(q.search, r[`${kind}Name`], r[`${kind}Code`], r.phoneNumber)
    && (!q.status || q.status === "all" || (/unpaid|pending|due/.test(q.status) ? r.totalPendingAmount > 0 : q.status === "paid" ? r.totalPendingAmount <= 0 : true))
    && (!q.direction || q.direction === "all" || (q.direction === "debit" ? r.isDebit : q.direction === "credit" ? r.isCredit : true)));
  const { data, meta } = paginate(sortRows(rows, q, "totalPendingAmount"), q);
  const S = kind === "customer" ? "Customers" : "Vendors";
  return {
    dashboard: { [kind === "customer" ? "totalSales" : "totalPurchase"]: sum(rows, (r) => r[total]), [`total${S}`]: rows.length, paidAmount: sum(rows, (r) => r.totalPaidAmount), unpaidAmount: sum(rows, (r) => r.totalPendingAmount), [`numOfUnpaid${S}`]: rows.filter((r) => r.totalPendingAmount > 0).length, [`numOfPaid${S}`]: rows.filter((r) => r.totalPendingAmount <= 0).length },
    pagination: meta, [`${kind}s`]: data,
  };
}

export function creditDetails(db: DemoDb, id: string, q: Query, kind: "customer" | "vendor"): Row {
  const p = (db[`${kind}s`] as Row[]).find((x) => x.id === id) || {};
  const range = rangeOf(q);
  const k = kind === "customer" ? "sales" : "purchase";
  const docs = calc(kind === "customer" ? db.sales : db.purchases).filter((d) => d[`${kind}Id`] === id && inRange(d.invoiceDate, range)).sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate));
  return {
    [kind]: { [`${kind}Id`]: id, [`${kind}Name`]: p[`${kind}Name`], [`${kind}Code`]: p[`${kind}Code`], phoneNumber: p.phoneNumber || p.contactNumber || "" },
    creditDetails: docs.map((d) => ({ id: d.id, [`${k}InvoiceId`]: d.id, [`${k}BillNumber`]: d.invoiceNumber, [`${k}Date`]: dayOf(d.invoiceDate), [`${k}EnteredDate`]: d.createdAt, [`${k}EnteredTime`]: d.createdAt, totalAmount: d.c.totalAmount, amountPaid: d.c.paidAmount, dueAmount: d.c.balanceAmount, isDebit: d.c.balanceAmount > 0, isCredit: false, debitAmount: d.c.balanceAmount, creditAmount: 0 })),
  };
}

export function businessReport(db: DemoDb, name: string, q: Query): unknown {
  const range = rangeOf(q);
  const cur = { currency: "INR" };
  const statusOk = (s: string) => !q.status || q.status === "all" || q.status === s;

  switch (name) {
    case "filter-types": return { types: [{ key: "general", displayName: "General" }] };
    case "sales": case "purchase": {
      const sale = name === "sales";
      const every = [
        ...calc(sale ? db.sales : db.purchases).map((d) => ({ ...d, kind: sale ? "sales" : "purchase", number: d.invoiceNumber, date: d.invoiceDate }) as Row),
        ...calc(sale ? db.salesReturns : db.purchaseReturns).map((d) => ({ ...d, kind: `${name === "sales" ? "sales" : "purchase"}_return`, number: d.returnNumber, date: d.returnDate }) as Row),
      ].filter((d) => inRange(d.date, range) && wants(q.transactionType, d.kind) && hasMethod(d, q) && statusOk(d.c.paymentStatus) && (wants(q.customer || q.vendor, d.customerId || d.vendorId) || matches(q.customer || q.vendor, partyName(db, d))) && matches(q.search, d.number, partyName(db, d), d.customerPhone));
      const typeOf = (d: Row) => d.billType || (d.customerGstin || (db.customers as Row[]).find((c) => c.id === d.customerId)?.gstin ? "b2b" : "b2c");
      const part = (type: string) => { const list = every.filter((d) => !d.kind.endsWith("return") && typeOf(d) === type); return { count: list.length, taxable: sum(list, (d) => d.c.totalAmount - d.c.taxAmount), tax: sum(list, (d) => d.c.taxAmount), total: sum(list, (d) => d.c.totalAmount) }; };
      const rows = every.filter((d) => !sale || wants(q.billType, typeOf(d)));
      const { data, meta } = paginate(sortRows(rows, { ...q, sortBy: q.sortBy === "dateTime" ? "date" : q.sortBy }, "date"), q);
      return {
        ...cur, dashboard: { ...payDash(rows.filter((r) => !r.kind.endsWith("return"))), ...(sale ? { billTypes: { b2b: part("b2b"), b2c: part("b2c") } } : {}) }, pagination: meta,
        data: data.map((d) => {
          const party = (sale ? db.customers : db.vendors).find((x: Row) => x.id === (d.customerId || d.vendorId)) || {};
          const taxable = r2(d.c.totalAmount - d.c.taxAmount); const pct = taxable ? r2((d.c.taxAmount / taxable) * 100) : 0; const igst = d.gstType === "IGST";
          return {
            dateTime: d.date, invoiceNumber: d.number, customerName: partyName(db, d), customerPhone: d.customerPhone || "", ...(sale ? { billType: typeOf(d), vehicleNumber: d.vehicleNumber || "" } : {}), customerGstin: d.customerGstin || party.gstin || "", customerState: party.state || "", vendorName: partyName(db, d), vendorCode: d.vendorCode || "",
            transaction: d.kind, paymentType: methodOf(d), amount: d.c.totalAmount, balanceDue: d.kind.endsWith("return") ? 0 : d.c.balanceAmount, status: d.kind.endsWith("return") ? "paid" : d.c.paymentStatus, taxPercent: pct, taxAmount: d.c.taxAmount,
            cgstPercent: igst ? 0 : pct / 2, cgstAmount: d.c.cgstAmount, sgstPercent: igst ? 0 : pct / 2, sgstAmount: d.c.sgstAmount, igstPercent: igst ? pct : 0, igstAmount: d.c.igstAmount, taxableAmount: taxable,
          };
        }),
      };
    }
    case "sale-item-wise": case "purchase-item-wise": {
      const sale = name === "sale-item-wise";
      const docs = [
        ...(q.transactionType === "sales_return" || q.transactionType === "purchase_return" ? [] : calc(sale ? db.sales : db.purchases).map((d) => ({ ...d, sign: 1, number: d.invoiceNumber, date: d.invoiceDate }) as Row)),
        ...(q.transactionType?.endsWith("_return") ? calc(sale ? db.salesReturns : db.purchaseReturns).map((d) => ({ ...d, sign: 1, number: d.returnNumber, date: d.returnDate }) as Row) : []),
      ].filter((d) => inRange(d.date, range) && hasMethod(d, q));
      let rows: Row[] = docs.flatMap((d) => (d.c.items as Row[]).map((i) => {
        const igst = d.gstType === "IGST"; const profit = r2(i.totalAmount - i.taxAmount - costOf(db, i)); const party = partyName(db, d);
        return {
          dateTime: d.date, invoiceNumber: d.number, customerName: party, customerPhone: d.customerPhone || "", customerGstin: "", purchaseOrderNumber: d.number, vendorName: party, vendorCode: d.vendorCode || "", vendorGstin: "",
          itemName: i.itemName, barcode: i.barcode || "", hsnCode: i.hsnCode, unit: i.unit, qty: i.quantity, qtySold: i.quantity, qtyPurchased: i.quantity, mrp: num(i.mrp), rate: i.rate, pRate: num(i.costPrice), salePrice: r2(i.totalAmount / (i.quantity || 1)), purchasePrice: i.rate,
          mrpTotal: r2(num(i.mrp) * i.quantity), discount: r2(i.discountAmount * i.quantity), discountPercent: i.discountPercent, adjustment: i.adjustment, addition: 0, taxableAmount: i.taxableAmount, taxPercent: i.taxPercent, cgstPercent: igst ? 0 : i.taxPercent / 2, sgstPercent: igst ? 0 : i.taxPercent / 2, igstPercent: igst ? i.taxPercent : 0,
          taxAmount: i.taxAmount, cgstAmount: igst ? 0 : r2(i.taxAmount / 2), sgstAmount: igst ? 0 : r2(i.taxAmount / 2), igstAmount: igst ? i.taxAmount : 0, totalAmount: i.totalAmount, profit, paymentMethod: methodOf(d),
        } as Row;
      })).filter((r) => matches(q.search, r.itemName, r.barcode, r.invoiceNumber, r.customerName));
      if (q.individualList !== "true") {
        const by = new Map<string, Row>();
        for (const r of rows) {
          const t = by.get(r.itemName);
          if (!t) { by.set(r.itemName, { ...r }); continue; }
          for (const k of ["qty", "qtySold", "qtyPurchased", "mrpTotal", "discount", "taxableAmount", "taxAmount", "cgstAmount", "sgstAmount", "igstAmount", "totalAmount", "profit"]) t[k] = r2(t[k] + r[k]);
          t.salePrice = r2(t.totalAmount / t.qty);
        }
        rows = [...by.values()];
      }
      const { data, meta } = paginate(sortRows(rows, q, q.individualList === "true" ? "dateTime" : "totalAmount"), q);
      return { ...cur, dashboard: payDash(docs), pagination: meta, data };
    }
    case "bill-wise-profit": {
      const kind = q.transactionType || q.type;
      const rows = [
        ...calc(db.sales).map((d) => ({ dateTime: d.invoiceDate, invoiceNumber: d.invoiceNumber, name: d.customerName, totalAmount: d.c.totalAmount, profit: r2(d.c.totalAmount - d.c.taxAmount - sum(d.c.items as Row[], (i) => costOf(db, i))), type: "sales" }) as Row),
        ...(kind === "purchase" ? calc(db.purchases).map((d) => ({ dateTime: d.invoiceDate, invoiceNumber: d.invoiceNumber, name: partyName(db, d), totalAmount: d.c.totalAmount, profit: 0, type: "purchase" }) as Row) : []),
        ...(kind === "quotation" ? calc(db.quotations).map((d) => ({ dateTime: d.quotationDate, invoiceNumber: d.quotationNumber, name: d.customerName, totalAmount: d.c.totalAmount, profit: r2(d.c.totalAmount - d.c.taxAmount - sum(d.c.items as Row[], (i) => costOf(db, i))), type: "quotation" }) as Row) : []),
      ].filter((r) => inRange(r.dateTime, range) && (!["purchase", "quotation", "sales"].includes(kind || "") || r.type === kind) && matches(q.search, r.invoiceNumber, r.name));
      const { data, meta } = paginate(sortRows(rows, q, "dateTime"), q);
      return { ...cur, dashboard: { totalSaleAmount: sum(rows, (r) => r.totalAmount), totalProfit: sum(rows, (r) => r.profit) }, data, pagination: meta };
    }
    case "day-book": case "all-transactions": {
      const all = name === "all-transactions";
      const rows = transactions(db).filter((t) => !all || t.typeOf !== "transfer").map((t) => (!all ? t : t.typeOf === "purchase_invoice" ? { ...t, typeOf: "purchase" } : t.typeOf === "bank_charge" ? { ...t, typeOf: "expense" } : t)).map((t) => ({ ...t, receivePaid: r2(t.typeOf === "sales" || t.typeOf === "purchase" ? t.total - t.balance : t.moneyIn + t.moneyOut), status: t.balance <= 0.5 ? "paid" : t.balance < t.total ? "partial" : "unpaid", category: t.typeOf }) as Row)
        .filter((t) => inRange(t.dateTime, range) && matches(q.search, t.invoiceNumber, t.name, t.phones) && (!q.partyType || t.party === q.partyType) && wants(q.category, t.typeOf) && wants(q.paymentStatus, t.status) && hasMethod({ paymentMethod: t.methods }, q));
      const { data, meta } = paginate(sortRows(rows, q, "dateTime"), q);
      const [moneyIn, moneyOut] = [sum(rows, (r) => r.moneyIn), sum(rows, (r) => r.moneyOut)];
      return { ...cur, data, pagination: meta, summary: all ? { totalAmount: sum(rows, (r) => r.total), totalReceivePaid: sum(rows, (r) => r.receivePaid), totalBalance: sum(rows, (r) => r.balance) } : { totalMoneyIn: moneyIn, totalMoneyOut: moneyOut, balance: r2(moneyIn - moneyOut) } };
    }
    case "profit-loss": {
      const pick = (rows: Row[], key: string) => calc(rows).filter((d) => inRange(d[key], range));
      const [s, sr, p, pr] = [pick(db.sales, "invoiceDate"), pick(db.salesReturns, "returnDate"), pick(db.purchases, "invoiceDate"), pick(db.purchaseReturns, "returnDate")];
      const net = (d: Row[]) => sum(d, (x) => x.c.totalAmount - x.c.taxAmount); const tax = (d: Row[]) => sum(d, (x) => x.c.taxAmount); const cost = (d: Row[]) => sum(d, (x) => sum(x.c.items as Row[], (i) => costOf(db, i)));
      /** Stock value at the end of a day, worked back from today's stock. */
      const stockAt = (day: string) => {
        const after = (rows: Row[], key: string) => calc(rows).filter((d) => dayOf(d[key]) > day);
        return r2(sum(db.products as Row[], (x) => num(x.stock) * num(x.purchasePrice)) + cost(after(db.sales, "invoiceDate")) - cost(after(db.salesReturns, "returnDate")) - net(after(db.purchases, "invoiceDate")) + net(after(db.purchaseReturns, "returnDate")));
      };
      const dayBefore = range.start === "0000" ? "0000" : dayOf(new Date(new Date(`${range.start}T12:00`).getTime() - 86400000).toISOString());
      const particulars = { sale: net(s), saleReturn: net(sr), purchase: net(p), purchaseReturn: net(pr), taxPayable: r2(tax(s) - tax(sr)), taxReceivable: r2(tax(p) - tax(pr)), openingStock: stockAt(dayBefore), closingStock: stockAt(range.end) };
      const grossProfit = r2(particulars.sale - particulars.saleReturn - particulars.purchase + particulars.purchaseReturn + particulars.closingStock - particulars.openingStock);
      const indirectExpenses = sum((db.expenses as Row[]).filter((e) => inRange(e.expenseDate, range)), (e) => e.amount);
      const netProfit = r2(grossProfit - indirectExpenses);
      return { ...cur, period: range, particulars, grossProfit, otherIncome: 0, indirectExpenses, netProfit, profitMargin: particulars.sale ? r2((netProfit / particulars.sale) * 100) : 0 };
    }
  }
  return undefined;
}
