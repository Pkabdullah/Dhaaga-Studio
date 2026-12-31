"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Search, XCircle } from "lucide-react";
import AdminShell from "../../components/AdminShell";
import GarmentDetailDrawer from "../../components/GarmentDetailDrawer";
import { AnimatedCounter, FadeSlide } from "../../components/MotionPrimitives";
import api, { resolveImageUrl } from "../../lib/api";
import { useRealtimeSync } from "../../lib/useRealtimeSync";
import {
  ALL_SIZES,
  ProductRecord,
  getProductCategory,
  getProductColors,
  getProductId,
  getProductName,
  getProductStock,
  getSizeBadgeTone,
  getSizeTotals,
  hasVariantMatrix,
} from "../../lib/apparel";

export default function VariantsPage() {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "gaps">("all");
  const [selectedGarment, setSelectedGarment] = useState<ProductRecord | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/products?limit=200");
      setProducts(Array.isArray(data) ? data : data?.data || data?.products || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useRealtimeSync(["products_updated"], loadProducts);

  const sizeSummary = useMemo(() => {
    const totals: Record<string, { units: number; outCount: number; lowCount: number }> = {};
    ALL_SIZES.forEach((sz) => {
      totals[sz] = { units: 0, outCount: 0, lowCount: 0 };
    });

    for (const p of products) {
      if (!hasVariantMatrix(p)) continue;
      const map = getSizeTotals(p);
      ALL_SIZES.forEach((sz) => {
        const hasSz = (p.variants || []).some((v) => (v.size || "").toUpperCase() === sz);
        if (!hasSz) return;
        const qty = map[sz] ?? 0;
        totals[sz].units += qty;
        if (qty === 0) totals[sz].outCount += 1;
        else if (qty <= 5) totals[sz].lowCount += 1;
      });
    }
    return totals;
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (q) {
        const hit =
          getProductName(p).toLowerCase().includes(q) ||
          (p.sku || "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (filterMode === "gaps") {
        const map = getSizeTotals(p);
        const hasGap = ALL_SIZES.some((sz) => {
          const exists = (p.variants || []).some((v) => (v.size || "").toUpperCase() === sz);
          return exists && (map[sz] ?? 0) <= 5;
        });
        return hasGap || getProductStock(p) <= 10;
      }
      return true;
    });
  }, [products, search, filterMode]);

  return (
    <AdminShell breadcrumb="Variants & Sizes">
      <div className="space-y-6">
        <FadeSlide>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
                Size &amp; Color Matrix
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
                Variants &amp; Sizes
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Audit every garment across XS–XL and restock missing size runs instantly.
              </p>
            </div>
          </div>
        </FadeSlide>

        {/* Per-Size Health Cards */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {ALL_SIZES.map((sz, i) => {
            const info = sizeSummary[sz];
            return (
              <FadeSlide key={sz} delay={i * 0.04}>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-card-hover">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand-gradient font-mono text-xs font-bold text-white shadow-blue-glow-sm">
                      {sz}
                    </span>
                    {info.outCount > 0 ? (
                      <XCircle className="h-4 w-4 text-rose-500" />
                    ) : info.lowCount > 0 ? (
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    )}
                  </div>
                  <p className="mt-3 text-2xl font-extrabold text-navy tabular-nums">
                    {loading ? "—" : <AnimatedCounter value={info.units} />}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {info.outCount} out · {info.lowCount} low
                  </p>
                </div>
              </FadeSlide>
            );
          })}
        </section>

        {/* Heatmap Table */}
        <FadeSlide delay={0.18}>
          <section className="rounded-3xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search garment or SKU…"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-2 text-xs text-navy placeholder:text-slate-400 focus:border-royal focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilterMode("all")}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    filterMode === "all"
                      ? "bg-blue-50 text-royal border border-blue-200"
                      : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  All garments
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("gaps")}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    filterMode === "gaps"
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Low / missing sizes
                </button>
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center text-xs text-slate-400">
                Loading size matrix…
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center text-xs text-slate-400">
                No matching garments found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <th className="py-3 pl-6 pr-3">Garment</th>
                      <th className="py-3 px-3">Colorways</th>
                      {ALL_SIZES.map((sz) => (
                        <th key={sz} className="py-3 px-2 text-center font-mono">
                          {sz}
                        </th>
                      ))}
                      <th className="py-3 pl-3 pr-6 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((p) => {
                      const id = getProductId(p);
                      const totals = getSizeTotals(p);
                      const colors = getProductColors(p);
                      const matrixPresent = hasVariantMatrix(p);

                      return (
                        <tr
                          key={id}
                          onClick={() => setSelectedGarment(p)}
                          className="transition hover:bg-blue-50/40 cursor-pointer"
                        >
                          <td className="py-3.5 pl-6 pr-3">
                            <div className="flex items-center gap-3">
                              {p.images?.[0] ? (
                                <img
                                  src={resolveImageUrl(p.images[0])}
                                  alt={getProductName(p)}
                                  className="h-9 w-9 rounded-lg border border-slate-200 object-cover shrink-0"
                                />
                              ) : (
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] font-bold text-indigo-deep">
                                  {getProductName(p).slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-semibold text-navy truncate">
                                  {getProductName(p)}
                                </p>
                                <p className="font-mono text-[10px] text-slate-400">
                                  {p.sku || "NO-SKU"} · {getProductCategory(p)}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-1">
                              {colors.length > 0 ? (
                                colors.slice(0, 4).map((c) => (
                                  <span
                                    key={c.name}
                                    title={c.name}
                                    style={{ backgroundColor: c.hex }}
                                    className="h-3.5 w-3.5 rounded-full border border-slate-300"
                                  />
                                ))
                              ) : (
                                <span className="text-[11px] text-slate-400">Standard</span>
                              )}
                            </div>
                          </td>

                          {ALL_SIZES.map((sz) => {
                            const qty = totals[sz] ?? 0;
                            const exists = matrixPresent
                              ? (p.variants || []).some(
                                  (v) => (v.size || "").toUpperCase() === sz
                                )
                              : false;
                            return (
                              <td key={sz} className="py-3.5 px-2 text-center">
                                <span
                                  className={`inline-flex h-7 min-w-9 items-center justify-center rounded-lg border font-mono text-[11px] font-bold tabular-nums ${getSizeBadgeTone(
                                    qty,
                                    exists
                                  )}`}
                                >
                                  {exists ? qty : "—"}
                                </span>
                              </td>
                            );
                          })}

                          <td className="py-3.5 pl-3 pr-6 text-right font-mono text-xs font-bold text-navy tabular-nums">
                            {getProductStock(p)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </FadeSlide>
      </div>

      <GarmentDetailDrawer
        product={selectedGarment}
        onClose={() => setSelectedGarment(null)}
        onUpdated={(updated) => {
          setProducts((prev) =>
            prev.map((p) => (getProductId(p) === getProductId(updated) ? updated : p))
          );
          setSelectedGarment(updated);
        }}
      />
    </AdminShell>
  );
}
