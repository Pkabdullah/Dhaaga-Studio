import express from "express";
import Admin from "../models/Admin.js";
import { protectAdmin } from "../middleware/auth.js";

const router = express.Router();

const ENDPOINT_REGISTRY = [
  { method: "GET", path: "/api/v1/products", group: "Products", auth: "Public" },
  { method: "GET", path: "/api/v1/products/:id", group: "Products", auth: "Public" },
  { method: "POST", path: "/api/v1/products", group: "Products", auth: "Admin token" },
  { method: "PUT", path: "/api/v1/products/:id", group: "Products", auth: "Admin token" },
  { method: "DELETE", path: "/api/v1/products/:id", group: "Products", auth: "Admin token" },
  { method: "GET", path: "/api/v1/collections", group: "Collections", auth: "Public" },
  { method: "GET", path: "/api/v1/collections/:slugOrId", group: "Collections", auth: "Public" },
  { method: "POST", path: "/api/v1/collections", group: "Collections", auth: "Admin token" },
  { method: "PUT", path: "/api/v1/collections/:id", group: "Collections", auth: "Admin token" },
  { method: "DELETE", path: "/api/v1/collections/:id", group: "Collections", auth: "Admin token" },
  { method: "GET", path: "/api/v1/storefront", group: "Storefront", auth: "Public" },
  { method: "PUT", path: "/api/v1/storefront", group: "Storefront", auth: "Admin token" },
];

// GET /api/v1/developer/endpoints
router.get("/endpoints", (req, res) => {
  res.json({
    baseUrl: `http://localhost:${process.env.PORT || 5000}/api/v1`,
    version: "v1.0",
    status: "Healthy",
    total: ENDPOINT_REGISTRY.length,
    endpoints: ENDPOINT_REGISTRY,
  });
});

// GET /api/v1/developer/keys
router.get("/keys", protectAdmin, async (req, res, next) => {
  try {
    const admin = await Admin.findById(req.admin._id).select("apiKeys");
    res.json({ data: admin.apiKeys });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/developer/keys
router.post("/keys", protectAdmin, async (req, res, next) => {
  try {
    const { label = "Storefront Integration", scope = "full" } = req.body;
    const admin = await Admin.findById(req.admin._id);
    const token = admin.generateApiKey(label, scope);
    await admin.save();
    res.status(201).json({ token, keys: admin.apiKeys });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/developer/keys/:keyId
router.delete("/keys/:keyId", protectAdmin, async (req, res, next) => {
  try {
    const admin = await Admin.findById(req.admin._id);
    admin.apiKeys = admin.apiKeys.filter((k) => k._id.toString() !== req.params.keyId);
    await admin.save();
    res.json({ keys: admin.apiKeys });
  } catch (err) {
    next(err);
  }
});

export default router;