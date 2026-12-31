"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    cartCount,
    wishlistCount,
    setBagOpen,
    searchQuery,
    setSearchQuery,
    setSelectedCollectionId,
    liveUpdates,
    clearLiveUpdates,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (pathname !== "/") {
      router.push("/");
    }
  };

  const totalLiveUpdates = liveUpdates.products + liveUpdates.collections;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 glass-header">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
        {/* Brand Logo + Simple Nav */}
        <div className="flex items-center gap-7">
          <Link
            href="/"
            onClick={() => {
              setSelectedCollectionId("all");
              setSearchQuery("");
              clearLiveUpdates("all");
            }}
            className="inline-flex items-center shrink-0"
          >
            <img
              src="/logo.png"
              alt="Dhaaga Studio"
              className="h-10 w-auto object-contain"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-1.5 text-xs font-semibold">
            <Link
              href="/"
              onClick={() => clearLiveUpdates("products")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
                pathname === "/"
                  ? "bg-blue-50 text-royal"
                  : "text-slate-600 hover:bg-slate-100 hover:text-navy"
              }`}
            >
              <span>Shop</span>
              {liveUpdates.products > 0 && (
                <span
                  title={`${liveUpdates.products} live catalog update(s)`}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-1.5 py-0.2 font-mono text-[10px] font-bold text-white"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                  {liveUpdates.products}
                </span>
              )}
            </Link>

            <Link
              href="/collections"
              onClick={() => clearLiveUpdates("collections")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
                pathname?.startsWith("/collections")
                  ? "bg-blue-50 text-royal"
                  : "text-slate-600 hover:bg-slate-100 hover:text-navy"
              }`}
            >
              <span>Collections</span>
              {liveUpdates.collections > 0 && (
                <span
                  title={`${liveUpdates.collections} collection update(s)`}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-1.5 py-0.2 font-mono text-[10px] font-bold text-white"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                  {liveUpdates.collections}
                </span>
              )}
            </Link>

            <Link
              href="/wishlist"
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
                pathname === "/wishlist"
                  ? "bg-blue-50 text-royal"
                  : "text-slate-600 hover:bg-slate-100 hover:text-navy"
              }`}
            >
              <span>Wishlist</span>
              {wishlistCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-100 px-1 font-mono text-[10px] font-bold text-royal">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              className={`rounded-xl px-3.5 py-2 transition ${
                pathname === "/cart"
                  ? "bg-blue-50 text-royal"
                  : "text-slate-600 hover:bg-slate-100 hover:text-navy"
              }`}
            >
              Cart
            </Link>
          </nav>
        </div>

        {/* Search + Quick Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {totalLiveUpdates > 0 && (
            <button
              type="button"
              onClick={() => clearLiveUpdates("all")}
              title="Live catalog updated — click to dismiss"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 cursor-pointer"
            >
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
              <span>{totalLiveUpdates} live update{totalLiveUpdates > 1 ? "s" : ""}</span>
            </button>
          )}

          <div className="relative hidden sm:block w-52 md:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search garments, SKU…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-7 py-1.5 text-xs text-navy placeholder:text-slate-400 transition focus:border-royal focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-navy cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:text-royal md:hidden"
          >
            <Heart className="h-4 w-4" />
            {wishlistCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-royal px-1 font-mono text-[9px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-3.5 py-2 text-xs font-semibold text-white shadow-blue-glow-sm transition hover:brightness-105 cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Cart</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 font-mono text-[11px] font-bold text-white tabular-nums">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-700 md:hidden cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            {totalLiveUpdates > 0 && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 space-y-3 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search garments, SKU…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs text-navy focus:border-royal focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-col space-y-1 text-xs font-semibold">
            <Link
              href="/"
              onClick={() => {
                clearLiveUpdates("products");
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-between rounded-xl px-3 py-2 text-slate-700 hover:bg-blue-50 hover:text-royal"
            >
              <span>Shop</span>
              {liveUpdates.products > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.5 font-mono text-[10px] text-white">
                  {liveUpdates.products}
                </span>
              )}
            </Link>
            <Link
              href="/collections"
              onClick={() => {
                clearLiveUpdates("collections");
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-between rounded-xl px-3 py-2 text-slate-700 hover:bg-blue-50 hover:text-royal"
            >
              <span>Collections</span>
              {liveUpdates.collections > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.5 font-mono text-[10px] text-white">
                  {liveUpdates.collections}
                </span>
              )}
            </Link>
            <Link
              href="/wishlist"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2 text-slate-700 hover:bg-blue-50 hover:text-royal"
            >
              Wishlist ({wishlistCount})
            </Link>
            <Link
              href="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2 text-slate-700 hover:bg-blue-50 hover:text-royal"
            >
              Cart ({cartCount})
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
