export interface ProductVariant {
  color?: string;
  colorHex?: string;
  size?: string;
  stock?: number;
  quantity?: number;
  quantities?: Record<string, number>;
  sku?: string;
}

export interface Product {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  sku?: string;
  collectionId?: string | { _id?: string; name?: string; slug?: string } | null;
  category?: string;
  categoryLabel?: string;
  price?: number;
  compareAtPrice?: number;
  currency?: string;
  stock?: number;
  totalStock?: number;
  lowStockThreshold?: number;
  status?: "active" | "draft";
  description?: string;
  images?: string[];
  variants?: ProductVariant[];
  createdAt?: string;
}

export interface Collection {
  _id?: string;
  id?: string;
  name?: string;
  title?: string;
  slug?: string;
  description?: string;
  status?: string;
  isPublished?: boolean;
  productCount?: number;
  coverImage?: string;
  images?: string[];
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  sku: string;
  price: number;
  image: string;
  color: string;
  size: string;
  quantity: number;
  maxStock: number;
}
