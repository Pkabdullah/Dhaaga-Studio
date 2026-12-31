import express from "express";
import Storefront from "../models/Storefront.js";
import { protectAdmin } from "../middleware/auth.js";

const router = express.Router();

// GET /api/v1/storefront (auto-creates default config if empty)
router.get("/", async (req, res, next) => {
  try {
    let config = await Storefront.findOne();
    if (!config) {
      config = await Storefront.create({});
    }
    res.json({ data: config });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/storefront
router.put("/", protectAdmin, async (req, res, next) => {
  try {
    let config = await Storefront.findOne();
    if (!config) {
      config = new Storefront(req.body);
    } else {
      if (req.body.hero) config.hero = { ...config.hero.toObject(), ...req.body.hero };
      if (req.body.footer) config.footer = { ...config.footer.toObject(), ...req.body.footer };
      if (req.body.headerNav) config.headerNav = req.body.headerNav;
      if (req.body.brandName) config.brandName = req.body.brandName;
      if (typeof req.body.isPublished === "boolean") config.isPublished = req.body.isPublished;
    }
    await config.save();
    res.json({ data: config });
  } catch (err) {
    next(err);
  }
});

export default router;