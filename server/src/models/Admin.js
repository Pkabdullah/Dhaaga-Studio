import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const apiKeySchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    token: { type: String, required: true },
    scope: { type: String, enum: ["read", "full"], default: "full" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, default: "admin" },
    apiKeys: [apiKeySchema],
  },
  { timestamps: true }
);

adminSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

adminSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

adminSchema.methods.generateApiKey = function (label = "Storefront Key", scope = "full") {
  const token = `dhg_live_${crypto.randomBytes(24).toString("hex")}`;
  this.apiKeys.push({ label, token, scope });
  return token;
};

export default mongoose.model("Admin", adminSchema);