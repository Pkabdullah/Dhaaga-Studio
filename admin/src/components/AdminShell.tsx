"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Code2,
  Grid3X3,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import AuthGuard from "./AuthGuard";
import api from "../lib/api";
import { useRealtimeSync } from "../lib/useRealtimeSync";
import { SNAPPY_SPRING } from "./MotionPrimitives";

interface AdminUser {
  name?: string;
  email?: string;
  role?: string;
}

interface SearchProduct {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  sku?: string;
  price?: number;
  stock?: number;
  totalStock?: number;
  images?: string[];
}

interface SearchCollection {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  slug?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://dhaaga-studio-production.up.railway.app/api/v1";

interface LiveFeedItem {
  id: string;
  label: string;
  href: string;
  time: string;
}

const navItems = [
  { label: "Dashboard", href: "/", Icon: LayoutDashboard },
  { label: "Inventory", href: "/products", Icon: Package, badgeKey: "products" as const },
  { label: "Variants & Sizes", href: "/variants", Icon: Grid3X3 },
  { label: "Orders", href: "/orders", Icon: ShoppingBag, badgeKey: "orders" as const },
  { label: "Customers", href: "/customers", Icon: Users, badgeKey: "orders" as const },
  { label: "Collections", href: "/collections", Icon: Layers, badgeKey: "collections" as const },
  { label: "Analytics", href: "/analytics", Icon: BarChart3 },
  { label: "Developer API", href: "/developer", Icon: Code2 },
  { label: "Settings", href: "/settings", Icon: Settings },
];

export default function AdminShell({
  children,
  breadcrumb = "Dashboard",
}: {
  children: React.ReactNode;
  breadcrumb?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState<AdminUser>({ name: "Admin", role: "Admin" });

  // Global Search State
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchLoaded, setSearchLoaded] = useState(false);
  const [cachedProducts, setCachedProducts] = useState<SearchProduct[]>([]);
  const [cachedCollections, setCachedCollections] = useState<SearchCollection[]>([]);

  // Real-time update red dot & counters
  const [unread, setUnread] = useState({ orders: 0, products: 0, collections: 0 });
  const [liveFeed, setLiveFeed] = useState<LiveFeedItem[]>([]);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (pathname?.startsWith("/orders") || pathname?.startsWith("/customers")) {
      setUnread((p) => (p.orders === 0 ? p : { ...p, orders: 0 }));
    } else if (pathname?.startsWith("/products") || pathname?.startsWith("/variants")) {
      setUnread((p) => (p.products === 0 ? p : { ...p, products: 0 }));
    } else if (pathname?.startsWith("/collections")) {
      setUnread((p) => (p.collections === 0 ? p : { ...p, collections: 0 }));
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let source: EventSource | null = null;
    const nowLabel = () =>
      new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

    const onOrder = (e: MessageEvent) => {
      let detail = "New storefront order / update";
      try {
        const parsed = JSON.parse(e.data || "{}");
        if (parsed.orderRef) detail = `New order ${parsed.orderRef}`;
      } catch {
        // ignore
      }
      setUnread((p) => ({ ...p, orders: p.orders + 1 }));
      setLiveFeed((prev) => [
        { id: `ord-${Date.now()}`, label: detail, href: "/orders", time: nowLabel() },
        ...prev.slice(0, 7),
      ]);
    };

    const onProduct = (e: MessageEvent) => {
      let detail = "Product stock updated";
      try {
        const parsed = JSON.parse(e.data || "{}");
        if (parsed.reason === "order_placed" && parsed.orderRef) {
          detail = `Stock deducted for ${parsed.orderRef}`;
        }
      } catch {
        // ignore
      }
      setUnread((p) => ({ ...p, products: p.products + 1 }));
      setLiveFeed((prev) => [
        { id: `prd-${Date.now()}`, label: detail, href: "/products", time: nowLabel() },
        ...prev.slice(0, 7),
      ]);
    };

    const onCollection = () => {
      setUnread((p) => ({ ...p, collections: p.collections + 1 }));
      setLiveFeed((prev) => [
        { id: `col-${Date.now()}`, label: "Collection updated", href: "/collections", time: nowLabel() },
        ...prev.slice(0, 7),
      ]);
    };

    try {
      source = new EventSource(`${API_URL}/events`);
      source.addEventListener("orders_updated", onOrder as EventListener);
      source.addEventListener("products_updated", onProduct as EventListener);
      source.addEventListener("collections_updated", onCollection as EventListener);
    } catch {
      // ignore
    }

    return () => {
      if (source) {
        source.removeEventListener("orders_updated", onOrder as EventListener);
        source.removeEventListener("products_updated", onProduct as EventListener);
        source.removeEventListener("collections_updated", onCollection as EventListener);
        source.close();
      }
    };
  }, []);

