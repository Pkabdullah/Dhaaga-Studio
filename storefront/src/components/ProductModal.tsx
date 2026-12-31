"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Heart, Minus, Plus, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  formatPrice,
  getProductCategory,
  getProductColors,
  getProductGallery,
  getProductId,
  getProductName,
  getProductSizes,
  getVariantStock,
} from "@/lib/storefrontHelpers";

export default function ProductModal() {
  const {
    activeProduct,
    setActiveProduct,
    addToCart,
    toggleWishlist,
    isWishlisted,
  } = useStore();

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("M");
  const [quantity, setQuantity] = useState(1);

  const gallery = useMemo(
    () => (activeProduct ? getProductGallery(activeProduct) : []),
    [activeProduct]
  );

  const colors = useMemo(
    () => (activeProduct ? getProductColors(activeProduct) : []),
    [activeProduct]
  );

  const sizes = useMemo(
    () => (activeProduct ? getProductSizes(activeProduct) : ["S", "M", "L", "XL"]),
    [activeProduct]
  );

  useEffect(() => {
    if (!activeProduct) return;
    setSelectedImageIdx(0);
    setQuantity(1);
    setSelectedColor(colors[0]?.name || "Standard");
    setSelectedSize(sizes[0] || "M");
  }, [activeProduct, colors, sizes]);

  useEffect(() => {
    if (!activeProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveProduct(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeProduct, setActiveProduct]);

  const availableStock = useMemo(() => {
    if (!activeProduct) return 0;
    return getVariantStock(activeProduct, selectedColor, selectedSize);
  }, [activeProduct, selectedColor, selectedSize]);

  useEffect(() => {
    if (availableStock > 0 && quantity > availableStock) {
      setQuantity(availableStock);
    }
  }, [availableStock, quantity]);

  if (!activeProduct) return null;

  const id = getProductId(activeProduct);
  const title = getProductName(activeProduct);
  const price = Number(activeProduct.price || 0);
  const compareAt = Number(activeProduct.compareAtPrice || 0);
  const activeImage = gallery[selectedImageIdx] || gallery[0] || "";
  const wishlisted = isWishlisted(id);

  const handleAdd = () => {
    if (availableStock <= 0) return;
    addToCart({
      productId: id || title,
      name: title,
      sku: activeProduct.sku || "",
      price,
      image: activeImage,
      color: selectedColor,
      size: selectedSize,
      quantity,
      maxStock: availableStock,
    });
    setActiveProduct(null);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
          onClick={() => setActiveProduct(null)}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 6 }}
          transition={{ type: "spring", stiffness: 500, damping: 36 }}
          className="relative z-10 grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl md:grid-cols-12"
        >
          <button
            type="button"
            onClick={() => setActiveProduct(null)}
            aria-label="Close quick view"
            className="absolute top-4 right-4 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 hover:text-navy cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Left Image Gallery */}
          <div className="bg-slate-50 p-5 md:col-span-6 flex flex-col justify-between gap-3">
            <div className="aspect-square w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {activeImage ? (
                <img
                  src={activeImage}
                  alt={title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs font-medium text-slate-400">
                  No image
                </div>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border transition cursor-pointer ${
                      selectedImageIdx === idx
                        ? "border-royal ring-2 ring-blue-500/20"
                        : "border-slate-200 opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Variant Controls */}
          <div className="p-6 md:col-span-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pr-8">
                <span className="rounded-lg bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-royal border border-blue-100">
                  {getProductCategory(activeProduct)}
                </span>
                {activeProduct.sku && (
                  <span className="font-mono text-[11px] text-slate-400">
                    {activeProduct.sku}
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold tracking-tight text-navy">{title}</h2>

              <div className="flex items-baseline gap-2.5">
                <span className="text-xl font-extrabold text-navy tabular-nums">
                  {formatPrice(price)}
                </span>
                {compareAt > price && (
                  <span className="text-sm text-slate-400 line-through tabular-nums">
                    {formatPrice(compareAt)}
                  </span>
                )}
              </div>

              {/* Color Swatches */}
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-2">
                  Color: <span className="text-navy">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => {
                    const active = c.name === selectedColor;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c.name)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? "border-royal bg-blue-50 text-royal"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                        }`}
                      >
                        <span
                          style={{ backgroundColor: c.hex }}
                          className="h-3 w-3 rounded-full border border-slate-300"
                        />
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Size Picker */}
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-2">
                  Size: <span className="text-navy">{selectedSize}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((sz) => {
                    const active = sz === selectedSize;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`h-9 min-w-11 rounded-xl border px-3 font-mono text-xs font-bold transition cursor-pointer ${
                          active
                            ? "border-transparent bg-brand-gradient text-white shadow-blue-glow-sm"
                            : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="text-xs">
                {availableStock > 0 ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {availableStock} units available
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-rose-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    Out of stock
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50">
                  <button
                    type="button"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-2.5 py-2.5 text-slate-600 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2.5 font-mono text-xs font-bold text-navy tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={availableStock <= 0 || quantity >= availableStock}
                    onClick={() => setQuantity((q) => Math.min(availableStock, q + 1))}
                    className="px-2.5 py-2.5 text-slate-600 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={availableStock <= 0}
                  onClick={handleAdd}
                  className="flex-1 rounded-xl bg-brand-gradient px-4 py-2.5 text-xs font-semibold text-white shadow-blue-glow-sm transition hover:brightness-105 disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer"
                >
                  {availableStock > 0
                    ? `Add to Cart · ${formatPrice(price * quantity)}`
                    : "Out of stock"}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(activeProduct)}
                  aria-label="Toggle wishlist"
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
                    wishlisted
                      ? "border-rose-200 bg-rose-50 text-rose-600"
                      : "border-slate-200 bg-white text-slate-500 hover:border-blue-200 hover:text-royal"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${wishlisted ? "fill-rose-500" : ""}`} />
                </button>
              </div>

              <Link
                href={`/products/${id}`}
                onClick={() => setActiveProduct(null)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-indigo-deep transition hover:bg-blue-50/70"
              >
                <span>View full garment details</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
