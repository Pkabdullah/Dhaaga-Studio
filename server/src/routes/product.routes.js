import express from "express";
import Product from "../models/Product.js";
import { protectAdmin } from "../middleware/auth.js";
import { broadcastEvent } from "../lib/events.js";

const router = express.Router();

// GET /api/v1/products
router.get("/", async (req, res, next) => {
  try {
    const { search, status, collectionId, stockStatus, page = 1, limit = 20 } = req.query;
    const query = {};

    if (status && status !== "all") query.status = status;
    if (collectionId && collectionId !== "all") query.collectionId = collectionId;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
      ];
    }

    const products = await Product.find(query)
      .populate("collectionId", "name slug")
      .sort({ updatedAt: -1 });

    // Compute live stock status per product
    const enriched = products.map((p) => {
      const obj = p.toObject();
      const computedTotal =
        Array.isArray(obj.variants) && obj.variants.length > 0
          ? obj.variants.reduce((sum, v) => sum + Number(v.stock ?? v.quantity ?? 0), 0)
          : Number(obj.totalStock ?? 0);

      let computedStockStatus = "in_stock";
      if (computedTotal === 0) computedStockStatus = "out_of_stock";
      else if (computedTotal <= obj.lowStockThreshold) computedStockStatus = "low_stock";
      return { ...obj, totalStock: computedTotal, stockStatus: computedStockStatus };
    });

    const filtered =
      stockStatus && stockStatus !== "all"
        ? enriched.filter((p) => p.stockStatus === stockStatus)
        : enriched;

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));
    const start = (pageNum - 1) * limitNum;
    const paginated = filtered.slice(start, start + limitNum);

    // Summary stats
    const allProducts = await Product.find();
    const totalUnits = allProducts.reduce((sum, p) => sum + (p.totalStock || 0), 0);
    const lowStockCount = allProducts.filter(
      (p) => p.totalStock > 0 && p.totalStock <= p.lowStockThreshold
    ).length;
    const outOfStockCount = allProducts.filter((p) => p.totalStock === 0).length;

    res.json({
      data: paginated,
      total: filtered.length,
      page: pageNum,
      stats: {
        totalProducts: allProducts.length,
        totalUnits,
        lowStockCount,
        outOfStockCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/products/:id
router.get("/:id", async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate("collectionId", "name slug");
    if (!product) return res.status(404).json({ message: "Product not found." });

    const obj = product.toObject();
    const computedTotal =
      Array.isArray(obj.variants) && obj.variants.length > 0
        ? obj.variants.reduce((sum, v) => sum + Number(v.stock ?? v.quantity ?? 0), 0)
        : Number(obj.totalStock ?? 0);

    res.json({ data: { ...obj, totalStock: computedTotal } });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/products
router.post("/", protectAdmin, async (req, res, next) => {
  try {
    const rawStock = req.body.totalStock ?? req.body.stock;
    const payload = {
      ...req.body,
      ...(rawStock !== undefined && rawStock !== ""
        ? { totalStock: Math.max(0, Number(rawStock)) }
        : {}),
    };

    const product = await Product.create(payload);
    broadcastEvent("products_updated", { productId: String(product._id) });
    broadcastEvent("collections_updated", {});
    res.status(201).json({ data: product });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/products/:id
router.put("/:id", protectAdmin, async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found." });

    const rawStock = req.body.totalStock ?? req.body.stock;
    const hasStockInput = rawStock !== undefined && rawStock !== "";
    const parsedStock = hasStockInput ? Math.max(0, Number(rawStock)) : undefined;

    Object.assign(product, req.body);

    if (
      parsedStock !== undefined &&
      (!Array.isArray(product.variants) || product.variants.length === 0)
    ) {
      product.totalStock = parsedStock;
    }

    await product.save();

    if (
      parsedStock !== undefined &&
      (!Array.isArray(product.variants) || product.variants.length === 0) &&
      product.totalStock !== parsedStock
    ) {
      product.totalStock = parsedStock;
      await Product.updateOne({ _id: product._id }, { $set: { totalStock: parsedStock } });
      product.totalStock = parsedStock;
    }

    const populated = await Product.findById(product._id).populate("collectionId", "name slug");
    broadcastEvent("products_updated", { productId: String(product._id) });
    broadcastEvent("collections_updated", {});
    res.json({ data: populated || product });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/products/:id
router.delete("/:id", protectAdmin, async (req, res, next) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Product not found." });
    broadcastEvent("products_updated", { productId: String(deleted._id) });
    broadcastEvent("collections_updated", {});
    res.json({ message: "Product deleted.", id: deleted._id });
  } catch (err) {
    next(err);
  }
});

export default router;
