/**
 * The app side of travel-day flight alerts (flight-alerts.sql, api/flight-watch.ts): your switches, web push on this
 * browser, the people you share your flights with, and live status for a trip's flights.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { apiBase } from './affiliate';
import type { FlightLive } from './flight-status';
import { supabase } from './supabase';

export type FlightAlertSettings = {
  enabled: boolean;
  checkin: boolean;
  leave: boolean;
  gate: boolean;
  delay: boolean;
  email: boolean;
  push: boolean;
  leave_minutes: number;
};
export const DEFAULT_FLIGHT_SETTINGS: FlightAlertSettings = { enabled: true, checkin: true, leave: true, gate: true, delay: true, email: true, push: true, leave_minutes: 45 };

const missing = (m?: string) => !!m && /relation|schema cache|does not exist|function/i.test(m);
const NEEDS_SQL = 'This needs a database update first: run flight-alerts.sql in the Supabase SQL Editor.';

async function token(): Promise<string | null> {
  return supabase ? ((await supabase.auth.getSession()).data.session?.access_token ?? null) : null;
}
async function call<T>(init: { method?: 'GET' | 'POST'; query?: string; body?: unknown; auth?: boolean }): Promise<T> {
  const t = init.auth ? await token() : null;
  const res = await fetch(`${apiBase()}/api/flight-watch${init.query ? `?${init.query}` : ''}`, {
    method: init.method ?? 'GET',
    headers: { 'content-type': 'application/json', ...(t ? { authorization: `Bearer ${t}` } : {}) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? 'Something went wrong. Try again.');
  return body;
}

// ── Settings ───────────────────────────────────────────────────────────────────────────────────────────

/** Your switches (defaults when you haven't changed any). missingTable: the SQL hasn't run. */
export function useFlightSettings(userId: string | null | undefined) {
  const [s, setS] = useState<FlightAlertSettings | null>(null);
  const [missingTable, setMissing] = useState(false);
  useEffect(() => {
    if (!userId) return;
    if (!supabase) return void Promise.resolve().then(() => setS(DEFAULT_FLIGHT_SETTINGS));
    let live = true;
    supabase
      .from('flight_alert_settings')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!live) return;
        setMissing(missing(error?.message));
        setS({ ...DEFAULT_FLIGHT_SETTINGS, ...((data ?? {}) as Partial<FlightAlertSettings>) });
      });
    return () => {
      live = false;
    };
  }, [userId]);
  const save = async (patch: Partial<FlightAlertSettings>) => {
    if (!s || !userId) return;
    const next = { ...s, ...patch };
    setS(next);
    if (!supabase) return;
    const { error } = await supabase.from('flight_alert_settings').upsert({ user_id: userId, ...next, updated_at: new Date().toISOString() });
    if (error) {
      setS(s);
      throw new Error(missing(error.message) ? NEEDS_SQL : error.message);
    }
  };
  return { settings: s, save, missingTable };
}

// ── Web push on this browser ───────────────────────────────────────────────────────────────────────────

export type PushState = 'unsupported' | 'ios-home-screen' | 'not-configured' | 'denied' | 'off' | 'on';

const isIos = () => typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
const standalone = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

function supported() {
  return Platform.OS === 'web' && typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

let keyPromise: Promise<string> | null = null;
const pushKey = () => (keyPromise ??= call<{ key: string }>({ query: 'op=push-key' }).then((r) => r.key ?? '').catch(() => ''));

function b64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  return (await navigator.serviceWorker.getRegistration('/')) ?? navigator.serviceWorker.register('/sw.js', { scope: '/' });
}

/** Whether this browser can get, has, or blocked push notifications from us. */
export async function pushState(): Promise<PushState> {
  if (Platform.OS !== 'web') return 'unsupported';
  if (isIos() && !standalone()) return 'ios-home-screen';
  if (!supported()) return 'unsupported';
  if (!(await pushKey())) return 'not-configured';
  if (Notification.permission === 'denied') return 'denied';
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  return sub && Notification.permission === 'granted' ? 'on' : 'off';
}

export function usePushState(): [PushState | null, () => void] {
  const [s, setS] = useState<PushState | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    pushState()
      .then((v) => live && setS(v))
      .catch(() => live && setS('unsupported'));
    return () => {
      live = false;
    };
  }, [n]);
  return [s, () => setN((x) => x + 1)];
}

/** Asks the browser, then saves this browser so alerts reach it. */
export async function enablePush(userId: string): Promise<void> {
  if (!supported()) throw new Error('This browser can’t show notifications.');
  const key = await pushKey();
  if (!key) throw new Error('Notifications aren’t switched on for the site yet.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications are blocked for this site. Allow them in your browser settings, then try again.');
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }));
  const j = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  if (!supabase || !j.endpoint || !j.keys?.p256dh || !j.keys.auth) return;
  const device = (navigator.userAgent.match(/(iPhone|iPad|Android|Macintosh|Windows|Linux)/)?.[1] ?? 'Browser').replace('Macintosh', 'Mac');
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({ user_id: userId, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, device }, { onConflict: 'endpoint' });
  if (error) throw new Error(missing(error.message) ? NEEDS_SQL : error.message);
}

