/**
 * The app side of data-trust.ts: loads the live status of hand-written records (data_status_public, from
 * data-health.sql) and sends travellers' "Something wrong?" reports. Kept apart from data-trust.ts because
 * it needs Supabase and React, which the server's copies of the guides can't load.
 */
import { useSyncExternalStore } from 'react';

import { recordId, setLiveStatus, liveStatusEntries, type DataFix, type DataKind, type DataRef, type LiveStatus } from './data-trust';
import { reapplyContent } from './site-content';
import { supabase } from './supabase';

const CACHE_KEY = 'gmt-data-status-v1';
let version = 0;
const listeners = new Set<() => void>();

// The last list we saw, so a returning visitor's pages hide taken-down records on the first paint.
try {
  if (typeof localStorage !== 'undefined') setLiveStatus(new Map(JSON.parse(localStorage.getItem(CACHE_KEY) ?? '[]')));
} catch {
  // Unavailable or corrupt storage: start empty.
}

/** Fetches the live status. Quietly keeps the cached one if data-health.sql hasn't been run. */
export async function loadDataStatus() {
  if (!supabase) return;
  const { data, error } = await supabase.from('data_status_public').select('kind, key, removed, fixes');
  if (error) return;
  const next = new Map<string, LiveStatus>();
  for (const r of (data ?? []) as { kind: DataKind; key: string; removed: boolean; fixes: DataFix[] | null }[]) {
    next.set(recordId(r.kind, r.key), { removed: !!r.removed, fixes: r.fixes ?? [] });
  }
  if (!setLiveStatus(next)) return;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(CACHE_KEY, JSON.stringify(liveStatusEntries()));
  } catch {
    // Storage full: still applies for this visit.
  }
  version++;
  listeners.forEach((l) => l());
  reapplyContent();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
/** Changes when the live status does, so a fix note can appear without a reload. */
export const useDataStatusVersion = () => useSyncExternalStore(subscribe, () => version, () => version);

export type ReportInput = DataRef & {
  page: string;
  field: string;
  /** What's right, in their words (optional: "It has closed" needs none). */
  value?: string;
  sourceUrl?: string;
  note?: string;
  /** Signed-out reporters leave a name and email so we can reply. */
  name?: string;
  email?: string;
  /** The hidden bot trap. */
  website?: string;
};

/** Sends a report: it opens an Admin → Support ticket and moves the record to the front of the re-check queue. */
export async function sendReport(r: ReportInput): Promise<{ ticket: number | null }> {
  if (!supabase) return { ticket: null };
  const { data, error } = await supabase.rpc('data_report_submit', {
    p_kind: r.kind,
    p_key: r.key,
    p_label: r.label,
    p_page: r.page,
    p_field: r.field,
    p_value: r.value ?? null,
    p_source_url: r.sourceUrl ?? null,
    p_note: r.note ?? null,
    p_name: r.name ?? null,
    p_email: r.email ?? null,
    p_website: r.website ?? null,
  });
  if (error) {
    if (/data_report_submit|schema cache|does not exist/i.test(error.message)) throw new Error('Reports aren’t switched on yet. Please use Help & support for now.');
    throw new Error(error.message);
  }
  return { ticket: (data as { ticket?: number } | null)?.ticket ?? null };
}
