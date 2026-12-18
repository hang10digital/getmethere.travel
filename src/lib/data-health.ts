/**
 * Admin → Data health (data-health.sql): counts by confidence per kind, the re-check queue, records the
 * re-check flagged or took down, travellers' reports and the last runs. Admins only (the functions check).
 */
import type { DataKind } from './data-trust';
import type { Confidence } from './source-tiers';
import { supabase } from './supabase';

export type HealthCount = { kind: DataKind; verified: number; sourced: number; unverified: number; failing: number; removed: number; oldest: string | null };
export type HealthRecord = {
  kind: DataKind;
  key: string;
  label: string;
  path: string | null;
  confidence: Confidence;
  source_url: string | null;
  checked_at?: string | null;
  status: 'ok' | 'failing' | 'removed';
  fails: number;
  priority?: number;
  last_result: string | null;
  last_run_at?: string | null;
};
export type HealthReport = {
  id: string;
  kind: DataKind;
  key: string;
  label: string;
  page: string | null;
  field: string;
  value: string | null;
  source_url: string | null;
  note: string | null;
  status: 'new' | 'confirmed' | 'not_confirmed' | 'noted' | 'applied' | 'dismissed';
  result_note: string | null;
  confirmed_url: string | null;
  created_at: string;
  ticket: number | null;
};
export type HealthRun = {
  id: number;
  started_at: string;
  finished_at: string | null;
  run_by: string;
  synced: number;
  checked: number;
  passed: number;
  failed: number;
  removed: number;
  confirmed: number;
  not_confirmed: number;
  notes: string[];
};
export type DataHealth = { counts: HealthCount[]; queue: HealthRecord[]; problems: HealthRecord[]; reports: HealthReport[]; runs: HealthRun[] };

const NEEDS_SQL = 'Run data-health.sql in Supabase first.';

export async function loadDataHealth(): Promise<DataHealth> {
  if (!supabase) return { counts: [], queue: [], problems: [], reports: [], runs: [] };
  const { data, error } = await supabase.rpc('admin_data_health');
  if (error) throw new Error(/admin_data_health|schema cache/.test(error.message) ? NEEDS_SQL : error.message);
  return data as DataHealth;
}

/** Runs the weekly re-check now (api/data-recheck.ts). */
export async function runRecheck(): Promise<{ synced?: number; checked?: number; passed?: number; failed?: number; removed?: number; confirmed?: number; not_confirmed?: number; error?: string }> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const res = await fetch('/api/data-recheck', { method: 'POST', headers: session ? { authorization: `Bearer ${session.access_token}` } : {} });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new Error(body.error ?? 'The re-check didn’t run. Try again.');
  return body;
}

/** Puts back a record the re-check took down (its source moved, say). */
export async function restoreRecord(kind: string, key: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc('admin_data_restore', { p_kind: kind, p_key: key });
  if (error) throw new Error(error.message);
}

/** Marks a report applied (folded into the data) or dismissed. */
export async function setReportStatus(id: string, status: 'applied' | 'dismissed') {
  if (!supabase) return;
  const { error } = await supabase.rpc('data_report_result', { p_id: id, p_status: status });
  if (error) throw new Error(error.message);
}

// ---------- Map points (route-points.sql, api/map-check.ts) ----------

export type MapFlag = { i: number; note: string; dropped: boolean; match?: string };
export type MapPointRow = { route_key: string; slug: string | null; names: string[]; labels: string[]; flags: MapFlag[]; locked: number[]; checked_at: string };

/** Routes with a stop the nightly map check flagged (far off the line between its neighbours). */
export async function loadMapPoints(): Promise<MapPointRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('admin_map_points', { p_limit: 100 });
  if (error) throw new Error(error.message);
  return (data ?? []) as MapPointRow[];
}

/** An admin's call on a flagged stop: the pin is right, take it off the map, or pick again tonight. */
export async function mapPointAction(routeKey: string, index: number, action: 'ok' | 'hide' | 'recheck') {
  if (!supabase) return;
  const { error } = await supabase.rpc('admin_map_point', { p_key: routeKey, p_index: index, p_action: action });
  if (error) throw new Error(error.message);
}

/** Runs the nightly map check now. */
export async function runMapCheck(): Promise<{ queued?: number; checked?: number; flagged?: number; dropped?: number; failed?: number; error?: string }> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const res = await fetch('/api/map-check', { method: 'POST', headers: session ? { authorization: `Bearer ${session.access_token}` } : {} });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new Error(body.error ?? 'The map check didn’t run. Try again.');
  return body;
}
