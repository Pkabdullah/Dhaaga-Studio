"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Heart } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import ProductModal from "@/components/ProductModal";
import CartDrawer from "@/components/CartDrawer";
import ToastBar from "@/components/ToastBar";
import { useStore } from "@/context/StoreContext";
import { getProductId } from "@/lib/storefrontHelpers";

export default function WishlistPage() {
  const { wishlist } = useStore();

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
              <span>Back to Shop</span>
            </Link>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy">
              Your Wishlist ({wishlist.length})
            </h1>
          </div>
        </div>

        {wishlist.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-14 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-royal">
              <Heart className="h-5 w-5" />
            </div>
            <p className="text-base font-bold text-navy">Your wishlist is empty</p>
            <p className="text-xs text-slate-500">
              Tap the heart icon on any garment to save it for later.
            </p>
            <Link
              href="/"
              className="mt-2 inline-flex items-center justify-center rounded-xl bg-brand-gradient px-5 py-2.5 text-xs font-semibold text-white shadow-blue-glow-sm"
            >
              Explore Garments
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {wishlist.map((product) => (
              <ProductCard key={getProductId(product)} product={product} />
            ))}
          </div>
        )}
      </main>

      <Footer />
      <ProductModal />
      <CartDrawer />
      <ToastBar />
    </div>
  );
}
