"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import { Chart, registerables } from "chart.js";
import { Search, Sparkles, ArrowUpRight, Award, ShoppingCart, ChevronLeft, Package } from "lucide-react";
import { useAuthContext } from "@/context/AuthContext";
import {
  purchaseApi,
  PurchaseProductDetail,
  PurchaseKpis,
  ReorderData,
  StockAlerts,
  PurchaseCharts,
  PurchaseProductItem,
} from "../intelligenceApi";
import "../intelligence.css";

Chart.register(...registerables);

const INSIGHT_COLORS = ["rose", "teal", "navy"] as const;

export default function PurchaseIntelligencePage() {
  const { getAccessToken, isInitialized } = useAuthContext();

  const [searchQuery, setSearchQuery]         = useState("");
  const [activeFilter, setActiveFilter]       = useState("month");
  const [customStart, setCustomStart]         = useState("2026-05-01");
  const [customEnd, setCustomEnd]             = useState("2026-06-01");
  const [isBrandView, setIsBrandView]         = useState(false);
  const [currentBrandName, setCurrentBrandName] = useState("");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing]         = useState(false);

  // Landing list
  const [productList, setProductList]         = useState<PurchaseProductItem[]>([]);
  const [isListLoading, setIsListLoading]     = useState(false);

  const [detail, setDetail]                   = useState<PurchaseProductDetail | null>(null);
  const [kpis, setKpis]                       = useState<PurchaseKpis | null>(null);
  const [reorder, setReorder]                 = useState<ReorderData | null>(null);
  const [apiCharts, setApiCharts]             = useState<PurchaseCharts | null>(null);
  const [stockAlerts, setStockAlerts]         = useState<StockAlerts | null>(null);
  const [brandProducts, setBrandProducts]     = useState<PurchaseProductItem[]>([]);

  const searchInputRef    = useRef<HTMLInputElement>(null);
  const selectedProductIdRef = useRef<string | null>(null);
  useEffect(() => { selectedProductIdRef.current = selectedProductId; }, [selectedProductId]);
  const chartInstances = useRef<{ [key: string]: Chart | null }>({
    salesPurchase: null, revenue: null, profit: null, demand: null, profitability: null,
  });

  const isInDetailMode = selectedProductId !== null || isBrandView;

  // ⌘K / Ctrl+K
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); searchInputRef.current?.focus(); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  // ── Load product list ──
  const loadProductList = useCallback(async (filter: string) => {
    if (!isInitialized) return;
    setIsListLoading(true);
    try {
      const pRes = await purchaseApi.products(getAccessToken, { filter, limit: 25 });
      setProductList(pRes.products);
    } catch (err) {
      console.error("Product list error:", err);
    } finally {
      setIsListLoading(false);
    }
  }, [isInitialized, getAccessToken]);

  // ── Initial load ──
  const [initDone, setInitDone] = useState(false);
  useEffect(() => {
    if (!isInitialized || initDone) return;
    async function init() {
      try {
        const aRes = await purchaseApi.stockAlerts(getAccessToken);
        setStockAlerts(aRes);
      } catch (err) {
        console.error("Init error:", err);
      }
      setInitDone(true);
    }
    init();
  }, [isInitialized, getAccessToken, initDone]);

  // ── Reload list when filter changes (landing mode only) ──
  useEffect(() => {
    if (initDone && !isInDetailMode) {
      loadProductList(activeFilter);
    }
  }, [activeFilter, initDone, isInDetailMode, loadProductList]);

  // ── Main data fetch (detail mode) ──
  const fetchData = useCallback(async () => {
    if (!isInitialized) return;
    const fp = {
      filter: activeFilter,
      ...(activeFilter === "custom" ? { start_date: customStart, end_date: customEnd } : {}),
    };

    setIsAnalyzing(true);
    try {
      if (isBrandView && currentBrandName) {
        const [detailRes, kpisRes, productsRes] = await Promise.all([
          purchaseApi.brandDetail(getAccessToken, currentBrandName, fp),
          purchaseApi.kpis(getAccessToken, { ...fp, brand: currentBrandName }),
          purchaseApi.products(getAccessToken, { ...fp, brand: currentBrandName, limit: 50 }),
        ]);
        setDetail(detailRes);
        setKpis(kpisRes);
        setReorder(null);
        setApiCharts(null);
        setBrandProducts(productsRes.products ?? []);
      } else if (selectedProductId) {
        const [detailRes, kpisRes, reorderRes, chartsRes] = await Promise.all([
          purchaseApi.productDetail(getAccessToken, selectedProductId, fp),
          purchaseApi.kpis(getAccessToken, { ...fp, product_id: selectedProductId }),
          purchaseApi.reorder(getAccessToken, selectedProductId, fp),
          purchaseApi.charts(getAccessToken, selectedProductId, fp),
        ]);
        setDetail(detailRes);
        setKpis(kpisRes);
        setReorder(reorderRes);
        setApiCharts(chartsRes);
      }
    } catch (err) {
      console.error("Purchase fetch error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  }, [isInitialized, isBrandView, currentBrandName, selectedProductId, activeFilter, customStart, customEnd, getAccessToken]);

  useEffect(() => {
    if (initDone && (selectedProductId || (isBrandView && currentBrandName))) {
      fetchData();
    }
  }, [fetchData, initDone, selectedProductId, isBrandView, currentBrandName]);

  // ── Navigation helpers ──
  const openProduct = (id: string) => {
    setIsAnalyzing(true);
    setDetail(null);
    setKpis(null);
    setReorder(null);
    setApiCharts(null);
    setIsBrandView(false);
    setSelectedProductId(id);
  };

  const handleBack = () => {
    setSelectedProductId(null);
    setIsBrandView(false);
    setCurrentBrandName("");
    setDetail(null);
    setKpis(null);
    setReorder(null);
    setApiCharts(null);
  };

  // ── Search ──
  const handleSearch = useCallback(async (query: string) => {
    const q = query.trim();
    if (!q || !isInitialized) return;

    if (q.toLowerCase().startsWith("brand:")) {
      const brandName = q.slice(6).trim();
      if (brandName) { setIsBrandView(true); setCurrentBrandName(brandName); }
      return;
    }

    setIsAnalyzing(true);
    try {
      const results = await purchaseApi.products(getAccessToken, { q, limit: 1 });
      if (results.products.length > 0) {
        const newId = results.products[0].id;
        setDetail(null); setKpis(null); setReorder(null); setApiCharts(null);
        setIsBrandView(false);
        setSelectedProductId(newId);
        if (newId === selectedProductIdRef.current) setIsAnalyzing(false);
      } else {
        setIsAnalyzing(false);
      }
    } catch (err) {
      console.error("Search error:", err);
      setIsAnalyzing(false);
    }
  }, [isInitialized, getAccessToken]);

  const handleSearchInput  = (val: string) => { setSearchQuery(val); };
  const handleSearchSubmit = () => { handleSearch(searchQuery); };
  const selectSuggestion   = (q: string) => { setSearchQuery(q); handleSearch(q); };

  // ── Charts ──
  useEffect(() => {
    Chart.defaults.font.family = "DM Sans";

    const safeDestroy = (name: string) => {
      chartInstances.current[name]?.destroy();
      chartInstances.current[name] = null;
    };

    safeDestroy("salesPurchase");
    const spEl = document.getElementById("chartSalesPurchase") as HTMLCanvasElement | null;
    if (spEl) {
      const ctx = spEl.getContext("2d");
      if (ctx) {
        const grad1 = ctx.createLinearGradient(0, 0, 0, 200);
        grad1.addColorStop(0, "rgba(15, 23, 42, 0.2)");
        grad1.addColorStop(1, "rgba(15, 23, 42, 0)");
        const grad2 = ctx.createLinearGradient(0, 0, 0, 200);
        grad2.addColorStop(0, "rgba(79, 70, 229, 0.2)");
        grad2.addColorStop(1, "rgba(79, 70, 229, 0)");
        chartInstances.current.salesPurchase = new Chart(ctx, {
          type: "line",
          data: {
            labels: apiCharts?.sales_vs_purchase?.labels ?? [],
            datasets: [
              { label: "Purchased Qty", data: apiCharts?.sales_vs_purchase?.purchased_qty ?? [], borderColor: "#0F172A", backgroundColor: grad1, borderWidth: 2, fill: true, tension: 0.3 },
              { label: "Sold Qty",      data: apiCharts?.sales_vs_purchase?.sold_qty      ?? [], borderColor: "#4F46E5", backgroundColor: grad2, borderWidth: 2, fill: true, tension: 0.3 },
            ],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: true, position: "top", labels: { boxWidth: 12, font: { family: "DM Sans", size: 11 } } } },
            scales: { x: { grid: { display: false } }, y: { grid: { color: "#f1f5f9" } } },
          },
        });
      }
    }

    safeDestroy("revenue");
    const revEl = document.getElementById("chartRevenue") as HTMLCanvasElement | null;
    if (revEl) {
      const ctx = revEl.getContext("2d");
      if (ctx) {
        const grad = ctx.createLinearGradient(0, 0, 0, 200);
        grad.addColorStop(0, "rgba(16, 185, 129, 0.2)");
        grad.addColorStop(1, "rgba(16, 185, 129, 0)");
        chartInstances.current.revenue = new Chart(ctx, {
          type: "line",
          data: {
            labels: apiCharts?.revenue_trend?.labels ?? [],
            datasets: [{ label: "Revenue (₹)", data: apiCharts?.revenue_trend?.revenue ?? [], borderColor: "#10B981", backgroundColor: grad, borderWidth: 2.5, fill: true, tension: 0.35 }],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { x: { grid: { display: false } }, y: { grid: { color: "#f1f5f9" } } },
          },
        });
      }
    }

    safeDestroy("profit");
    const profEl = document.getElementById("chartProfit") as HTMLCanvasElement | null;
    if (profEl) {
      const ctx = profEl.getContext("2d");
      if (ctx) {
        chartInstances.current.profit = new Chart(ctx, {
          type: "line",
          data: {
            labels: apiCharts?.profit_trend?.labels ?? [],
            datasets: [
              { label: "Gross Profit", data: apiCharts?.profit_trend?.gross_profit ?? [], borderColor: "#4F46E5", borderWidth: 2, fill: false, tension: 0.3 },
              { label: "Net Profit",   data: apiCharts?.profit_trend?.net_profit   ?? [], borderColor: "#0F172A", borderWidth: 2, fill: false, tension: 0.3 },
            ],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: true } },
            scales: { x: { grid: { display: false } }, y: { grid: { color: "#f1f5f9" } } },
          },
        });
      }
    }

    safeDestroy("demand");
    const demEl = document.getElementById("chartDemand") as HTMLCanvasElement | null;
    if (demEl) {
      const ctx = demEl.getContext("2d");
      if (ctx) {
        chartInstances.current.demand = new Chart(ctx, {
          type: "bar",
          data: {
            labels: apiCharts?.demand_analysis?.labels ?? [],
            datasets: [{ label: "Sales Quantity", data: apiCharts?.demand_analysis?.sales_qty ?? [], backgroundColor: "#4f46e5", borderRadius: 4 }],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { x: { grid: { display: false } }, y: { grid: { color: "#f1f5f9" } } },
          },
        });
      }
    }

    safeDestroy("profitability");
    const prfEl = document.getElementById("chartProfitability") as HTMLCanvasElement | null;
    if (prfEl && detail?.variants?.length) {
      const ctx = prfEl.getContext("2d");
      if (ctx) {
        chartInstances.current.profitability = new Chart(ctx, {
          type: "bar",
          data: {
            labels: detail.variants.map((v) => v.name),
            datasets: [{
              data: detail.variants.map((v) => v.profit_contribution_pct),
              backgroundColor: ["#4f46e5", "#818cf8", "#a5b4fc", "#c7d2fe"],
              borderRadius: 4,
              barThickness: 16,
            }],
          },
          options: {
            indexAxis: "y",
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { x: { grid: { color: "#f1f5f9" }, max: 100 }, y: { grid: { display: false } } },
          },
        });
      }
    }

    return () => {
      safeDestroy("salesPurchase");
      safeDestroy("revenue");
      safeDestroy("profit");
      safeDestroy("demand");
      safeDestroy("profitability");
    };
  }, [detail, apiCharts]);

  // ── Derived decision data ──
  const daysRemaining   = reorder?.days_remaining ?? (detail && detail.avg_daily_sale > 0 ? Math.round(detail.stock_qty / detail.avg_daily_sale) : 999);
  const stockOutDate    = reorder?.stock_out_date ?? (() => { const d = new Date(); d.setDate(d.getDate() + daysRemaining); return d.toISOString().split("T")[0]; })();
  const orderByDate     = reorder?.recommended_order_by_date ?? (() => { const d = new Date(); d.setDate(d.getDate() + Math.max(daysRemaining - 7, 0)); return d.toISOString().split("T")[0]; })();
  const recommendedQty  = reorder?.recommended_order_qty ?? (detail ? Math.round(detail.avg_daily_sale * 35) : 0);
  const decision        = reorder?.decision_class ?? "monitor";
  const confidenceScore = reorder?.confidence_score ?? detail?.confidence_score ?? 0;

  const decisionBadgeText = reorder?.decision ?? (decision === "buy" ? "Buy More" : decision === "avoid" ? "Avoid Purchase" : "Monitor Stock");
  const q1Text            = reorder?.reasoning?.[0] ?? (decision === "buy" ? "Yes, highly recommended." : decision === "avoid" ? "No, stock remains saturated." : "Hold. Evaluate next week.");
  const q2Text            = decision === "avoid" ? "0 Units" : `${recommendedQty} Units`;
  const topVendor         = reorder?.preferred_vendor ?? detail?.vendors?.find((v) => v.is_best) ?? detail?.vendors?.[0] ?? null;
  const marginPct         = reorder?.expected_margin_pct ?? kpis?.avg_margin_pct ?? 0;
  const q5Color           = decision === "buy" ? "var(--danger)" : decision === "avoid" ? "var(--success)" : "var(--warning)";
  const q5Text            = `${daysRemaining} Days`;

  let ratingText = "Medium Confidence";
  if (confidenceScore >= 80) ratingText = "High Confidence";
  else if (confidenceScore < 50) ratingText = "Low Confidence";

  const fmtDate = (iso: string) => {
    try { return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
    catch { return iso; }
  };

  const velocityColor = (v: string) => {
    if (v === "Fast") return "text-emerald-600";
    if (v === "Slow") return "text-amber-500";
    return "text-red-500";
  };

  return (
    <DashboardLayout>
      <DashboardHeader />

      <div className="flex flex-col gap-6 pb-6 overflow-x-hidden">
        {/* ── Header ── */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              {isInDetailMode && (
                <button
                  onClick={handleBack}
                  className="flex items-center gap-1 text-sm font-medium text-[#64748B] hover:text-[#111] transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Products
                </button>
              )}
              <h2 className="text-[26px] font-bold text-[#0F172A]">
                {isBrandView
                  ? `${currentBrandName} Brand Intelligence`
                  : selectedProductId
                  ? (detail?.name ?? "Product Intelligence")
                  : "Purchase Intelligence"}
              </h2>
            </div>
            <div className="flex items-center gap-[3px] flex-wrap">
              {["today", "week", "month", "quarter", "year", "custom"].map((f) => (
                <button key={f} onClick={() => setActiveFilter(f)} className={`intel-filter-btn ${activeFilter === f ? "active" : ""}`}>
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

        {/* ── Search ── */}
        <div className="intel-search-wrapper">
          <div className="intel-search-container">
            <Search className="intel-search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              className="intel-search-input"
              placeholder="Search by Product name, SKU, Brand (e.g. brand:Nike) or scan barcode..."
              value={searchQuery}
              onChange={(e) => handleSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearchSubmit()}
            />
            <span className="intel-search-badge">⌘K</span>
          </div>
          <div className="intel-search-suggestions">
            <span className="intel-suggestion-label">Quick Search:</span>
            {["brand:Zara", "brand:Nike", "brand:Levis", "brand:US Polo", "brand:Reebok"].map((tag) => (
              <button key={tag} onClick={() => selectSuggestion(tag)} className="intel-suggestion-tag">{tag}</button>
            ))}
          </div>
        </div>

        {/* ══════════════════════════════════════════
            LANDING VIEW — product list
        ══════════════════════════════════════════ */}
        {!isInDetailMode && (
          <div className="intel-grid">
            {/* Product list table */}
            <div className="intel-card col-span-12">
              <div className="intel-card-header">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#0F172A]" />
                  <h3 className="intel-card-title">Products</h3>
                </div>
                {!isListLoading && (
                  <span className="text-xs text-[#64748B]">{productList.length} items · {activeFilter}</span>
                )}
              </div>

              {isListLoading ? (
                <div className="flex flex-col gap-3 p-4">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="h-10 rounded-xl bg-[#F3F4F6] animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="intel-table-wrapper">
                  <table className="intel-dashboard-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Brand</th>
                        <th>Category</th>
                        <th>Velocity</th>
                        <th className="text-right">Stock</th>
                        <th className="text-right">Daily Sale</th>
                        <th className="text-right">Confidence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center text-[#64748B] py-10">
                            No products found for this period
                          </td>
                        </tr>
                      ) : (
                        productList.map((p) => (
                          <tr
                            key={p.id}
                            className="cursor-pointer hover:bg-[#f9fafb] transition-colors"
                            onClick={() => openProduct(p.id)}
                          >
                            <td>
                              <div className="font-semibold text-[#111]">{p.name}</div>
                              <div className="text-xs text-[#64748B] font-mono mt-0.5">{p.sku}</div>
                            </td>
                            <td>{p.brand || "—"}</td>
                            <td>{p.category || "—"}</td>
                            <td>
                              <span className={`intel-velocity-chip ${velocityColor(p.velocity)}`}>
                                {p.velocity}
                              </span>
                            </td>
                            <td className={`text-right font-semibold ${p.stock_qty < 20 ? "text-red-500" : "text-[#111]"}`}>
                              {p.stock_qty}
                            </td>
                            <td className="text-right text-[#1E293B]">
                              {(p.avg_daily_sale ?? 0).toFixed(1)}<span className="text-xs text-[#64748B]">/day</span>
                            </td>
                            <td className="text-right">
                              <span className={`intel-confidence-badge ${p.confidence_score >= 80 ? "high" : p.confidence_score >= 50 ? "medium" : "low"}`}>
                                {p.confidence_score}%
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Stock Alerts */}
            <div className="intel-alerts-grid col-span-12">
              <div className="intel-card">
                <div className="intel-card-header">
                  <h3 className="intel-card-title">Slow-Moving Stock</h3>
                  <span className="intel-stock-count-badge slow">{(stockAlerts?.slow_moving ?? []).length} items</span>
                </div>
                <div className="intel-stock-alert-list">
                  {(stockAlerts?.slow_moving ?? []).length === 0 ? (
                    <div className="intel-stock-empty">All clear — no slow-moving items right now</div>
                  ) : (stockAlerts?.slow_moving ?? []).map((item, idx) => (
                    <div
                      key={idx}
                      className="intel-stock-alert-row slow cursor-pointer"
                      onClick={() => openProduct(item.id)}
                    >
                      <div className="intel-stock-alert-info">
                        <span className="intel-stock-alert-name">{item.name}</span>
                        <span className="intel-stock-alert-brand">{item.brand}</span>
                      </div>
                      <div className="intel-stock-alert-stats">
                        <span className="intel-stock-alert-qty">{item.stock_qty} units</span>
                        <span className="intel-stock-alert-rate">{item.avg_daily_sale?.toFixed(1) ?? "0.0"} / day</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="intel-card">
                <div className="intel-card-header">
                  <h3 className="intel-card-title">Inactive Stock</h3>
                  <span className="intel-stock-count-badge dead">{(stockAlerts?.dead_stock ?? []).length} items</span>
                </div>
                <div className="intel-stock-alert-list">
                  {(stockAlerts?.dead_stock ?? []).length === 0 ? (
                    <div className="intel-stock-empty">No inactive stock — everything is moving</div>
                  ) : (stockAlerts?.dead_stock ?? []).map((item, idx) => (
                    <div
                      key={idx}
                      className="intel-stock-alert-row dead cursor-pointer"
                      onClick={() => openProduct(item.id)}
                    >
                      <div className="intel-stock-alert-info">
                        <span className="intel-stock-alert-name">{item.name}</span>
                        <span className="intel-stock-alert-brand">Last sale: {item.last_sale_date}</span>
                      </div>
                      <div className="intel-stock-alert-stats">
                        <span className="intel-stock-alert-qty">{item.stock_qty} units</span>
                        <span className="intel-stock-alert-rate dead">No sales</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════
            DETAIL VIEW — product / brand analysis
        ══════════════════════════════════════════ */}
        {isInDetailMode && (
          <div className="intel-grid">
            {/* Product Overview */}
            <div className="intel-card intel-product-overview-card col-span-12 xl:col-span-8">
              <div className="intel-product-top-section">
                <div className="intel-product-image-container"><ShoppingCart /></div>
                <div className="intel-product-main-info">
                  <div className="intel-product-meta-row">
                    <span className="intel-product-brand">{detail?.brand ?? "—"}</span>
                    <span className="intel-velocity-chip">{detail?.velocity ?? "—"}</span>
                  </div>
                  <h2 className="intel-product-title">{detail?.name ?? (isAnalyzing ? "Loading…" : "—")}</h2>
                  <span className={`intel-confidence-badge ${confidenceScore >= 80 ? "high" : confidenceScore >= 50 ? "medium" : "low"}`}>
                    {confidenceScore}% &middot; {ratingText}
                  </span>
                </div>
              </div>
              <div className="intel-product-specs-grid">
                {[
                  ["Sku ID",        detail?.sku              ?? "—"],
                  ["Barcode",       detail?.barcode           ?? "—"],
                  ["Hsn Code",      detail?.hsn               ?? "—"],
                  ["Category",      detail?.category          ?? "—"],
                  ["Last Purchase", detail?.last_purchase_date ?? "—"],
                  ["Last Sale",     detail?.last_sale_date     ?? "—"],
                ].map(([label, val]) => (
                  <div key={label} className="intel-spec-item">
                    <span className="intel-spec-label">{label}</span>
                    <span className="intel-spec-value">{val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Stock Advice */}
            <div className="intel-card intel-executive-summary-card col-span-12 xl:col-span-4">
              <div className="intel-exec-header">
                <h3 className="intel-card-title">Stock Advice</h3>
                <span className={`intel-exec-badge ${decision}`}>{decisionBadgeText}</span>
              </div>
              <div className="intel-exec-qa-list">
                <div className="intel-exec-qa-item">
                  <div className="intel-exec-q">Buy More Now?</div>
                  <div className="intel-exec-a">{q1Text}</div>
                </div>
                <div className="intel-exec-qa-item">
                  <div className="intel-exec-q">Recommended Order Amount</div>
                  <div className="intel-exec-a">{q2Text}</div>
                </div>
                <div className="intel-exec-qa-item">
                  <div className="intel-exec-q">Preferred Supplier</div>
                  <div className="intel-exec-a">
                    {topVendor ? (<><Award className="w-3.5 h-3.5 text-[#4f46e5]" />{topVendor.name}</>) : "No Preferred Vendor"}
                  </div>
                </div>
                <div className="intel-exec-qa-item">
                  <div className="intel-exec-q">Expected Profit Margin</div>
                  <div className="intel-exec-a"><ArrowUpRight className="w-3.5 h-3.5 text-[#10b981]" /> Net Margin: {marginPct}%</div>
                </div>
                <div className="intel-exec-qa-item">
                  <div className="intel-exec-q">Expected Out of Stock</div>
                  <div className="intel-exec-a" style={{ color: q5Color }}>{q5Text}</div>
                </div>
              </div>
            </div>

            {/* Insights */}
            <div className="col-span-12 flex items-center gap-2" style={{ marginBottom: "-10px" }}>
              <Sparkles className="w-5 h-5" style={{ color: "#4F46E5" }} />
              <h3 className="text-[17px] font-bold text-[#1E293B] font-dm-sans tracking-tight">Stock &amp; Buying Insights</h3>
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
                {(detail?.insights ?? []).slice(0, 3).map((text, idx) => (
                  <div key={idx} className="intel-insight-card col-span-12 md:col-span-4">
                    <div className={`intel-insight-bar ${INSIGHT_COLORS[idx] ?? "rose"}`} />
                    <div className="intel-insight-content-wrapper">
                      <div className="intel-insight-content-text" dangerouslySetInnerHTML={{ __html: text }} />
                    </div>
                  </div>
                ))}
              </>
            )}

            {/* KPIs */}
            <div className="intel-kpi-row col-span-12">
              <div className="intel-kpi-card purple">
                <div className="intel-kpi-icon-wrapper"><ShoppingCart className="w-6 h-6" /></div>
                <div className="intel-kpi-data">
                  <span className="intel-kpi-title">Stock on Hand</span>
                  <span className="intel-kpi-value">{kpis?.stock_on_hand ?? detail?.stock_qty ?? 0} Units</span>
                  <span className="intel-kpi-sub-text">Value: ₹{(kpis?.stock_value ?? 0).toLocaleString()}</span>
                </div>
              </div>
              <div className="intel-kpi-card green">
                <div className="intel-kpi-icon-wrapper"><ArrowUpRight className="w-6 h-6" /></div>
                <div className="intel-kpi-data">
                  <span className="intel-kpi-title">Total Units Sold</span>
                  <span className="intel-kpi-value">{(kpis?.total_units_sold ?? 0).toLocaleString()} Units</span>
                  <span className="intel-kpi-sub-text">Purchased: {(kpis?.total_units_purchased ?? 0).toLocaleString()} Units</span>
                </div>
              </div>
              <div className="intel-kpi-card orange">
                <div className="intel-kpi-icon-wrapper"><Sparkles className="w-6 h-6" /></div>
                <div className="intel-kpi-data">
                  <span className="intel-kpi-title">Total Revenue</span>
                  <span className="intel-kpi-value">₹{(kpis?.total_revenue ?? 0).toLocaleString()}</span>
                  <span className="intel-kpi-sub-text">Avg Margin: {kpis?.avg_margin_pct ?? 0}%</span>
                </div>
              </div>
              <div className="intel-kpi-card red">
                <div className="intel-kpi-icon-wrapper"><Award className="w-6 h-6" /></div>
                <div className="intel-kpi-data">
                  <span className="intel-kpi-title">Total Profit</span>
                  <span className="intel-kpi-value">₹{(kpis?.total_profit ?? 0).toLocaleString()}</span>
                  <span className="intel-kpi-sub-text">ROI: {kpis?.roi_pct ?? 0}%</span>
                </div>
              </div>
            </div>

            {/* Charts Row 1 */}
            <div className="intel-charts-grid-row-1 col-span-12">
              <div className="intel-card intel-chart-card">
                <div className="intel-card-header"><h3 className="intel-card-title">Sales vs. Purchases</h3></div>
                <div className="intel-chart-container"><canvas id="chartSalesPurchase"></canvas></div>
              </div>
              <div className="intel-card intel-chart-card">
                <div className="intel-card-header"><h3 className="intel-card-title">Revenue Trends</h3></div>
                <div className="intel-chart-container"><canvas id="chartRevenue"></canvas></div>
              </div>
            </div>

            {/* Charts Row 2 */}
            <div className="intel-charts-grid-row-2 col-span-12">
              <div className="intel-card intel-chart-card">
                <div className="intel-card-header"><h3 className="intel-card-title">Profit Trends</h3></div>
                <div className="intel-chart-container"><canvas id="chartProfit"></canvas></div>
              </div>
              <div className="intel-card intel-chart-card">
                <div className="intel-card-header"><h3 className="intel-card-title">Demand Analysis</h3></div>
                <div className="intel-chart-container"><canvas id="chartDemand"></canvas></div>
              </div>
              <div className="intel-card intel-chart-card">
                <div className="intel-card-header"><h3 className="intel-card-title">Profit by Variants</h3></div>
                <div className="intel-chart-container"><canvas id="chartProfitability"></canvas></div>
              </div>
            </div>

            {/* Stock Coverage */}
            <div className="intel-card col-span-12 lg:col-span-6">
              <div className="intel-card-header">
                <h3 className="intel-card-title">Stock Coverage</h3>
                <span className={`intel-coverage-status-badge ${daysRemaining > 30 ? "healthy" : daysRemaining >= 15 ? "attention" : "reorder"}`}>
                  {daysRemaining > 30 ? "Stock Healthy" : daysRemaining >= 15 ? "Attention Needed" : "Reorder Now"}
                </span>
              </div>
              <div className="intel-stock-coverage-wrapper">
                <div className="intel-coverage-metrics">
                  <div className="intel-cov-metric-item">
                    <span className="intel-cov-val">{detail?.stock_qty ?? 0}</span>
                    <span className="intel-cov-lbl">Current Stock</span>
                  </div>
                  <div className="intel-cov-metric-item">
                    <span className="intel-cov-val">{(detail?.avg_daily_sale ?? 0).toFixed(1)}</span>
                    <span className="intel-cov-lbl">Units / Day</span>
                  </div>
                  <div className="intel-cov-metric-item">
                    <span className={`intel-cov-val ${daysRemaining > 30 ? "intel-text-healthy" : daysRemaining >= 15 ? "intel-text-attention" : "intel-text-reorder"}`}>
                      {daysRemaining}
                    </span>
                    <span className="intel-cov-lbl">Days Left</span>
                  </div>
                </div>
                <div className="intel-coverage-bar-section">
                  <div className="intel-progress-track">
                    <div
                      className={`intel-progress-fill ${daysRemaining > 30 ? "intel-bg-healthy" : daysRemaining >= 15 ? "intel-bg-attention" : "intel-bg-reorder"}`}
                      style={{ width: `${Math.min((daysRemaining / Math.max(daysRemaining, 60)) * 100, 100)}%` }}
                    />
                  </div>
                  <div className="intel-coverage-bar-labels">
                    <span>Today</span>
                    <span>{daysRemaining} days remaining</span>
                    <span>60 day target</span>
                  </div>
                </div>
                <div className="intel-coverage-depletion">
                  <span className="intel-cov-lbl">Expected Depletion</span>
                  <span className="intel-cov-depletion-date">{fmtDate(stockOutDate)}</span>
                </div>
              </div>
            </div>

            {/* Reorder Recommendation */}
            <div className="intel-card col-span-12 lg:col-span-6">
              <div className="intel-card-header">
                <h3 className="intel-card-title">Reorder Recommendation</h3>
                <span className="intel-reorder-confidence">{confidenceScore}% Confidence</span>
              </div>
              <div className="intel-reorder-panel">
                <div className="intel-reorder-specs">
                  {[
                    ["Order Quantity",  `${recommendedQty} Units`],
                    ["Order By Date",   fmtDate(orderByDate)],
                    ["Stock Out Date",  fmtDate(stockOutDate)],
                    ["Reserves Status", `${detail?.stock_qty ?? 0} Remaining`],
                  ].map(([label, val]) => (
                    <div key={label} className="intel-reorder-spec-item">
                      <span className="intel-spec-label">{label}</span>
                      <span className={`intel-reorder-spec-value${label === "Stock Out Date" ? " intel-text-reorder" : ""}`}>{val}</span>
                    </div>
                  ))}
                </div>
                <ul className="intel-reorder-bullets">
                  <li>Stock-out in {daysRemaining} days at current velocity</li>
                  <li>Vendor lead time estimated at 7 days</li>
                  <li>AI confidence score: {confidenceScore}%</li>
                  <li>Profit margin: {marginPct}% detected</li>
                </ul>
              </div>
            </div>

            {/* Size Intelligence */}
            <div className="intel-card col-span-12 lg:col-span-6">
              <div className="intel-card-header"><h3 className="intel-card-title">Size Intelligence</h3></div>
              <div className="intel-size-list">
                {(detail?.sizes ?? []).map((s, idx) => {
                  const maxSold = Math.max(...(detail?.sizes ?? []).map((sz) => sz.sold), 1);
                  return (
                    <div key={idx} className="intel-size-row">
                      <div className="intel-size-row-top">
                        <span className="intel-size-name">Size {s.name}</span>
                        {s.recommendation === "More" && <span className="intel-size-rec-tag more">↑ Increase</span>}
                        {s.recommendation === "Less" && <span className="intel-size-rec-tag less">↓ Reduce</span>}
                        <span className="intel-size-units">{s.sold} units</span>
                      </div>
                      <div className="intel-size-bar-track">
                        <div className="intel-size-bar-fill" style={{ width: `${(s.sold / maxSold) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
                {!detail?.sizes?.length && <div className="intel-stock-empty">No size data available</div>}
              </div>
            </div>

            {/* Color Intelligence */}
            <div className="intel-card col-span-12 lg:col-span-6">
              <div className="intel-card-header"><h3 className="intel-card-title">Color Intelligence</h3></div>
              <div className="intel-color-header-row">
                <span>Color swatch</span>
                <span className="text-right">Units Sold</span>
                <span className="text-right">Revenue (₹)</span>
                <span className="text-right">Net Profit (₹)</span>
              </div>
              <div className="intel-color-intel-wrapper mt-3">
                {(detail?.colors ?? []).map((c, idx) => (
                  <div key={idx} className="intel-color-bar-item">
                    <div className="intel-color-swatch-circle" style={{ backgroundColor: c.hex }} />
                    <div className="intel-color-info-metrics">
                      <span className="intel-color-name">{c.name}</span>
                      <span className="intel-color-metric-val">{c.sold} Units</span>
                      <span className="intel-color-metric-val">₹{c.revenue.toLocaleString()}</span>
                      <span className="intel-color-metric-val font-semibold text-green-600">₹{c.profit.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
                {!detail?.colors?.length && <div className="intel-stock-empty">No color data available</div>}
              </div>
            </div>

            {/* Brand Products (brand view only) */}
            {isBrandView && brandProducts.length > 0 && (
              <div className="intel-card intel-brand-products-section col-span-12">
                <div className="intel-card-header"><h3 className="intel-card-title">Fast Moving Brand Products</h3></div>
                <div className="intel-table-wrapper">
                  <table className="intel-dashboard-table">
                    <thead>
                      <tr>
                        <th>Product Name</th>
                        <th>SKU</th>
                        <th className="text-right">Stock</th>
                        <th className="text-right">Daily Sale</th>
                        <th>Velocity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {brandProducts.map((p, idx) => (
                        <tr
                          key={p.id ?? idx}
                          className="cursor-pointer hover:bg-[#f9fafb] transition-colors"
                          onClick={() => openProduct(p.id)}
                        >
                          <td className="font-semibold">{p.name}</td>
                          <td className="font-mono text-xs">{p.sku}</td>
                          <td className={`text-right font-semibold ${p.stock_qty < 30 ? "text-red-500" : "text-gray-800"}`}>{p.stock_qty}</td>
                          <td className="text-right">{p.avg_daily_sale.toFixed(1)} / day</td>
                          <td><span className="intel-velocity-chip">{p.velocity}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Vendor Table */}
            <div className="intel-card intel-table-card col-span-12">
              <div className="intel-card-header"><h3 className="intel-card-title">Vendor Performance &amp; Comparison</h3></div>
              <div className="intel-table-wrapper">
                <table className="intel-dashboard-table">
                  <thead>
                    <tr>
                      <th>Vendor Name</th>
                      <th className="text-right">Total Purchased</th>
                      <th className="text-right">Cost Price (₹)</th>
                      <th className="text-right">Sale Price (₹)</th>
                      <th className="text-right">Net Profit (₹)</th>
                      <th className="text-right">ROI (%)</th>
                      <th className="text-right">Margin (%)</th>
                      <th>Last Purchase</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(detail?.vendors ?? []).map((v, idx) => (
                      <tr key={idx}>
                        <td className="font-semibold">{v.name}</td>
                        <td className="text-right">{v.purchased_qty} Units</td>
                        <td className="text-right">₹{v.cost.toLocaleString()}</td>
                        <td className="text-right">₹{v.sales.toLocaleString()}</td>
                        <td className="text-right font-semibold text-green-600">₹{v.profit.toLocaleString()}</td>
                        <td className="text-right">{v.roi_pct}%</td>
                        <td className="text-right">{v.margin_pct}%</td>
                        <td>{v.last_purchase_date}</td>
                        <td>
                          {v.is_best ? (
                            <span className="intel-badge best-vendor"><Award className="w-3 h-3 mr-1" />Best Performance</span>
                          ) : (
                            <span className="intel-badge bg-gray-100 text-gray-500 border border-gray-200">Standard</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {!detail?.vendors?.length && (
                      <tr><td colSpan={9} className="text-center text-gray-400 py-4">No vendor data available</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* History Tables */}
            <div className="intel-card intel-table-card col-span-12 lg:col-span-6">
              <div className="intel-card-header"><h3 className="intel-card-title">Supply Timeline &amp; Purchase History</h3></div>
              <div className="intel-table-wrapper">
                <table className="intel-dashboard-table">
                  <thead>
                    <tr>
                      <th>Date</th><th>Vendor</th>
                      <th className="text-right">Quantity</th>
                      <th className="text-right">Cost (₹)</th>
                      <th className="text-right">Value (₹)</th>
                      <th>Invoice No</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(detail?.purchase_history ?? []).slice(0, 4).map((h, idx) => (
                      <tr key={idx}>
                        <td>{h.date}</td>
                        <td className="font-medium">{h.vendor}</td>
                        <td className="text-right">{h.qty} Units</td>
                        <td className="text-right">₹{h.cost_per_unit}</td>
                        <td className="text-right font-semibold">₹{h.total_value.toLocaleString()}</td>
                        <td><span className="font-mono text-xs">{h.invoice_no}</span></td>
                      </tr>
                    ))}
                    {!detail?.purchase_history?.length && (
                      <tr><td colSpan={6} className="text-center text-gray-400 py-4">No purchase history</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="intel-card intel-table-card col-span-12 lg:col-span-6">
              <div className="intel-card-header"><h3 className="intel-card-title">Variant Sales Velocity Timeline</h3></div>
              <div className="intel-table-wrapper">
                <table className="intel-dashboard-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th className="text-right">Sales Qty</th>
                      <th className="text-right">Gross Revenue (₹)</th>
                      <th className="text-right">Net Profit (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(detail?.sales_history ?? []).slice(0, 4).map((s, idx) => (
                      <tr key={idx}>
                        <td>{s.date}</td>
                        <td className="text-right">{s.qty} Units</td>
                        <td className="text-right">₹{s.revenue.toLocaleString()}</td>
                        <td className="text-right font-semibold text-green-600">₹{s.profit.toLocaleString()}</td>
                      </tr>
                    ))}
                    {!detail?.sales_history?.length && (
                      <tr><td colSpan={4} className="text-center text-gray-400 py-4">No sales history</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Stock Alerts (also visible in detail view) */}
            <div className="intel-alerts-grid col-span-12">
              <div className="intel-card">
                <div className="intel-card-header">
                  <h3 className="intel-card-title">Slow-Moving Stock</h3>
                  <span className="intel-stock-count-badge slow">{(stockAlerts?.slow_moving ?? []).length} items</span>
                </div>
                <div className="intel-stock-alert-list">
                  {(stockAlerts?.slow_moving ?? []).length === 0 ? (
                    <div className="intel-stock-empty">All clear — no slow-moving items right now</div>
                  ) : (stockAlerts?.slow_moving ?? []).map((item, idx) => (
                    <div
                      key={idx}
                      className="intel-stock-alert-row slow cursor-pointer"
                      onClick={() => openProduct(item.id)}
                    >
                      <div className="intel-stock-alert-info">
                        <span className="intel-stock-alert-name">{item.name}</span>
                        <span className="intel-stock-alert-brand">{item.brand}</span>
                      </div>
                      <div className="intel-stock-alert-stats">
                        <span className="intel-stock-alert-qty">{item.stock_qty} units</span>
                        <span className="intel-stock-alert-rate">{item.avg_daily_sale?.toFixed(1) ?? "0.0"} / day</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="intel-card">
                <div className="intel-card-header">
                  <h3 className="intel-card-title">Inactive Stock</h3>
                  <span className="intel-stock-count-badge dead">{(stockAlerts?.dead_stock ?? []).length} items</span>
                </div>
                <div className="intel-stock-alert-list">
                  {(stockAlerts?.dead_stock ?? []).length === 0 ? (
                    <div className="intel-stock-empty">No inactive stock — everything is moving</div>
                  ) : (stockAlerts?.dead_stock ?? []).map((item, idx) => (
                    <div
                      key={idx}
                      className="intel-stock-alert-row dead cursor-pointer"
                      onClick={() => openProduct(item.id)}
                    >
                      <div className="intel-stock-alert-info">
                        <span className="intel-stock-alert-name">{item.name}</span>
                        <span className="intel-stock-alert-brand">Last sale: {item.last_sale_date}</span>
                      </div>
                      <div className="intel-stock-alert-stats">
                        <span className="intel-stock-alert-qty">{item.stock_qty} units</span>
                        <span className="intel-stock-alert-rate dead">No sales</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
