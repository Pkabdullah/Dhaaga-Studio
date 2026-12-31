import mongoose from "mongoose";

const variantSchema = new mongoose.Schema(
  {
    color: { type: String, required: true, trim: true },
    colorHex: { type: String, default: "#111111" },
    size: { type: String, required: true, enum: ["XS", "S", "M", "L", "XL", "XXL"] },
    stock: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    collectionId: { type: mongoose.Schema.Types.ObjectId, ref: "Collection", default: null },
    categoryLabel: { type: String, default: "Apparel" },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, default: null },
    currency: { type: String, default: "PKR" },
    images: [{ type: String }],
    variants: [variantSchema],
    totalStock: { type: Number, default: 0 },
    lowStockThreshold: { type: Number, default: 10 },
    status: { type: String, enum: ["active", "draft"], default: "active" },
  },
  { timestamps: true }
);

productSchema.pre("save", async function () {
  if (Array.isArray(this.variants) && this.variants.length > 0) {
    this.totalStock = this.variants.reduce(
      (sum, v) => sum + Number(v.stock ?? v.quantity ?? 0),
      0
    );
  } else if (this.totalStock === undefined || this.totalStock === null) {
    this.totalStock = 0;
  }
});

export default mongoose.model("Product", productSchema);