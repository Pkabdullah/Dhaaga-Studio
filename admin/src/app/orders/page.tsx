"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Printer,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import AdminShell from "../../components/AdminShell";
import {
  AnimatedCounter,
  FadeSlide,
  SNAPPY_SPRING,
} from "../../components/MotionPrimitives";
import api from "../../lib/api";
import { formatCurrency } from "../../lib/apparel";
import { downloadInvoiceFile, openPrintableInvoice } from "../../lib/invoice";
import { useRealtimeSync } from "../../lib/useRealtimeSync";
import {
  ORDER_STATUS_META,
  OrderRecord,
  OrderStatus,
  PAYMENT_STATUS_META,
  PaymentStatus,
  formatOrderDate,
} from "../../lib/orders";

const STATUS_TABS: Array<{ key: "all" | OrderStatus; label: string }> = [
  { key: "all", label: "All orders" },
  { key: "pending", label: "Pending" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusTab, setStatusTab] = useState<"all" | OrderStatus>("all");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/orders");
      const list = Array.isArray(data?.data) ? (data.data as OrderRecord[]) : [];
      setOrders(list);
      setSelectedOrder((prev) =>
        prev ? list.find((o) => o.id === prev.id) || null : null
      );
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Unable to load live orders from server.";
      setError(msg);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders(false);
  }, [loadOrders]);

  useRealtimeSync(["orders_updated"], () => loadOrders(true));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedOrder(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const stats = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== "cancelled");
    const revenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingCount = orders.filter(
      (o) => o.status === "pending" || o.status === "processing"
    ).length;
    const deliveredCount = orders.filter((o) => o.status === "delivered").length;
    return {
      total: orders.length,
      revenue,
      pendingCount,
      deliveredCount,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusTab !== "all" && o.status !== statusTab) return false;
      if (q) {
        const hit =
          o.orderRef.toLowerCase().includes(q) ||
          o.customer.name.toLowerCase().includes(q) ||
          o.customer.email.toLowerCase().includes(q) ||
          o.customer.phone.toLowerCase().includes(q) ||
          o.customer.city.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [orders, statusTab, search]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      const { data } = await api.put(`/orders/${orderId}`, { status: nextStatus });
      const updated = data?.data as OrderRecord | undefined;
      if (updated) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
        setSelectedOrder((prev) => (prev && prev.id === orderId ? updated : prev));
      }
    } catch {
      setError("Failed to update order status.");
    }
  };

  const handlePaymentStatusChange = async (orderId: string, paymentStatus: PaymentStatus) => {
    try {
      const { data } = await api.put(`/orders/${orderId}`, { paymentStatus });
      const updated = data?.data as OrderRecord | undefined;
      if (updated) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
        setSelectedOrder((prev) => (prev && prev.id === orderId ? updated : prev));
      }
    } catch {
      setError("Failed to update payment status.");
    }
  };

  const handleDeleteOrder = async (order: OrderRecord) => {
    if (!window.confirm(`Delete order ${order.orderRef}?`)) return;
    try {
      await api.delete(`/orders/${order.id}`);
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      setSelectedOrder((prev) => (prev && prev.id === order.id ? null : prev));
    } catch {
      setError("Failed to delete order.");
    }
  };

  return (
    <AdminShell breadcrumb="Orders">
      <div className="space-y-6">
        <FadeSlide>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
                  Fulfillment
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Storefront Sync
                </span>
              </div>
              <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
                Orders
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Real-time customer orders from your storefront checkout, with instant stock sync and PDF invoices.
              </p>
            </div>

            <button
              type="button"
              onClick={() => loadOrders(false)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:text-royal cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Sync</span>
            </button>
          </div>
        </FadeSlide>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            {error}
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <FadeSlide delay={0.02}>
            <div className="rounded-3xl bg-hero-mesh p-5 text-white shadow-blue-glow">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
                Gross Revenue
              </p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums">
                {loading ? "—" : <AnimatedCounter value={stats.revenue} prefix="Rs. " />}
              </p>
              <p className="mt-1 text-xs text-blue-100/85">Excludes cancelled orders</p>
            </div>
          </FadeSlide>

          <FadeSlide delay={0.04}>
            <div className="rounded-3xl border border-slate-200 bg-white p-5 transition duration-150 hover:-translate-y-0.5 hover:shadow-card-hover">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Total Orders</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-royal">
                  <ShoppingBag className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-navy tabular-nums">
                {loading ? "—" : <AnimatedCounter value={stats.total} />}
              </p>
              <p className="mt-1 text-xs text-slate-400">Live storefront orders</p>
            </div>
          </FadeSlide>

          <FadeSlide delay={0.06}>
            <div className="rounded-3xl border border-slate-200 bg-white p-5 transition duration-150 hover:-translate-y-0.5 hover:shadow-card-hover">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Needs Action</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-amber-600 tabular-nums">
                {loading ? "—" : <AnimatedCounter value={stats.pendingCount} />}
              </p>
              <p className="mt-1 text-xs text-slate-400">Pending &amp; processing</p>
            </div>
          </FadeSlide>

          <FadeSlide delay={0.08}>
            <div className="rounded-3xl border border-slate-200 bg-white p-5 transition duration-150 hover:-translate-y-0.5 hover:shadow-card-hover">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Delivered</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-emerald-600 tabular-nums">
                {loading ? "—" : <AnimatedCounter value={stats.deliveredCount} />}
              </p>
              <p className="mt-1 text-xs text-slate-400">Completed orders</p>
            </div>
          </FadeSlide>
        </section>

        {/* Main Orders Table */}
        <FadeSlide delay={0.08}>
          <section className="rounded-3xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
              <div className="flex items-center gap-1 overflow-x-auto">
                {STATUS_TABS.map((tab) => {
                  const active = statusTab === tab.key;
                  const count =
                    tab.key === "all"
                      ? orders.length
                      : orders.filter((o) => o.status === tab.key).length;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusTab(tab.key)}
                      className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                        active ? "text-royal" : "text-slate-500 hover:text-navy"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="order-status-pill"
                          transition={SNAPPY_SPRING}
                          className="absolute inset-0 rounded-lg bg-blue-50 border border-blue-200/70"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <span>{tab.label}</span>
                        <span className="font-mono text-[10px] opacity-75">{count}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ref, customer, city…"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-navy placeholder:text-slate-400 focus:border-royal focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                />
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center text-xs text-slate-400">Loading orders…</div>
            ) : filtered.length === 0 ? (
              <div className="p-14 text-center space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-royal">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <p className="text-sm font-bold text-navy">
                  {orders.length === 0 ? "No orders placed yet" : "No orders match your filter"}
                </p>
                <p className="text-xs text-slate-400">
                  Orders placed from the storefront checkout will appear here automatically in real time.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <th className="py-3 pl-6 pr-3">Order</th>
                      <th className="py-3 px-3">Customer</th>
                      <th className="py-3 px-3">Items</th>
                      <th className="py-3 px-3">Payment</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Total</th>
                      <th className="py-3 pl-3 pr-6 text-right">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((order) => {
                      const sMeta = ORDER_STATUS_META[order.status];
                      const pMeta = PAYMENT_STATUS_META[order.paymentStatus];
                      const qtySum = order.items.reduce((s, i) => s + i.quantity, 0);

                      return (
                        <tr
                          key={order.id}
                          onClick={() => setSelectedOrder(order)}
                          className="group transition hover:bg-blue-50/40 cursor-pointer"
                        >
                          <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                            <p className="font-mono text-xs font-bold text-royal">
                              {order.orderRef}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {formatOrderDate(order.createdAt)}
                            </p>
                          </td>

                          <td className="py-3.5 px-3">
                            <p className="font-semibold text-navy">{order.customer.name}</p>
                            <p className="text-[11px] text-slate-400">
                              {order.customer.city} · {order.customer.phone}
                            </p>
                          </td>

                          <td className="py-3.5 px-3 text-slate-600">
                            <p className="font-medium text-navy truncate max-w-[190px]">
                              {order.items[0]?.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {qtySum} {qtySum === 1 ? "piece" : "pieces"}
                              {order.items.length > 1 ? ` · +${order.items.length - 1} more` : ""}
                            </p>
                          </td>

                          <td
                            className="py-3.5 px-3 whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <p className="text-[11px] font-medium text-slate-700 mb-1">
                              {order.paymentMethod}
                            </p>
                            <select
                              aria-label={`Payment for ${order.orderRef}`}
                              value={order.paymentStatus}
                              onChange={(e) =>
                                handlePaymentStatusChange(order.id, e.target.value as PaymentStatus)
                              }
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold cursor-pointer focus:outline-none ${pMeta.badgeClass}`}
                            >
                              {(Object.keys(PAYMENT_STATUS_META) as PaymentStatus[]).map((k) => (
                                <option key={k} value={k}>
                                  {PAYMENT_STATUS_META[k].label}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                            <select
                              aria-label={`Status for ${order.orderRef}`}
                              value={order.status}
                              onChange={(e) =>
                                handleStatusChange(order.id, e.target.value as OrderStatus)
                              }
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer focus:outline-none ${sMeta.badgeClass}`}
                            >
                              {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((key) => (
                                <option key={key} value={key}>
                                  {ORDER_STATUS_META[key].label}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="py-3.5 px-3 text-right font-bold text-navy tabular-nums whitespace-nowrap">
                            {formatCurrency(order.total)}
                          </td>

                          <td
                            className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openPrintableInvoice(order)}
                                title="Print / Save as PDF"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-blue-200 hover:text-royal cursor-pointer"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                <span className="hidden xl:inline">PDF</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => downloadInvoiceFile(order)}
                                title="Download Invoice"
                                className="inline-flex items-center gap-1 rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1.5 text-[11px] font-semibold text-royal transition hover:bg-blue-100 cursor-pointer"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(order)}
                                title="Delete order"
                                className="inline-flex items-center rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </FadeSlide>
      </div>

      {/* Order Detail Slide-Over Drawer */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="fixed inset-0 bg-slate-950/35 backdrop-blur-xs"
              onClick={() => setSelectedOrder(null)}
            />

            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={SNAPPY_SPRING}
              className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
            >
              <div className="h-1 w-full bg-brand-gradient" />

              <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-royal">
                      {selectedOrder.orderRef}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        ORDER_STATUS_META[selectedOrder.status].badgeClass
                      }`}
                    >
                      {ORDER_STATUS_META[selectedOrder.status].label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Placed {formatOrderDate(selectedOrder.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Customer &amp; Delivery
                  </p>
                  <p className="text-sm font-bold text-navy">{selectedOrder.customer.name}</p>
                  <p className="text-xs text-slate-600">
                    {selectedOrder.customer.address}, {selectedOrder.customer.city}
                  </p>
                  <p className="text-xs text-slate-500">
                    {selectedOrder.customer.phone}
                    {selectedOrder.customer.email ? ` · ${selectedOrder.customer.email}` : ""}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-navy">
                    <Truck className="h-4 w-4 text-royal" />
                    <span>Fulfillment Status</span>
                  </div>
                  <select
                    value={selectedOrder.status}
                    onChange={(e) =>
                      handleStatusChange(selectedOrder.id, e.target.value as OrderStatus)
                    }
                    className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer focus:outline-none ${
                      ORDER_STATUS_META[selectedOrder.status].badgeClass
                    }`}
                  >
                    {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((key) => (
                      <option key={key} value={key}>
                        {ORDER_STATUS_META[key].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Order Items
                  </p>
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
                    {selectedOrder.items.map((item, idx) => (
                      <div
                        key={`${item.sku}-${idx}`}
                        className="flex items-start justify-between gap-3 p-3.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-navy">{item.name}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                            {item.sku || "NO-SKU"} · {item.color} · Size {item.size} · Qty{" "}
                            {item.quantity}
                          </p>
                        </div>
                        <span className="font-bold text-navy tabular-nums shrink-0">
                          {formatCurrency(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatCurrency(selectedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping</span>
                    <span className="tabular-nums">
                      {selectedOrder.shippingFee === 0
                        ? "Free"
                        : formatCurrency(selectedOrder.shippingFee)}
                    </span>
                  </div>
                  {selectedOrder.discount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Discount</span>
                      <span className="tabular-nums">
                        −{formatCurrency(selectedOrder.discount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm font-extrabold text-navy">
                    <span>Total ({selectedOrder.paymentMethod})</span>
                    <span className="tabular-nums">{formatCurrency(selectedOrder.total)}</span>
                  </div>
                </div>

                {selectedOrder.notes && (
                  <div className="flex items-start gap-2 rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs text-indigo-deep">
                    <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-royal" />
                    <span>{selectedOrder.notes}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-6 py-4">
                <button
                  type="button"
                  onClick={() => downloadInvoiceFile(selectedOrder)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:text-royal cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download HTML</span>
                </button>
                <button
                  type="button"
                  onClick={() => openPrintableInvoice(selectedOrder)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-4 py-2 text-xs font-semibold text-white shadow-blue-glow-sm hover:brightness-105 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Save Invoice PDF</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </AdminShell>
  );
}
