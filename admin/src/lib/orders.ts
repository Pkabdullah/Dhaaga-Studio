export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "paid" | "pending" | "refunded";

export interface OrderLineItem {
  productId: string;
  name: string;
  sku: string;
  color: string;
  size: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
}

export interface OrderRecord {
  id: string;
  orderRef: string;
  createdAt: string;
  status: OrderStatus;
  paymentMethod: "Cash on Delivery" | "Bank Transfer" | "Card";
  paymentStatus: PaymentStatus;
  customer: OrderCustomer;
  items: OrderLineItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  notes?: string;
}

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string;
  lastOrderRef: string;
  orders: OrderRecord[];
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  pending: {
    label: "Pending",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-700",
    dotClass: "bg-amber-500",
  },
  processing: {
    label: "Processing",
    badgeClass: "border-blue-200 bg-blue-50 text-royal",
    dotClass: "bg-royal",
  },
  shipped: {
    label: "Shipped",
    badgeClass: "border-cyan-200 bg-cyan-50 text-cyan-700",
    dotClass: "bg-cyan-500",
  },
  delivered: {
    label: "Delivered",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dotClass: "bg-emerald-500",
  },
  cancelled: {
    label: "Cancelled",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
    dotClass: "bg-rose-500",
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; badgeClass: string }
> = {
  paid: {
    label: "Paid",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  pending: {
    label: "Unpaid",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-700",
  },
  refunded: {
    label: "Refunded",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-600",
  },
};

export function deriveCustomersFromOrders(orders: OrderRecord[]): CustomerSummary[] {
  const map = new Map<string, CustomerSummary>();

  for (const order of orders) {
    const key = (
      order.customer.email ||
      order.customer.phone ||
      order.customer.id ||
      order.customer.name
    )
      .trim()
      .toLowerCase();
    const existing = map.get(key);
    const validRevenue = order.status !== "cancelled" ? order.total : 0;

    if (!existing) {
      map.set(key, {
        id: order.customer.id || key,
        name: order.customer.name,
        email: order.customer.email,
        phone: order.customer.phone,
        city: order.customer.city,
        address: order.customer.address,
        totalOrders: 1,
        totalSpent: validRevenue,
        lastOrderDate: order.createdAt,
        lastOrderRef: order.orderRef,
        orders: [order],
      });
    } else {
      existing.totalOrders += 1;
      existing.totalSpent += validRevenue;
      existing.orders.push(order);
      if (new Date(order.createdAt).getTime() > new Date(existing.lastOrderDate).getTime()) {
        existing.lastOrderDate = order.createdAt;
        existing.lastOrderRef = order.orderRef;
        existing.address = order.customer.address;
        existing.city = order.customer.city;
        if (order.customer.email) existing.email = order.customer.email;
        if (order.customer.phone) existing.phone = order.customer.phone;
      }
    }
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      new Date(b.lastOrderDate).getTime() - new Date(a.lastOrderDate).getTime()
  );
}

export function formatOrderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
