/**
 * Receipts: the lines shown on /account/receipt/<id>, and the same receipt as a standalone HTML page for
 * printing or saving as a PDF (printHtml).
 */
import { formatMoney, PAYMENT_STATUS, paidWith, type Payment } from './payments';

export const SELLER = 'getmethere.travel';

const day = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

export const receiptNumber = (p: Payment) => `GMT-${String(p.receipt_no).padStart(6, '0')}`;

/** Label/value rows under the item, in order. */
export function receiptRows(p: Payment): [string, string][] {
  const rows: [string, string][] = [
    ['Receipt number', receiptNumber(p)],
    ['Date paid', day(p.created_at)],
    ['Paid with', paidWith(p)],
    ['Status', PAYMENT_STATUS[p.status]],
  ];
  if (p.period_start && p.period_end) rows.push(['Covers', `${day(p.period_start)} to ${day(p.period_end)}`]);
  if (p.credits) rows.push(['Travel credits added', p.credits.toLocaleString()]);
  return rows;
}

/** Subtotal, tax, refunds and total as label/value rows. */
export function receiptTotals(p: Payment): [string, string][] {
  const out: [string, string][] = [];
  if (p.tax_cents) {
    out.push(['Subtotal', formatMoney(p.amount_cents - p.tax_cents, p.currency)]);
    out.push(['Tax', formatMoney(p.tax_cents, p.currency)]);
  }
  out.push(['Total paid', formatMoney(p.amount_cents, p.currency)]);
  if (p.refunded_cents) out.push(['Refunded', `−${formatMoney(p.refunded_cents, p.currency)}`]);
  return out;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function receiptHtml(p: Payment, billedTo: { name: string; email?: string | null }): string {
  const rows = receiptRows(p)
    .map(([k, v]) => `<tr><td class="k">${esc(k)}</td><td>${esc(v)}</td></tr>`)
    .join('');
  const totals = receiptTotals(p)
    .map(([k, v], i, a) => `<tr class="${i === a.length - 1 && !p.refunded_cents ? 'total' : ''}"><td>${esc(k)}</td><td class="r">${esc(v)}</td></tr>`)
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(`Receipt ${receiptNumber(p)}`)}</title>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#111;margin:48px;font-size:14px;line-height:1.5}
  .brand{font-size:22px;font-weight:700}.brand span{color:#0E9F8B}
  h1{font-size:28px;margin:28px 0 4px}.muted{color:#666}
  .test{display:inline-block;margin-top:12px;padding:4px 10px;border:1px solid #c33;color:#c33;border-radius:6px;font-weight:600}
  table{border-collapse:collapse;width:100%;margin-top:20px}
  td{padding:8px 0;border-bottom:1px solid #eee;vertical-align:top}.k{color:#666;width:40%}.r{text-align:right}
  .item td{font-weight:600}.total td{font-weight:700;font-size:16px;border-bottom:0}
  .foot{margin-top:40px;color:#666;font-size:12px}
</style></head><body>
<div class="brand">getmethere<span>.travel</span></div>
<h1>Receipt</h1>
<div class="muted">${esc(receiptNumber(p))} · ${esc(day(p.created_at))}</div>
${p.provider === 'test' ? '<div class="test">Test payment: no money was charged</div>' : ''}
<table><tr><td class="k">Billed to</td><td>${esc(billedTo.name)}${billedTo.email ? `<br>${esc(billedTo.email)}` : ''}</td></tr>${rows}</table>
<table><tr class="item"><td>${esc(p.description)}</td><td class="r">${esc(formatMoney(p.amount_cents - p.tax_cents, p.currency))}</td></tr>${totals}</table>
<div class="foot">${esc(SELLER)} · Questions about this receipt? Use Help &amp; support in the app.</div>
</body></html>`;
}
