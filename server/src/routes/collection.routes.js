import express from "express";
import Collection from "../models/Collection.js";
import Product from "../models/Product.js";
import { protectAdmin } from "../middleware/auth.js";
import { broadcastEvent } from "../lib/events.js";

const router = express.Router();

function makeSlug(text = "") {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// GET /api/v1/collections
router.get("/", async (req, res, next) => {
  try {
    const collections = await Collection.find().sort({ createdAt: -1 });
    const withCounts = await Promise.all(
      collections.map(async (col) => {
        const productCount = await Product.countDocuments({ collectionId: col._id });
        return { ...col.toObject(), productCount };
      })
    );
    res.json({ data: withCounts, total: withCounts.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/collections/:slugOrId
router.get("/:slugOrId", async (req, res, next) => {
  try {
    const query = req.params.slugOrId.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: req.params.slugOrId }
      : { slug: req.params.slugOrId };

    const collection = await Collection.findOne(query);
    if (!collection) return res.status(404).json({ message: "Collection not found." });

    const products = await Product.find({ collectionId: collection._id, status: "active" })
      .populate("collectionId", "name slug")
      .sort({ updatedAt: -1 });

    res.json({ data: collection, products });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/collections
router.post("/", protectAdmin, async (req, res, next) => {
  try {
    const slug = makeSlug(req.body.slug) || makeSlug(req.body.name);
    const collection = await Collection.create({ ...req.body, slug });
    broadcastEvent("collections_updated", { collectionId: String(collection._id) });
    res.status(201).json({ data: collection });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/collections/:id
router.put("/:id", protectAdmin, async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (typeof updates.slug === "string") {
      const cleaned = makeSlug(updates.slug);
      if (cleaned) {
        updates.slug = cleaned;
      } else if (updates.name) {
        updates.slug = makeSlug(updates.name);
      } else {
        delete updates.slug;
      }
    }

    const collection = await Collection.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!collection) return res.status(404).json({ message: "Collection not found." });
    broadcastEvent("collections_updated", { collectionId: String(collection._id) });
    broadcastEvent("products_updated", { collectionId: String(collection._id) });
    res.json({ data: collection });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/collections/:id
router.delete("/:id", protectAdmin, async (req, res, next) => {
  try {
    const deleted = await Collection.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Collection not found." });
    broadcastEvent("collections_updated", { collectionId: String(deleted._id) });
    res.json({ message: "Collection deleted.", id: deleted._id });
  } catch (err) {
    next(err);
  }
});

export default router;