  const totalUnread = unread.orders + unread.products + unread.collections;

  useEffect(() => {
    try {
      const raw =
        localStorage.getItem("dhaaga_admin") || localStorage.getItem("dhaaga_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        setUser({
          name: parsed?.name || parsed?.fullName || "Admin",
          email: parsed?.email || "",
          role: parsed?.role || "Admin",
        });
      }
      const savedCollapse = localStorage.getItem("dhaaga_sidebar_collapsed");
      if (savedCollapse === "1") setCollapsed(true);
    } catch {
      // ignore localStorage errors
    }
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("dhaaga_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === "Escape") {
        setSearchFocused(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const ensureSearchIndex = async (force = false) => {
    if (searchLoaded && !force) return;
    setSearchLoaded(true);
    try {
      const [prodRes, colRes] = await Promise.allSettled([
        api.get("/products?limit=200"),
        api.get("/collections"),
      ]);
      if (prodRes.status === "fulfilled") {
        const pData = prodRes.value.data;
        setCachedProducts(Array.isArray(pData) ? pData : pData?.data || pData?.products || []);
      }
      if (colRes.status === "fulfilled") {
        const cData = colRes.value.data;
        setCachedCollections(Array.isArray(cData) ? cData : cData?.data || cData?.collections || []);
      }
    } catch {
      // ignore
    }
  };

  useRealtimeSync(["products_updated", "collections_updated"], () => {
    if (searchLoaded) ensureSearchIndex(true);
  });

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        products: cachedProducts.slice(0, 4),
        collections: cachedCollections.slice(0, 2),
        pages: navItems.slice(0, 4),
      };
    }

