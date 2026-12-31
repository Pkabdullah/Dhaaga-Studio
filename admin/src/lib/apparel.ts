export interface VariantRecord {
  color?: string;
  colorHex?: string;
  size?: string;
  stock?: number;
  quantity?: number;
  quantities?: Record<string, number>;
}

export interface ProductRecord {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  sku?: string;
  collectionId?: string | { _id?: string; name?: string; slug?: string } | null;
  category?: string;
  categoryLabel?: string;
  price?: number;
  compareAtPrice?: number;
  stock?: number;
  totalStock?: number;
  lowStockThreshold?: number;
  stockStatus?: string;
  status?: "active" | "draft";
  description?: string;
  images?: string[];
  variants?: VariantRecord[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CollectionRecord {
  _id: string;
  name: string;
  title?: string;
  slug?: string;
  description?: string;
  coverImage?: string;
  images?: string[];
  isPublished?: boolean;
  status?: "active" | "draft";
  featured?: boolean;
  productCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export const ALL_SIZES = ["XS", "S", "M", "L", "XL"] as const;
export const MATRIX_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

export const COLOR_SWATCH_MAP: Record<string, string> = {
  red: "#dc2626",
  crimson: "#b91c1c",
  scarlet: "#ef4444",
  ruby: "#9f1239",
  burgundy: "#7f1d1d",
  maroon: "#881337",
  wine: "#722f37",
  rust: "#b45309",
  terracotta: "#c2410c",
  coral: "#f97316",
  orange: "#ea580c",
  peach: "#fdba74",
  amber: "#d97706",
  mustard: "#ca8a04",
  gold: "#d4af37",
  yellow: "#eab308",
  lemon: "#fde047",
  cream: "#fef3c7",
  ivory: "#f1eee6",
  offwhite: "#f8f7f2",
  white: "#ffffff",
  pearl: "#f5f5f4",
  sand: "#d8c7ad",
  beige: "#d6c5b3",
  ecru: "#e6dfd3",
  nude: "#e3c9b4",
  khaki: "#c3b091",
  camel: "#c19a6b",
  tan: "#b08968",
  brown: "#7c4a2d",
  chocolate: "#5c3317",
  coffee: "#4a2c2a",
  espresso: "#3b2314",
  mocha: "#6f4e37",
  taupe: "#8b7d70",
  green: "#16a34a",
  emerald: "#059669",
  forest: "#166534",
  jade: "#0d9488",
  mint: "#6ee7b7",
  sage: "#6b8f7b",
  olive: "#4d7c0f",
  moss: "#4a5d23",
  lime: "#65a30d",
  teal: "#0d9488",
  turquoise: "#14b8a6",
  aqua: "#06b6d4",
  cyan: "#06b6d4",
  sky: "#38bdf8",
  lightblue: "#60a5fa",
  blue: "#2563eb",
  royal: "#1d4ed8",
  cobalt: "#1e40af",
  denim: "#3b5998",
  navy: "#1e3a8a",
  darkblue: "#172554",
  indigo: "#4338ca",
  purple: "#7c3aed",
  violet: "#8b5cf6",
  lavender: "#c4b5fd",
  lilac: "#a855f7",
  plum: "#6b21a8",
  magenta: "#d946ef",
  fuchsia: "#c026d3",
  pink: "#ec4899",
  blush: "#f9a8d4",
  rose: "#e11d48",
  mauve: "#a2728b",
  black: "#0f172a",
  jetblack: "#020617",
  charcoal: "#334155",
  slate: "#475569",
  grey: "#94a3b8",
  gray: "#94a3b8",
  ash: "#cbd5e1",
  silver: "#cbd5e1",
  copper: "#b87333",
  bronze: "#8c6239",
};

function isValidCssColor(candidate: string): boolean {
  if (!candidate || typeof window === "undefined" || !window.CSS?.supports) return false;
  return window.CSS.supports("color", candidate);
}

/**
 * Resolves a typed color name (e.g. "red", "Dark Blue", "sky", "#ef4444") to a real CSS color.
 * Prioritizes explicit valid hex, then our rich apparel map, then browser CSS color parsing,
 * so typing ANY standard color word shows the true swatch immediately.
 */
export function resolveColorHex(name?: string, explicitHex?: string): string {
  const cleanName = (name || "").trim().toLowerCase();
  const compact = cleanName.replace(/[\s_-]+/g, "");

  // 1) If the user typed a valid hex directly in the name
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(cleanName)) {
    return cleanName;
  }

  // 2) Exact or compact lookup in apparel color map (always trust the typed name if explicitHex is a stale fallback)
  if (compact && COLOR_SWATCH_MAP[compact]) return COLOR_SWATCH_MAP[compact];
  if (cleanName && COLOR_SWATCH_MAP[cleanName]) return COLOR_SWATCH_MAP[cleanName];

  // 3) Check explicitHex if provided and not the old stale grey fallback
  if (
    explicitHex &&
    /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(explicitHex) &&
    explicitHex.toLowerCase() !== "#64748b" &&
    explicitHex.toLowerCase() !== "#c9c4b8"
  ) {
    return explicitHex;
  }

  // 4) Browser CSS named color support (handles "crimson", "hotpink", "darkblue", "limegreen", etc.)
  if (compact && isValidCssColor(compact)) return compact;
  if (cleanName && isValidCssColor(cleanName)) return cleanName;

  // 5) Last-word / token match for descriptive names like "Deep Red" or "Dusty Rose"
  const words = cleanName.split(/[\s_-]+/).filter(Boolean);
  for (let i = words.length - 1; i >= 0; i--) {
    const w = words[i];
    if (COLOR_SWATCH_MAP[w]) return COLOR_SWATCH_MAP[w];
    if (isValidCssColor(w)) return w;
  }

  // 6) Substring match (e.g. "reddish")
  for (const [token, hex] of Object.entries(COLOR_SWATCH_MAP)) {
    if (compact.includes(token)) return hex;
  }

  return "#64748b";
}

export function getProductId(p: ProductRecord): string {
  return p._id || p.id || "";
}

export function getProductName(p: ProductRecord): string {
  return p.name || p.title || "Untitled garment";
}

export function getProductStock(p: ProductRecord): number {
  return Number(p.totalStock ?? p.stock ?? 0);
}

export function getProductThreshold(p: ProductRecord): number {
  return Number(p.lowStockThreshold ?? 10);
}

export function getProductCategory(p: ProductRecord): string {
  if (typeof p.collectionId === "object" && p.collectionId?.name) {
    return p.collectionId.name;
  }
  return p.categoryLabel || p.category || "Apparel";
}

export function getProductCollectionId(p: ProductRecord): string {
  if (typeof p.collectionId === "object" && p.collectionId !== null) {
    return p.collectionId._id || "";
  }
  return p.collectionId || "";
}

export function getProductColors(p: ProductRecord): Array<{ name: string; hex: string }> {
  if (!Array.isArray(p.variants) || p.variants.length === 0) return [];
  const seen = new Map<string, string>();
  for (const v of p.variants) {
    const label = (v.color || "Standard").trim();
    const key = label.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, resolveColorHex(label, v.colorHex));
    }
  }
  return Array.from(seen.entries()).map(([key, hex]) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    hex,
  }));
}

