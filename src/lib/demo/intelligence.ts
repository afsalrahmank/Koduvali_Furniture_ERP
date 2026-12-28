import { computeDoc, num, r2 } from "./calc";
import { costOf, live, partyName, sum } from "./books";
import { dayOf, inRange, matches, paginate, type Query, rangeOf } from "./query";
import type { DemoDb, Row } from "./seed";

const DAY = 86400000;
const monthKey = (v: string) => dayOf(v).slice(0, 7);
/** The last `n` calendar months, oldest first. */
const months = (n: number) => Array.from({ length: n }, (_, i) => {
  const now = new Date(); const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
  return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleString("en-IN", { month: "short" }) };
});
const pct = (a: number, b: number) => (b ? r2((a / b) * 100) : 0);
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const withCalc = (rows: Row[]) => live(rows).map((d) => ({ ...d, c: computeDoc(d) }) as Row);
const profitOf = (db: DemoDb, d: Row) => r2(d.c.totalAmount - d.c.taxAmount - sum(d.c.items as Row[], (i) => costOf(db, i)));

function sales(db: DemoDb, part: string, q: Query): unknown {
  const range = rangeOf(q, "month");
  const all = withCalc(db.sales); const bills = all.filter((s) => inRange(s.invoiceDate, range));
  const returns = withCalc(db.salesReturns).filter((s) => inRange(s.returnDate, range));
  const m12 = months(12);
  const tierOf = (spent: number) => (spent >= 150000 ? "VIP" : spent >= 90000 ? "Gold" : spent >= 40000 ? "Silver" : "Regular");
  const customers = (db.customers as Row[]).map((c) => {
    const life = all.filter((s) => s.customerId === c.id); const mine = bills.filter((s) => s.customerId === c.id); const back = returns.filter((s) => s.customerId === c.id);
    const spent = sum(mine, (s) => s.c.totalAmount); const qty = sum(mine, (s) => sum(s.c.items as Row[], (i) => i.quantity)); const rq = sum(back, (s) => sum(s.c.items as Row[], (i) => i.quantity)); const rate = pct(rq, qty);
    const lastDay = life.map((s) => s.invoiceDate as string).sort().pop(); const idle = lastDay ? (Date.now() - new Date(lastDay).getTime()) / DAY : 999;
    return { id: c.id, name: c.customerName, tier: tierOf(sum(life, (s) => s.c.totalAmount)), status: idle > 60 ? "At Risk" : "Active", orders_done: mine.length, total_qty: qty, total_spent: spent, avg_ticket_size: mine.length ? r2(spent / mine.length) : 0, returns_count: rq, times_returned: back.length, return_rate_pct: rate, return_risk: rate > 20 ? "High" : rate > 8 ? "Medium" : "Low", monthly_spent: m12.map((m) => sum(life.filter((s) => monthKey(s.invoiceDate) === m.key), (s) => s.c.totalAmount)) };
  }).filter((c) => c.orders_done && matches(q.q, c.name) && (!q.tier || q.tier === "all" || c.tier === q.tier) && (!q.status || q.status === "all" || c.status === q.status)).sort((a, b) => b.total_spent - a.total_spent);
  const top = customers[0]; const repeat = customers.filter((c) => all.filter((s) => s.customerId === c.id).length > 1); const spent = sum(customers, (c) => c.total_spent); const orders = sum(customers, (c) => c.orders_done); const returned = sum(customers, (c) => c.returns_count);
  if (part === "customers") { const p = paginate(customers, q, 100); return { total_count: customers.length, customers: p.data }; }
  if (part === "kpis") return { top_spender: { customer_id: top?.id || "", name: top?.name || "—", total_spent: top?.total_spent || 0 }, returning_customers_pct: pct(repeat.length, customers.length), repeat_buyer_count: repeat.length, avg_order_value: orders ? r2(spent / orders) : 0, total_orders: orders, product_return_rate_pct: pct(returned, sum(customers, (c) => c.total_qty)), total_items_returned: returned };
  if (part === "insights") return { insights: top ? [
    { type: "top", color: "teal", text: `${top.name} is the top customer with ${inr(top.total_spent)} of purchases.` },
    { type: "repeat", color: "navy", text: `${repeat.length} of ${customers.length} customers have bought more than once.` },
    { type: "returns", color: "rose", text: returned ? `${returned} items were returned in this period.` : "No items were returned in this period." },
  ] : [] };
  if (part === "charts") {
    const m6 = months(6); const trend = (t: string) => m6.map((m, i) => sum(customers.filter((c) => c.tier === t), (c) => c.monthly_spent[6 + i]));
    return { spent_vs_qty: customers.map((c) => ({ customer_id: c.id, customer_name: c.name, total_qty: c.total_qty, total_spent: c.total_spent })), return_incidents: customers.filter((c) => c.times_returned).map((c) => ({ customer_id: c.id, customer_name: c.name, times_returned: c.times_returned, returned_qty: c.returns_count })), tier_trends: { labels: m6.map((m) => m.label), VIP: trend("VIP"), Gold: trend("Gold"), Silver: trend("Silver"), Regular: trend("Regular") } };
  }
  return undefined;
}

