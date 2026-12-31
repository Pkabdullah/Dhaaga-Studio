"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/lib/storefrontHelpers";

export default function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    bagOpen,
    setBagOpen,
    updateQuantity,
    removeFromCart,
  } = useStore();

  useEffect(() => {
    if (!bagOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBagOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bagOpen, setBagOpen]);

  const freeShippingRemaining = Math.max(0, 5000 - cartSubtotal);

  return (
    <AnimatePresence>
      {bagOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-xs"
            onClick={() => setBagOpen(false)}
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 520, damping: 38, mass: 0.65 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="h-1 w-full bg-brand-gradient" />

            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal">
                  Shopping Bag
                </p>
                <h2 className="text-base font-bold text-navy">
                  Your Cart ({cartCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label="Close cart drawer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {cart.length > 0 && (
              <div className="border-b border-slate-100 bg-blue-50/70 px-6 py-2.5 text-[11px] font-medium text-indigo-deep">
                {freeShippingRemaining === 0 ? (
                  <span>You unlocked Free Shipping across Pakistan!</span>
                ) : (
                  <span>
                    Add <strong>{formatPrice(freeShippingRemaining)}</strong> more for free shipping.
                  </span>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-royal">
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-bold text-navy">Your cart is empty</p>
                  <p className="text-xs text-slate-400">
                    Add garments from the storefront to get started.
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.key}
                    className="flex gap-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 p-3"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-20 w-16 shrink-0 rounded-xl border border-slate-200 object-cover bg-white"
                      />
                    ) : (
                      <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-xs font-bold text-indigo-deep">
                        {item.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.productId}`}
                          onClick={() => setBagOpen(false)}
                          className="text-xs font-bold text-navy hover:text-royal truncate"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          aria-label="Remove item"
                          className="text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                        {item.color} · Size {item.size}
                      </p>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center rounded-xl border border-slate-200 bg-white">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, -1)}
                            className="px-2 py-1 text-slate-600 hover:text-navy cursor-pointer"
                            aria-label="Decrease"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-2 font-mono text-xs font-bold text-navy tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.maxStock}
                            onClick={() => updateQuantity(item.key, 1)}
                            className="px-2 py-1 text-slate-600 hover:text-royal disabled:opacity-40 cursor-pointer"
                            aria-label="Increase"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="text-xs font-extrabold text-navy tabular-nums">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-slate-200 bg-slate-50/70 px-6 py-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-500">Subtotal</span>
                  <span className="text-base font-extrabold text-navy tabular-nums">
                    {formatPrice(cartSubtotal)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/cart"
                    onClick={() => setBagOpen(false)}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-navy transition hover:border-royal hover:text-royal"
                  >
                    View Cart
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setBagOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-gradient py-2.5 text-xs font-semibold text-white shadow-blue-glow-sm transition hover:brightness-105"
                  >
                    <span>Checkout</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