export function getSizeTotals(p: ProductRecord): Record<string, number> {
  const totals: Record<string, number> = { XS: 0, S: 0, M: 0, L: 0, XL: 0 };
  if (!Array.isArray(p.variants) || p.variants.length === 0) return totals;

  for (const v of p.variants) {
    const qty = Number(v.stock ?? v.quantity ?? 0);
    if (v.size) {
      const key = v.size.toUpperCase();
      totals[key] = (totals[key] || 0) + qty;
    }
    if (v.quantities) {
      for (const [sz, val] of Object.entries(v.quantities)) {
        const key = sz.toUpperCase();
        totals[key] = (totals[key] || 0) + Number(val || 0);
      }
    }
  }
  return totals;
}

export function hasVariantMatrix(p: ProductRecord): boolean {
  return Array.isArray(p.variants) && p.variants.length > 0;
}

export function getSizeBadgeTone(stock: number, exists: boolean): string {
  if (!exists) {
    return "border-slate-200/70 bg-slate-50 text-slate-300";
  }
  if (stock === 0) {
    return "border-rose-200 bg-rose-50 text-rose-600";
  }
  if (stock <= 5) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }
  return "border-emerald-200 bg-emerald-50 text-emerald-700";
}

export function getStockHealth(stock: number, threshold = 10) {
  if (stock === 0) {
    return {
      key: "out_of_stock" as const,
      label: "Out of stock",
      badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
      dotClass: "bg-rose-500",
      barClass: "bg-rose-500",
      textClass: "text-rose-600",
    };
  }
  if (stock <= threshold) {
    return {
      key: "low_stock" as const,
      label: "Low stock",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-700",
      dotClass: "bg-amber-500",
      barClass: "bg-amber-500",
      textClass: "text-amber-600",
    };
  }
  return {
    key: "in_stock" as const,
    label: "In stock",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dotClass: "bg-emerald-500",
    barClass: "bg-gradient-to-r from-[#1D4ED8] via-[#3B82F6] to-[#06B6D4]",
    textClass: "text-emerald-700",
  };
}

export function formatCurrency(value: number, prefix = "Rs. "): string {
  return `${prefix}${Math.round(Number(value || 0)).toLocaleString()}`;
}

export function formatCompactCurrency(value: number): string {
  const num = Number(value || 0);
  if (num >= 1_000_000) return `Rs. ${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `Rs. ${(num / 1_000).toFixed(1)}k`;
  return `Rs. ${Math.round(num).toLocaleString()}`;
}
