"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import { Chart, registerables } from "chart.js";
import { Search, User, Award, ArrowUpRight, ShieldAlert, Sparkles } from "lucide-react";
import { useAuthContext } from "@/context/AuthContext";
import { salesApi, SalesCustomer, SalesKpis, SalesCharts, InsightItem } from "../intelligenceApi";
import "../intelligence.css";

Chart.register(...registerables);

const TIER_COLORS: Record<string, string> = {
  VIP: "#4F46E5",
  Gold: "#F4A261",
  Silver: "#10B981",
  Regular: "#0F172A",
};

export default function SalesIntelligencePage() {
  const { getAccessToken, isInitialized } = useAuthContext();

  const [searchQuery, setSearchQuery]     = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeFilter, setActiveFilter]   = useState("month");
  const [customStart, setCustomStart]     = useState("2026-05-01");
  const [customEnd, setCustomEnd]         = useState("2026-06-01");
  const [isAnalyzing, setIsAnalyzing]     = useState(true);

  const [customers, setCustomers]         = useState<SalesCustomer[]>([]);
  const [kpis, setKpis]                   = useState<SalesKpis | null>(null);
  const [insights, setInsights]             = useState<InsightItem[]>([]);
  const [apiCharts, setApiCharts]         = useState<SalesCharts | null>(null);

  const searchInputRef  = useRef<HTMLInputElement>(null);
  const searchTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chartInstances  = useRef<{ [k: string]: Chart | null }>({
    customerSpentQty: null,
    customerReturns: null,
    customerTiers: null,
  });

  // ⌘K / Ctrl+K
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => setDebouncedQuery(val), 300);
  };

  const selectSuggestion = (q: string) => {
    setSearchQuery(q);
    setDebouncedQuery(q);
  };

  const fetchAll = useCallback(async () => {
    if (!isInitialized) return;
    setIsAnalyzing(true);

    const params = {
      filter: activeFilter,
      q: debouncedQuery || undefined,
      ...(activeFilter === "custom" ? { start_date: customStart, end_date: customEnd } : {}),
    };

    try {
      const [cRes, kRes, iRes, chRes] = await Promise.all([
        salesApi.customers(getAccessToken, { ...params, limit: 100 }),
        salesApi.kpis(getAccessToken, params),
        salesApi.insights(getAccessToken, params),
        salesApi.charts(getAccessToken, params),
      ]);
      setCustomers(cRes.customers ?? []);
      setKpis(kRes);
      setInsights(iRes.insights ?? []);
      setApiCharts(chRes);
    } catch (err) {
      console.error("Sales intelligence error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  }, [isInitialized, activeFilter, debouncedQuery, customStart, customEnd, getAccessToken]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Charts — re-render whenever API chart data changes
  useEffect(() => {
    if (!apiCharts) return;
    Chart.defaults.font.family = "DM Sans";

    const safeDestroy = (name: string) => {
      chartInstances.current[name]?.destroy();
      chartInstances.current[name] = null;
    };

    // Scatter: spend vs qty
    safeDestroy("customerSpentQty");
    const sqEl = document.getElementById("chartCustomerSpentQty") as HTMLCanvasElement | null;
    if (sqEl) {
      const ctx = sqEl.getContext("2d");
      if (ctx) {
        chartInstances.current.customerSpentQty = new Chart(ctx, {
          type: "scatter",
          data: {
            datasets: [{
              label: "Spent vs Quantity",
              data: (apiCharts.spent_vs_qty ?? []).map((p) => ({ x: p.total_qty, y: p.total_spent, label: p.customer_name })),
              backgroundColor: "#4F46E5",
              pointRadius: 8,
              pointHoverRadius: 10,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: (ctx) => {
                    const dp = ctx.dataset.data[ctx.dataIndex] as unknown as { label: string };
                    const r = ctx.raw as { x: number; y: number };
                    return `${dp?.label}: Qty ${r.x}, Spent ₹${r.y.toLocaleString()}`;
                  },
                },
              },
            },
            scales: {
              x: { title: { display: true, text: "Purchased Qty (Units)" }, grid: { display: false } },
              y: { title: { display: true, text: "Total Spent (₹)" }, grid: { color: "#f1f5f9" } },
            },
          },
        });
      }
    }

    // Bar: return incidents
    safeDestroy("customerReturns");
    const retEl = document.getElementById("chartCustomerReturns") as HTMLCanvasElement | null;
    if (retEl) {
      const ctx = retEl.getContext("2d");
      if (ctx) {
        chartInstances.current.customerReturns = new Chart(ctx, {
          type: "bar",
          data: {
            labels: (apiCharts.return_incidents ?? []).map((p) => p.customer_name),
            datasets: [
              { label: "Times Returned",    data: (apiCharts.return_incidents ?? []).map((p) => p.times_returned), backgroundColor: "#F4A261" },
              { label: "Returned Quantity", data: (apiCharts.return_incidents ?? []).map((p) => p.returned_qty),   backgroundColor: "#0F172A" },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              x: { grid: { display: false } },
              y: { grid: { color: "#f1f5f9" } },
            },
          },
        });
      }
    }

    // Line: tier spend trends
    safeDestroy("customerTiers");
    const tiersEl = document.getElementById("chartCustomerTiers") as HTMLCanvasElement | null;
    if (tiersEl) {
      const ctx = tiersEl.getContext("2d");
      if (ctx) {
        chartInstances.current.customerTiers = new Chart(ctx, {
          type: "line",
          data: {
            labels: apiCharts.tier_trends?.labels ?? [],
            datasets: (["VIP", "Gold", "Silver", "Regular"] as const)
              .filter((tier) => (apiCharts.tier_trends?.[tier]?.length ?? 0) > 0)
              .map((tier) => ({
                label: `${tier} Spend`,
                data: apiCharts.tier_trends?.[tier] ?? [],
                borderColor: TIER_COLORS[tier],
                borderWidth: 2,
                fill: false,
                tension: 0.2,
              })),
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              x: { grid: { display: false } },
              y: { grid: { color: "#f1f5f9" } },
            },
          },
        });
      }
    }

    return () => {
      safeDestroy("customerSpentQty");
      safeDestroy("customerReturns");
      safeDestroy("customerTiers");
    };
  }, [apiCharts]);

  return (
    <DashboardLayout>
      <DashboardHeader />

      <div className="flex flex-col gap-6 pb-6 overflow-x-hidden">
        {/* Header */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-[26px] font-bold text-[#0F172A]">Sales &amp; Customer Intelligence</h2>
            <div className="flex items-center gap-[3px] flex-wrap">
              {["today", "week", "month", "quarter", "year", "custom"].map((f) => (
                <button
                  key={f}
                  onClick={() => setActiveFilter(f)}
                  className={`intel-filter-btn ${activeFilter === f ? "active" : ""}`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>
          {activeFilter === "custom" && (
            <div className="intel-custom-range-picker">
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
              <span>to</span>
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
            </div>
          )}
        </div>

        {/* Search */}
        <div className="intel-search-wrapper">
          <div className="intel-search-container">
            <Search className="intel-search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              className="intel-search-input"
              placeholder="Search customers by name, tier (VIP, Gold, etc.) or status..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
            <span className="intel-search-badge">⌘K</span>
          </div>
          <div className="intel-search-suggestions">
            <span className="intel-suggestion-label">Filter Tiers:</span>
            {["VIP", "Gold", "Silver", "Regular", "Active", "At Risk"].map((tag) => (
              <button key={tag} onClick={() => selectSuggestion(tag)} className="intel-suggestion-tag">
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="intel-grid">
          {!isAnalyzing && customers.length === 0 ? (
            <div className="intel-empty-state">
              <Search className="intel-empty-state-icon" />
              <span className="intel-empty-state-title">No customers found for &ldquo;{searchQuery}&rdquo;</span>
              <span className="intel-empty-state-sub">Try a different name, tier (VIP, Gold) or status</span>
            </div>
          ) : (
            <>
              {/* Insights */}
              <div className="col-span-12 flex items-center gap-2" style={{ marginBottom: "-10px" }}>
                <Sparkles className="w-5 h-5" style={{ color: "#4F46E5" }} />
                <h3 className="text-[17px] font-bold text-[#1E293B] font-dm-sans tracking-tight">Customer &amp; Sales Insights</h3>
              </div>

              {isAnalyzing ? (
                <>
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="intel-insight-card col-span-12 md:col-span-4">
                      <div className="intel-insight-bar gray animate-pulse" />
                      <div className="intel-insight-content-wrapper" style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                        <div style={{ height: "10px", backgroundColor: "#F3F4F6", borderRadius: "4px", width: "90%" }} />
                        <div style={{ height: "10px", backgroundColor: "#F3F4F6", borderRadius: "4px", width: "70%" }} />
                      </div>
                    </div>
                  ))}
                </>
              ) : (
                <>
                  {insights.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="intel-insight-card col-span-12 md:col-span-4">
                      <div className={`intel-insight-bar ${item.color}`} />
                      <div className="intel-insight-content-wrapper">
                        <div className="intel-insight-content-text">{item.text}</div>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {/* KPIs */}
              <div className="intel-kpi-row col-span-12">
                <div className="intel-kpi-card purple">
                  <div className="intel-kpi-icon-wrapper"><User className="w-6 h-6" /></div>
                  <div className="intel-kpi-data">
                    <span className="intel-kpi-title">Top Spender</span>
                    <span className="intel-kpi-value text-base">{kpis?.top_spender?.name ?? "—"}</span>
                    <span className="intel-kpi-sub-text">Spent: ₹{(kpis?.top_spender?.total_spent ?? 0).toLocaleString()}</span>
                  </div>
                </div>
                <div className="intel-kpi-card green">
                  <div className="intel-kpi-icon-wrapper"><Award className="w-6 h-6" /></div>
                  <div className="intel-kpi-data">
                    <span className="intel-kpi-title">Returning Customers</span>
                    <span className="intel-kpi-value">{kpis?.returning_customers_pct ?? 0}%</span>
                    <span className="intel-kpi-sub-text">{kpis?.repeat_buyer_count ?? 0} Repeat Buyers</span>
                  </div>
                </div>
                <div className="intel-kpi-card orange">
                  <div className="intel-kpi-icon-wrapper"><ArrowUpRight className="w-6 h-6" /></div>
                  <div className="intel-kpi-data">
                    <span className="intel-kpi-title">Average Order Value</span>
                    <span className="intel-kpi-value">₹{(kpis?.avg_order_value ?? 0).toLocaleString()}</span>
                    <span className="intel-kpi-sub-text">Orders: {(kpis?.total_orders ?? 0).toLocaleString()} Invoices</span>
                  </div>
                </div>
                <div className="intel-kpi-card red">
                  <div className="intel-kpi-icon-wrapper"><ShieldAlert className="w-6 h-6" /></div>
                  <div className="intel-kpi-data">
                    <span className="intel-kpi-title">Product Return Rate</span>
                    <span className="intel-kpi-value">{kpis?.product_return_rate_pct ?? 0}%</span>
                    <span className="intel-kpi-sub-text">{(kpis?.total_items_returned ?? 0).toLocaleString()} Items Returned</span>
                  </div>
                </div>
              </div>

              {/* Charts */}
              <div className="intel-charts-grid-row-2 col-span-12">
                <div className="intel-card intel-chart-card">
                  <div className="intel-card-header"><h3 className="intel-card-title">Customer Spent vs. Quantity</h3></div>
                  <div className="intel-chart-container"><canvas id="chartCustomerSpentQty"></canvas></div>
                </div>
                <div className="intel-card intel-chart-card">
                  <div className="intel-card-header"><h3 className="intel-card-title">Customer Return Incidents</h3></div>
                  <div className="intel-chart-container"><canvas id="chartCustomerReturns"></canvas></div>
                </div>
                <div className="intel-card intel-chart-card">
                  <div className="intel-card-header"><h3 className="intel-card-title">Spends by Customer Tiers</h3></div>
                  <div className="intel-chart-container"><canvas id="chartCustomerTiers"></canvas></div>
                </div>
              </div>

              {/* Customer Leaderboard */}
              <div className="intel-card intel-table-card col-span-12 xl:col-span-8">
                <div className="intel-card-header"><h3 className="intel-card-title">Customer Leaderboard</h3></div>
                <div className="intel-table-wrapper">
                  <table className="intel-dashboard-table">
                    <thead>
                      <tr>
                        <th>Customer Name</th>
                        <th>Customer Tier</th>
                        <th className="text-right">Total Bills</th>
                        <th className="text-right">Quantity Purchased</th>
                        <th className="text-right">Total Spent (₹)</th>
                        <th className="text-right">Average Order (₹)</th>
                        <th className="text-right">Returns</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.map((c, idx) => (
                          <tr key={c.id ?? idx}>
                            <td className="font-semibold">{c.name}</td>
                            <td><span className="intel-badge bg-[#eeebff] text-[#4f46e5]">{c.tier}</span></td>
                            <td className="text-right">{c.orders_done}</td>
                            <td className="text-right">{c.total_qty} Units</td>
                            <td className="text-right font-semibold text-green-600">₹{c.total_spent.toLocaleString()}</td>
                            <td className="text-right">₹{c.avg_ticket_size.toLocaleString()}</td>
                            <td className={`text-right font-semibold ${c.returns_count > 3 ? "text-red-500" : "text-gray-800"}`}>{c.returns_count}</td>
                            <td>
                              <span className={`intel-badge ${c.status === "Active" ? "bg-green-50 text-green-600 border border-green-200" : "bg-red-50 text-red-600 border border-red-200"}`}>
                                {c.status}
                              </span>
                            </td>
                          </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Return Details */}
              <div className="intel-card intel-table-card col-span-12 xl:col-span-4">
                <div className="intel-card-header"><h3 className="intel-card-title">Customer Return Details</h3></div>
                <div className="intel-table-wrapper">
                  <table className="intel-dashboard-table">
                    <thead>
                      <tr>
                        <th>Customer Name</th>
                        <th className="text-right">Returns</th>
                        <th className="text-right">Qty Returned</th>
                        <th className="text-right">Return Rate</th>
                        <th>Risk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.map((c, idx) => {
                        const riskCls = c.return_risk === "High" ? "text-red-500 font-semibold" : c.return_risk === "Medium" ? "text-amber-500 font-semibold" : "text-green-600";
                        return (
                          <tr key={c.id ?? idx}>
                            <td className="font-semibold">{c.name}</td>
                            <td className="text-right">{c.times_returned}×</td>
                            <td className="text-right">{c.returns_count} units</td>
                            <td className="text-right font-semibold">{c.return_rate_pct}%</td>
                            <td><span className={riskCls}>{c.return_risk}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
