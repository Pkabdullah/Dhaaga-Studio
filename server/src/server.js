import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "./config/db.js";
import uploadRoutes from "./routes/upload.routes.js";
import authRoutes from "./routes/auth.routes.js";
import productRoutes from "./routes/product.routes.js";
import collectionRoutes from "./routes/collection.routes.js";
import storefrontRoutes from "./routes/storefront.routes.js";
import developerRoutes from "./routes/developer.routes.js";
import orderRoutes from "./routes/order.routes.js";
import { sseHandler } from "./lib/events.js";

dotenv.config();
connectDB();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set("trust proxy", 1);
app.set("etag", false);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors());
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.get("/api/v1/health", (req, res) => {
  res.json({ status: "ok", brand: "Dhaaga Studio", timestamp: new Date().toISOString() });
});
app.get("/api/v1/events", sseHandler);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/collections", collectionRoutes);
app.use("/api/v1/storefront", storefrontRoutes);
app.use("/api/v1/developer", developerRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/upload", uploadRoutes);
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    message: err.message || "Internal Server Error",
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Dhaaga Studio API running on http://localhost:${PORT}`);
});``