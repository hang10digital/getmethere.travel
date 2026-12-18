/// <reference types="node" />
/**
 * The reliability log (reliability.sql, Admin → Reliability): one row for each forwarded email and each flight
 * alert, so a missed, late or misread one can be found afterwards. Never throws and never holds up the real work.
 */
import type { Me } from './_ai';

export type LogRow = {
  area: 'flight' | 'email' | 'run';
  kind: string;
  ok?: boolean;
  userId?: string | null;
  ref?: string | null;
  lagMin?: number | null;
  note?: string | null;
  detail?: Record<string, unknown>;
};

export async function logReliability(svc: Me, rows: LogRow | LogRow[]): Promise<void> {
  const list = (Array.isArray(rows) ? rows : [rows]).map((r) => ({
    area: r.area,
    kind: r.kind.slice(0, 40),
    ok: r.ok ?? true,
    user_id: r.userId || null,
    ref: r.ref ? r.ref.slice(0, 200) : null,
    lag_min: typeof r.lagMin === 'number' && Number.isFinite(r.lagMin) ? Math.round(r.lagMin) : null,
    note: r.note ? r.note.slice(0, 500) : null,
    detail: r.detail ?? {},
  }));
  if (!list.length) return;
  try {
    await fetch(`${svc.url}/rest/v1/reliability_log`, {
      method: 'POST',
      headers: { ...svc.headers, 'content-type': 'application/json', prefer: 'return=minimal' },
      body: JSON.stringify(list),
    });
  } catch {
    // Logging is best effort.
  }
}

/** A short, safe error text for the log. */
export const errText = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);