function staff(db: DemoDb, part: string, q: Query): unknown {
  const range = rangeOf(q, "month"); const all = withCalc(db.sales); const m12 = months(12);
  const rows = (db.employees as Row[]).map((e, i) => {
    const life = all.filter((s) => s.salesmanId === e.id); const mine = life.filter((s) => inRange(s.invoiceDate, range)); const revenue = sum(mine, (s) => s.c.totalAmount); const rate = [97, 94, 88, 92, 96][i % 5];
    return { id: e.id, name: e.name, role: e.jobTitle || "Staff", attendance_rate: rate, days_present: Math.round((26 * rate) / 100), late_days: [0, 1, 3, 1, 0][i % 5], overtime_hours: [12, 8, 4, 6, 2][i % 5], invoices_generated: mine.length, sales_revenue_brought: revenue, profit_brought: sum(mine, (s) => profitOf(db, s)), performer_tier: "", performance_score: 0, monthly_sales: m12.map((m) => sum(life.filter((s) => monthKey(s.invoiceDate) === m.key), (s) => s.c.totalAmount)) };
  });
  const max = Math.max(1, ...rows.map((r) => r.sales_revenue_brought));
  rows.forEach((r) => { r.performance_score = Math.round((r.sales_revenue_brought / max) * 70 + r.attendance_rate * 0.3); r.performer_tier = r.performance_score >= 80 ? "Top Performer" : r.performance_score >= 50 ? "Good" : "Average"; });
  const list = rows.filter((r) => matches(q.q, r.name, r.role)).sort((a, b) => b.sales_revenue_brought - a.sales_revenue_brought);
  const top = list[0]; const n = Math.max(1, list.length); const invoices = sum(list, (r) => r.invoices_generated); const revenue = sum(list, (r) => r.sales_revenue_brought);
  if (part === "employees") return { total_count: list.length, employees: paginate(list, q, 100).data };
  if (part === "kpis") return { active_team_count: list.length, top_seller: { employee_id: top?.id || "", name: top?.name || "—", revenue: top?.sales_revenue_brought || 0, attendance_rate: top?.attendance_rate || 0 }, avg_attendance_pct: r2(sum(list, (r) => r.attendance_rate) / n), avg_late_days_per_month: r2(sum(list, (r) => r.late_days) / n), total_invoices: invoices, avg_invoice_value: invoices ? r2(revenue / invoices) : 0, total_revenue: revenue, total_overtime_hours: sum(list, (r) => r.overtime_hours) };
  if (part === "insights") return { insights: top ? [{ type: "top", color: "teal", text: `${top.name} leads the team with ${inr(top.sales_revenue_brought)} in sales.` }, { type: "volume", color: "navy", text: `The team made ${invoices} invoices in this period.` }] : [] };
  if (part === "charts") return { attendance_vs_revenue: { labels: list.map((r) => r.name), attendance_rate: list.map((r) => r.attendance_rate), revenue_brought: list.map((r) => r.sales_revenue_brought) }, monthly_sales_trends: { labels: m12.map((m) => m.label), top_employees: list.slice(0, 3).map((r) => ({ employee_id: r.id, name: r.name, data: r.monthly_sales })) } };
  return undefined;
}

