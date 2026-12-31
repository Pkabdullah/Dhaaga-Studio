import mongoose from "mongoose";

const navLinkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    href: { type: String, required: true },
  },
  { _id: false }
);

const storefrontSchema = new mongoose.Schema(
  {
    brandName: { type: String, default: "Dhaaga Studio" },
    hero: {
      eyebrow: { type: String, default: "NEW SEASON DROP" },
      headline: { type: String, default: "Crafted in thread. Built for every day." },
      subtext: { type: String, default: "Thoughtful silhouettes, breathable weaves, and everyday staples." },
      image: { type: String, default: "" },
      ctaLabel: { type: String, default: "Explore collection" },
      ctaLink: { type: String, default: "/collections" },
    },
    headerNav: {
      type: [navLinkSchema],
      default: [
        { label: "Shop all", href: "/products" },
        { label: "Collections", href: "/collections" },
        { label: "About", href: "/about" },
      ],
    },
    footer: {
      links: {
        type: [navLinkSchema],
        default: [
          { label: "Shipping & returns", href: "/shipping" },
          { label: "Size guide", href: "/size-guide" },
          { label: "Privacy policy", href: "/privacy" },
        ],
      },
      contactEmail: { type: String, default: "hello@dhaagastudio.com" },
      copyright: { type: String, default: "© 2026 Dhaaga Studio. All rights reserved." },
    },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("Storefront", storefrontSchema);