    return {
      products: cachedProducts
        .filter((p) => {
          const name = (p.name || p.title || "").toLowerCase();
          const sku = (p.sku || "").toLowerCase();
          return name.includes(q) || sku.includes(q);
        })
        .slice(0, 5),
      collections: cachedCollections
        .filter((c) => {
          const name = (c.name || c.title || "").toLowerCase();
          const slug = (c.slug || "").toLowerCase();
          return name.includes(q) || slug.includes(q);
        })
        .slice(0, 3),
      pages: navItems.filter((n) => n.label.toLowerCase().includes(q)),
    };
  }, [searchQuery, cachedProducts, cachedCollections]);

  const handleSignOut = () => {
    localStorage.removeItem("dhaaga_token");
    localStorage.removeItem("dhaaga_admin");
    localStorage.removeItem("dhaaga_user");
    router.replace("/login");
  };

  const initials = (user.name || "DS")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const roleLabel = user.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
    : "Admin";

  const renderSidebarInner = (isCollapsed: boolean, isMobile = false) => (
    <div className="flex h-full flex-col justify-between px-3 py-5">
      <div>
        {/* Dhaaga Studio logo.png */}
        <div
          className={`flex items-center ${
            isCollapsed ? "justify-center" : "justify-between px-2"
          }`}
        >
          <Link href="/" className="flex items-center min-w-0">
            {isCollapsed ? (
              <img
                src="/logo.png"
                alt="Dhaaga Studio"
                className="h-8 w-12 object-contain"
              />
            ) : (
              <img
                src="/logo.png"
                alt="Dhaaga Studio"
                className="h-11 w-auto max-w-[172px] object-contain"
              />
            )}
          </Link>

          {!isMobile && !isCollapsed && (
            <button
              type="button"
              onClick={toggleCollapse}
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-navy cursor-pointer"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {!isMobile && isCollapsed && (
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={toggleCollapse}
              title="Expand sidebar"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-navy cursor-pointer"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <div className="mt-7">
          {!isCollapsed && (
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Workspace
            </p>
          )}

          <nav className="mt-2 space-y-1">
            {navItems.map((item) => {
              const Icon = item.Icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.href);
              const badgeCount = item.badgeKey ? unread[item.badgeKey] : 0;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={isCollapsed ? item.label : undefined}
                  onClick={() => {
                    setMobileOpen(false);
                    if (item.badgeKey) {
                      setUnread((p) => ({ ...p, [item.badgeKey!]: 0 }));
                    }
                  }}
                  className={`relative flex items-center rounded-xl text-[13px] font-medium transition-colors duration-150 ${
                    isCollapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5"
                  } ${
                    active
                      ? "text-white"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-navy"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={isMobile ? "sidebar-active-mobile" : "sidebar-active-pill"}
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-xl bg-brand-gradient shadow-blue-glow-sm"
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-4 w-4 shrink-0 ${
                      active ? "text-white" : "text-slate-400"
                    }`}
                    strokeWidth={active ? 2.1 : 1.85}
                  />
                  {!isCollapsed && (
                    <span className="relative z-10 flex-1 truncate">{item.label}</span>
                  )}
                  {badgeCount > 0 && !isCollapsed && (
                    <span className="relative z-10 inline-flex items-center gap-1 rounded-full bg-rose-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                      {badgeCount}
                    </span>
                  )}
                  {badgeCount > 0 && isCollapsed && (
                    <span className="absolute top-1.5 right-1.5 z-10 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Sign Out */}
      <div className="pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={handleSignOut}
          title={isCollapsed ? "Sign out" : undefined}
          className={`flex w-full items-center rounded-xl text-xs font-medium text-slate-500 transition-colors duration-150 hover:bg-rose-50 hover:text-rose-600 cursor-pointer ${
            isCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2.5"
          }`}
        >
          {!isCollapsed && <span>Sign out</span>}
          <LogOut className="h-4 w-4 shrink-0" />
        </button>
      </div>
    </div>
  );

  return (
    <AuthGuard>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-canvas text-navy flex">
          {/* Desktop Collapsible Glassmorphic Sidebar */}
          <motion.aside
            animate={{ width: collapsed ? 80 : 256 }}
            transition={SNAPPY_SPRING}
            className="hidden lg:block lg:shrink-0 border-r border-slate-200/80 glass-panel relative z-20"
          >
            <div className="sticky top-0 h-screen overflow-y-auto overflow-x-hidden">
              {renderSidebarInner(collapsed)}
            </div>
          </motion.aside>

          {/* Mobile Drawer */}
          <AnimatePresence>
            {mobileOpen && (
              <div className="fixed inset-0 z-50 flex lg:hidden">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className="fixed inset-0 bg-slate-950/35 backdrop-blur-xs"
                  onClick={() => setMobileOpen(false)}
                />
                <motion.div
                  initial={{ x: -260 }}
                  animate={{ x: 0 }}
                  exit={{ x: -260 }}
                  transition={SNAPPY_SPRING}
                  className="relative z-10 w-64 max-w-[82vw] glass-panel shadow-2xl"
                >
                  {renderSidebarInner(false, true)}
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Main Workspace Area */}
          <div className="flex flex-1 flex-col min-w-0">
            {/* Glassmorphic Top Header */}
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 glass-panel px-4 sm:px-8">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:text-navy lg:hidden cursor-pointer"
                  aria-label="Open menu"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <span className="text-slate-400">Dhaaga Studio</span>
                  <span className="text-slate-300">/</span>
                  <span className="font-semibold text-navy">{breadcrumb}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:gap-4">
                <div ref={searchContainerRef} className="relative hidden sm:block w-60 md:w-72">
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs transition focus-within:border-royal focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15">
                    <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onFocus={() => {
                        setSearchFocused(true);
                        ensureSearchIndex();
                      }}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setSearchFocused(true);
                      }}
                      placeholder="Search garments, SKUs..."
                      className="w-full bg-transparent text-xs text-navy placeholder:text-slate-400 focus:outline-none"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="text-slate-400 hover:text-navy cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <kbd className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 shrink-0">
                        ⌘K
                      </kbd>
                    )}
                  </div>

                  <AnimatePresence>
                    {searchFocused && (
                      <motion.div
                        initial={{ opacity: 0, y: 4, scale: 0.99 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 2, scale: 0.99 }}
                        transition={{ duration: 0.12 }}
                        className="absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_50px_-15px_rgba(15,23,42,0.18)] z-50"
                      >
                        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                          {searchResults.products.length > 0 && (
                            <div className="p-2">
                              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                Garments
                              </p>
                              {searchResults.products.map((prod, idx) => {
                                const pName = prod.name || prod.title || "Untitled";
                                const stock = prod.totalStock ?? prod.stock ?? 0;
                                return (
                                  <button
                                    key={prod._id || prod.id || idx}
                                    type="button"
                                    onClick={() => {
                                      setSearchFocused(false);
                                      router.push("/products");
                                    }}
                                    className="flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition hover:bg-blue-50/60 cursor-pointer"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      {prod.images?.[0] ? (
                                        <img
                                          src={prod.images[0]}
                                          alt={pName}
                                          className="h-8 w-8 rounded-lg border border-slate-200 object-cover shrink-0"
                                        />
                                      ) : (
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] font-semibold text-indigo-deep">
                                          {pName.slice(0, 2).toUpperCase()}
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <p className="font-semibold text-navy truncate">{pName}</p>
                                        <p className="font-mono text-[10px] text-slate-400 truncate">
                                          {prod.sku || "NO-SKU"} · {stock} units
                                        </p>
                                      </div>
                                    </div>
                                    <span className="shrink-0 font-semibold text-indigo-deep tabular-nums">
                                      Rs. {Number(prod.price || 0).toLocaleString()}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {searchResults.collections.length > 0 && (
                            <div className="p-2">
                              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                Collections
                              </p>
                              {searchResults.collections.map((col, idx) => {
                                const cName = col.name || col.title || "Collection";
                                return (
                                  <button
                                    key={col._id || col.id || idx}
                                    type="button"
                                    onClick={() => {
                                      setSearchFocused(false);
                                      router.push("/collections");
                                    }}
                                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition hover:bg-blue-50/60 cursor-pointer"
                                  >
                                    <span className="font-medium text-navy">{cName}</span>
                                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                      Open <ArrowRight className="h-3 w-3" />
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {searchResults.pages.length > 0 && (
                            <div className="p-2">
                              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                Quick Jump
                              </p>
                              {searchResults.pages.map((pg) => (
                                <button
                                  key={pg.href}
                                  type="button"
                                  onClick={() => {
                                    setSearchFocused(false);
                                    router.push(pg.href);
                                  }}
                                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs text-slate-600 transition hover:bg-blue-50/60 hover:text-navy cursor-pointer"
                                >
                                  <span>{pg.label}</span>
                                  <ArrowRight className="h-3 w-3 text-slate-400" />
                                </button>
                              ))}
                            </div>
                          )}

                          {searchResults.products.length === 0 &&
                            searchResults.collections.length === 0 &&
                            searchResults.pages.length === 0 && (
                              <div className="px-4 py-6 text-center text-xs text-slate-400">
                                No matches for &ldquo;{searchQuery}&rdquo;
                              </div>
                            )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Live Updates Bell */}
                <div ref={bellRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setBellOpen((o) => !o)}
                    aria-label="Live store updates"
                    className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:text-royal cursor-pointer"
                  >
                    <Bell className="h-4 w-4" />
                    {totalUnread > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-bold text-white ring-2 ring-white">
                        {totalUnread}
                      </span>
                    )}
                  </button>

                  {bellOpen && (
                    <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl z-50">
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                        <span className="text-xs font-bold text-navy">Live Store Updates</span>
                        {totalUnread > 0 && (
                          <button
                            type="button"
                            onClick={() => setUnread({ orders: 0, products: 0, collections: 0 })}
                            className="text-[11px] font-semibold text-royal hover:underline cursor-pointer"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                      <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                        {liveFeed.length === 0 ? (
                          <p className="px-4 py-6 text-center text-xs text-slate-400">
                            No recent live events yet.
                          </p>
                        ) : (
                          liveFeed.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => {
                                setBellOpen(false);
                                router.push(ev.href);
                              }}
                              className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs hover:bg-blue-50/50 cursor-pointer"
                            >
                              <span className="flex items-center gap-2 font-medium text-navy truncate pr-2">
                                <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                                <span className="truncate">{ev.label}</span>
                              </span>
                              <span className="font-mono text-[10px] text-slate-400 shrink-0">
                                {ev.time}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* User Chip */}
                <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3 sm:pl-4">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-gradient text-[11px] font-bold text-white shadow-blue-glow-sm">
                    {initials}
                  </div>
                  <div className="hidden sm:block leading-tight">
                    <p className="text-xs font-semibold text-navy">{user.name}</p>
                    <p className="flex items-center gap-1 text-[11px] text-emerald-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      <span>{roleLabel}</span>
                    </p>
                  </div>
                </div>
              </div>
            </header>

            <main className="flex-1 px-4 py-7 sm:px-8">
              <div className="mx-auto max-w-[1320px]">{children}</div>
            </main>
          </div>
        </div>
      </MotionConfig>
    </AuthGuard>
  );
}
