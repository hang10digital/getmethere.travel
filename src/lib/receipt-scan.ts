import { pickScreenshots } from './link-import';
import { supabase } from './supabase';
import type { ExpenseKind } from './budget';

export type ReceiptRead = { title: string; amount: number | null; currency: string; day: string; kind: ExpenseKind };

export class ReceiptError extends Error {
  constructor(
    message: string,
    readonly noCredits = false,
  ) {
    super(message);
  }
}

/** Picks a photo of a receipt and has the AI read it (costs Travel credits). Null if they cancel. The photo isn't kept. */
export async function scanReceipt(tripId: string): Promise<ReceiptRead | null> {
  if (!supabase) throw new ReceiptError('Scanning receipts needs the live site.');
  const [photo] = await pickScreenshots();
  if (!photo) return null;
  const session = (await supabase.auth.getSession()).data.session;
  let res: Response;
  try {
    res = await fetch('/api/receipt-read', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ tripId, image: { data: photo.data, mimeType: photo.mimeType } }),
    });
  } catch {
    throw new ReceiptError('Couldn’t reach the site. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as Partial<ReceiptRead> & { error?: string; reason?: string };
  if (!res.ok || typeof body.title !== 'string') throw new ReceiptError(body.error ?? 'Something went wrong reading that receipt.', body.reason === 'credits' || res.status === 402);
  return { title: body.title, amount: body.amount ?? null, currency: body.currency ?? '', day: body.day ?? '', kind: (body.kind ?? 'other') as ExpenseKind };
}
