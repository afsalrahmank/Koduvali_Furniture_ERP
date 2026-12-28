import { authenticatedFetch } from "@/lib/auth";

const BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").trim().replace(/\/+$/, "");

type GetToken = () => string | null;
type Params = Record<string, string | number | undefined | null>;

function buildUrl(path: string, params: Params): string {
  const url = new URL(`${BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "") url.searchParams.set(k, String(v));
  }
  return url.toString();
}

async function apiFetch<T>(url: string, getToken: GetToken): Promise<T> {
  const res = await authenticatedFetch(url, {}, getToken);
  if (!res.ok) throw new Error(`API ${res.status}: ${url}`);
  return res.json() as Promise<T>;
}

// ── Shared ──────────────────────────────────────────────────────────────
export interface FilterParams {
  filter?: string;
  start_date?: string;
  end_date?: string;
}

export interface InsightItem {
  type: string;
  color: "rose" | "teal" | "navy";
  text: string;
}

// ── Sales Intelligence ───────────────────────────────────────────────────
export interface SalesCustomer {
  id: string;
  name: string;
  tier: string;
  status: string;
  orders_done: number;
  total_qty: number;
  total_spent: number;
  avg_ticket_size: number;
  returns_count: number;
  times_returned: number;
  return_rate_pct: number;
  return_risk: string;
  monthly_spent: number[];
}

export interface SalesKpis {
  top_spender: { customer_id: string; name: string; total_spent: number };
  returning_customers_pct: number;
  repeat_buyer_count: number;
  avg_order_value: number;
  total_orders: number;
  product_return_rate_pct: number;
  total_items_returned: number;
}

export interface SalesCharts {
  spent_vs_qty: { customer_id: string; customer_name: string; total_qty: number; total_spent: number }[];
  return_incidents: { customer_id: string; customer_name: string; times_returned: number; returned_qty: number }[];
  tier_trends: {
    labels: string[];
    VIP: number[];
    Gold: number[];
    Silver: number[];
    Regular: number[];
  };
}

export interface SalesParams extends FilterParams {
  q?: string;
  tier?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export const salesApi = {
  customers: (gt: GetToken, p: SalesParams = {}) =>
    apiFetch<{ total_count: number; customers: SalesCustomer[] }>(
      buildUrl("/intelligence/sales/customers", p as Params), gt),
  kpis: (gt: GetToken, p: SalesParams = {}) =>
    apiFetch<SalesKpis>(buildUrl("/intelligence/sales/kpis", p as Params), gt),
  insights: (gt: GetToken, p: SalesParams = {}) =>
    apiFetch<{ insights: InsightItem[] }>(buildUrl("/intelligence/sales/insights", p as Params), gt),
  charts: (gt: GetToken, p: SalesParams = {}) =>
    apiFetch<SalesCharts>(buildUrl("/intelligence/sales/charts", p as Params), gt),
};

// ── Staff Intelligence ───────────────────────────────────────────────────
export interface StaffEmployee {
  id: string;
  name: string;
  role: string;
  attendance_rate: number;
  days_present: number;
  late_days: number;
  overtime_hours: number;
  invoices_generated: number;
  sales_revenue_brought: number;
  profit_brought: number;
  performer_tier: string;
  performance_score: number;
  monthly_sales: number[];
}

export interface StaffKpis {
  active_team_count: number;
  top_seller: { employee_id: string; name: string; revenue: number; attendance_rate: number };
  avg_attendance_pct: number;
  avg_late_days_per_month: number;
  total_invoices: number;
  avg_invoice_value: number;
  total_revenue: number;
  total_overtime_hours: number;
}

export interface StaffCharts {
  attendance_vs_revenue: {
    labels: string[];
    attendance_rate: number[];
    revenue_brought: number[];
  };
  monthly_sales_trends: {
    labels: string[];
    top_employees: { employee_id: string; name: string; data: number[] }[];
  };
}

export interface StaffParams extends FilterParams {
  q?: string;
  page?: number;
  limit?: number;
}

export const staffApi = {
  employees: (gt: GetToken, p: StaffParams = {}) =>
    apiFetch<{ total_count: number; employees: StaffEmployee[] }>(
      buildUrl("/intelligence/staff/employees", p as Params), gt),
  kpis: (gt: GetToken, p: StaffParams = {}) =>
    apiFetch<StaffKpis>(buildUrl("/intelligence/staff/kpis", p as Params), gt),
  insights: (gt: GetToken, p: StaffParams = {}) =>
    apiFetch<{ insights: InsightItem[] }>(buildUrl("/intelligence/staff/insights", p as Params), gt),
  charts: (gt: GetToken, p: StaffParams = {}) =>
    apiFetch<StaffCharts>(buildUrl("/intelligence/staff/charts", p as Params), gt),
};

// ── Purchase Intelligence ────────────────────────────────────────────────
export interface PurchaseProductItem {
  id: string;
  name: string;
  brand: string;
  category: string;
  sku: string;
  barcode: string;
  hsn: string;
  stock_qty: number;
  avg_daily_sale: number;
  confidence_score: number;
  velocity: string;
  last_purchase_date: string;
  last_sale_date: string;
}

export interface ProductVariant   { name: string; profit_contribution_pct: number; sold_qty: number }
export interface ProductSize      { name: string; sold: number; recommendation: string }
export interface ProductColor     { name: string; hex: string; sold: number; revenue: number; profit: number }
export interface ProductVendor    {
  vendor_id: string; name: string; purchased_qty: number; cost: number;
  sales: number; profit: number; roi_pct: number; margin_pct: number;
  last_purchase_date: string; is_best: boolean;
}
export interface PurchaseHistoryEntry { date: string; vendor: string; qty: number; cost_per_unit: number; total_value: number; invoice_no: string }
export interface SalesHistoryEntry    { date: string; qty: number; revenue: number; profit: number }

export interface PurchaseProductDetail extends PurchaseProductItem {
  variants: ProductVariant[];
  sizes: ProductSize[];
  colors: ProductColor[];
  vendors: ProductVendor[];
  purchase_history: PurchaseHistoryEntry[];
  sales_history: SalesHistoryEntry[];
  insights: string[];
}

export interface PurchaseKpis {
  stock_on_hand: number;
  stock_value: number;
  total_units_sold: number;
  total_units_purchased: number;
  total_revenue: number;
  avg_margin_pct: number;
  total_profit: number;
  roi_pct: number;
}

export interface ReorderData {
  product_id: string;
  current_stock: number;
  avg_daily_sale: number;
  days_remaining: number;
  stock_out_date: string;
  vendor_lead_time_days: number;
  recommended_order_by_date: string;
  recommended_order_qty: number;
  confidence_score: number;
  confidence_label: string;
  decision: string;
  decision_class: "buy" | "monitor" | "avoid";
  preferred_vendor: { vendor_id: string; name: string; margin_pct: number; roi_pct: number } | null;
  expected_margin_pct: number;
  stock_coverage_pct: number;
  coverage_status: string;
  reasoning: string[];
}

export interface StockAlertItem {
  id: string;
  name: string;
  brand: string;
  stock_qty: number;
  avg_daily_sale?: number;
  last_sale_date?: string;
}

export interface StockAlerts {
  slow_moving: StockAlertItem[];
  dead_stock: StockAlertItem[];
}

export interface PurchaseCharts {
  sales_vs_purchase?: { labels: string[]; purchased_qty: number[]; sold_qty: number[] };
  revenue_trend?: { labels: string[]; revenue: number[] };
  profit_trend?: { labels: string[]; gross_profit: number[]; net_profit: number[] };
  demand_analysis?: { labels: string[]; sales_qty: number[] };
  variant_profitability?: { name: string; profit_contribution_pct: number }[];
}

export interface PurchaseParams extends FilterParams {
  q?: string;
  brand?: string;
  velocity?: string;
  category?: string;
  product_id?: string;
  page?: number;
  limit?: number;
}

export const purchaseApi = {
  products: (gt: GetToken, p: PurchaseParams = {}) =>
    apiFetch<{ total_count: number; products: PurchaseProductItem[] }>(
      buildUrl("/intelligence/purchase/products", p as Params), gt),
  productDetail: (gt: GetToken, productId: string, p: PurchaseParams = {}) =>
    apiFetch<PurchaseProductDetail>(
      buildUrl(`/intelligence/purchase/products/${productId}`, p as Params), gt),
  brandDetail: (gt: GetToken, brandName: string, p: PurchaseParams = {}) =>
    apiFetch<PurchaseProductDetail>(
      buildUrl(`/intelligence/purchase/brands/${encodeURIComponent(brandName)}`, p as Params), gt),
  kpis: (gt: GetToken, p: PurchaseParams = {}) =>
    apiFetch<PurchaseKpis>(buildUrl("/intelligence/purchase/kpis", p as Params), gt),
  reorder: (gt: GetToken, productId: string, p: PurchaseParams = {}) =>
    apiFetch<ReorderData>(
      buildUrl(`/intelligence/purchase/reorder/${productId}`, p as Params), gt),
  stockAlerts: (gt: GetToken, p: PurchaseParams = {}) =>
    apiFetch<StockAlerts>(buildUrl("/intelligence/purchase/stock-alerts", p as Params), gt),
  charts: (gt: GetToken, productId: string, p: PurchaseParams = {}) =>
    apiFetch<PurchaseCharts>(
      buildUrl(`/intelligence/purchase/charts/${productId}`, p as Params), gt),
};
