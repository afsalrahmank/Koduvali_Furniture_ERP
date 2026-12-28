"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import { Chart, registerables } from "chart.js";
import { Search, Users, TrendingUp, Clock, FileText, Sparkles } from "lucide-react";
import { useAuthContext } from "@/context/AuthContext";
import { staffApi, StaffEmployee, StaffKpis, StaffCharts, InsightItem } from "../intelligenceApi";
import "../intelligence.css";

Chart.register(...registerables);

const CHART_COLORS = ["#4F46E5", "#10B981", "#F4A261", "#0F172A", "#6366f1", "#8b5cf6"];

export default function SalespersonIntelligencePage() {
  const { getAccessToken, isInitialized } = useAuthContext();

  const [searchQuery, setSearchQuery]     = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeFilter, setActiveFilter]   = useState("month");
  const [customStart, setCustomStart]     = useState("2026-05-01");
  const [customEnd, setCustomEnd]         = useState("2026-06-01");
  const [activeTable, setActiveTable]     = useState<"leaderboard" | "attendance">("leaderboard");
  const [isAnalyzing, setIsAnalyzing]     = useState(true);

  const [employees, setEmployees]         = useState<StaffEmployee[]>([]);
  const [kpis, setKpis]                   = useState<StaffKpis | null>(null);
  const [insights, setInsights]             = useState<InsightItem[]>([]);
  const [apiCharts, setApiCharts]         = useState<StaffCharts | null>(null);

  const searchInputRef  = useRef<HTMLInputElement>(null);
  const searchTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chartInstances  = useRef<{ [k: string]: Chart | null }>({
    attendanceSales: null,
    monthlyTrends: null,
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
      const [eRes, kRes, iRes, chRes] = await Promise.all([
        staffApi.employees(getAccessToken, { ...params, limit: 100 }),
        staffApi.kpis(getAccessToken, params),
        staffApi.insights(getAccessToken, params),
        staffApi.charts(getAccessToken, params),
      ]);
      setEmployees(eRes.employees ?? []);
      setKpis(kRes);
      setInsights(iRes.insights ?? []);
      setApiCharts(chRes);
    } catch (err) {
      console.error("Staff intelligence error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  }, [isInitialized, activeFilter, debouncedQuery, customStart, customEnd, getAccessToken]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Charts
  useEffect(() => {
    if (!apiCharts) return;
    Chart.defaults.font.family = "DM Sans";

    const safeDestroy = (name: string) => {
      chartInstances.current[name]?.destroy();
      chartInstances.current[name] = null;
    };

    // Dual-axis: attendance vs revenue
    safeDestroy("attendanceSales");
    const asEl = document.getElementById("chartAttendanceSales") as HTMLCanvasElement | null;
    if (asEl) {
      const ctx = asEl.getContext("2d");
      if (ctx) {
        chartInstances.current.attendanceSales = new Chart(ctx, {
          type: "bar",
          data: {
            labels: apiCharts.attendance_vs_revenue?.labels ?? [],
            datasets: [
              {
                type: "bar",
                label: "Revenue (₹)",
                data: apiCharts.attendance_vs_revenue?.revenue_brought ?? [],
                backgroundColor: "#4F46E5",
                yAxisID: "yRevenue",
              },
              {
                type: "line",
                label: "Attendance %",
                data: apiCharts.attendance_vs_revenue?.attendance_rate ?? [],
                borderColor: "#10B981",
                backgroundColor: "transparent",
                borderWidth: 2,
                pointRadius: 4,
                yAxisID: "yAttendance",
              },
            ] as Chart["data"]["datasets"],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              x: { grid: { display: false } },
              yRevenue: {
                type: "linear",
                position: "left",
                title: { display: true, text: "Revenue (₹)" },
                grid: { color: "#f1f5f9" },
              },
              yAttendance: {
                type: "linear",
                position: "right",
                title: { display: true, text: "Attendance %" },
                min: 0,
                max: 100,
                grid: { drawOnChartArea: false },
              },
            },
          },
        });
      }
    }

    // Line: monthly trends top 3
    safeDestroy("monthlyTrends");
    const mtEl = document.getElementById("chartMonthlyTrends") as HTMLCanvasElement | null;
    if (mtEl) {
      const ctx = mtEl.getContext("2d");
      if (ctx) {
        chartInstances.current.monthlyTrends = new Chart(ctx, {
          type: "line",
          data: {
            labels: apiCharts.monthly_sales_trends?.labels ?? [],
            datasets: (apiCharts.monthly_sales_trends?.top_employees ?? []).map((ds, i) => ({
              label: ds.name,
              data: ds.data,
              borderColor: CHART_COLORS[i] ?? "#64748b",
              borderWidth: 2,
              fill: false,
              tension: 0.2,
              pointRadius: 4,
            })),
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              x: { grid: { display: false } },
              y: {
                title: { display: true, text: "Revenue (₹)" },
                grid: { color: "#f1f5f9" },
              },
            },
          },
        });
      }
    }

    return () => {
      safeDestroy("attendanceSales");
      safeDestroy("monthlyTrends");
    };
  }, [apiCharts]);

  return (
    <DashboardLayout>
      <DashboardHeader />

      <div className="flex flex-col gap-6 pb-6 overflow-x-hidden">
        {/* Header */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-[26px] font-bold text-[#0F172A]">Salesperson &amp; Team Intelligence</h2>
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
              placeholder="Search salesperson by name or role..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
            <span className="intel-search-badge">⌘K</span>
          </div>
          <div className="intel-search-suggestions">
            <span className="intel-suggestion-label">Quick Filter:</span>
            {["Manager", "Associate", "Cashier", "Supervisor"].map((tag) => (
              <button key={tag} onClick={() => selectSuggestion(tag)} className="intel-suggestion-tag">
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="intel-grid">
          {!isAnalyzing && employees.length === 0 ? (
            <div className="intel-empty-state">
              <Search className="intel-empty-state-icon" />
              <span className="intel-empty-state-title">No employees found for &ldquo;{searchQuery}&rdquo;</span>
              <span className="intel-empty-state-sub">Try a different name or role</span>
            </div>
          ) : (
            <>
              {/* Insights */}
              <div className="col-span-12 flex items-center gap-2" style={{ marginBottom: "-10px" }}>
                <Sparkles className="w-5 h-5" style={{ color: "#4F46E5" }} />
                <h3 className="text-[17px] font-bold text-[#1E293B] font-dm-sans tracking-tight">Team Performance Insights</h3>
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
                  <div className="intel-kpi-icon-wrapper"><Users className="w-6 h-6" /></div>
                  <div className="intel-kpi-data">
                    <span className="intel-kpi-title">Top Producer</span>
                    <span className="intel-kpi-value text-base">{kpis?.top_seller?.name ?? "—"}</span>
                    <span className="intel-kpi-sub-text">Revenue: ₹{(kpis?.top_seller?.revenue ?? 0).toLocaleString()}</span>
                  </div>
                </div>
                <div className="intel-kpi-card green">
                  <div className="intel-kpi-icon-wrapper"><TrendingUp className="w-6 h-6" /></div>
                  <div className="intel-kpi-data">
                    <span className="intel-kpi-title">Avg Attendance</span>
                    <span className="intel-kpi-value">{kpis?.avg_attendance_pct ?? 0}%</span>
                    <span className="intel-kpi-sub-text">Team of {kpis?.active_team_count ?? 0}</span>
                  </div>
                </div>
                <div className="intel-kpi-card orange">
                  <div className="intel-kpi-icon-wrapper"><FileText className="w-6 h-6" /></div>
                  <div className="intel-kpi-data">
                    <span className="intel-kpi-title">Total Invoices</span>
                    <span className="intel-kpi-value">{(kpis?.total_invoices ?? 0).toLocaleString()}</span>
                    <span className="intel-kpi-sub-text">Avg ₹{(kpis?.avg_invoice_value ?? 0).toLocaleString()} / Invoice</span>
                  </div>
                </div>
                <div className="intel-kpi-card red">
                  <div className="intel-kpi-icon-wrapper"><Clock className="w-6 h-6" /></div>
                  <div className="intel-kpi-data">
                    <span className="intel-kpi-title">Avg Late Days</span>
                    <span className="intel-kpi-value">{kpis?.avg_late_days_per_month ?? 0}</span>
                    <span className="intel-kpi-sub-text">Overtime: {(kpis?.total_overtime_hours ?? 0).toLocaleString()} hrs</span>
                  </div>
                </div>
              </div>

              {/* Charts */}
              <div className="intel-charts-grid-row-1 col-span-12">
                <div className="intel-card intel-chart-card">
                  <div className="intel-card-header"><h3 className="intel-card-title">Attendance vs Revenue (Top 8)</h3></div>
                  <div className="intel-chart-container"><canvas id="chartAttendanceSales"></canvas></div>
                </div>
                <div className="intel-card intel-chart-card">
                  <div className="intel-card-header"><h3 className="intel-card-title">Monthly Sales Trends (Top 3)</h3></div>
                  <div className="intel-chart-container"><canvas id="chartMonthlyTrends"></canvas></div>
                </div>
              </div>

              {/* Tables */}
              <div className="intel-card intel-table-card col-span-12">
                <div className="intel-card-header" style={{ flexDirection: "column", gap: "12px" }}>
                  <h3 className="intel-card-title">Team Performance</h3>
                  <div className="flex gap-2">
                    {(["leaderboard", "attendance"] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setActiveTable(t)}
                        className={`intel-filter-btn ${activeTable === t ? "active" : ""}`}
                      >
                        {t === "leaderboard" ? "Sales Leaderboard" : "Attendance Breakdown"}
                      </button>
                    ))}
                  </div>
                </div>

                {activeTable === "leaderboard" && (
                  <div className="intel-table-wrapper">
                    <table className="intel-dashboard-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Role</th>
                          <th className="text-right">Revenue (₹)</th>
                          <th className="text-right">Invoices</th>
                          <th className="text-right">Profit (₹)</th>
                          <th className="text-right">Avg Ticket (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {employees.map((e, idx) => {
                          const avgTicket = e.invoices_generated > 0 ? Math.round(e.sales_revenue_brought / e.invoices_generated) : 0;
                          return (
                            <tr key={e.id ?? idx}>
                              <td className="font-semibold">{e.name}</td>
                              <td><span className="intel-badge bg-[#eeebff] text-[#4f46e5]">{e.role}</span></td>
                              <td className="text-right font-semibold text-green-600">₹{e.sales_revenue_brought.toLocaleString()}</td>
                              <td className="text-right">{e.invoices_generated}</td>
                              <td className="text-right">₹{e.profit_brought.toLocaleString()}</td>
                              <td className="text-right">₹{avgTicket.toLocaleString()}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeTable === "attendance" && (
                  <div className="intel-table-wrapper">
                    <table className="intel-dashboard-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Role</th>
                          <th className="text-right">Attendance %</th>
                          <th className="text-right">Days Present</th>
                          <th className="text-right">Late Days</th>
                          <th className="text-right">Overtime (hrs)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {employees.map((e, idx) => (
                          <tr key={e.id ?? idx}>
                            <td className="font-semibold">{e.name}</td>
                            <td><span className="intel-badge bg-[#eeebff] text-[#4f46e5]">{e.role}</span></td>
                            <td className={`text-right font-semibold ${e.attendance_rate >= 90 ? "text-green-600" : e.attendance_rate >= 75 ? "text-amber-500" : "text-red-500"}`}>
                              {e.attendance_rate}%
                            </td>
                            <td className="text-right">{e.days_present}</td>
                            <td className={`text-right font-semibold ${e.late_days > 5 ? "text-red-500" : "text-gray-800"}`}>{e.late_days}</td>
                            <td className="text-right">{e.overtime_hours}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
