"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Download,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Repeat,
  Search,
  ShoppingBag,
  Users,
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
  CustomerSummary,
  ORDER_STATUS_META,
  OrderRecord,
  deriveCustomersFromOrders,
  formatOrderDate,
} from "../../lib/orders";

export default function CustomersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
  const [selected, setSelected] = useState<CustomerSummary | null>(null);

  const loadCustomers = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/orders");
      setOrders(Array.isArray(data?.data) ? data.data : []);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Unable to load customer records.";
      setError(msg);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers(false);
  }, [loadCustomers]);

  useRealtimeSync(["orders_updated"], () => loadCustomers(true));

  const customers = useMemo(() => deriveCustomersFromOrders(orders), [orders]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const cities = useMemo(
    () => ["all", ...Array.from(new Set(customers.map((c) => c.city).filter(Boolean)))],
    [customers]
  );

  const metrics = useMemo(() => {
    const total = customers.length;
    const repeat = customers.filter((c) => c.totalOrders > 1).length;
    const ltv = customers.reduce((sum, c) => sum + c.totalSpent, 0);
    const totalOrders = customers.reduce((sum, c) => sum + c.totalOrders, 0);
    const avgOrder = totalOrders > 0 ? Math.round(ltv / totalOrders) : 0;
    return { total, repeat, ltv, avgOrder };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (cityFilter !== "all" && c.city !== cityFilter) return false;
      if (q) {
        const hit =
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [customers, search, cityFilter]);

  return (
    <AdminShell breadcrumb="Customers">
      <div className="space-y-6">
        <FadeSlide>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
                  CRM &amp; Buyers
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Checkout Sync
                </span>
              </div>
              <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
                Customers
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Customer details automatically stored whenever a buyer checks out on the storefront.
              </p>
            </div>

            <button
              type="button"
              onClick={() => loadCustomers(false)}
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
                Customer Value
              </p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums">
                {loading ? "—" : <AnimatedCounter value={metrics.ltv} prefix="Rs. " />}
              </p>
              <p className="mt-1 text-xs text-blue-100/85">Combined lifetime spend</p>
            </div>
          </FadeSlide>

          <FadeSlide delay={0.04}>
            <div className="rounded-3xl border border-slate-200 bg-white p-5 transition duration-150 hover:-translate-y-0.5 hover:shadow-card-hover">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Total Customers</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-royal">
                  <Users className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-navy tabular-nums">
                {loading ? "—" : <AnimatedCounter value={metrics.total} />}
              </p>
              <p className="mt-1 text-xs text-slate-400">Unique buyer profiles</p>
            </div>
          </FadeSlide>

          <FadeSlide delay={0.06}>
            <div className="rounded-3xl border border-slate-200 bg-white p-5 transition duration-150 hover:-translate-y-0.5 hover:shadow-card-hover">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Repeat Buyers</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
                  <Repeat className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-navy tabular-nums">
                {loading ? "—" : <AnimatedCounter value={metrics.repeat} />}
              </p>
              <p className="mt-1 text-xs text-slate-400">2+ orders placed</p>
            </div>
          </FadeSlide>

          <FadeSlide delay={0.08}>
            <div className="rounded-3xl border border-slate-200 bg-white p-5 transition duration-150 hover:-translate-y-0.5 hover:shadow-card-hover">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Avg. Order Value</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ShoppingBag className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-navy tabular-nums">
                {loading ? "—" : <AnimatedCounter value={metrics.avgOrder} prefix="Rs. " />}
              </p>
              <p className="mt-1 text-xs text-slate-400">Across recorded orders</p>
            </div>
          </FadeSlide>
        </section>

        {/* Customers Table */}
        <FadeSlide delay={0.08}>
          <section className="rounded-3xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, phone…"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-navy placeholder:text-slate-400 focus:border-royal focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              <select
                aria-label="Filter by city"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-royal focus:outline-none cursor-pointer"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c === "all" ? "All cities" : c}
                  </option>
                ))}
              </select>
            </div>

            {loading ? (
              <div className="p-12 text-center text-xs text-slate-400">Loading customers…</div>
            ) : filtered.length === 0 ? (
              <div className="p-14 text-center space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-royal">
                  <Users className="h-5 w-5" />
                </div>
                <p className="text-sm font-bold text-navy">
                  {customers.length === 0 ? "No customers recorded yet" : "No customers match your search"}
                </p>
                <p className="text-xs text-slate-400">
                  Customer profiles appear automatically as soon as buyers complete checkout on your storefront.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <th className="py-3 pl-6 pr-3">Customer</th>
                      <th className="py-3 px-3">Contact</th>
                      <th className="py-3 px-3">Location</th>
                      <th className="py-3 px-3 text-center">Orders</th>
                      <th className="py-3 px-3">Last Order</th>
                      <th className="py-3 pl-3 pr-6 text-right">Total Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((cust) => {
                      const initials = cust.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase();
                      return (
                        <tr
                          key={cust.id}
                          onClick={() => setSelected(cust)}
                          className="transition hover:bg-blue-50/40 cursor-pointer"
                        >
                          <td className="py-3.5 pl-6 pr-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-[11px] font-bold text-white shadow-blue-glow-sm">
                                {initials}
                              </div>
                              <div>
                                <p className="font-semibold text-navy">{cust.name}</p>
                                <span
                                  className={`text-[10px] font-semibold ${
                                    cust.totalOrders > 1 ? "text-royal" : "text-slate-400"
                                  }`}
                                >
                                  {cust.totalOrders > 1 ? "Repeat buyer" : "First-time"}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 text-slate-600">
                            <p>{cust.phone}</p>
                            <p className="text-[11px] text-slate-400">{cust.email || "—"}</p>
                          </td>

                          <td className="py-3.5 px-3">
                            <p className="font-medium text-navy">{cust.city}</p>
                            <p className="text-[11px] text-slate-400 truncate max-w-[190px]">
                              {cust.address}
                            </p>
                          </td>

                          <td className="py-3.5 px-3 text-center">
                            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 px-1.5 font-mono text-xs font-bold text-royal">
                              {cust.totalOrders}
                            </span>
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <p className="font-mono text-[11px] font-semibold text-slate-600">
                              {cust.lastOrderRef}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {formatOrderDate(cust.lastOrderDate)}
                            </p>
                          </td>

                          <td className="py-3.5 pl-3 pr-6 text-right font-bold text-navy tabular-nums whitespace-nowrap">
                            {formatCurrency(cust.totalSpent)}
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

      {/* Customer Profile & Order History Drawer */}
      <AnimatePresence>
        {selected && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="fixed inset-0 bg-slate-950/35 backdrop-blur-xs"
              onClick={() => setSelected(null)}
            />

            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={SNAPPY_SPRING}
              className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
            >
              <div className="h-1 w-full bg-brand-gradient" />

              <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal">
                    Customer Profile
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-navy">{selected.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Orders
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-navy tabular-nums">
                      {selected.totalOrders}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Total Spent
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-royal tabular-nums">
                      {formatCurrency(selected.totalSpent)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-slate-200 p-4 text-xs text-slate-600">
                  <div className="flex items-center gap-2.5">
                    <Mail className="h-3.5 w-3.5 text-royal shrink-0" />
                    <span className="truncate">{selected.email || "No email provided"}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-3.5 w-3.5 text-royal shrink-0" />
                    <span>{selected.phone}</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 text-royal shrink-0" />
                    <span>
                      {selected.address}, {selected.city}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Order History
                  </p>
                  {selected.orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-royal">
                          {ord.orderRef}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            ORDER_STATUS_META[ord.status].badgeClass
                          }`}
                        >
                          {ORDER_STATUS_META[ord.status].label}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{formatOrderDate(ord.createdAt)}</span>
                        <span className="font-bold text-navy tabular-nums">
                          {formatCurrency(ord.total)}
                        </span>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openPrintableInvoice(ord)}
                          className="flex-1 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-700 hover:border-blue-200 hover:text-royal cursor-pointer"
                        >
                          Print / PDF Invoice
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadInvoiceFile(ord)}
                          className="inline-flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-royal hover:bg-blue-100 cursor-pointer"
                          title="Download Invoice"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </AdminShell>
  );
}
