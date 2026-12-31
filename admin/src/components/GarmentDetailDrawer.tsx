"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Check, Minus, Package, Plus, RefreshCw, X } from "lucide-react";
import api, { resolveImageUrl } from "../lib/api";
import {
  ALL_SIZES,
  ProductRecord,
  formatCurrency,
  getProductCategory,
  getProductColors,
  getProductId,
  getProductName,
  getProductStock,
  getProductThreshold,
  getSizeTotals,
  getStockHealth,
  hasVariantMatrix,
} from "../lib/apparel";
import { SNAPPY_SPRING, StockProgressBar } from "./MotionPrimitives";

export default function GarmentDetailDrawer({
  product,
  onClose,
  onUpdated,
  onOpenFullEdit,
}: {
  product: ProductRecord | null;
  onClose: () => void;
  onUpdated: (updated: ProductRecord) => void;
  onOpenFullEdit?: (product: ProductRecord) => void;
}) {
  const [selectedImg, setSelectedImg] = useState(0);
  const [sizeStockEdits, setSizeStockEdits] = useState<Record<string, number>>({});
  const [manualStockEdit, setManualStockEdit] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!product) return;
    setSelectedImg(0);
    setError("");
    setSavedFlag(false);
    setSizeStockEdits(getSizeTotals(product));
    setManualStockEdit(getProductStock(product));
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [product, onClose]);

  const hasMatrix = product ? hasVariantMatrix(product) : false;
  const threshold = product ? getProductThreshold(product) : 10;
  const perSizeTarget = Math.max(10, Math.ceil(threshold / 2) + 8);

  const chartData = useMemo(() => {
    return ALL_SIZES.map((sz) => ({
      size: sz,
      stock: Number(sizeStockEdits[sz] ?? 0),
      target: perSizeTarget,
    }));
  }, [sizeStockEdits, perSizeTarget]);

  const computedTotal = useMemo(() => {
    if (!hasMatrix) return manualStockEdit;
    return Object.values(sizeStockEdits).reduce((sum, n) => sum + Number(n || 0), 0);
  }, [hasMatrix, manualStockEdit, sizeStockEdits]);

  const handleQuickBumpAll = (delta: number) => {
    if (hasMatrix) {
      setSizeStockEdits((prev) => {
        const next = { ...prev };
        ALL_SIZES.forEach((sz) => {
          next[sz] = Math.max(0, Number(prev[sz] ?? 0) + delta);
        });
        return next;
      });
    } else {
      setManualStockEdit((prev) => Math.max(0, prev + delta));
    }
    setSavedFlag(false);
  };

  const handleSizeAdjust = (size: string, delta: number) => {
    setSizeStockEdits((prev) => ({
      ...prev,
      [size]: Math.max(0, Number(prev[size] ?? 0) + delta),
    }));
    setSavedFlag(false);
  };

  const handleSaveRestock = async () => {
    if (!product) return;
    const id = getProductId(product);
    if (!id) return;
    setSaving(true);
    setError("");

    try {
      let payload: Record<string, unknown>;
      if (hasMatrix && Array.isArray(product.variants)) {
        // Apply per-size delta onto the first variant matching each size (or create a Standard variant row)
        const updatedVariants = product.variants.map((v) => ({ ...v }));
        for (const sz of ALL_SIZES) {
          const targetQty = Math.max(0, Number(sizeStockEdits[sz] ?? 0));
          const matchingIndices = updatedVariants
            .map((v, idx) => ((v.size || "").toUpperCase() === sz ? idx : -1))
            .filter((idx) => idx >= 0);

          if (matchingIndices.length > 0) {
            const currentSum = matchingIndices.reduce(
              (sum, idx) => sum + Number(updatedVariants[idx].stock ?? updatedVariants[idx].quantity ?? 0),
              0
            );
            const diff = targetQty - currentSum;
            const firstIdx = matchingIndices[0];
            const baseVal = Number(
              updatedVariants[firstIdx].stock ?? updatedVariants[firstIdx].quantity ?? 0
            );
            if (diff >= 0) {
              updatedVariants[firstIdx].stock = baseVal + diff;
              updatedVariants[firstIdx].quantity = baseVal + diff;
            } else {
              // Distribute reduction cleanly across matching rows
              let remaining = -diff;
              for (const idx of matchingIndices) {
                if (remaining <= 0) break;
                const avail = Number(updatedVariants[idx].stock ?? updatedVariants[idx].quantity ?? 0);
                const take = Math.min(avail, remaining);
                updatedVariants[idx].stock = avail - take;
                updatedVariants[idx].quantity = avail - take;
                remaining -= take;
              }
            }
          } else if (targetQty > 0) {
            updatedVariants.push({
              color: product.variants[0]?.color || "Standard",
              colorHex: product.variants[0]?.colorHex || "#1E3A8A",
              size: sz,
              stock: targetQty,
              quantity: targetQty,
            });
          }
        }
        payload = {
          variants: updatedVariants.map(({ color, colorHex, size, stock }) => ({
            color: color || "Standard",
            colorHex: colorHex || "#1E3A8A",
            size: size || "M",
            stock: Math.max(0, Number(stock ?? 0)),
          })),
          totalStock: computedTotal,
        };
      } else {
        payload = { totalStock: Math.max(0, manualStockEdit) };
      }

      const { data } = await api.put(`/products/${id}`, payload);
      const updated = (data?.data || { ...product, ...payload }) as ProductRecord;
      onUpdated(updated);
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 2000);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to save restock update.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {product && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-xs"
            onClick={onClose}
          />

          {/* Spring Slide-Over Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={SNAPPY_SPRING}
            className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-[-20px_0_60px_-20px_rgba(15,23,42,0.22)]"
          >
            {/* Top gradient accent bar */}
            <div className="h-1 w-full bg-brand-gradient" />

            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div className="min-w-0 pr-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-royal border border-blue-100">
                    {product.sku || "NO-SKU"}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    {getProductCategory(product)}
                  </span>
                </div>
                <h2 className="mt-1.5 text-lg font-bold tracking-tight text-navy truncate">
                  {getProductName(product)}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-navy cursor-pointer"
                aria-label="Close detail drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}

              {/* Garment Preview + Key Metrics */}
              <div className="flex gap-4">
                <div className="w-28 shrink-0 space-y-2">
                  <div className="aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    {product.images?.[selectedImg] ? (
                      <img
                        src={resolveImageUrl(product.images[selectedImg])}
                        alt={getProductName(product)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300">
                        <Package className="h-8 w-8" />
                      </div>
                    )}
                  </div>
                  {product.images && product.images.length > 1 && (
                    <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                      {product.images.map((img, i) => (
                        <button
                          key={`${img}-${i}`}
                          type="button"
                          onClick={() => setSelectedImg(i)}
                          className={`h-8 w-8 shrink-0 overflow-hidden rounded-lg border cursor-pointer ${
                            selectedImg === i ? "border-royal ring-1 ring-royal" : "border-slate-200"
                          }`}
                        >
                          <img src={resolveImageUrl(img)} alt="" className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex-1 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Unit Price
                    </p>
                    <p className="mt-1 text-base font-bold text-navy tabular-nums">
                      {formatCurrency(Number(product.price || 0))}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Total Stock
                    </p>
                    <p className="mt-1 text-base font-bold text-indigo-deep tabular-nums">
                      {computedTotal} units
                    </p>
                  </div>

                  <div className="col-span-2 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Stock Value
                      </p>
                      <p className="text-sm font-bold text-navy tabular-nums">
                        {formatCurrency(computedTotal * Number(product.price || 0))}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        getStockHealth(computedTotal, threshold).badgeClass
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          getStockHealth(computedTotal, threshold).dotClass
                        }`}
                      />
                      {getStockHealth(computedTotal, threshold).label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Color Swatches */}
              {getProductColors(product).length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-navy mb-2">Available Colorways</p>
                  <div className="flex flex-wrap gap-2">
                    {getProductColors(product).map((c) => (
                      <span
                        key={c.name}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        <span
                          style={{ backgroundColor: c.hex }}
                          className="h-2.5 w-2.5 rounded-full border border-slate-300"
                        />
                        {c.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Size Stock Distribution with Animated Progress Bars */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Size Stock Distribution
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Target: {perSizeTarget}/size
                  </span>
                </div>

                {hasMatrix ? (
                  <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                    {ALL_SIZES.map((sz, idx) => {
                      const qty = Number(sizeStockEdits[sz] ?? 0);
                      const health = getStockHealth(qty, 5);
                      const pct = Math.min(100, (qty / perSizeTarget) * 100);
                      return (
                        <div key={sz} className="flex items-center gap-3">
                          <span className="w-8 font-mono text-xs font-bold text-navy">
                            {sz}
                          </span>
                          <div className="flex-1">
                            <StockProgressBar
                              percent={pct}
                              barClass={health.barClass}
                              delay={idx * 0.05}
                            />
                          </div>
                          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
                            <button
                              type="button"
                              onClick={() => handleSizeAdjust(sz, -1)}
                              className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-navy cursor-pointer"
                              aria-label={`Decrease ${sz}`}
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs font-semibold text-navy tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleSizeAdjust(sz, 1)}
                              className="rounded p-1 text-slate-500 hover:bg-blue-50 hover:text-royal cursor-pointer"
                              aria-label={`Increase ${sz}`}
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                    <div>
                      <p className="text-xs font-semibold text-navy">Standard Quantity</p>
                      <p className="text-[11px] text-slate-500">
                        No size variants assigned to this SKU
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
                      <button
                        type="button"
                        onClick={() => setManualStockEdit((n) => Math.max(0, n - 1))}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-9 text-center font-mono text-sm font-bold text-navy tabular-nums">
                        {manualStockEdit}
                      </span>
                      <button
                        type="button"
                        onClick={() => setManualStockEdit((n) => n + 1)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-royal cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mini Stock vs Target Bar Chart */}
              {hasMatrix && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Current vs. Restock Target
                    </h3>
                    <div className="flex items-center gap-3 text-[10px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-sm bg-royal" />
                        Stock
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-sm bg-slate-200" />
                        Target
                      </span>
                    </div>
                  </div>
                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} barGap={4}>
                        <XAxis
                          dataKey="size"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
                        />
                        <YAxis hide />
                        <Tooltip
                          cursor={{ fill: "#f1f5f9", radius: 6 }}
                          contentStyle={{
                            borderRadius: 12,
                            border: "1px solid #e2e8f0",
                            fontSize: 12,
                            boxShadow: "0 10px 25px -10px rgba(15,23,42,0.15)",
                          }}
                        />
                        <Bar dataKey="target" name="Target" fill="#e2e8f0" radius={[5, 5, 0, 0]} animationDuration={250} />
                        <Bar dataKey="stock" name="Stock" fill="#2563eb" radius={[5, 5, 0, 0]} animationDuration={250} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Quick Restock Controls */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Quick Restock Batch
                </p>
                <div className="flex flex-wrap gap-2">
                  {[5, 10, 25].map((amt) => (
                    <motion.button
                      key={amt}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={SNAPPY_SPRING}
                      onClick={() => handleQuickBumpAll(amt)}
                      className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-royal transition hover:bg-blue-100 cursor-pointer"
                    >
                      +{amt} {hasMatrix ? "per size" : "units"}
                    </motion.button>
                  ))}
                  {onOpenFullEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenFullEdit(product);
                      }}
                      className="ml-auto rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                    >
                      Full edit →
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/60 px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleSaveRestock}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-5 py-2 text-xs font-semibold text-white shadow-blue-glow-sm transition hover:brightness-105 disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving…</span>
                  </>
                ) : savedFlag ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Stock updated!</span>
                  </>
                ) : (
                  <span>Save restock ({computedTotal})</span>
                )}
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
