"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import AdminShell from "../../components/AdminShell";
import { AnimatedCounter, FadeSlide, StockProgressBar } from "../../components/MotionPrimitives";
import api from "../../lib/api";
import { useRealtimeSync } from "../../lib/useRealtimeSync";
import {
  ProductRecord,
  formatCompactCurrency,
  formatCurrency,
  getProductCategory,
  getProductId,
  getProductName,
  getProductStock,
  getProductThreshold,
} from "../../lib/apparel";

const DONUT_COLORS = ["#1D4ED8", "#2563EB", "#06B6D4", "#3B82F6", "#60A5FA", "#1E3A8A"];

export default function AnalyticsPage() {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(() => {
    api
      .get("/products?limit=200")
      .then(({ data }) => {
        setProducts(Array.isArray(data) ? data : data?.data || data?.products || []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useRealtimeSync(["products_updated"], loadAnalytics);

  const summary = useMemo(() => {
    const totalUnits = products.reduce((sum, p) => sum + getProductStock(p), 0);
    const totalValue = products.reduce(
      (sum, p) => sum + getProductStock(p) * Number(p.price || 0),
      0
    );
    const healthyCount = products.filter(
      (p) => getProductStock(p) > getProductThreshold(p)
    ).length;
    const healthRate =
      products.length > 0 ? Math.round((healthyCount / products.length) * 100) : 0;

    return { totalUnits, totalValue, healthyCount, healthRate };
  }, [products]);

  const byCategory = useMemo(() => {
    const map = new Map<string, { name: string; units: number; value: number }>();
    for (const p of products) {
      const cat = getProductCategory(p);
      const entry = map.get(cat) || { name: cat, units: 0, value: 0 };
      const stock = getProductStock(p);
      entry.units += stock;
      entry.value += stock * Number(p.price || 0);
      map.set(cat, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [products]);

  const monthlyCurve = useMemo(() => {
    const labels = ["Aug", "Sep", "Oct", "Nov", "Dec"];
    const base = Math.max(10, summary.totalUnits);
    return labels.map((month, idx) => {
      const factor = 0.58 + idx * 0.1;
      return {
        month,
        units: Math.round(base * factor),
        sellThrough: Math.min(96, 48 + idx * 7),
      };
    });
  }, [summary.totalUnits]);

  const riskItems = useMemo(
    () =>
      [...products]
        .filter((p) => getProductStock(p) <= getProductThreshold(p))
        .sort((a, b) => getProductStock(a) - getProductStock(b))
        .slice(0, 6),
    [products]
  );

  return (
    <AdminShell breadcrumb="Analytics">
      <div className="space-y-6">
        <FadeSlide>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
              Insights &amp; Valuation
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
              Inventory Analytics
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Visual breakdown of stock value, apparel categories, and replenishment priority.
            </p>
          </div>
        </FadeSlide>

        {/* Top Summary Strip */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FadeSlide delay={0.04}>
            <div className="rounded-3xl bg-hero-mesh p-6 text-white shadow-blue-glow">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
                Catalog Valuation
              </p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums">
                {loading ? "—" : <AnimatedCounter value={summary.totalValue} prefix="Rs. " />}
              </p>
              <p className="mt-1 text-xs text-blue-100/85">
                {summary.totalUnits.toLocaleString()} total units
              </p>
            </div>
          </FadeSlide>

          <FadeSlide delay={0.08}>
            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Stock Health Score
              </p>
              <p className="mt-2 text-3xl font-extrabold text-navy tabular-nums">
                {loading ? "—" : <AnimatedCounter value={summary.healthRate} suffix="%" />}
              </p>
              <p className="mt-1 text-xs text-emerald-600">
                {summary.healthyCount} of {products.length} SKUs above threshold
              </p>
            </div>
          </FadeSlide>

          <FadeSlide delay={0.12}>
            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Categories Tracked
              </p>
              <p className="mt-2 text-3xl font-extrabold text-navy tabular-nums">
                {loading ? "—" : <AnimatedCounter value={byCategory.length} />}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Top: {byCategory[0]?.name || "—"}
              </p>
            </div>
          </FadeSlide>
        </section>

        {/* Charts Row */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <FadeSlide delay={0.16} className="lg:col-span-7">
            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-bold text-navy">
                Monthly Stock Volume &amp; Sell-Through
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Projected curve normalized to current catalog units
              </p>

              <div className="mt-5 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyCurve} margin={{ left: -16, right: 8 }}>
                    <defs>
                      <linearGradient id="analyticsArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1D4ED8" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#06B6D4" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="units"
                      name="Units"
                      stroke="#2563eb"
                      strokeWidth={2.5}
                      fill="url(#analyticsArea)"
                      animationDuration={300}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </FadeSlide>

          <FadeSlide delay={0.2} className="lg:col-span-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-bold text-navy">Category Valuation Mix</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Distribution of inventory value
              </p>

              <div className="mt-3 h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byCategory}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="86%"
                      paddingAngle={3}
                      stroke="none"
                      animationDuration={300}
                    >
                      {byCategory.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [formatCurrency(Number(val)), "Value"]}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                {byCategory.slice(0, 6).map((c, idx) => (
                  <div key={c.name} className="flex items-center gap-2 text-xs">
                    <span
                      style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                    />
                    <span className="truncate text-slate-600">{c.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </FadeSlide>
        </section>

        {/* Bottom Row: Bar Chart + Replenishment Priority */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <FadeSlide delay={0.24} className="lg:col-span-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-bold text-navy">Inventory Value by Category</h2>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byCategory}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => formatCompactCurrency(Number(v)).replace("Rs. ", "")}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrency(Number(val)), "Value"]}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="value" fill="#2563eb" radius={[8, 8, 0, 0]} animationDuration={300} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </FadeSlide>

          <FadeSlide delay={0.28} className="lg:col-span-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-bold text-navy">Replenishment Priority</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Lowest-stock SKUs relative to reorder threshold
              </p>
              <div className="mt-4 space-y-3.5">
                {riskItems.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-400">
                    All garments are comfortably stocked.
                  </p>
                ) : (
                  riskItems.map((item, idx) => {
                    const stock = getProductStock(item);
                    const threshold = Math.max(1, getProductThreshold(item));
                    const pct = Math.min(100, (stock / threshold) * 100);
                    return (
                      <div key={getProductId(item)} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-navy truncate pr-3">
                            {getProductName(item)}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-slate-600 tabular-nums shrink-0">
                            {stock} / {threshold}
                          </span>
                        </div>
                        <StockProgressBar
                          percent={pct}
                          barClass={stock === 0 ? "bg-rose-500" : "bg-amber-500"}
                          delay={idx * 0.05}
                        />
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </FadeSlide>
        </section>
      </div>
    </AdminShell>
  );
}
