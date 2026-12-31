"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import ProductModal from "@/components/ProductModal";
import CartDrawer from "@/components/CartDrawer";
import ToastBar from "@/components/ToastBar";
import api from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { useRealtimeSync } from "@/lib/useRealtimeSync";
import { Product } from "@/types/storefront";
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

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params?.id || "");

  const { addToCart, toggleWishlist, isWishlisted } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const loadProduct = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) setLoading(true);
      try {
        const [itemRes, listRes] = await Promise.allSettled([
          api.get(`/products/${id}`),
          api.get("/products?limit=20"),
        ]);

        if (itemRes.status === "fulfilled") {
          const item = itemRes.value.data?.data || itemRes.value.data;
          setProduct(item);
        }

        if (listRes.status === "fulfilled") {
          const raw = listRes.value.data;
          const list = Array.isArray(raw) ? raw : raw?.data || raw?.products || [];
          setRelated(
            list
              .filter(
                (p: Product) =>
                  (p.status || "active") === "active" && getProductId(p) !== id
              )
              .slice(0, 4)
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    loadProduct(false);
  }, [loadProduct]);

  useRealtimeSync(["products_updated"], () => loadProduct(true));

  const gallery = useMemo(() => (product ? getProductGallery(product) : []), [product]);
  const colors = useMemo(() => (product ? getProductColors(product) : []), [product]);
  const sizes = useMemo(() => (product ? getProductSizes(product) : []), [product]);

  useEffect(() => {
    if (!product) return;
    setSelectedImageIdx(0);
    setQuantity(1);
    setSelectedColor(colors[0]?.name || "Standard");
    setSelectedSize(sizes[0] || "M");
  }, [product, colors, sizes]);

  const availableStock = useMemo(() => {
    if (!product) return 0;
    return getVariantStock(product, selectedColor, selectedSize);
  }, [product, selectedColor, selectedSize]);

  useEffect(() => {
    if (availableStock > 0 && quantity > availableStock) {
      setQuantity(availableStock);
    }
  }, [availableStock, quantity]);

  const handleAddToCart = (goToCheckout = false) => {
    if (!product || availableStock <= 0) return;
    addToCart(
      {
        productId: getProductId(product),
        name: getProductName(product),
        sku: product.sku || "",
        price: Number(product.price || 0),
        image: gallery[0] || "",
        color: selectedColor,
        size: selectedSize,
        quantity,
        maxStock: availableStock,
      },
      !goToCheckout
    );
    if (goToCheckout) {
      router.push("/checkout");
    } else {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1500);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-navy">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 pt-6 sm:px-8">
        <div className="mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-royal"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to catalog</span>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-8 rounded-3xl border border-slate-200 bg-white p-6 md:grid-cols-12 animate-pulse">
            <div className="aspect-square rounded-2xl bg-slate-100 md:col-span-6" />
            <div className="space-y-4 md:col-span-6">
              <div className="h-5 w-24 rounded bg-slate-100" />
              <div className="h-8 w-2/3 rounded bg-slate-100" />
              <div className="h-6 w-32 rounded bg-slate-100" />
              <div className="h-24 w-full rounded bg-slate-100" />
            </div>
          </div>
        ) : !product ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-14 text-center space-y-3">
            <p className="text-base font-bold text-navy">Garment not found</p>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-4 py-2 text-xs font-semibold text-white"
            >
              Return to Shop
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-8 rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 lg:grid-cols-12">
              {/* Left Gallery */}
              <div className="lg:col-span-6 space-y-3">
                <div className="relative aspect-[4/4] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  {gallery[selectedImageIdx] || gallery[0] ? (
                    <img
                      src={gallery[selectedImageIdx] || gallery[0]}
                      alt={getProductName(product)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-lg font-bold text-slate-300">
                      {getProductName(product).slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <span
                    className={`absolute top-4 right-4 rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums ${
                      availableStock === 0
                        ? "bg-rose-600 text-white"
                        : availableStock <= 10
                          ? "bg-rose-100 text-rose-700 border border-rose-200"
                          : "bg-amber-100 text-amber-800 border border-amber-200"
                    }`}
                  >
                    {availableStock === 0 ? "Out of Stock" : `${availableStock} Left`}
                  </span>
                </div>

                {gallery.length > 1 && (
                  <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                    {gallery.map((imgUrl, idx) => (
                      <button
                        key={`${imgUrl}-${idx}`}
                        type="button"
                        onClick={() => setSelectedImageIdx(idx)}
                        className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border transition cursor-pointer ${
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

              {/* Right Details & Actions */}
              <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-bold text-royal">
                      {getProductCategory(product)}
                    </span>
                    {product.sku && (
                      <span className="font-mono text-xs text-slate-400">
                        SKU: {product.sku}
                      </span>
                    )}
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
                    {getProductName(product)}
                  </h1>

                  <div className="flex items-baseline gap-3">
                    <span className="text-2xl font-extrabold text-navy tabular-nums">
                      {formatPrice(Number(product.price || 0))}
                    </span>
                    {Number(product.compareAtPrice || 0) > Number(product.price || 0) && (
                      <span className="text-base text-slate-400 line-through tabular-nums">
                        {formatPrice(Number(product.compareAtPrice || 0))}
                      </span>
                    )}
                  </div>

                  {product.description && (
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {product.description}
                    </p>
                  )}

                  {/* Color Selector */}
                  <div className="pt-2">
                    <p className="text-xs font-semibold text-slate-600 mb-2">
                      Colorway: <span className="text-navy">{selectedColor}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {colors.map((c) => {
                        const active = c.name === selectedColor;
                        return (
                          <button
                            key={c.name}
                            type="button"
                            onClick={() => setSelectedColor(c.name)}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                              active
                                ? "border-royal bg-blue-50 text-royal ring-2 ring-blue-500/15"
                                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                            }`}
                          >
                            <span
                              style={{ backgroundColor: c.hex }}
                              className="h-3.5 w-3.5 rounded-full border border-slate-300"
                            />
                            {c.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Size Selector */}
                  <div>
                    <p className="text-xs font-semibold text-slate-600 mb-2">
                      Select Size: <span className="text-navy">{selectedSize}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {sizes.map((sz) => {
                        const active = sz === selectedSize;
                        const szStock = getVariantStock(product, selectedColor, sz);
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setSelectedSize(sz)}
                            className={`h-10 min-w-12 rounded-xl border px-3.5 font-mono text-xs font-bold transition cursor-pointer ${
                              active
                                ? "border-transparent bg-brand-gradient text-white shadow-blue-glow-sm"
                                : szStock === 0
                                  ? "border-slate-200 bg-slate-50 text-slate-400"
                                  : "border-slate-200 bg-white text-navy hover:border-royal"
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
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        {availableStock} units in stock for {selectedColor} / {selectedSize}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-rose-600">
                        <span className="h-2 w-2 rounded-full bg-rose-500" />
                        Out of stock for this variant
                      </span>
                    )}
                  </div>
                </div>

                {/* Purchase Actions */}
                <div className="space-y-3 border-t border-slate-100 pt-5">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50">
                      <button
                        type="button"
                        disabled={quantity <= 1}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="px-3 py-3 text-slate-600 disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="px-3 font-mono text-sm font-bold text-navy tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={availableStock <= 0 || quantity >= availableStock}
                        onClick={() => setQuantity((q) => Math.min(availableStock, q + 1))}
                        className="px-3 py-3 text-slate-600 disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={availableStock <= 0}
                      onClick={() => handleAddToCart(false)}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-xs sm:text-sm font-semibold text-white shadow-blue-glow-sm transition hover:brightness-105 disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer"
                    >
                      {addedFeedback ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Added to Cart</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="h-4 w-4" />
                          <span>
                            {availableStock > 0
                              ? `Add to Cart · ${formatPrice(Number(product.price || 0) * quantity)}`
                              : "Out of Stock"}
                          </span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleWishlist(product)}
                      aria-label="Save to wishlist"
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
                        isWishlisted(getProductId(product))
                          ? "border-rose-200 bg-rose-50 text-rose-600"
                          : "border-slate-200 bg-white text-slate-600 hover:border-royal hover:text-royal"
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isWishlisted(getProductId(product)) ? "fill-rose-500" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {availableStock > 0 && (
                    <button
                      type="button"
                      onClick={() => handleAddToCart(true)}
                      className="w-full rounded-xl border border-blue-200 bg-blue-50 py-3 text-xs font-bold text-royal transition hover:bg-blue-100 cursor-pointer"
                    >
                      Buy Now &amp; Checkout →
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-2 text-[11px] text-slate-500">
                    <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
                      <Truck className="h-4 w-4 text-royal shrink-0" />
                      <span>Free shipping above Rs. 5,000</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
                      <ShieldCheck className="h-4 w-4 text-royal shrink-0" />
                      <span>Downloadable PDF invoice</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Related Products */}
            {related.length > 0 && (
              <section className="mt-12">
                <h2 className="text-lg font-extrabold tracking-tight text-navy mb-4">
                  You may also like
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {related.map((item) => (
                    <ProductCard key={getProductId(item)} product={item} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />
      <ProductModal />
      <CartDrawer />
      <ToastBar />
    </div>
  );
}
