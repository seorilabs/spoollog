import { formatCurrency } from "./presets";
import type { CurrencyCode } from "./types";

export interface CustomerQuoteInput {
  quoteId: string;
  dateIso: string;
  jobName: string;
  customerName?: string;
  materialLabel: string;
  colorName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  currency: CurrencyCode;
  estimatedPrintMinutes: number;
  validDays?: number;
  notes?: string;
}

export interface QuoteLabels {
  title: string;
  quoteNo: string;
  date: string;
  customer: string;
  item: string;
  material: string;
  quantity: string;
  unitPrice: string;
  totalPrice: string;
  estPrintTime: string;
  validFor: string;
  validDaysSuffix?: string;
  lang?: string;
  notes: string;
  footer: string;
}

const DEFAULT_QUOTE_LABELS: QuoteLabels = {
  title: "3D PRINT QUOTE",
  quoteNo: "Quote #",
  date: "Date",
  customer: "Customer",
  item: "Item",
  material: "Material",
  quantity: "Quantity",
  unitPrice: "Unit Price",
  totalPrice: "Total",
  estPrintTime: "Est. Print Time",
  validFor: "Valid For",
  validDaysSuffix: "days",
  lang: "en",
  notes: "Notes",
  footer: "Generated offline with SpoolLog",
};

export function formatDurationHoursMinutes(minutes: number): string {
  const safe = Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : 0;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) {
    return `${m}m`;
  }
  if (m === 0) {
    return `${h}h`;
  }
  return `${h}h ${m}m`;
}

export function formatCustomerQuote(
  input: CustomerQuoteInput,
  customLabels: Partial<QuoteLabels> = {},
): string {
  const labels = { ...DEFAULT_QUOTE_LABELS, ...customLabels };
  const datePart = input.dateIso.slice(0, 10);
  const validDays = input.validDays ?? 14;
  const lines: string[] = [
    `=== ${labels.title} ===`,
    `${labels.quoteNo}: ${input.quoteId}`,
    `${labels.date}: ${datePart}`,
  ];

  if (input.customerName && input.customerName.trim().length > 0) {
    lines.push(`${labels.customer}: ${input.customerName.trim()}`);
  }

  const materialDisplay = input.colorName
    ? `${input.materialLabel} (${input.colorName})`
    : input.materialLabel;

  lines.push(
    "------------------------------",
    `${labels.item}: ${input.jobName.trim() || "3D Printed Part"}`,
    `${labels.material}: ${materialDisplay}`,
    `${labels.quantity}: ${Math.max(1, Math.round(input.quantity))}`,
    `${labels.estPrintTime}: ${formatDurationHoursMinutes(input.estimatedPrintMinutes)}`,
    `${labels.unitPrice}: ${formatCurrency(input.unitPrice, input.currency)}`,
    `${labels.totalPrice}: ${formatCurrency(input.totalPrice, input.currency)}`,
    "------------------------------",
    `${labels.validFor}: ${validDays} ${labels.validDaysSuffix ?? "days"}`,
  );

  if (input.notes && input.notes.trim().length > 0) {
    lines.push(`${labels.notes}: ${input.notes.trim()}`);
  }
  lines.push(labels.footer);
  return lines.join("\n");
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildCustomerQuoteHtml(
  input: CustomerQuoteInput,
  customLabels: Partial<QuoteLabels> = {},
): string {
  const labels = { ...DEFAULT_QUOTE_LABELS, ...customLabels };
  const datePart = escapeHtml(input.dateIso.slice(0, 10));
  const validDays = Math.max(1, Math.round(input.validDays ?? 14));
  const materialDisplay = input.colorName
    ? `${input.materialLabel} (${input.colorName})`
    : input.materialLabel;

  const customerRow =
    input.customerName && input.customerName.trim().length > 0
      ? `<tr><th>${escapeHtml(labels.customer)}</th><td>${escapeHtml(input.customerName.trim())}</td></tr>`
      : "";
  const notesBlock =
    input.notes && input.notes.trim().length > 0
      ? `<p class="notes"><strong>${escapeHtml(labels.notes)}:</strong> ${escapeHtml(input.notes.trim())}</p>`
      : "";

  const docLang = escapeHtml(labels.lang ?? "en");
  const daysSuffix = escapeHtml(labels.validDaysSuffix ?? "days");

  return `<!doctype html>
<html lang="${docLang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(labels.title)} — ${escapeHtml(input.quoteId)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #111827; background: #ffffff; margin: 24px; }
  .card { max-width: 560px; margin: 0 auto; border: 1px solid #E5E7EB; border-radius: 12px; padding: 24px; }
  .header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #F97316; padding-bottom: 12px; margin-bottom: 16px; }
  h1 { font-size: 20px; margin: 0; letter-spacing: 0.04em; }
  .meta { font-size: 13px; color: #4B5563; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th { text-align: left; color: #4B5563; font-weight: 600; padding: 8px 0; border-bottom: 1px solid #F3F4F6; width: 40%; }
  td { text-align: right; padding: 8px 0; border-bottom: 1px solid #F3F4F6; font-weight: 500; }
  .total-row th, .total-row td { font-size: 18px; font-weight: 700; color: #111827; border-top: 2px solid #111827; border-bottom: none; padding-top: 12px; }
  .notes { font-size: 13px; color: #374151; background: #F9FAFB; padding: 10px 12px; border-radius: 8px; }
  .footer { font-size: 12px; color: #6B7280; margin-top: 18px; display: flex; justify-content: space-between; }
</style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>${escapeHtml(labels.title)}</h1>
      <div class="meta">${escapeHtml(input.quoteId)} · ${datePart}</div>
    </div>
    <table>
      ${customerRow}
      <tr><th>${escapeHtml(labels.item)}</th><td>${escapeHtml(input.jobName.trim() || "3D Printed Part")}</td></tr>
      <tr><th>${escapeHtml(labels.material)}</th><td>${escapeHtml(materialDisplay)}</td></tr>
      <tr><th>${escapeHtml(labels.quantity)}</th><td>${Math.max(1, Math.round(input.quantity))}</td></tr>
      <tr><th>${escapeHtml(labels.estPrintTime)}</th><td>${escapeHtml(formatDurationHoursMinutes(input.estimatedPrintMinutes))}</td></tr>
      <tr><th>${escapeHtml(labels.unitPrice)}</th><td>${escapeHtml(formatCurrency(input.unitPrice, input.currency))}</td></tr>
      <tr class="total-row"><th>${escapeHtml(labels.totalPrice)}</th><td>${escapeHtml(formatCurrency(input.totalPrice, input.currency))}</td></tr>
    </table>
    ${notesBlock}
    <div class="footer">
      <span>${escapeHtml(labels.validFor)}: ${validDays} ${daysSuffix}</span>
      <span>${escapeHtml(labels.footer)}</span>
    </div>
  </div>
</body>
</html>`;
}
