import { resolveImageUrl } from "./api";
import { Collection, Product } from "../types/storefront";

export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

const COLOR_MAP: Record<string, string> = {
  red: "#dc2626",
  crimson: "#b91c1c",
  maroon: "#881337",
  rust: "#b45309",
  orange: "#ea580c",
  amber: "#d97706",
  yellow: "#eab308",
  cream: "#fef3c7",
  ivory: "#f1eee6",
  white: "#ffffff",
  sand: "#d8c7ad",
  beige: "#d6c5b3",
  brown: "#7c4a2d",
  green: "#16a34a",
  emerald: "#059669",
  sage: "#6b8f7b",
  olive: "#4d7c0f",
  teal: "#0d9488",
  cyan: "#06b6d4",
  sky: "#38bdf8",
  blue: "#2563eb",
  royal: "#1d4ed8",
  navy: "#1e3a8a",
  indigo: "#4338ca",
  purple: "#7c3aed",
  pink: "#ec4899",
  rose: "#e11d48",
  black: "#0f172a",
  charcoal: "#334155",
  grey: "#94a3b8",
  gray: "#94a3b8",
};

export function resolveColorHex(name?: string, explicitHex?: string): string {
  const clean = (name || "").trim().toLowerCase();
  const compact = clean.replace(/[\s_-]+/g, "");
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(clean)) return clean;
  if (compact && COLOR_MAP[compact]) return COLOR_MAP[compact];
  if (clean && COLOR_MAP[clean]) return COLOR_MAP[clean];
  if (
    explicitHex &&
    /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(explicitHex) &&
    explicitHex.toLowerCase() !== "#64748b" &&
    explicitHex.toLowerCase() !== "#c9c4b8"
  ) {
    return explicitHex;
  }
  if (typeof window !== "undefined" && window.CSS?.supports) {
    if (compact && window.CSS.supports("color", compact)) return compact;
    if (clean && window.CSS.supports("color", clean)) return clean;
  }
  for (const [token, hex] of Object.entries(COLOR_MAP)) {
    if (compact.includes(token)) return hex;
  }
  return "#64748b";
}

export function getProductId(p: Product): string {
  return p._id || p.id || "";
}

export function getProductName(p: Product): string {
  return p.name || p.title || "Untitled garment";
}

export function getProductStock(p: Product): number {
  if (Array.isArray(p.variants) && p.variants.length > 0) {
    return p.variants.reduce((sum, v) => sum + Number(v.stock ?? v.quantity ?? 0), 0);
  }
  return Number(p.totalStock ?? p.stock ?? 0);
}

export function getProductCategory(p: Product): string {
  if (typeof p.collectionId === "object" && p.collectionId?.name) {
    return p.collectionId.name;
  }
  return p.categoryLabel || p.category || "Apparel";
}

export function getProductCollectionId(p: Product): string {
  if (typeof p.collectionId === "object" && p.collectionId !== null) {
    return p.collectionId._id || "";
  }
  return p.collectionId || "";
}

export function getCollectionId(c: Collection): string {
  return c._id || c.id || "";
}

export function getCollectionName(c: Collection): string {
  return c.name || c.title || "Collection";
}

export function getCollectionSlug(c: Collection): string {
  return c.slug || c._id || c.id || "";
}

export function getCollectionCover(c: Collection): string {
  return resolveImageUrl(c.coverImage || c.images?.[0] || "");
}

export function getProductGallery(p: Product): string[] {
  if (!Array.isArray(p.images)) return [];
  return p.images.map((u) => resolveImageUrl(u)).filter(Boolean);
}

export function getProductColors(p: Product): Array<{ name: string; hex: string }> {
  if (!Array.isArray(p.variants) || p.variants.length === 0) {
    return [{ name: "Standard", hex: "#1e3a8a" }];
  }
  const map = new Map<string, string>();
  for (const v of p.variants) {
    const label = (v.color || "Standard").trim();
    const key = label.toLowerCase();
    if (!map.has(key)) {
      map.set(key, resolveColorHex(label, v.colorHex));
    }
  }
  const entries = Array.from(map.entries()).map(([k, hex]) => ({
    name: k.charAt(0).toUpperCase() + k.slice(1),
    hex,
  }));
  return entries.length > 0 ? entries : [{ name: "Standard", hex: "#1e3a8a" }];
}

export function getProductSizes(p: Product): string[] {
  if (!Array.isArray(p.variants) || p.variants.length === 0) {
    return ["S", "M", "L", "XL"];
  }
  const present = new Set<string>();
  for (const v of p.variants) {
    if (v.size) present.add(v.size.toUpperCase());
  }
  if (present.size === 0) return ["S", "M", "L", "XL"];
  const ordered = SIZES.filter((s) => present.has(s));
  const extra = Array.from(present).filter((s) => !ordered.includes(s as (typeof SIZES)[number]));
  return [...ordered, ...extra];
}

export function getVariantStock(p: Product, color: string, size: string): number {
  const totalFallback = getProductStock(p);
  if (!Array.isArray(p.variants) || p.variants.length === 0) return totalFallback;

  const exact = p.variants.find(
    (v) =>
      (v.color || "Standard").toLowerCase() === color.toLowerCase() &&
      (!v.size || v.size.toUpperCase() === size.toUpperCase())
  );
  if (exact) return Number(exact.stock ?? exact.quantity ?? 0);

  const byColor = p.variants.filter(
    (v) => (v.color || "Standard").toLowerCase() === color.toLowerCase()
  );
  if (byColor.length > 0) {
    return byColor.reduce((s, v) => s + Number(v.stock ?? v.quantity ?? 0), 0);
  }
  return totalFallback;
}

export function getDefaultVariant(p: Product): {
  color: string;
  size: string;
  maxStock: number;
} {
  if (Array.isArray(p.variants) && p.variants.length > 0) {
    const firstInStock = p.variants.find((v) => Number(v.stock ?? v.quantity ?? 0) > 0);
    const chosen = firstInStock || p.variants[0];
    return {
      color: chosen.color || "Standard",
      size: (chosen.size || "M").toUpperCase(),
      maxStock: Number(chosen.stock ?? chosen.quantity ?? getProductStock(p)),
    };
  }
  return {
    color: "Standard",
    size: "M",
    maxStock: getProductStock(p),
  };
}

export function formatPrice(amount: number): string {
  return `Rs. ${Math.round(Number(amount || 0)).toLocaleString()}`;
}