export async function disablePush(): Promise<void> {
  if (!supported()) return;
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  if (supabase) await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}

export const testPush = () => call<{ sent: number }>({ method: 'POST', body: { op: 'push-test' }, auth: true });

// ── Sharing your flights ───────────────────────────────────────────────────────────────────────────────

export type Follower = { id: string; user_id: string; follower_id: string | null; email: string | null; name: string | null; token: string; status: 'pending' | 'on' | 'off'; invited_at: string | null; created_at: string };
export const MAX_FOLLOWERS = 10;

/** People you share with (yours) and people sharing with you (following). */
export function useFollowers(userId: string | null | undefined) {
  const [rows, setRows] = useState<Follower[] | null>(null);
  const [missingTable, setMissing] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!userId) return;
    if (!supabase) return void Promise.resolve().then(() => setRows([]));
    let live = true;
    supabase
      .from('travel_followers')
      .select('*')
      .order('created_at')
      .then(({ data, error }) => {
        if (!live) return;
        setMissing(missing(error?.message));
        setRows((data ?? []) as Follower[]);
      });
    return () => {
      live = false;
    };
  }, [userId, n]);
  const reload = () => setN((x) => x + 1);
  return {
    mine: (rows ?? []).filter((r) => r.user_id === userId),
    following: (rows ?? []).filter((r) => r.follower_id === userId),
    loaded: rows !== null,
    missingTable,
    reload,
  };
}

export async function shareWithFriend(userId: string, friendId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('travel_followers').insert({ user_id: userId, follower_id: friendId });
  if (error) throw new Error(missing(error.message) ? NEEDS_SQL : /duplicate/i.test(error.message) ? 'You already share with them.' : error.message);
}

/** Adds someone by email and sends them the "say yes" email. */
export async function shareByEmail(userId: string, email: string, name: string): Promise<void> {
  if (!supabase) return;
  const { data, error } = await supabase.from('travel_followers').insert({ user_id: userId, email: email.trim(), name: name.trim() || null }).select('id').single();
  if (error) throw new Error(missing(error.message) ? NEEDS_SQL : /duplicate/i.test(error.message) ? 'You already share with that email.' : /check/i.test(error.message) ? 'That email doesn’t look right.' : error.message);
  await resendInvite((data as { id: string }).id);
}

export const resendInvite = (id: string) => call<{ ok: boolean }>({ method: 'POST', body: { op: 'invite', id }, auth: true });

export async function removeFollower(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('travel_followers').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ── A follower's page ──────────────────────────────────────────────────────────────────────────────────

export type FollowFlight = {
  key: string;
  number: string;
  airline?: string;
  from: string;
  fromCity: string;
  to: string | null;
  toCity: string;
  dep: string;
  arr: string | null;
  depLocal: string;
  arrLocal: string;
  depDay: string;
  live: FlightLive | null;
};
export type FollowPage = { name: string; status: 'pending' | 'on' | 'off'; byEmail: boolean; flights: FollowFlight[] };

export const loadFollowPage = (t: string) => call<FollowPage>({ query: `follow=${encodeURIComponent(t)}` });
export const answerFollow = (t: string, op: 'confirm' | 'stop') => call<{ status: 'on' | 'off' }>({ method: 'POST', body: { op, token: t } });

// ── Live status on a trip ──────────────────────────────────────────────────────────────────────────────

type StatusRow = { key: string; flight_number: string; depart_day: string; from_code: string; to_code: string | null; live: FlightLive | Record<string, never>; checked_at: string | null };
type TripStatus = { at: number; byKey: Map<string, FlightLive> };
const cache = new Map<string, TripStatus>();
const inflight = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0;
const REFRESH_MS = 3 * 60_000;

async function loadTrip(tripId: string, force = false) {
  const have = cache.get(tripId);
  if (!force && have && Date.now() - have.at < 60_000) return;
  if (inflight.has(tripId)) return inflight.get(tripId);
  const p = (async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('trip_flight_status', { p_trip: tripId });
    const byKey = new Map<string, FlightLive>();
    if (!error) for (const r of (data ?? []) as StatusRow[]) if ('state' in (r.live ?? {})) byKey.set(r.key, r.live as FlightLive);
    cache.set(tripId, { at: Date.now(), byKey });
    version++;
    listeners.forEach((l) => l());
  })().finally(() => inflight.delete(tripId));
  inflight.set(tripId, p);
  return p;
}

/**
 * Live status for a trip's flights, by watch key (watchKey in flight-status.ts). Only asks while `active` (a flight
 * within a day or so), and every few minutes while the page is open.
 */
export function useTripFlightStatus(tripId: string | undefined, active: boolean): Map<string, FlightLive> | null {
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => version,
    () => version,
  );
  useEffect(() => {
    if (!tripId || !active) return;
    void loadTrip(tripId);
    const timer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') void loadTrip(tripId, true);
    }, REFRESH_MS);
    // Skipped while hidden, so catch up as soon as the page is back in front.
    const onShow = () => document.visibilityState === 'visible' && void loadTrip(tripId);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onShow);
    return () => {
      clearInterval(timer);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onShow);
    };
  }, [tripId, active]);
  return tripId && active ? (cache.get(tripId)?.byKey ?? null) : null;
}
