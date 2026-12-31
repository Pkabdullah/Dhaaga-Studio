"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Download,
  Landmark,
  Printer,
  Truck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import api from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { formatPrice } from "@/lib/storefrontHelpers";
import {
  InvoiceOrderData,
  downloadStorefrontInvoice,
  printStorefrontInvoice,
} from "@/lib/invoice";

type PaymentMethod = "Cash on Delivery" | "Bank Transfer" | "Card";

export default function CheckoutPage() {
  const { cart, cartSubtotal, clearCart } = useStore();

  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Lahore");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash on Delivery");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<InvoiceOrderData | null>(null);

  const shippingFee = cartSubtotal >= 5000 || cartSubtotal === 0 ? 0 : 250;
  const grandTotal = cartSubtotal + shippingFee;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setCheckoutError("");

    const orderPayload = {
      customer: {
        name: customerName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
      },
      items: cart.map((item) => ({
        productId: item.productId,
        name: item.name,
        sku: item.sku,
        color: item.color,
        size: item.size,
        quantity: item.quantity,
        unitPrice: item.price,
      })),
      paymentMethod,
      shippingFee,
      notes: notes.trim(),
    };

    try {
      const { data } = await api.post("/orders", orderPayload);
      const saved = data?.data;
      const invoiceSnapshot: InvoiceOrderData = {
        orderRef: saved?.orderRef || `DHG-${Math.floor(100000 + Math.random() * 900000)}`,
        createdAt: saved?.createdAt || new Date().toISOString(),
        paymentMethod,
        customer: orderPayload.customer,
        items: cart.map((item) => ({
          name: item.name,
          sku: item.sku,
          color: item.color,
          size: item.size,
          quantity: item.quantity,
          price: item.price,
        })),
        subtotal: saved?.subtotal ?? cartSubtotal,
        shippingFee: saved?.shippingFee ?? shippingFee,
        total: saved?.total ?? grandTotal,
      };

      setPlacedOrder(invoiceSnapshot);
      clearCart();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Unable to place order. Please ensure the server is running and check item stock.";
      setCheckoutError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-navy">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 pt-8 sm:px-8">
        {placedOrder ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center space-y-5 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.14)]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-royal">
              <CheckCircle2 className="h-7 w-7" />
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
                Order Confirmed
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-navy">
                Thank you, {placedOrder.customer.name}!
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Your order{" "}
                <span className="font-mono font-bold text-royal">
                  {placedOrder.orderRef}
                </span>{" "}
                has been placed and saved for delivery to {placedOrder.customer.city}.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-left text-xs space-y-2">
              <div className="flex justify-between text-slate-600">
                <span>Customer</span>
                <span className="font-semibold text-navy">{placedOrder.customer.name}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Phone</span>
                <span className="font-semibold text-navy">{placedOrder.customer.phone}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Payment</span>
                <span className="font-semibold text-navy">{placedOrder.paymentMethod}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-navy">
                <span>Total Paid / Due</span>
                <span className="tabular-nums">{formatPrice(placedOrder.total)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => printStorefrontInvoice(placedOrder)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-gradient px-4 py-3 text-xs font-semibold text-white shadow-blue-glow-sm hover:brightness-105 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>Print / Save Invoice PDF</span>
              </button>
              <button
                type="button"
                onClick={() => downloadStorefrontInvoice(placedOrder)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-navy hover:border-royal hover:text-royal cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Download Invoice</span>
              </button>
            </div>

            <Link
              href="/"
              className="inline-block text-xs font-semibold text-royal hover:underline pt-2"
            >
              Continue shopping →
            </Link>
          </div>
        ) : cart.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-14 text-center space-y-3">
            <p className="text-base font-bold text-navy">Your cart is empty</p>
            <p className="text-xs text-slate-500">
              Add at least one garment before checking out.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl bg-brand-gradient px-5 py-2.5 text-xs font-semibold text-white shadow-blue-glow-sm"
            >
              Return to Shop
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <Link
                href="/cart"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-royal"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Cart</span>
              </Link>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy">
                Checkout
              </h1>
            </div>

            <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {checkoutError && (
                <div className="lg:col-span-12 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                  {checkoutError}
                </div>
              )}
              {/* Customer & Shipping Form */}
              <div className="lg:col-span-7 space-y-5">
                <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="text-base font-bold text-navy">Customer &amp; Delivery Details</h2>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ayesha Khan"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-navy focus:border-royal focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ayesha@example.com"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-navy focus:border-royal focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="03XX-XXXXXXX"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-navy focus:border-royal focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        City <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Lahore"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-navy focus:border-royal focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Street Address <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House, street, block, landmark…"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-navy focus:border-royal focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Order Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Delivery instructions…"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-navy focus:border-royal focus:bg-white focus:outline-none"
                    />
                  </div>
                </section>

                {/* Payment Method */}
                <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3">
                  <h2 className="text-base font-bold text-navy">Payment Method</h2>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {(
                      [
                        { id: "Cash on Delivery", Icon: Truck },
                        { id: "Bank Transfer", Icon: Landmark },
                        { id: "Card", Icon: CreditCard },
                      ] as const
                    ).map(({ id, Icon }) => {
                      const active = paymentMethod === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setPaymentMethod(id)}
                          className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-semibold transition cursor-pointer ${
                            active
                              ? "border-royal bg-blue-50 text-royal ring-2 ring-blue-500/15"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{id}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Order Review Sidebar */}
              <aside className="lg:col-span-5">
                <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="text-base font-bold text-navy">Order Review</h2>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 pr-1">
                    {cart.map((item) => (
                      <div key={item.key} className="flex items-center justify-between gap-3 py-3 text-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-12 w-12 rounded-xl border border-slate-200 object-cover shrink-0"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[10px] font-bold text-indigo-deep">
                              {item.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-navy truncate">{item.name}</p>
                            <p className="font-mono text-[10px] text-slate-400">
                              {item.color} · {item.size} × {item.quantity}
                            </p>
                          </div>
                        </div>
                        <span className="font-bold text-navy tabular-nums shrink-0">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 border-t border-slate-200 pt-4 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-semibold text-navy tabular-nums">
                        {formatPrice(cartSubtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Shipping</span>
                      <span className="font-semibold text-navy tabular-nums">
                        {shippingFee === 0 ? "Free" : formatPrice(shippingFee)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-navy">
                      <span>Total</span>
                      <span className="tabular-nums">{formatPrice(grandTotal)}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-brand-gradient py-3.5 text-xs font-semibold text-white shadow-blue-glow-sm transition hover:brightness-105 disabled:opacity-50 cursor-pointer"
                  >
                    {submitting
                      ? "Placing Order…"
                      : `Place Order · ${formatPrice(grandTotal)}`}
                  </button>
                </div>
              </aside>
            </form>
          </>
        )}
      </main>

      <Footer />
      <CartDrawer />
    </div>
  );
}
