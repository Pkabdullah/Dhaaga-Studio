"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CartItem, Product } from "../types/storefront";
import { getProductId } from "@/lib/storefrontHelpers";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://dhaaga-studio-production.up.railway.app/api/v1";

interface LiveUpdatesState {
  products: number;
  collections: number;
}

interface StoreContextValue {
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, "key">, openDrawer?: boolean) => void;
  updateQuantity: (key: string, delta: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  wishlist: Product[];
  wishlistCount: number;
  toggleWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCollectionId: string;
  setSelectedCollectionId: (id: string) => void;
  activeProduct: Product | null;
  setActiveProduct: (product: Product | null) => void;
  liveUpdates: LiveUpdatesState;
  clearLiveUpdates: (target?: "products" | "collections" | "all") => void;
  toastMessage: string;
  dismissToast: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCollectionId, setSelectedCollectionId] = useState("all");
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [liveUpdates, setLiveUpdates] = useState<LiveUpdatesState>({
    products: 0,
    collections: 0,
  });
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("dhaaga_storefront_cart");
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }

      const savedWish = localStorage.getItem("dhaaga_storefront_wishlist");
      if (savedWish) {
        const parsedWish = JSON.parse(savedWish);
        if (Array.isArray(parsedWish)) setWishlist(parsedWish);
      }
    } catch {
      // ignore localStorage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("dhaaga_storefront_cart", JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem("dhaaga_storefront_wishlist", JSON.stringify(wishlist));
    } catch {
      // ignore quota errors
    }
  }, [wishlist]);

  // Listen to live SSE updates from Express server so storefront displays red-dot counters
  useEffect(() => {
    if (typeof window === "undefined") return;
    let source: EventSource | null = null;

    const onProductsUpdated = () => {
      setLiveUpdates((prev) => ({ ...prev, products: prev.products + 1 }));
    };
    const onCollectionsUpdated = () => {
      setLiveUpdates((prev) => ({ ...prev, collections: prev.collections + 1 }));
    };

    try {
      source = new EventSource(`${API_URL}/events`);
      source.addEventListener("products_updated", onProductsUpdated);
      source.addEventListener("collections_updated", onCollectionsUpdated);
    } catch {
      // ignore if EventSource fails
    }

    return () => {
      if (source) {
        source.removeEventListener("products_updated", onProductsUpdated);
        source.removeEventListener("collections_updated", onCollectionsUpdated);
        source.close();
      }
    };
  }, []);

  const clearLiveUpdates = useCallback((target: "products" | "collections" | "all" = "all") => {
    setLiveUpdates((prev) => {
      if (target === "all") return { products: 0, collections: 0 };
      if (prev[target] === 0) return prev;
      return { ...prev, [target]: 0 };
    });
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? "" : prev));
    }, 2200);
  };

  const addToCart = (incoming: Omit<CartItem, "key">, openDrawer = true) => {
    const key = `${incoming.productId}::${incoming.color}::${incoming.size}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key
            ? {
                ...i,
                maxStock: incoming.maxStock,
                quantity: Math.min(incoming.maxStock, i.quantity + incoming.quantity),
              }
            : i
        );
      }
      return [...prev, { ...incoming, key }];
    });

    if (openDrawer) {
      setBagOpen(true);
    } else {
      showToast(`Added "${incoming.name}" to cart`);
    }
  };

  const updateQuantity = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantity: Math.min(item.maxStock, nextQty) };
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = (product: Product) => {
    const targetId = getProductId(product);
    if (!targetId) return;
    setWishlist((prev) => {
      const exists = prev.some((p) => getProductId(p) === targetId);
      if (exists) {
        showToast("Removed from wishlist");
        return prev.filter((p) => getProductId(p) !== targetId);
      }
      showToast("Saved to wishlist");
      return [product, ...prev];
    });
  };

  const removeFromWishlist = (productId: string) => {
    setWishlist((prev) => prev.filter((p) => getProductId(p) !== productId));
  };

  const isWishlisted = (productId: string) =>
    wishlist.some((p) => getProductId(p) === productId);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  return (
    <StoreContext.Provider
      value={{
        cart,
        cartCount,
        cartSubtotal,
        bagOpen,
        setBagOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        wishlist,
        wishlistCount: wishlist.length,
        toggleWishlist,
        removeFromWishlist,
        isWishlisted,
        searchQuery,
        setSearchQuery,
        selectedCollectionId,
        setSelectedCollectionId,
        activeProduct,
        setActiveProduct,
        liveUpdates,
        clearLiveUpdates,
        toastMessage,
        dismissToast: () => setToastMessage(""),
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
