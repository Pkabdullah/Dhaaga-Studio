import express from "express";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { protectAdmin } from "../middleware/auth.js";
import { broadcastEvent } from "../lib/events.js";

const router = express.Router();

function formatOrder(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(obj._id),
    orderRef: obj.orderRef,
    createdAt: obj.createdAt,
    status: obj.status,
    paymentMethod: obj.paymentMethod,
    paymentStatus: obj.paymentStatus,
    customer: {
      id: obj.customer?.id || obj.customer?.email || obj.customer?.phone || String(obj._id),
      name: obj.customer?.name || "Customer",
      email: obj.customer?.email || "",
      phone: obj.customer?.phone || "",
      city: obj.customer?.city || "",
      address: obj.customer?.address || "",
    },
    items: obj.items || [],
    subtotal: obj.subtotal,
    shippingFee: obj.shippingFee,
    discount: obj.discount || 0,
    total: obj.total,
    notes: obj.notes || "",
  };
}

async function adjustStockForOrderItems(items, direction) {
  // direction: -1 deducts stock on checkout/uncancel; +1 restores stock on cancel
  for (const item of items) {
    if (!mongoose.Types.ObjectId.isValid(item.productId)) continue;
    const product = await Product.findById(item.productId);
    if (!product) continue;

    const qty = Math.max(1, Math.floor(Number(item.quantity || 1)));
    const targetColor = String(item.color || "Standard").toLowerCase();
    const targetSize = String(item.size || "M").toUpperCase();

    if (Array.isArray(product.variants) && product.variants.length > 0) {
      let idx = product.variants.findIndex(
        (v) =>
          (v.color || "Standard").toLowerCase() === targetColor &&
          (v.size || "").toUpperCase() === targetSize
      );
      if (idx < 0) {
        idx = product.variants.findIndex(
          (v) =>
            (v.size || "").toUpperCase() === targetSize &&
            (direction > 0 || Number(v.stock || 0) > 0)
        );
      }
      if (idx < 0) {
        idx = product.variants.findIndex((v) => direction > 0 || Number(v.stock || 0) > 0);
      }

      if (direction < 0) {
        let remaining = qty;
        if (idx >= 0) {
          const take = Math.min(Number(product.variants[idx].stock || 0), remaining);
          product.variants[idx].stock = Number(product.variants[idx].stock || 0) - take;
          remaining -= take;
        }
        // If requested qty spans multiple variants (e.g. partial variant depletion), drain from remaining in-stock variants
        for (let i = 0; i < product.variants.length && remaining > 0; i++) {
          const avail = Number(product.variants[i].stock || 0);
          if (avail > 0) {
            const take = Math.min(avail, remaining);
            product.variants[i].stock = avail - take;
            remaining -= take;
          }
        }
      } else if (idx >= 0) {
        product.variants[idx].stock = Number(product.variants[idx].stock || 0) + qty;
      }
    } else {
      product.totalStock = Math.max(0, Number(product.totalStock || 0) + direction * qty);
    }

    await product.save();
  }
}

// GET /api/v1/orders (Admin)
router.get("/", protectAdmin, async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json({
      data: orders.map(formatOrder),
      total: orders.length,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/orders (Public Storefront Checkout)
router.post("/", async (req, res, next) => {
  try {
    const {
      customer,
      items,
      paymentMethod = "Cash on Delivery",
      notes = "",
      shippingFee,
      discount = 0,
    } = req.body;

    if (!customer?.name || !customer?.phone || !customer?.city || !customer?.address) {
      return res.status(400).json({ message: "Complete shipping details are required." });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Order must include at least one item." });
    }

    // Validate stock availability before committing order
    const normalizedItems = [];
    for (const item of items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity || 1)));
      const productId = String(item.productId || "");
      let unitPrice = Math.max(0, Number(item.unitPrice ?? item.price ?? 0));
      let name = String(item.name || "Garment");
      let sku = String(item.sku || "");

      if (mongoose.Types.ObjectId.isValid(productId)) {
        const product = await Product.findById(productId);
        if (product) {
          name = product.name;
          sku = product.sku;
          unitPrice = Number(product.price);
          const totalAvailable =
            Array.isArray(product.variants) && product.variants.length > 0
              ? product.variants.reduce((sum, v) => sum + Number(v.stock || 0), 0)
              : Number(product.totalStock || 0);

          if (totalAvailable < qty) {
            return res.status(400).json({
              message:
                totalAvailable === 0
                  ? `"${product.name}" is currently out of stock.`
                  : `Only ${totalAvailable} unit(s) left for "${product.name}".`,
            });
          }
        }
      }

      normalizedItems.push({
        productId,
        name,
        sku,
        color: String(item.color || "Standard"),
        size: String(item.size || "M"),
        quantity: qty,
        unitPrice,
      });
    }

    // Deduct stock in MongoDB
    await adjustStockForOrderItems(normalizedItems, -1);

    const subtotal = normalizedItems.reduce(
      (sum, it) => sum + it.unitPrice * it.quantity,
      0
    );
    const resolvedShipping =
      typeof shippingFee === "number" ? Math.max(0, shippingFee) : subtotal >= 5000 ? 0 : 250;
    const resolvedDiscount = Math.max(0, Number(discount || 0));
    const total = Math.max(0, subtotal + resolvedShipping - resolvedDiscount);

    const orderRef = `DHG-${Math.floor(100000 + Math.random() * 900000)}`;
    const customerKey = (customer.email || customer.phone || customer.name)
      .toLowerCase()
      .replace(/\s+/g, "-");

    const order = await Order.create({
      orderRef,
      status: "pending",
      paymentMethod,
      paymentStatus: paymentMethod === "Card" ? "paid" : "pending",
      customer: {
        id: customerKey,
        name: customer.name.trim(),
        email: (customer.email || "").trim().toLowerCase(),
        phone: customer.phone.trim(),
        city: customer.city.trim(),
        address: customer.address.trim(),
      },
      items: normalizedItems,
      subtotal,
      shippingFee: resolvedShipping,
      discount: resolvedDiscount,
      total,
      notes: String(notes || "").trim(),
    });

    broadcastEvent("orders_updated", { orderRef: order.orderRef });
    broadcastEvent("products_updated", { reason: "order_placed", orderRef: order.orderRef });

    res.status(201).json({ data: formatOrder(order) });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/orders/:id (Admin status / payment update)
router.put("/:id", protectAdmin, async (req, res, next) => {
  try {
    const existing = await Order.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Order not found." });

    const prevStatus = existing.status;
    const nextStatus = req.body.status || prevStatus;

    if (req.body.status) existing.status = req.body.status;
    if (req.body.paymentStatus) existing.paymentStatus = req.body.paymentStatus;
    await existing.save();

    let stockAdjusted = false;
    if (prevStatus !== "cancelled" && nextStatus === "cancelled") {
      await adjustStockForOrderItems(existing.items, +1);
      stockAdjusted = true;
    } else if (prevStatus === "cancelled" && nextStatus !== "cancelled") {
      await adjustStockForOrderItems(existing.items, -1);
      stockAdjusted = true;
    }

    broadcastEvent("orders_updated", { orderId: String(existing._id) });
    if (stockAdjusted) {
      broadcastEvent("products_updated", { reason: "order_status_changed" });
    }

    res.json({ data: formatOrder(existing) });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/orders/:id (Admin)
router.delete("/:id", protectAdmin, async (req, res, next) => {
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Order not found." });
    broadcastEvent("orders_updated", { orderId: String(deleted._id) });
    res.json({ message: "Order deleted.", id: deleted._id });
  } catch (err) {
    next(err);
  }
});

export default router;
