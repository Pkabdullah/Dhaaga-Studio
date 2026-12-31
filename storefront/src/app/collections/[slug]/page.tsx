"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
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
  getCollectionCover,
  getCollectionName,
  getProductId,
  getProductName,
} from "@/lib/storefrontHelpers";

export default function CollectionDetailPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const { clearLiveUpdates } = useStore();

  const [collection, setCollection] = useState<Collection | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCollection = useCallback(
    async (silent = false) => {
      if (!slug) return;
      if (!silent) setLoading(true);
      try {
        const { data } = await api.get(`/collections/${slug}`);
        setCollection(data?.data || null);
        setProducts(Array.isArray(data?.products) ? data.products : []);
      } catch {
        if (!silent) {
          setCollection(null);
          setProducts([]);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    loadCollection(false);
    clearLiveUpdates("collections");
  }, [loadCollection, clearLiveUpdates]);

  useRealtimeSync(["products_updated", "collections_updated"], () => loadCollection(true));

  const coverBanner = collection ? getCollectionCover(collection) : "";
  const title = collection ? getCollectionName(collection) : "Collection";

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-navy">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 pt-6 sm:px-8">
        <div className="mb-4 flex items-center gap-3 text-xs font-semibold">
          <Link
            href="/collections"
            className="inline-flex items-center gap-1.5 text-slate-500 hover:text-royal"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Collections</span>
          </Link>
        </div>

        {loading ? (
          <div className="space-y-6">
            <div className="h-64 w-full rounded-3xl bg-slate-200/70 animate-pulse" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((sk) => (
                <div
                  key={sk}
                  className="h-72 rounded-2xl border border-slate-200 bg-white animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : !collection ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-14 text-center space-y-3">
            <p className="text-base font-bold text-navy">Collection not found</p>
            <Link
              href="/collections"
              className="inline-flex items-center justify-center rounded-xl bg-brand-gradient px-5 py-2.5 text-xs font-semibold text-white"
            >
              Browse Collections
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Collection Banner at Full Uploaded Dimensions (No Cropping or Compression) */}
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
              {coverBanner ? (
                <div className="relative w-full bg-slate-50">
                  <img
                    src={coverBanner}
                    alt={title}
                    className="block w-full h-auto"
                  />
                </div>
              ) : (
                <div className="h-44 w-full bg-brand-gradient" />
              )}

              <div className="flex flex-col gap-2 border-t border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
                    {title}
                  </h1>
                  {collection.description && (
                    <p className="mt-1 text-xs sm:text-sm text-slate-500">
                      {collection.description}
                    </p>
                  )}
                </div>
                <span className="self-start sm:self-auto rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-royal whitespace-nowrap">
                  {products.length} {products.length === 1 ? "Garment" : "Garments"}
                </span>
              </div>
            </section>

            {/* Products inside this Collection */}
            <section>
              {products.length === 0 ? (
                <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center space-y-2">
                  <p className="text-sm font-bold text-navy">
                    No active garments in {title} yet
                  </p>
                  <Link href="/" className="text-xs font-semibold text-royal hover:underline">
                    View all products →
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {products.map((product) => (
                    <ProductCard
                      key={getProductId(product) || getProductName(product)}
                      product={product}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <Footer />
      <ProductModal />
      <CartDrawer />
      <ToastBar />
    </div>
  );
}
