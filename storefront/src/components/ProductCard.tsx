"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Heart, Plus, SlidersHorizontal } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { Product } from "@/types/storefront";
import {
  formatPrice,
  getDefaultVariant,
  getProductGallery,
  getProductId,
  getProductName,
  getProductStock,
} from "@/lib/storefrontHelpers";

export default function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, isWishlisted, setActiveProduct } = useStore();
  const [justAdded, setJustAdded] = useState(false);

  const id = getProductId(product);
  const name = getProductName(product);
  const stock = getProductStock(product);
  const threshold = Number(product.lowStockThreshold ?? 10);
  const gallery = getProductGallery(product);
  const cover = gallery[0] || "";
  const wishlisted = isWishlisted(id);
  const price = Number(product.price || 0);

  const stockBadgeClass =
    stock === 0
      ? "bg-rose-600 text-white"
      : stock <= threshold
        ? "bg-rose-100 text-rose-700 border border-rose-200"
        : "bg-amber-100 text-amber-800 border border-amber-200";

  const stockBadgeLabel =
    stock === 0 ? "Out of Stock" : `${String(stock).padStart(2, "0")} Left`;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (stock <= 0) return;

    const def = getDefaultVariant(product);
    addToCart(
      {
        productId: id || name,
        name,
        sku: product.sku || "",
        price,
        image: cover,
        color: def.color,
        size: def.size,
        quantity: 1,
        maxStock: Math.max(1, def.maxStock || stock),
      },
      true
    );

    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1100);
  };

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3 transition-all duration-150 hover:border-royal hover:shadow-card-hover">
      <div>
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-50">
          <Link href={`/products/${id}`} className="block h-full w-full">
            {cover ? (
              <img
                src={cover}
                alt={name}
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm font-bold text-slate-400">
                {name.slice(0, 2).toUpperCase()}
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product);
            }}
            aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
            className={`absolute top-2.5 left-2.5 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-xs transition cursor-pointer ${
              wishlisted
                ? "border-rose-200 bg-rose-50 text-rose-600"
                : "border-slate-200/80 bg-white/90 text-slate-600 hover:border-royal hover:text-royal"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${wishlisted ? "fill-rose-500" : ""}`} />
          </button>

          <span
            className={`absolute top-2.5 right-2.5 rounded-lg px-2 py-0.5 text-[11px] font-bold tabular-nums shadow-2xs ${stockBadgeClass}`}
          >
            {stockBadgeLabel}
          </span>
        </div>

        <div className="mt-3 flex items-start justify-between gap-2 px-0.5">
          <Link
            href={`/products/${id}`}
            className="text-sm font-semibold text-navy transition hover:text-royal line-clamp-2 leading-snug"
          >
            {name}
          </Link>
          <span className="shrink-0 text-sm font-extrabold text-navy tabular-nums">
            {formatPrice(price)}
          </span>
        </div>
      </div>

      {/* Bottom Action Row: clear high-contrast hover states (never hides text!) */}
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          disabled={stock <= 0}
          onClick={handleQuickAdd}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${
            justAdded
              ? "bg-royal text-white shadow-blue-glow-sm"
              : "bg-blue-50 text-royal hover:bg-royal hover:text-white"
          }`}
        >
          {stock <= 0 ? (
            <span>Sold Out</span>
          ) : justAdded ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Added</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              <span>Add to Cart</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveProduct(product)}
          title="Choose color & size"
          aria-label="Choose color and size"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-indigo-deep transition-colors duration-150 hover:bg-royal hover:text-white cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
