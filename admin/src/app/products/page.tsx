"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Download,
  Minus,
  MoreHorizontal,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import AdminShell from "../../components/AdminShell";
import GarmentDetailDrawer from "../../components/GarmentDetailDrawer";
import { AnimatedCounter, FadeSlide, SNAPPY_SPRING } from "../../components/MotionPrimitives";
import api, { resolveImageUrl } from "../../lib/api";
import { useRealtimeSync } from "../../lib/useRealtimeSync";
import {
  ALL_SIZES,
  ProductRecord,
  formatCurrency,
  getProductCategory,
  getProductCollectionId,
  getProductColors,
  getProductId,
  getProductName,
  getProductStock,
  getProductThreshold,
  getSizeBadgeTone,
  getSizeTotals,
  getStockHealth,
  hasVariantMatrix,
  resolveColorHex,
} from "../../lib/apparel";

interface CollectionOption {
  _id: string;
  name: string;
  slug?: string;
}

interface ColorVariantRow {
  color: string;
  swatch?: string;
  quantities: Record<string, number>;
}

const EDIT_SIZES = ["XS", "S", "M", "L", "XL"];

const emptyQuantities = (): Record<string, number> => ({
  XS: 0,
  S: 0,
  M: 0,
  L: 0,
  XL: 0,
});

interface DrawerFormState {
  name: string;
  sku: string;
  collectionId: string;
  category: string;
  description: string;
  price: string;
  compareAtPrice: string;
  status: "active" | "draft";
  images: string[];
  imageInput: string;
  trackInventory: boolean;
  manualStock: string;
  rows: ColorVariantRow[];
}

const initialDrawerState: DrawerFormState = {
  name: "",
  sku: "",
  collectionId: "",
  category: "",
  description: "",
  price: "",
  compareAtPrice: "",
  status: "active",
  images: [],
  imageInput: "",
  trackInventory: true,
  manualStock: "0",
  rows: [
    { color: "Navy", swatch: "#1e3a8a", quantities: emptyQuantities() },
    { color: "Ivory", swatch: "#f1eee6", quantities: emptyQuantities() },
  ],
};

const sumRowsStock = (rows: ColorVariantRow[]) =>
  rows.reduce(
    (sum, row) =>
      sum + EDIT_SIZES.reduce((rSum, sz) => rSum + (Number(row.quantities?.[sz]) || 0), 0),
    0
  );