function purchase(db: DemoDb, part: string, arg: string, q: Query): unknown {
  const range = rangeOf(q, "month"); const soldBills = withCalc(db.sales); const boughtBills = withCalc(db.purchases); const since = Date.now() - 90 * DAY;
  const name = (list: Row[], id: string, key: string) => list.find((x) => x.id === id)?.[key] || "";
  type Move = { doc: Row; i: Row };
  const moves = (bills: Row[], ids: string[]): Move[] => bills.flatMap((doc) => (doc.c.items as Row[]).filter((i) => ids.includes(i.productId)).map((i) => ({ doc, i }))).sort((a, b) => b.doc.invoiceDate.localeCompare(a.doc.invoiceDate));
  const qty = (m: Move[]) => sum(m, (x) => x.i.quantity); const revenueOf = (m: Move[]) => sum(m, (x) => x.i.totalAmount - x.i.taxAmount); const costSum = (m: Move[]) => sum(m, (x) => costOf(db, x.i));
  const within = (m: Move[]) => m.filter((x) => inRange(x.doc.invoiceDate, range));
  const product = (p: Row) => {
    const s = moves(soldBills, [p.id]); const b = moves(boughtBills, [p.id]); const daily = r2(qty(s.filter((x) => new Date(x.doc.invoiceDate).getTime() >= since)) / 90);
    return { id: p.id, name: p.itemName, brand: name(db.brands, p.brandId, "brandName"), category: name(db.categories, p.categoryId, "categoryName"), sku: p.productCode, barcode: p.barcode || "", hsn: p.hsnCode || "", stock_qty: num(p.stock), avg_daily_sale: daily, confidence_score: Math.min(95, 55 + s.length * 3), velocity: daily >= 0.1 ? "Fast Moving" : daily >= 0.04 ? "Medium Moving" : "Slow Moving", last_purchase_date: dayOf(b[0]?.doc.invoiceDate), last_sale_date: dayOf(s[0]?.doc.invoiceDate) };
  };
  const products = db.products as Row[];
  const detail = (ids: string[], head: Row) => {
    const s = moves(soldBills, ids); const b = moves(boughtBills, ids); const total = qty(s);
    const share = (parts: [string, number][]) => parts.map(([n, f]) => ({ name: n, sold: Math.round(total * f), profit_contribution_pct: Math.round(f * 100), sold_qty: Math.round(total * f) }));
    const profit = r2(revenueOf(s) - costSum(s));
    const vendorIds = [...new Set(b.map((x) => x.doc.vendorId as string))];
    const vendors = vendorIds.map((v) => { const mine = b.filter((x) => x.doc.vendorId === v); const q0 = qty(mine); const cost = sum(mine, (x) => x.i.totalAmount - x.i.taxAmount); const f = q0 / Math.max(1, qty(b)); const sale = r2(revenueOf(s) * f); const pr = r2(profit * f); return { vendor_id: v, name: partyName(db, { vendorId: v }), purchased_qty: q0, cost, sales: sale, profit: pr, roi_pct: pct(pr, cost), margin_pct: pct(pr, sale), last_purchase_date: dayOf(mine[0].doc.invoiceDate), is_best: false }; }).sort((x, y) => y.profit - x.profit);
    if (vendors[0]) vendors[0].is_best = true;
    return {
      ...head, variants: share([["Teak Finish", 0.5], ["Walnut", 0.3], ["White", 0.2]]).map((x) => ({ name: x.name, profit_contribution_pct: x.profit_contribution_pct, sold_qty: x.sold_qty })), sizes: share([["Standard", 0.7], ["Large", 0.3]]).map((x, i) => ({ name: x.name, sold: x.sold, recommendation: i ? "Hold" : "Restock" })),
      colors: share([["Brown", 0.5], ["Grey", 0.3], ["White", 0.2]]).map((x, i) => ({ name: x.name, hex: ["#8B5E3C", "#94A3B8", "#F1F5F9"][i], sold: x.sold, revenue: r2((revenueOf(s) * x.profit_contribution_pct) / 100), profit: r2((profit * x.profit_contribution_pct) / 100) })), vendors,
      purchase_history: b.slice(0, 20).map((x) => ({ date: dayOf(x.doc.invoiceDate), vendor: partyName(db, x.doc), qty: x.i.quantity, cost_per_unit: x.i.rate, total_value: x.i.totalAmount, invoice_no: x.doc.invoiceNumber })), sales_history: s.slice(0, 20).map((x) => ({ date: dayOf(x.doc.invoiceDate), qty: x.i.quantity, revenue: r2(x.i.totalAmount - x.i.taxAmount), profit: r2(x.i.totalAmount - x.i.taxAmount - costOf(db, x.i)) })),
      insights: [`${total} units sold so far for a profit of ${inr(profit)}.`, vendors[0] ? `${vendors[0].name} is the best supplier by profit.` : "No purchases recorded yet."],
    };
  };
  const brandIds = (b: string) => products.filter((p) => name(db.brands, p.brandId, "brandName") === b).map((p) => p.id);

  if (part === "products" && !arg) {
    const list = products.map(product).filter((p) => matches(q.q, p.name, p.sku, p.barcode, p.brand) && (!q.brand || q.brand === "all" || p.brand === q.brand) && (!q.category || q.category === "all" || p.category === q.category) && (!q.velocity || q.velocity === "all" || p.velocity === q.velocity));
    return { total_count: list.length, products: paginate(list, q, 100).data };
  }
  if (part === "products") { const p = products.find((x) => x.id === arg); return p && detail([p.id], product(p)); }
  if (part === "brands") {
    const items = products.filter((p) => brandIds(arg).includes(p.id)).map(product);
    return detail(items.map((p) => p.id), { ...(items[0] || {}), id: arg, name: arg, brand: arg, category: "All", sku: "", barcode: "", hsn: "", stock_qty: sum(items, (p) => p.stock_qty), avg_daily_sale: sum(items, (p) => p.avg_daily_sale) });
  }
  if (part === "kpis") {
    const ids = q.product_id ? [q.product_id] : q.brand && q.brand !== "all" ? brandIds(q.brand) : products.map((p) => p.id);
    const mine = products.filter((p) => ids.includes(p.id)); const s = within(moves(soldBills, ids)); const revenue = revenueOf(s); const cost = costSum(s);
    return { stock_on_hand: sum(mine, (p) => p.stock), stock_value: sum(mine, (p) => Math.max(0, num(p.stock)) * num(p.purchasePrice)), total_units_sold: qty(s), total_units_purchased: qty(within(moves(boughtBills, ids))), total_revenue: revenue, avg_margin_pct: pct(revenue - cost, revenue), total_profit: r2(revenue - cost), roi_pct: pct(revenue - cost, cost) };
  }
  if (part === "stock-alerts") {
    const slow = products.map(product).filter((p) => p.stock_qty > 0 && p.velocity === "Slow Moving"); const row = (p: ReturnType<typeof product>) => ({ id: p.id, name: p.name, brand: p.brand, stock_qty: p.stock_qty, avg_daily_sale: p.avg_daily_sale, last_sale_date: p.last_sale_date });
    return { slow_moving: slow.filter((p) => p.avg_daily_sale > 0).map(row), dead_stock: slow.filter((p) => !p.avg_daily_sale).map(row) };
  }
  if (part === "reorder") {
    const p = products.find((x) => x.id === arg); if (!p) return undefined;
    const info = product(p); const daily = info.avg_daily_sale; const left = daily ? Math.max(0, Math.round(info.stock_qty / daily)) : 999; const lead = 7; const want = Math.max(0, Math.ceil(Math.max(num(p.minQty) * 2, daily * 45) - info.stock_qty)); const buy = info.stock_qty <= num(p.minQty) || left <= lead * 2;
    const best = detail([p.id], {}).vendors[0]; const day = (n: number) => dayOf(new Date(Date.now() + n * DAY).toISOString()); const cls = buy ? "buy" : daily ? "monitor" : "avoid"; const cover = Math.min(100, Math.round((info.stock_qty / Math.max(1, num(p.minQty) * 2)) * 100));
    return { product_id: p.id, current_stock: info.stock_qty, avg_daily_sale: daily, days_remaining: left, stock_out_date: day(Math.min(left, 365)), vendor_lead_time_days: lead, recommended_order_by_date: day(Math.max(0, Math.min(left, 365) - lead)), recommended_order_qty: buy ? Math.max(1, want) : 0, confidence_score: info.confidence_score, confidence_label: info.confidence_score > 75 ? "High" : "Medium", decision: { buy: "Buy Now", monitor: "Monitor", avoid: "Do Not Buy" }[cls], decision_class: cls, preferred_vendor: best ? { vendor_id: best.vendor_id, name: best.name, margin_pct: best.margin_pct, roi_pct: best.roi_pct } : null, expected_margin_pct: pct(num(p.salePrice) / 1.18 - num(p.purchasePrice), num(p.salePrice) / 1.18), stock_coverage_pct: cover, coverage_status: cover >= 60 ? "Healthy" : "Low", reasoning: [`${info.stock_qty} in stock against a minimum of ${num(p.minQty)}.`, daily ? `Sells about ${daily} a day, so stock lasts around ${left} days.` : "No sales in the last 90 days."] };
  }
  if (part === "charts") {
    const ids = products.some((p) => p.id === arg) ? [arg] : brandIds(arg); const m = months(6); const s = moves(soldBills, ids); const b = moves(boughtBills, ids); const labels = m.map((x) => x.label);
    const per = (list: Move[], f: (m: Move[]) => number) => m.map((x) => f(list.filter((y) => monthKey(y.doc.invoiceDate) === x.key))); const gross = per(s, (x) => r2(revenueOf(x) - costSum(x)));
    return { sales_vs_purchase: { labels, purchased_qty: per(b, qty), sold_qty: per(s, qty) }, revenue_trend: { labels, revenue: per(s, revenueOf) }, profit_trend: { labels, gross_profit: gross, net_profit: gross.map((g) => r2(g * 0.85)) }, demand_analysis: { labels, sales_qty: per(s, qty) }, variant_profitability: [{ name: "Teak Finish", profit_contribution_pct: 50 }, { name: "Walnut", profit_contribution_pct: 30 }, { name: "White", profit_contribution_pct: 20 }] };
  }
  return undefined;
}

export function intelligence(db: DemoDb, path: string[], q: Query): unknown {
  const [area, part, arg = ""] = path;
  if (area === "sales") return sales(db, part, q);
  if (area === "staff") return staff(db, part, q);
  if (area === "purchase") return purchase(db, part, arg, q);
  return undefined;
}
