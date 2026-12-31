export interface InvoiceOrderData {
  orderRef: string;
  createdAt: string;
  paymentMethod: string;
  customer: {
    name: string;
    email?: string;
    phone: string;
    city: string;
    address: string;
  };
  items: Array<{
    name: string;
    sku: string;
    color: string;
    size: string;
    quantity: number;
    price: number;
  }>;
  subtotal: number;
  shippingFee: number;
  total: number;
}

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatPkr(amount: number): string {
  return `Rs. ${Math.round(Number(amount || 0)).toLocaleString()}`;
}

export function buildStorefrontInvoiceHtml(order: InvoiceOrderData): string {
  const dateStr = new Date(order.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const rowsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td>
          <div class="item-name">${escapeHtml(item.name)}</div>
          <div class="item-meta">SKU: ${escapeHtml(item.sku || "—")} · ${escapeHtml(item.color)} · Size ${escapeHtml(item.size)}</div>
        </td>
        <td class="num">${item.quantity}</td>
        <td class="num">${formatPkr(item.price)}</td>
        <td class="num strong">${formatPkr(item.price * item.quantity)}</td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Invoice ${escapeHtml(order.orderRef)} — Dhaaga Studio</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; color: #0f172a; padding: 32px 16px; line-height: 1.5; }
    .print-bar { max-width: 760px; margin: 0 auto 14px; display: flex; justify-content: flex-end; }
    .btn { padding: 9px 16px; border-radius: 10px; border: none; font-size: 12px; font-weight: 600; cursor: pointer; background: linear-gradient(135deg, #1d4ed8 0%, #3b82f6 50%, #06b6d4 100%); color: #fff; }
    .sheet { max-width: 760px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 18px; overflow: hidden; }
    .accent { height: 5px; background: linear-gradient(135deg, #1d4ed8 0%, #3b82f6 50%, #06b6d4 100%); }
    .inner { padding: 36px 40px; }
    .header { display: flex; justify-content: space-between; padding-bottom: 22px; border-bottom: 1px solid #e2e8f0; }
    .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
    .sub { font-size: 12px; color: #64748b; margin-top: 3px; }
    .meta { text-align: right; }
    .ref { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; color: #2563eb; font-weight: 700; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 24px 0; font-size: 13px; }
    .label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; color: #64748b; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th { text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; padding: 11px 8px; border-bottom: 1px solid #cbd5e1; background: #f8fafc; }
    th.num, td.num { text-align: right; white-space: nowrap; }
    td { padding: 13px 8px; border-bottom: 1px solid #f1f5f9; font-size: 13px; }
    .item-name { font-weight: 600; }
    .item-meta { font-size: 11px; color: #64748b; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .strong { font-weight: 700; }
    .totals { margin-top: 20px; margin-left: auto; max-width: 260px; font-size: 13px; }
    .row { display: flex; justify-content: space-between; padding: 5px 0; color: #475569; }
    .grand { display: flex; justify-content: space-between; margin-top: 8px; padding-top: 12px; border-top: 2px solid #0f172a; font-size: 16px; font-weight: 800; color: #0f172a; }
    .footer { margin-top: 30px; padding-top: 16px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: none; } .print-bar { display: none; } }
  </style>
</head>
<body>
  <div class="print-bar"><button class="btn" onclick="window.print()">Print / Save as PDF</button></div>
  <div class="sheet">
    <div class="accent"></div>
    <div class="inner">
      <div class="header">
        <div>
          <div class="brand">Dhaaga Studio</div>
          <div class="sub">Customer Order Invoice</div>
        </div>
        <div class="meta">
          <div class="ref">${escapeHtml(order.orderRef)}</div>
          <div class="sub">${escapeHtml(dateStr)}</div>
        </div>
      </div>
      <div class="grid">
        <div>
          <div class="label">Shipping To</div>
          <strong>${escapeHtml(order.customer.name)}</strong><br/>
          ${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.city)}<br/>
          ${escapeHtml(order.customer.phone)}${order.customer.email ? `<br/>${escapeHtml(order.customer.email)}` : ""}
        </div>
        <div style="text-align: right;">
          <div class="label">Payment Method</div>
          <strong>${escapeHtml(order.paymentMethod)}</strong>
        </div>
      </div>
      <table>
        <thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Total</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="totals">
        <div class="row"><span>Subtotal</span><span>${formatPkr(order.subtotal)}</span></div>
        <div class="row"><span>Shipping</span><span>${order.shippingFee === 0 ? "Free" : formatPkr(order.shippingFee)}</span></div>
        <div class="grand"><span>Total</span><span>${formatPkr(order.total)}</span></div>
      </div>
      <div class="footer">
        <span>Thank you for shopping with Dhaaga Studio!</span>
        <span>care@dhaagastudio.com</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function downloadStorefrontInvoice(order: InvoiceOrderData): void {
  const html = buildStorefrontInvoiceHtml(order);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Dhaaga-Studio-Invoice-${order.orderRef}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function printStorefrontInvoice(order: InvoiceOrderData): void {
  const html = buildStorefrontInvoiceHtml(order);
  const popup = window.open("", "_blank", "width=840,height=740");
  if (!popup) {
    downloadStorefrontInvoice(order);
    return;
  }
  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  popup.focus();
}