function ProductsWorkspace() {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [collections, setCollections] = useState<CollectionOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters & Selection
  const [tabFilter, setTabFilter] = useState<"all" | "active" | "draft">("all");
  const [search, setSearch] = useState("");
  const [collectionFilter, setCollectionFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState<"all" | "in_stock" | "low_stock" | "out_of_stock">(
    "all"
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [actionMenu, setActionMenu] = useState<{
    product: ProductRecord;
    top: number;
    left: number;
  } | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Quick-view Detail Drawer & Quick Stock Stepper
  const [detailProduct, setDetailProduct] = useState<ProductRecord | null>(null);
  const [steppingId, setSteppingId] = useState<string | null>(null);

  // Full Create/Edit Drawer State
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DrawerFormState>(initialDrawerState);
  const [newColorName, setNewColorName] = useState("");
  const [newColorHex, setNewColorHex] = useState("#dc2626");
  const [newColorManualHex, setNewColorManualHex] = useState(false);
  const [addingColor, setAddingColor] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [drawerError, setDrawerError] = useState("");

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/products?limit=200");
      setProducts(Array.isArray(data) ? data : data?.data || data?.products || []);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        "Unable to load products from Express API.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCollections = useCallback(async () => {
    try {
      const { data } = await api.get("/collections");
      setCollections(Array.isArray(data) ? data : data?.data || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchCollections();
  }, [fetchProducts, fetchCollections]);

  useRealtimeSync(["products_updated", "collections_updated"], () => {
    fetchProducts();
    fetchCollections();
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActionMenu(null);
        setDrawerOpen(false);
      }
    };
    const onScroll = () => setActionMenu(null);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, []);

  const openActionMenu = (
    e: React.MouseEvent<HTMLButtonElement>,
    product: ProductRecord
  ) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const menuWidth = 152;
    const menuHeight = 122;
    const flipUp = rect.bottom + menuHeight + 12 > window.innerHeight;
    setActionMenu({
      product,
      top: flipUp ? rect.top - menuHeight - 6 : rect.bottom + 6,
      left: Math.max(12, rect.right - menuWidth),
    });
  };

  const openCreateDrawer = useCallback(() => {
    setEditingId(null);
    setForm(initialDrawerState);
    setNewColorName("");
    setNewColorHex("#64748b");
    setNewColorManualHex(false);
    setAddingColor(false);
    setDrawerError("");
    setDrawerOpen(true);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("new") === "1") {
        openCreateDrawer();
      }
    }
  }, [openCreateDrawer]);

  const openEditDrawer = (product: ProductRecord) => {
    setActionMenu(null);
    setEditingId(getProductId(product));

    let rows: ColorVariantRow[] = [
      { color: "Navy", swatch: "#1e3a8a", quantities: emptyQuantities() },
      { color: "Ivory", swatch: "#f1eee6", quantities: emptyQuantities() },
    ];

    if (Array.isArray(product.variants) && product.variants.length > 0) {
      const map = new Map<string, ColorVariantRow>();
      for (const v of product.variants) {
        const cName = (v.color || "Standard").trim();
        if (!map.has(cName)) {
          map.set(cName, {
            color: cName,
            swatch: resolveColorHex(cName, v.colorHex),
            quantities: emptyQuantities(),
          });
        }
        const entry = map.get(cName)!;
        const qty = Number(v.stock ?? v.quantity ?? 0);
        if (v.size && EDIT_SIZES.includes(v.size.toUpperCase())) {
          entry.quantities[v.size.toUpperCase()] = qty;
        }
        if (v.quantities) {
          for (const sz of EDIT_SIZES) {
            if (typeof v.quantities[sz] === "number") {
              entry.quantities[sz] = v.quantities[sz];
            }
          }
        }
      }
      rows = Array.from(map.values());
    }

    const totalUnits = getProductStock(product);
    const hasVariantUnits = sumRowsStock(rows) > 0;

    setForm({
      name: getProductName(product),
      sku: product.sku || "",
      collectionId: getProductCollectionId(product),
      category: product.categoryLabel || product.category || "",
      description: product.description || "",
      price: String(product.price ?? ""),
      compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : "",
      status: product.status || "active",
      images: Array.isArray(product.images) ? product.images : [],
      imageInput: "",
      trackInventory: hasVariantUnits || totalUnits === 0,
      manualStock: String(totalUnits),
      rows,
    });
    setNewColorName("");
    setNewColorHex("#64748b");
    setNewColorManualHex(false);
    setAddingColor(false);
    setDrawerError("");
    setDrawerOpen(true);
  };

  const handleQuickStep = async (
    e: React.MouseEvent,
    product: ProductRecord,
    delta: number
  ) => {
    e.stopPropagation();
    const id = getProductId(product);
    if (!id || steppingId === id) return;
    const nextTotal = Math.max(0, getProductStock(product) + delta);
    if (nextTotal === getProductStock(product)) return;

    setSteppingId(id);
    try {
      let payload: Record<string, unknown>;
      if (hasVariantMatrix(product) && Array.isArray(product.variants)) {
        const updatedVariants = product.variants.map((v) => ({
          color: v.color || "Standard",
          colorHex: v.colorHex || resolveColorHex(v.color),
          size: v.size || "M",
          stock: Math.max(0, Number(v.stock ?? v.quantity ?? 0)),
        }));
        if (delta > 0) {
          updatedVariants[0].stock += delta;
        } else {
          let rem = -delta;
          for (const v of updatedVariants) {
            if (rem <= 0) break;
            const take = Math.min(v.stock, rem);
            v.stock -= take;
            rem -= take;
          }
        }
        payload = { variants: updatedVariants, totalStock: nextTotal };
      } else {
        payload = { totalStock: nextTotal };
      }

      const { data } = await api.put(`/products/${id}`, payload);
      const updated = (data?.data || { ...product, ...payload }) as ProductRecord;
      setProducts((prev) => prev.map((p) => (getProductId(p) === id ? updated : p)));
    } finally {
      setSteppingId(null);
    }
  };

  // Summary KPIs
  const stats = useMemo(() => {
    const totalProducts = products.length;
    const activeCount = products.filter((p) => (p.status || "active") === "active").length;
    const draftCount = products.filter((p) => p.status === "draft").length;
    const totalUnits = products.reduce((sum, p) => sum + getProductStock(p), 0);
    const lowStock = products.filter((p) => {
      const s = getProductStock(p);
      return s > 0 && s <= getProductThreshold(p);
    }).length;
    const outOfStock = products.filter((p) => getProductStock(p) === 0).length;

    return { totalProducts, activeCount, draftCount, totalUnits, lowStock, outOfStock };
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const status = p.status || "active";
      if (tabFilter !== "all" && status !== tabFilter) return false;
      if (collectionFilter !== "all" && getProductCollectionId(p) !== collectionFilter) return false;

      const stock = getProductStock(p);
      const threshold = getProductThreshold(p);
      if (stockFilter === "out_of_stock" && stock !== 0) return false;
      if (stockFilter === "low_stock" && !(stock > 0 && stock <= threshold)) return false;
      if (stockFilter === "in_stock" && stock <= threshold) return false;

      const q = search.trim().toLowerCase();
      if (q) {
        const hit =
          getProductName(p).toLowerCase().includes(q) ||
          (p.sku || "").toLowerCase().includes(q) ||
          getProductCategory(p).toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [products, tabFilter, collectionFilter, stockFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const paginatedProducts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, page]);

  useEffect(() => {
    setPage(1);
  }, [tabFilter, collectionFilter, stockFilter, search]);

  const toggleSelectAll = () => {
    const visibleIds = paginatedProducts.map(getProductId).filter(Boolean);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds(
      allSelected
        ? (prev) => prev.filter((id) => !visibleIds.includes(id))
        : (prev) => Array.from(new Set([...prev, ...visibleIds]))
    );
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleExportCsv = () => {
    const rowsToExport =
      selectedIds.length > 0
        ? products.filter((p) => selectedIds.includes(getProductId(p)))
        : filteredProducts;

    const headers = ["Name", "SKU", "Category", "Stock", "Price", "Status"];
    const csvLines = [
      headers.join(","),
      ...rowsToExport.map((p) =>
        [
          `"${getProductName(p).replace(/"/g, '""')}"`,
          `"${(p.sku || "").replace(/"/g, '""')}"`,
          `"${getProductCategory(p).replace(/"/g, '""')}"`,
          getProductStock(p),
          Number(p.price || 0),
          p.status || "active",
        ].join(",")
      ),
    ];

    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dhaaga-studio-inventory.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  // Drawer helpers
  const handleColorNameInput = (val: string) => {
    setNewColorName(val);
    if (!newColorManualHex) {
      setNewColorHex(resolveColorHex(val));
    }
  };

  const handleAddColorRow = () => {
    const clean = newColorName.trim();
    if (!clean) return;
    const finalHex = newColorManualHex ? newColorHex : resolveColorHex(clean, newColorHex);
    setForm((prev) => ({
      ...prev,
      rows: [
        ...prev.rows,
        {
          color: clean,
          swatch: finalHex,
          quantities: emptyQuantities(),
        },
      ],
    }));
    setNewColorName("");
    setNewColorHex("#64748b");
    setNewColorManualHex(false);
    setAddingColor(false);
  };

  const handleRowColorChange = (rowIndex: number, hex: string) => {
    setForm((prev) => ({
      ...prev,
      rows: prev.rows.map((r, idx) => (idx === rowIndex ? { ...r, swatch: hex } : r)),
    }));
  };

  const handleRemoveColorRow = (rowIndex: number) => {
    setForm((prev) => ({
      ...prev,
      rows: prev.rows.filter((_, idx) => idx !== rowIndex),
    }));
  };

  const handleCellChange = (rowIndex: number, size: string, value: string) => {
    const parsed = Math.max(0, Math.floor(Number(value) || 0));
    setForm((prev) => ({
      ...prev,
      rows: prev.rows.map((r, idx) =>
        idx === rowIndex
          ? { ...r, quantities: { ...r.quantities, [size]: parsed } }
          : r
      ),
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    setDrawerError("");
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append("image", file);
        const { data } = await api.post("/upload", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        const rawUrl = data?.url || data?.imageUrl || data?.filePath || "";
        const url = resolveImageUrl(rawUrl);
        if (url) uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        setForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls] }));
      }
    } catch {
      setDrawerError("One or more uploads failed. Paste image URLs below instead.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAddImageUrl = () => {
    const url = form.imageInput.trim();
    if (!url) return;
    setForm((prev) => ({
      ...prev,
      images: prev.images.includes(url) ? prev.images : [...prev.images, url],
      imageInput: "",
    }));
  };

  const handleSetCoverImage = (index: number) => {
    if (index <= 0) return;
    setForm((prev) => {
      const next = [...prev.images];
      const [picked] = next.splice(index, 1);
      next.unshift(picked);
      return { ...prev, images: next };
    });
  };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    setForm((prev) => {
      if (target < 0 || target >= prev.images.length) return prev;
      const next = [...prev.images];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, images: next };
    });
  };

  const handleRemoveImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const computedMatrixTotal = useMemo(() => sumRowsStock(form.rows), [form.rows]);
  const finalStockToSave = form.trackInventory
    ? computedMatrixTotal
    : Math.max(0, Number(form.manualStock) || 0);

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setDrawerError("");

    const flattenedVariants: Array<{
      color: string;
      colorHex: string;
      size: string;
      stock: number;
    }> = [];

    if (form.trackInventory) {
      form.rows.forEach((row) => {
        EDIT_SIZES.forEach((sz) => {
          flattenedVariants.push({
            color: row.color,
            colorHex: row.swatch || resolveColorHex(row.color),
            size: sz,
            stock: Number(row.quantities[sz] || 0),
          });
        });
      });
    }

    const activeImages = form.imageInput.trim()
      ? [...form.images, form.imageInput.trim()]
      : form.images;

    const selectedCol = collections.find((c) => c._id === form.collectionId);
    const resolvedCategory = form.category.trim() || selectedCol?.name || "Apparel";

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      collectionId: form.collectionId || null,
      categoryLabel: resolvedCategory,
      description: form.description.trim(),
      price: Number(form.price) || 0,
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : undefined,
      status: form.status,
      images: activeImages,
      variants: flattenedVariants,
      totalStock: finalStockToSave,
    };

    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
      } else {
        await api.post("/products", payload);
      }
      setDrawerOpen(false);
      await fetchProducts();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to save product.";
      setDrawerError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product: ProductRecord) => {
    const id = getProductId(product);
    setActionMenu(null);
    if (!id) return;
    if (!window.confirm(`Delete "${getProductName(product)}"?`)) return;

    try {
      await api.delete(`/products/${id}`);
      setProducts((prev) => prev.filter((p) => getProductId(p) !== id));
    } catch {
      setError("Unable to delete product.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <FadeSlide>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
              Catalog Management
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
              Apparel Inventory
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage garments, fabric tags, size matrices, and real-time stock quantities.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:text-royal cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-4 py-2.5 text-xs font-semibold text-white shadow-blue-glow transition hover:brightness-105 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Product</span>
            </motion.button>
          </div>
        </div>
      </FadeSlide>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FadeSlide delay={0.04}>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-card-hover">
            <p className="text-xs font-semibold text-slate-500">Total SKUs</p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-navy tabular-nums">
              {loading ? "—" : <AnimatedCounter value={stats.totalProducts} />}
            </p>
            <p className="mt-1 text-xs text-slate-400">Across all collections</p>
          </div>
        </FadeSlide>

        <FadeSlide delay={0.08}>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-card-hover">
            <p className="text-xs font-semibold text-slate-500">Total Units</p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-indigo-deep tabular-nums">
              {loading ? "—" : <AnimatedCounter value={stats.totalUnits} />}
            </p>
            <p className="mt-1 text-xs text-slate-400">Garments on hand</p>
          </div>
        </FadeSlide>

        <FadeSlide delay={0.12}>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-card-hover">
            <p className="text-xs font-semibold text-slate-500">Low Stock</p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-amber-600 tabular-nums">
              {loading ? "—" : <AnimatedCounter value={stats.lowStock} />}
            </p>
            <p className="mt-1 text-xs text-slate-400">Below reorder threshold</p>
          </div>
        </FadeSlide>

        <FadeSlide delay={0.16}>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-card-hover">
            <p className="text-xs font-semibold text-slate-500">Out of Stock</p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-rose-600 tabular-nums">
              {loading ? "—" : <AnimatedCounter value={stats.outOfStock} />}
            </p>
            <p className="mt-1 text-xs text-slate-400">Needs restock</p>
          </div>
        </FadeSlide>
      </section>

      {!loading && stats.lowStock > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-900">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>{stats.lowStock} SKUs</strong> are running low and need restocking soon.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStockFilter("low_stock")}
            className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:underline cursor-pointer"
          >
            <span>Filter low stock</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchProducts}
            className="rounded-lg border border-rose-200 bg-white px-3 py-1 font-medium cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Fixed-position 3-dot row action menu (never clipped by table overflow) */}
      {actionMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setActionMenu(null)} />
          <div
            style={{ top: actionMenu.top, left: actionMenu.left }}
            className="fixed z-50 w-[152px] rounded-xl border border-slate-200 bg-white py-1 text-left shadow-xl"
          >
            <button
              type="button"
              onClick={() => {
                const target = actionMenu.product;
                setActionMenu(null);
                setDetailProduct(target);
              }}
              className="block w-full px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-blue-50/70 hover:text-royal cursor-pointer"
            >
              Quick restock
            </button>
            <button
              type="button"
              onClick={() => openEditDrawer(actionMenu.product)}
              className="block w-full px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Edit details
            </button>
            <button
              type="button"
              onClick={() => handleDeleteProduct(actionMenu.product)}
              className="block w-full px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              Delete
            </button>
          </div>
        </>
      )}

      {/* Main Catalog Card */}
      <FadeSlide delay={0.2}>
        <section className="rounded-3xl border border-slate-200 bg-white overflow-visible">
          {/* Animated Status Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3 text-xs">
            {(
              [
                { key: "all", label: "All products", count: stats.totalProducts },
                { key: "active", label: "Active", count: stats.activeCount },
                { key: "draft", label: "Drafts", count: stats.draftCount },
              ] as const
            ).map((t) => {
              const active = tabFilter === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTabFilter(t.key)}
                  className={`relative rounded-lg px-3 py-1.5 font-semibold transition cursor-pointer ${
                    active ? "text-royal" : "text-slate-500 hover:text-navy"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="inv-status-pill"
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-lg bg-blue-50 border border-blue-200/70"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>{t.label}</span>
                    <span className="font-mono text-[11px] opacity-75">{t.count}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search garment name, SKU, or fabric…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-3.5 py-2 text-xs text-navy placeholder:text-slate-400 focus:border-royal focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by collection"
                value={collectionFilter}
                onChange={(e) => setCollectionFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-royal focus:outline-none cursor-pointer"
              >
                <option value="all">All collections</option>
                {collections.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by stock status"
                value={stockFilter}
                onChange={(e) =>
                  setStockFilter(
                    e.target.value as "all" | "in_stock" | "low_stock" | "out_of_stock"
                  )
                }
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-royal focus:outline-none cursor-pointer"
              >
                <option value="all">Stock health</option>
                <option value="in_stock">In stock</option>
                <option value="low_stock">Low stock</option>
                <option value="out_of_stock">Out of stock</option>
              </select>

              {(search || collectionFilter !== "all" || stockFilter !== "all" || tabFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCollectionFilter("all");
                    setStockFilter("all");
                    setTabFilter("all");
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-navy cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-400">Loading catalog…</div>
          ) : paginatedProducts.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-semibold text-navy">No products match your filters</p>
              <button
                type="button"
                onClick={openCreateDrawer}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-4 py-2 text-xs font-semibold text-white shadow-blue-glow-sm cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Product</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="w-10 py-3 pl-5 pr-2">
                      <input
                        type="checkbox"
                        aria-label="Select all"
                        checked={
                          paginatedProducts.length > 0 &&
                          paginatedProducts.every((p) => selectedIds.includes(getProductId(p)))
                        }
                        onChange={toggleSelectAll}
                        className="h-3.5 w-3.5 rounded border-slate-300 accent-royal cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3">Garment</th>
                    <th className="py-3 px-3">SKU</th>
                    <th className="py-3 px-3">Size Matrix</th>
                    <th className="py-3 px-3">Colors</th>
                    <th className="py-3 px-3">Stock</th>
                    <th className="py-3 px-3">Price</th>
                    <th className="py-3 pl-2 pr-5 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedProducts.map((product) => {
                    const id = getProductId(product);
                    const name = getProductName(product);
                    const stock = getProductStock(product);
                    const health = getStockHealth(stock, getProductThreshold(product));
                    const isDraft = product.status === "draft";
                    const galleryCount = Array.isArray(product.images) ? product.images.length : 0;
                    const sizeTotals = getSizeTotals(product);
                    const matrixPresent = hasVariantMatrix(product);
                    const colors = getProductColors(product);

                    return (
                      <tr
                        key={id}
                        onClick={() => setDetailProduct(product)}
                        className="group transition hover:bg-blue-50/40 cursor-pointer"
                      >
                        <td
                          className="py-3.5 pl-5 pr-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Select ${name}`}
                            checked={selectedIds.includes(id)}
                            onChange={() => toggleSelectRow(id)}
                            className="h-3.5 w-3.5 rounded border-slate-300 accent-royal cursor-pointer"
                          />
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              {product.images?.[0] ? (
                                <img
                                  src={resolveImageUrl(product.images[0])}
                                  alt={name}
                                  className="h-11 w-11 rounded-xl border border-slate-200 object-cover"
                                />
                              ) : (
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-indigo-deep">
                                  {name.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              {galleryCount > 1 && (
                                <span className="absolute -right-1.5 -bottom-1.5 rounded-md border border-white bg-indigo-deep px-1 font-mono text-[9px] font-semibold text-white">
                                  +{galleryCount - 1}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-navy group-hover:text-royal truncate transition">
                                {name}
                              </p>
                              <div className="mt-0.5 flex items-center gap-1.5">
                                <span className="text-[11px] text-slate-500 truncate">
                                  {getProductCategory(product)}
                                </span>
                                {isDraft ? (
                                  <span className="rounded bg-slate-100 px-1.5 py-0 text-[9px] font-semibold uppercase text-slate-500">
                                    Draft
                                  </span>
                                ) : (
                                  <span className={`h-1.5 w-1.5 rounded-full ${health.dotClass}`} />
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 font-mono text-[11px] text-slate-600">
                          {product.sku || "—"}
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-1">
                            {ALL_SIZES.map((sz) => {
                              const qty = sizeTotals[sz] ?? 0;
                              const exists = matrixPresent
                                ? (product.variants || []).some(
                                    (v) => (v.size || "").toUpperCase() === sz
                                  )
                                : false;
                              return (
                                <span
                                  key={sz}
                                  title={exists ? `${sz}: ${qty}` : `${sz}: N/A`}
                                  className={`inline-flex h-6 min-w-6.5 items-center justify-center rounded-md border px-1 font-mono text-[10px] font-bold ${getSizeBadgeTone(
                                    qty,
                                    exists
                                  )}`}
                                >
                                  {sz}
                                </span>
                              );
                            })}
                          </div>
                        </td>

                        <td className="py-3.5 px-3">
                          {colors.length > 0 ? (
                            <div className="flex items-center -space-x-1">
                              {colors.slice(0, 4).map((c) => (
                                <span
                                  key={c.name}
                                  title={c.name}
                                  style={{ backgroundColor: c.hex }}
                                  className="h-4.5 w-4.5 rounded-full border-2 border-white ring-1 ring-slate-200"
                                />
                              ))}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                            <button
                              type="button"
                              disabled={steppingId === id || stock <= 0}
                              onClick={(e) => handleQuickStep(e, product, -1)}
                              className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-slate-600 transition hover:text-navy disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-7 text-center font-mono text-xs font-bold text-navy tabular-nums">
                              {steppingId === id ? "…" : stock}
                            </span>
                            <button
                              type="button"
                              disabled={steppingId === id}
                              onClick={(e) => handleQuickStep(e, product, 1)}
                              className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-royal transition hover:bg-blue-50 disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 font-bold text-navy tabular-nums whitespace-nowrap">
                          {formatCurrency(Number(product.price || 0))}
                        </td>

                        <td
                          className="py-3.5 pl-2 pr-5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={(e) => openActionMenu(e, product)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-navy cursor-pointer"
                            aria-label="Row actions"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && filteredProducts.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
              <span className="tabular-nums">
                Showing {(page - 1) * pageSize + 1}–
                {Math.min(page * pageSize, filteredProducts.length)} of {filteredProducts.length}{" "}
                garments
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>
      </FadeSlide>

      {/* Quick Detail & Restock Slide-Over Drawer */}
      <GarmentDetailDrawer
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        onUpdated={(updated) => {
          setProducts((prev) =>
            prev.map((p) => (getProductId(p) === getProductId(updated) ? updated : p))
          );
          setDetailProduct(updated);
        }}
        onOpenFullEdit={(p) => openEditDrawer(p)}
      />

      {/* Full Create / Edit Slide-Over Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="fixed inset-0 bg-slate-950/35 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />

            <motion.form
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={SNAPPY_SPRING}
              onSubmit={handleSaveProduct}
              className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
            >
              <div className="h-1 w-full bg-brand-gradient" />

              <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal">
                    Garment Editor
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-navy">
                    {editingId ? "Edit Product" : "Add New Product"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                {drawerError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                    {drawerError}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-navy truncate">
                    {form.name.trim() || (editingId ? "Edit garment" : "New catalog item")}
                  </h3>
                  <select
                    aria-label="Product status"
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as "active" | "draft" })
                    }
                    className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer focus:outline-none ${
                      form.status === "active"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-slate-100 text-slate-600"
                    }`}
                  >
                    <option value="active">● Active</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>

                {/* Multi-Image Gallery */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Garment Images ({form.images.length})
                  </label>

                  {form.images.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                      {form.images.map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl}-${idx}`}
                          className={`group relative aspect-square overflow-hidden rounded-xl border bg-slate-50 ${
                            idx === 0 ? "border-royal ring-2 ring-blue-500/20" : "border-slate-200"
                          }`}
                        >
                          <img src={resolveImageUrl(imgUrl)} alt="" className="h-full w-full object-cover" />
                          {idx === 0 && (
                            <span className="absolute top-1.5 left-1.5 rounded-md bg-brand-gradient px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                              Cover
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-navy/80 text-white opacity-0 transition group-hover:opacity-100 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-navy/75 px-1.5 py-1 text-[10px] text-white opacity-0 transition group-hover:opacity-100">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveImage(idx, -1)}
                              className="disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            {idx !== 0 ? (
                              <button
                                type="button"
                                onClick={() => handleSetCoverImage(idx)}
                                className="font-medium hover:underline cursor-pointer"
                              >
                                Cover
                              </button>
                            ) : (
                              <span className="text-[9px] opacity-75">Main</span>
                            )}
                            <button
                              type="button"
                              disabled={idx === form.images.length - 1}
                              onClick={() => handleMoveImage(idx, 1)}
                              className="disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <label className="flex h-20 w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 text-center transition hover:border-royal hover:bg-blue-50/40 cursor-pointer">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy">
                      <Upload className="h-3.5 w-3.5 text-royal" />
                      {uploading ? "Uploading…" : "Upload garment photos"}
                    </span>
                    <span className="mt-0.5 text-[11px] text-slate-400">
                      JPG, PNG, WebP, or GIF · Up to 5 MB each
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={form.imageInput}
                      onChange={(e) => setForm({ ...form, imageInput: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                      placeholder="Or paste an image URL…"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-royal focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Garment Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Embroidered Lawn Kurta"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-navy focus:border-royal focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      SKU <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      placeholder="DHG-001"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs text-navy focus:border-royal focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Fabric / Tag
                    </label>
                    <input
                      type="text"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      placeholder="Lawn, Cotton, Pret"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-navy focus:border-royal focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Collection
                    </label>
                    <select
                      value={form.collectionId}
                      onChange={(e) => setForm({ ...form, collectionId: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-navy focus:border-royal focus:outline-none cursor-pointer"
                    >
                      <option value="">None</option>
                      {collections.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Fabric weight, embroidery details, fit…"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-navy focus:border-royal focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Price (PKR) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      required
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      placeholder="3800"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs tabular-nums text-navy focus:border-royal focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Compare-at Price
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={form.compareAtPrice}
                      onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                      placeholder="4500"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs tabular-nums text-navy focus:border-royal focus:outline-none"
                    />
                  </div>
                </div>

                {/* Variants & Size Matrix */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-navy">
                        Variants &amp; Size Matrix (XS–XL)
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        {form.rows.length} {form.rows.length === 1 ? "color" : "colors"} ×{" "}
                        {EDIT_SIZES.length} sizes
                      </p>
                    </div>
                    {!addingColor ? (
                      <button
                        type="button"
                        onClick={() => setAddingColor(true)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-royal hover:underline cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add color</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <label
                          title="Pick color swatch"
                          className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 cursor-pointer overflow-hidden"
                          style={{ backgroundColor: newColorHex }}
                        >
                          <input
                            type="color"
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(newColorHex)
                                ? newColorHex
                                : "#dc2626"
                            }
                            onChange={(e) => {
                              setNewColorHex(e.target.value);
                              setNewColorManualHex(true);
                            }}
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          />
                        </label>
                        <input
                          type="text"
                          value={newColorName}
                          onChange={(e) => handleColorNameInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddColorRow();
                            }
                          }}
                          placeholder="e.g. Red"
                          autoFocus
                          className="w-28 rounded-lg border border-slate-200 px-2.5 py-1 text-xs focus:border-royal focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddColorRow}
                          className="rounded-lg bg-brand-gradient px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAddingColor(false);
                            setNewColorName("");
                            setNewColorHex("#64748b");
                            setNewColorManualHex(false);
                          }}
                          className="text-slate-400 hover:text-navy cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {form.trackInventory ? (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                            <th className="py-2.5 px-3">Color</th>
                            {EDIT_SIZES.map((sz) => (
                              <th key={sz} className="py-2.5 px-1 text-center font-mono">
                                {sz}
                              </th>
                            ))}
                            <th className="py-2.5 px-3 text-right">Sum</th>
                            <th className="w-7"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {form.rows.map((row, rowIdx) => {
                            const rowTotal = EDIT_SIZES.reduce(
                              (sum, sz) => sum + (Number(row.quantities[sz]) || 0),
                              0
                            );
                            return (
                              <tr key={`${row.color}-${rowIdx}`}>
                                <td className="py-2.5 px-3 font-semibold text-navy whitespace-nowrap">
                                  <span className="inline-flex items-center gap-2">
                                    <label
                                      title="Click to adjust swatch color"
                                      className="relative h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300 cursor-pointer overflow-hidden"
                                      style={{
                                        backgroundColor:
                                          row.swatch || resolveColorHex(row.color),
                                      }}
                                    >
                                      <input
                                        type="color"
                                        value={
                                          /^#[0-9a-fA-F]{6}$/.test(row.swatch || "")
                                            ? row.swatch
                                            : "#64748b"
                                        }
                                        onChange={(e) =>
                                          handleRowColorChange(rowIdx, e.target.value)
                                        }
                                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                      />
                                    </label>
                                    {row.color}
                                  </span>
                                </td>
                                {EDIT_SIZES.map((sz) => (
                                  <td key={sz} className="py-2 px-1 text-center">
                                    <input
                                      type="number"
                                      min={0}
                                      value={row.quantities[sz] ?? 0}
                                      onChange={(e) =>
                                        handleCellChange(rowIdx, sz, e.target.value)
                                      }
                                      className="w-11 rounded-lg border border-slate-200 px-1 py-1 text-center font-mono text-xs tabular-nums focus:border-royal focus:outline-none"
                                    />
                                  </td>
                                ))}
                                <td className="py-2.5 px-3 text-right font-mono font-bold text-indigo-deep tabular-nums">
                                  {rowTotal}
                                </td>
                                <td className="pr-2 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveColorRow(rowIdx)}
                                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Total Stock Quantity
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.manualStock}
                        onChange={(e) => setForm({ ...form, manualStock: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs tabular-nums focus:border-royal focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs">
                    <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.trackInventory}
                        onChange={(e) => setForm({ ...form, trackInventory: e.target.checked })}
                        className="rounded border-slate-300 accent-royal"
                      />
                      <span>Track stock by size &amp; color</span>
                    </label>
                    <span className="text-slate-500 tabular-nums">
                      Total: <strong className="text-navy">{finalStockToSave} units</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-6 py-4">
                <span className="text-[11px] text-slate-400">Saved to MongoDB via API</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploading}
                    className="rounded-xl bg-brand-gradient px-5 py-2 text-xs font-semibold text-white shadow-blue-glow-sm hover:brightness-105 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? "Saving…" : "Save Product"}
                  </button>
                </div>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <AdminShell breadcrumb="Inventory">
      <ProductsWorkspace />
    </AdminShell>
  );
}
