"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Layers,
  MoreHorizontal,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import AdminShell from "../../components/AdminShell";
import { FadeSlide, SNAPPY_SPRING } from "../../components/MotionPrimitives";
import api, { resolveImageUrl } from "../../lib/api";
import { useRealtimeSync } from "../../lib/useRealtimeSync";

interface CollectionItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  coverImage?: string;
  images?: string[];
  isPublished?: boolean;
  status?: "active" | "draft";
  featured?: boolean;
  productCount?: number;
}

interface MenuState {
  item: CollectionItem;
  top: number;
  left: number;
}

const getCover = (c: CollectionItem) => c.coverImage || c.images?.[0] || "";
const isPublishedItem = (c: CollectionItem) =>
  typeof c.isPublished === "boolean" ? c.isPublished : c.status !== "draft";

function CollectionsWorkspace() {
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [colModalOpen, setColModalOpen] = useState(false);
  const [editingColId, setEditingColId] = useState<string | null>(null);
  const [colForm, setColForm] = useState({
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    published: true,
    featured: false,
  });
  const [colSaving, setColSaving] = useState(false);
  const [colUploading, setColUploading] = useState(false);
  const [colError, setColError] = useState("");
  const [menu, setMenu] = useState<MenuState | null>(null);

  const fetchCollections = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/collections");
      setCollections(Array.isArray(data) ? data : data?.data || []);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Unable to load collections.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  useRealtimeSync(["collections_updated", "products_updated"], fetchCollections);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(null);
        setColModalOpen(false);
      }
    };
    const onScroll = () => setMenu(null);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, []);

  const filteredCollections = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.slug || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q)
    );
  }, [collections, search]);

  const openMenu = (e: React.MouseEvent<HTMLButtonElement>, item: CollectionItem) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const menuWidth = 140;
    const menuHeight = 86;
    const flipUp = rect.bottom + menuHeight + 12 > window.innerHeight;
    setMenu({
      item,
      top: flipUp ? rect.top - menuHeight - 6 : rect.bottom + 6,
      left: Math.max(12, rect.right - menuWidth),
    });
  };

  const openCreateCollection = () => {
    setEditingColId(null);
    setColForm({
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      published: true,
      featured: false,
    });
    setColError("");
    setColModalOpen(true);
  };

  const openEditCollection = (item: CollectionItem) => {
    setMenu(null);
    setEditingColId(item._id);
    setColForm({
      name: item.name,
      slug: item.slug,
      description: item.description || "",
      imageUrl: getCover(item),
      published: isPublishedItem(item),
      featured: Boolean(item.featured),
    });
    setColError("");
    setColModalOpen(true);
  };

  const handleCollectionImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setColUploading(true);
    setColError("");
    try {
      const fd = new FormData();
      fd.append("image", file);
      const { data } = await api.post("/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const rawUrl = data?.url || data?.imageUrl || data?.filePath || "";
      const url = resolveImageUrl(rawUrl);
      if (url) setColForm((prev) => ({ ...prev, imageUrl: url }));
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Image upload failed. Paste a URL instead.";
      setColError(msg);
    } finally {
      setColUploading(false);
    }
  };

  const handleSaveCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    setColSaving(true);
    setColError("");
    const cleanImg = colForm.imageUrl.trim();
    const payload = {
      name: colForm.name.trim(),
      slug: colForm.slug.trim(),
      description: colForm.description.trim(),
      coverImage: cleanImg,
      images: cleanImg ? [cleanImg] : [],
      isPublished: colForm.published,
      status: colForm.published ? "active" : "draft",
      featured: colForm.featured,
    };

    try {
      if (editingColId) {
        await api.put(`/collections/${editingColId}`, payload);
      } else {
        await api.post("/collections", payload);
      }
      setColModalOpen(false);
      await fetchCollections();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to save collection.";
      setColError(msg);
    } finally {
      setColSaving(false);
    }
  };

  const handleDeleteCollection = async (item: CollectionItem) => {
    setMenu(null);
    if (!window.confirm(`Delete collection "${item.name}"?`)) return;
    try {
      await api.delete(`/collections/${item._id}`);
      setCollections((prev) => prev.filter((c) => c._id !== item._id));
    } catch {
      setError("Failed to delete collection.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <FadeSlide>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-royal">
              Catalog Grouping
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy">
              Collections
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Organize your garments into seasonal and fabric-based collections.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search collections…"
                className="w-48 sm:w-56 rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs text-navy placeholder:text-slate-400 focus:border-royal focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>

            <button
              type="button"
              onClick={openCreateCollection}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-4 py-2 text-xs font-semibold text-white shadow-blue-glow-sm transition hover:brightness-105 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>New collection</span>
            </button>
          </div>
        </div>
      </FadeSlide>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Collections Grid */}
      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          Loading collections…
        </div>
      ) : filteredCollections.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-royal">
            <Layers className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-navy">
            {search ? "No matching collections" : "No collections yet"}
          </p>
          <button
            type="button"
            onClick={openCreateCollection}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-4 py-2 text-xs font-semibold text-white shadow-blue-glow-sm cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create collection</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCollections.map((item, idx) => {
            const cover = getCover(item);
            const pub = isPublishedItem(item);
            return (
              <FadeSlide key={item._id} delay={idx * 0.025}>
                <div className="flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white transition-all duration-150 hover:-translate-y-0.5 hover:shadow-card-hover">
                  <div>
                    <div className="relative h-44 bg-slate-100">
                      {cover ? (
                        <img
                          src={resolveImageUrl(cover)}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-hero-mesh text-base font-bold text-white px-4 text-center">
                          {item.name}
                        </div>
                      )}
                      <span
                        className={`absolute top-3 right-3 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs ${
                          pub
                            ? "border-emerald-200 bg-emerald-50/95 text-emerald-700"
                            : "border-slate-200 bg-white/95 text-slate-600"
                        }`}
                      >
                        {pub ? "Published" : "Draft"}
                      </span>
                    </div>

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-navy truncate">
                            {item.name}
                          </h3>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-400 truncate">
                            /{item.slug}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => openMenu(e, item)}
                          aria-label="Collection actions"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-navy cursor-pointer shrink-0"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </div>

                      {item.description && (
                        <p className="mt-2 line-clamp-2 text-xs text-slate-500">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs">
                    <span className="font-medium text-slate-500">
                      {item.productCount ?? 0} garments
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditCollection(item)}
                      className="inline-flex items-center gap-1 font-semibold text-royal hover:underline cursor-pointer"
                    >
                      <span>Edit</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </FadeSlide>
            );
          })}
        </div>
      )}

      {/* Fixed-position 3-dot dropdown (never clipped) */}
      {menu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenu(null)} />
          <div
            style={{ top: menu.top, left: menu.left }}
            className="fixed z-50 w-[140px] rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
          >
            <button
              type="button"
              onClick={() => openEditCollection(menu.item)}
              className="block w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-blue-50/70 hover:text-royal cursor-pointer"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => handleDeleteCollection(menu.item)}
              className="block w-full px-3.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              Delete
            </button>
          </div>
        </>
      )}

      {/* Create / Edit Collection Modal */}
      <AnimatePresence>
        {colModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
              onClick={() => setColModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={SNAPPY_SPRING}
              className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="h-1 w-full bg-brand-gradient" />
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-navy">
                    {editingColId ? "Edit Collection" : "New Collection"}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setColModalOpen(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {colError && (
                  <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {colError}
                  </div>
                )}

                <form onSubmit={handleSaveCollection} className="mt-4 space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Collection Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={colForm.name}
                      onChange={(e) => setColForm({ ...colForm, name: e.target.value })}
                      placeholder="e.g. Summer Lawn '26"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-royal focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Slug
                    </label>
                    <input
                      type="text"
                      value={colForm.slug}
                      onChange={(e) => setColForm({ ...colForm, slug: e.target.value })}
                      placeholder="auto-generated if blank"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs focus:border-royal focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Cover Image
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={colForm.imageUrl}
                        onChange={(e) => setColForm({ ...colForm, imageUrl: e.target.value })}
                        placeholder="https://... or upload"
                        className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-royal focus:outline-none"
                      />
                      <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer">
                        <Upload className="h-3.5 w-3.5 text-royal" />
                        <span>{colUploading ? "…" : "Upload"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCollectionImageUpload}
                          disabled={colUploading}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={colForm.description}
                      onChange={(e) => setColForm({ ...colForm, description: e.target.value })}
                      placeholder="Short note about this collection…"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-royal focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={colForm.published}
                        onChange={(e) => setColForm({ ...colForm, published: e.target.checked })}
                        className="accent-royal"
                      />
                      <span>Published</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={colForm.featured}
                        onChange={(e) => setColForm({ ...colForm, featured: e.target.checked })}
                        className="accent-royal"
                      />
                      <span>Featured</span>
                    </label>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setColModalOpen(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={colSaving || colUploading}
                      className="rounded-xl bg-brand-gradient px-4 py-2 text-xs font-semibold text-white shadow-blue-glow-sm hover:brightness-105 disabled:opacity-50 cursor-pointer"
                    >
                      {colSaving ? "Saving…" : "Save collection"}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function CollectionsPage() {
  return (
    <AdminShell breadcrumb="Collections">
      <CollectionsWorkspace />
    </AdminShell>
  );
}
