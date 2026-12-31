"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Layers } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import ToastBar from "@/components/ToastBar";
import api from "@/lib/api";
import { useRealtimeSync } from "@/lib/useRealtimeSync";
import { Collection } from "@/types/storefront";
import {
  getCollectionCover,
  getCollectionId,
  getCollectionName,
  getCollectionSlug,
} from "@/lib/storefrontHelpers";

export default function CollectionsDirectoryPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCollections = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await api.get("/collections");
      const raw = Array.isArray(data) ? data : data?.data || [];
      setCollections(
        raw.filter((col: Collection) =>
          typeof col.isPublished === "boolean" ? col.isPublished : col.status !== "draft"
        )
      );
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCollections(false);
  }, [loadCollections]);

  useRealtimeSync(["collections_updated", "products_updated"], () => loadCollections(true));

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-navy">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 pt-8 sm:px-8">
        <div className="border-b border-slate-200 pb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-royal"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Shop</span>
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy">
            Collections
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Select any collection to view its lookbook banner and garments.
          </p>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((sk) => (
              <div
                key={sk}
                className="h-64 rounded-2xl border border-slate-200 bg-white animate-pulse"
              />
            ))}
          </div>
        ) : collections.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-14 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-royal">
              <Layers className="h-5 w-5" />
            </div>
            <p className="text-base font-bold text-navy">No published collections yet</p>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl bg-brand-gradient px-5 py-2.5 text-xs font-semibold text-white"
            >
              Browse All Products
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((col) => {
              const id = getCollectionId(col);
              const slug = getCollectionSlug(col);
              const name = getCollectionName(col);
              const cover = getCollectionCover(col);

              return (
                <Link
                  key={id}
                  href={`/collections/${slug}`}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-150 hover:border-royal hover:shadow-card-hover"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
                    {cover ? (
                      <img
                        src={cover}
                        alt={name}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-brand-gradient text-lg font-bold text-white">
                        {name}
                      </div>
                    )}
                    <span className="absolute top-3 right-3 rounded-lg bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-navy shadow-2xs">
                      {col.productCount ?? 0} {col.productCount === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <div className="p-5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-navy group-hover:text-royal truncate">
                        {name}
                      </h2>
                      {col.description && (
                        <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                          {col.description}
                        </p>
                      )}
                    </div>
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-royal transition group-hover:bg-royal group-hover:text-white">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
      <CartDrawer />
      <ToastBar />
    </div>
  );
}
