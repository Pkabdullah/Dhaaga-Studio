import type { OrderRecord } from "./orders";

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

export function buildInvoiceHtml(order: OrderRecord): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const formattedDate = new Date(order.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const rowsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td class="item-cell">
          <div class="item-name">${escapeHtml(item.name)}</div>
          <div class="item-meta">SKU: ${escapeHtml(item.sku || "—")} · ${escapeHtml(item.color)} · Size ${escapeHtml(item.size)}</div>
        </td>
        <td class="num">${item.quantity}</td>
        <td class="num">${formatPkr(item.unitPrice)}</td>
        <td class="num strong">${formatPkr(item.unitPrice * item.quantity)}</td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Invoice ${escapeHtml(order.orderRef)} — Dhaaga Studio</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      padding: 32px 16px;
      line-height: 1.5;
    }
    .sheet {
      max-width: 780px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 20px 50px -24px rgba(15, 23, 42, 0.16);
    }
    .accent { height: 5px; background: linear-gradient(135deg, #1d4ed8 0%, #3b82f6 50%, #06b6d4 100%); }
    .inner { padding: 36px 40px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding-bottom: 24px; border-bottom: 1px solid #e2e8f0; }
    .logo { height: 46px; width: auto; object-fit: contain; }
    .brand-sub { font-size: 12px; color: #64748b; margin-top: 6px; }
    .inv-meta { text-align: right; }
    .inv-title { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: #0f172a; }
    .inv-ref { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; color: #2563eb; font-weight: 700; margin-top: 2px; }
    .inv-date { font-size: 12px; color: #64748b; margin-top: 4px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 24px 0; }
    .label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; color: #64748b; margin-bottom: 6px; }
    .block-title { font-size: 14px; font-weight: 700; color: #0f172a; }
    .block-text { font-size: 12.5px; color: #475569; margin-top: 2px; }
    .pill {
      display: inline-block;
      margin-top: 6px;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      background: ${order.paymentStatus === "paid" ? "#ecfdf5" : "#fffbeb"};
      color: ${order.paymentStatus === "paid" ? "#047857" : "#b45309"};
      border: 1px solid ${order.paymentStatus === "paid" ? "#a7f3d0" : "#fde68a"};
    }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    thead th {
      text-align: left;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #64748b;
      padding: 12px 8px;
      border-bottom: 1px solid #cbd5e1;
      background: #f8fafc;
    }
    thead th.num { text-align: right; }
    tbody td { padding: 14px 8px; border-bottom: 1px solid #f1f5f9; font-size: 13px; vertical-align: top; }
    .item-name { font-weight: 600; color: #0f172a; }
    .item-meta { font-size: 11px; color: #64748b; margin-top: 2px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    td.strong { font-weight: 700; color: #0f172a; }
    .totals { margin-top: 20px; margin-left: auto; max-width: 280px; }
    .tot-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; color: #475569; }
    .tot-grand {
      display: flex;
      justify-content: space-between;
      margin-top: 8px;
      padding-top: 12px;
      border-top: 2px solid #0f172a;
      font-size: 16px;
      font-weight: 800;
      color: #0f172a;
    }
    .notes { margin-top: 24px; padding: 12px 16px; background: #f8fafc; border-radius: 10px; border: 1px solid #e2e8f0; font-size: 12px; color: #475569; }
    .footer { margin-top: 32px; padding-top: 18px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
    .print-bar { max-width: 780px; margin: 0 auto 14px; display: flex; justify-content: flex-end; gap: 10px; }
    .btn {
      padding: 9px 16px;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: #0f172a;
    }
    .btn-primary {
      border: none;
      background: linear-gradient(135deg, #1d4ed8 0%, #3b82f6 50%, #06b6d4 100%);
      color: #ffffff;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { border: none; box-shadow: none; border-radius: 0; }
      .print-bar { display: none; }
    }
  </style>
</head>
<body>
  <div class="print-bar">
    <button class="btn btn-primary" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="sheet">
    <div class="accent"></div>
    <div class="inner">
      <div class="header">
        <div>
          <img src="${origin}/logo.png" alt="Dhaaga Studio" class="logo" onerror="this.style.display='none'" />
          <div class="brand-sub">Dhaaga Studio · hello@dhaagastudio.com</div>
        </div>
        <div class="inv-meta">
          <div class="inv-title">INVOICE</div>
          <div class="inv-ref">${escapeHtml(order.orderRef)}</div>
          <div class="inv-date">Issued ${escapeHtml(formattedDate)}</div>
        </div>
      </div>

      <div class="grid">
        <div>
          <div class="label">Billed &amp; Shipped To</div>
          <div class="block-title">${escapeHtml(order.customer.name)}</div>
          <div class="block-text">${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.city)}</div>
          <div class="block-text">${escapeHtml(order.customer.phone)}</div>
          ${order.customer.email ? `<div class="block-text">${escapeHtml(order.customer.email)}</div>` : ""}
        </div>
        <div style="text-align: right;">
          <div class="label">Payment Details</div>
          <div class="block-title">${escapeHtml(order.paymentMethod)}</div>
          <div class="block-text">Order Status: ${escapeHtml(order.status.toUpperCase())}</div>
          <span class="pill">${escapeHtml(order.paymentStatus)}</span>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Garment</th>
            <th class="num">Qty</th>
            <th class="num">Unit Price</th>
            <th class="num">Line Total</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="totals">
        <div class="tot-row"><span>Subtotal</span><span>${formatPkr(order.subtotal)}</span></div>
        <div class="tot-row"><span>Shipping</span><span>${order.shippingFee === 0 ? "Free" : formatPkr(order.shippingFee)}</span></div>
        ${order.discount > 0 ? `<div class="tot-row"><span>Discount</span><span>−${formatPkr(order.discount)}</span></div>` : ""}
        <div class="tot-grand"><span>Total</span><span>${formatPkr(order.total)}</span></div>
      </div>

      ${order.notes ? `<div class="notes"><strong>Customer Note:</strong> ${escapeHtml(order.notes)}</div>` : ""}

      <div class="footer">
        <span>Thank you for shopping with Dhaaga Studio.</span>
        <span>This is a computer-generated invoice.</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Triggers a direct HTML invoice file download (works offline with zero pop-up issues).
 */
export function downloadInvoiceFile(order: OrderRecord): void {
  const html = buildInvoiceHtml(order);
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

/**
 * Opens a print-ready invoice preview so admin can print or "Save as PDF".
 * Falls back to direct HTML download if popups are blocked.
 */
export function openPrintableInvoice(order: OrderRecord): void {
  const html = buildInvoiceHtml(order);
  const popup = window.open("", "_blank", "width=880,height=780");
  if (!popup) {
    downloadInvoiceFile(order);
    return;
  }
  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  popup.focus();
}
