import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";

export const protectAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized. Missing Bearer token." });
    }

    const token = authHeader.split(" ")[1];

    // Check scoped API key first (e.g., dhg_live_...)
    if (token.startsWith("dhg_live_")) {
      const adminWithKey = await Admin.findOne({ "apiKeys.token": token }).select("-password");
      if (!adminWithKey) {
        return res.status(401).json({ message: "Invalid or revoked API key." });
      }
      const matchedKey = adminWithKey.apiKeys.find((k) => k.token === token);
      if (req.method !== "GET" && matchedKey.scope !== "full") {
        return res.status(403).json({ message: "API key does not have write permissions." });
      }
      req.admin = adminWithKey;
      req.authType = "api_key";
      return next();
    }

    // Otherwise verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const admin = await Admin.findById(decoded.id).select("-password");
    if (!admin) {
      return res.status(401).json({ message: "Admin account not found." });
    }

    req.admin = admin;
    req.authType = "jwt";
    next();
  } catch (error) {
    return res.status(401).json({ message: "Not authorized. Invalid or expired token." });
  }
};