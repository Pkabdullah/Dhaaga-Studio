"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/lib/storefrontHelpers";

export default function CartPage() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useStore();

  const shippingFee = cartSubtotal >= 5000 || cartSubtotal === 0 ? 0 : 250;
  const grandTotal = cartSubtotal + shippingFee;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-navy">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 pt-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-royal"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Continue shopping</span>
            </Link>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy">
              Shopping Cart ({cartCount})
            </h1>
          </div>

          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
            >
              Clear cart
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-14 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-royal">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <p className="text-base font-bold text-navy">Your cart is empty</p>
            <p className="text-xs text-slate-500">
              Add garments from the shop to start an order.
            </p>
            <Link
              href="/"
              className="mt-2 inline-flex items-center justify-center rounded-xl bg-brand-gradient px-5 py-2.5 text-xs font-semibold text-white shadow-blue-glow-sm"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Cart Items List */}
            <div className="lg:col-span-8 space-y-3">
              {cart.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <Link href={`/products/${item.productId}`} className="shrink-0">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-20 w-20 rounded-xl border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-indigo-deep">
                          {item.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0 space-y-1">
                      <Link
                        href={`/products/${item.productId}`}
                        className="text-sm font-bold text-navy hover:text-royal truncate block"
                      >
                        {item.name}
                      </Link>
                      <p className="font-mono text-[11px] text-slate-400">
                        {item.sku || "NO-SKU"} · {item.color} · Size {item.size}
                      </p>
                      <p className="text-xs font-semibold text-indigo-deep tabular-nums">
                        {formatPrice(item.price)} each
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, -1)}
                        className="px-2.5 py-2 text-slate-600 hover:text-navy cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-3 font-mono text-xs font-bold text-navy tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.maxStock}
                        onClick={() => updateQuantity(item.key, 1)}
                        className="px-2.5 py-2 text-slate-600 hover:text-royal disabled:opacity-40 cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="min-w-24 text-right text-sm font-extrabold text-navy tabular-nums">
                      {formatPrice(item.price * item.quantity)}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      aria-label="Remove item"
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
                <h2 className="text-base font-bold text-navy">Order Summary</h2>

                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal ({cartCount} items)</span>
                    <span className="font-semibold text-navy tabular-nums">
                      {formatPrice(cartSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping</span>
                    <span className="font-semibold text-navy tabular-nums">
                      {shippingFee === 0 ? (
                        <span className="text-emerald-600">Free</span>
                      ) : (
                        formatPrice(shippingFee)
                      )}
                    </span>
                  </div>
                  {cartSubtotal > 0 && cartSubtotal < 5000 && (
                    <p className="rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] font-medium text-royal">
                      Add {formatPrice(5000 - cartSubtotal)} more for free shipping.
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                  <span className="text-sm font-bold text-navy">Estimated Total</span>
                  <span className="text-lg font-extrabold text-navy tabular-nums">
                    {formatPrice(grandTotal)}
                  </span>
                </div>

                <Link
                  href="/checkout"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient py-3 text-xs font-semibold text-white shadow-blue-glow-sm transition hover:brightness-105"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
      <CartDrawer />
    </div>
  );
}
