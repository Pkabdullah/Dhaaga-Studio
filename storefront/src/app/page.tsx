"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import ProductModal from "@/components/ProductModal";
import CartDrawer from "@/components/CartDrawer";
import ToastBar from "@/components/ToastBar";
import api from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { useRealtimeSync } from "@/lib/useRealtimeSync";
import { Collection, Product } from "@/types/storefront";
import {
  getCollectionId,
  getCollectionName,
  getProductCategory,
  getProductCollectionId,
  getProductId,
  getProductName,
} from "@/lib/storefrontHelpers";

export default function StorefrontHomePage() {
  const {
    searchQuery,
    setSearchQuery,
    selectedCollectionId,
    setSelectedCollectionId,
    clearLiveUpdates,
  } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc">("featured");

  const loadCatalog = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [prodRes, colRes] = await Promise.allSettled([
        api.get("/products?limit=200"),
        api.get("/collections"),
      ]);

      if (prodRes.status === "fulfilled") {
        const raw = prodRes.value.data;
        const list = Array.isArray(raw) ? raw : raw?.data || raw?.products || [];
        setProducts(list.filter((item: Product) => (item.status || "active") === "active"));
      }

      if (colRes.status === "fulfilled") {
        const rawCol = colRes.value.data;
        const cList = Array.isArray(rawCol) ? rawCol : rawCol?.data || rawCol?.collections || [];
        setCollections(
          cList.filter((col: Collection) =>
            typeof col.isPublished === "boolean" ? col.isPublished : col.status !== "draft"
          )
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog(false);
    clearLiveUpdates("products");
  }, [loadCatalog, clearLiveUpdates]);

  useRealtimeSync(["products_updated", "collections_updated"], () => loadCatalog(true));

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCollectionId !== "all" && getProductCollectionId(p) !== selectedCollectionId) {
        return false;
      }
      if (q) {
        const hit =
          getProductName(p).toLowerCase().includes(q) ||
          (p.sku || "").toLowerCase().includes(q) ||
          getProductCategory(p).toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return list;
  }, [products, searchQuery, selectedCollectionId, sortBy]);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-navy">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 pt-6 sm:px-8">
        {/* Clean Filter Bar (Shows Products Only) */}
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setSelectedCollectionId("all")}
              className={`relative rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                selectedCollectionId === "all"
                  ? "text-white"
                  : "text-slate-600 hover:bg-white hover:text-navy"
              }`}
            >
              {selectedCollectionId === "all" && (
                <motion.span
                  layoutId="sf-cat-pill"
                  transition={{ type: "spring", stiffness: 520, damping: 38 }}
                  className="absolute inset-0 rounded-xl bg-brand-gradient shadow-blue-glow-sm"
                />
              )}
              <span className="relative z-10">All Items</span>
            </button>

            {collections.map((col) => {
              const cId = getCollectionId(col);
              const active = selectedCollectionId === cId;
              return (
                <button
                  key={cId}
                  type="button"
                  onClick={() => setSelectedCollectionId(cId)}
                  className={`relative rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    active ? "text-white" : "text-slate-600 hover:bg-white hover:text-navy"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sf-cat-pill"
                      transition={{ type: "spring", stiffness: 520, damping: 38 }}
                      className="absolute inset-0 rounded-xl bg-brand-gradient shadow-blue-glow-sm"
                    />
                  )}
                  <span className="relative z-10">{getCollectionName(col)}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span className="text-xs text-slate-400 tabular-nums">
              {filteredProducts.length} items
            </span>
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "featured" | "price_asc" | "price_desc")
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-royal focus:outline-none cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>

            {(searchQuery || selectedCollectionId !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCollectionId("all");
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-royal hover:bg-blue-50 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Product Cards Grid Only */}
        <section className="mt-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((sk) => (
                <div
                  key={sk}
                  className="h-72 rounded-2xl border border-slate-200 bg-white p-3 animate-pulse"
                >
                  <div className="aspect-[4/3] w-full rounded-xl bg-slate-100" />
                  <div className="mt-3 h-4 w-2/3 rounded bg-slate-100" />
                  <div className="mt-3 h-9 w-full rounded-xl bg-slate-100" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-14 text-center space-y-2">
              <p className="text-sm font-bold text-navy">No garments match your search</p>
              <p className="text-xs text-slate-400">
                Try switching collections or clearing your search query.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={getProductId(product) || getProductName(product)}
                  product={product}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
      <ProductModal />
      <CartDrawer />
      <ToastBar />
    </div>
  );
}
