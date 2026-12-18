/**
 * The 🔔 in the top bar: things waiting for the signed-in traveller, newest first (notifications.sql).
 *
 * Rows come from the fare alert matcher (api/alerts-check.ts) and from database triggers: trip invites, replies
 * to your chat messages, to-dos given to you, travel friend requests and their yes. People can only read them,
 * mark them read (mark_notifications_read) and delete them.
 *
 * One small shared cache, refreshed when the page regains focus and every few minutes while it's open, so the
 * bell, the dropdown and /notifications agree. Without Supabase (demo mode) the feed is empty.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { countryByCode } from './countries';
import { supabase } from './supabase';
import { TRUSTED_TRAVELLER, type TravelDocs } from './travel-docs';
import { useTravelDocs } from './travel-docs-api';

export type NotificationKind =
  | 'fare_alert'
  | 'points_alert'
  | 'trip_invite'
  | 'comment_reply'
  | 'todo'
  | 'friend_request'
  | 'friend_accepted'
  | 'message'
  | 'flight'
  | 'flight_follow'
  | 'flight_share'
  | 'price_drop'
  | 'entry'
  | 'document'
  | 'data_fix'
  | 'qa_answer'
  | 'qa_hidden'
  | 'trip_check'
  | 'points_watch'
  | 'email_import'
  | 'test';

export type NoteFare = {
  to: string;
  toCity: string;
  airline: string;
  stops: number;
  price: number;
  usual?: number;
  depart: string;
  return: string;
  dates: string;
  link: string;
};

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  href: string | null;
  data: {
    alertId?: string;
    route?: string;
    fares?: NoteFare[];
    /** Fare alerts: how many new fares the check found (the note keeps the cheapest few) and their keys (fareKey). */
    total?: number;
    newKeys?: string[];
    tripId?: string;
    test?: boolean;
    /** Price watch (price_drop): the plan, the price now and what was paid, and where to see the lower price. */
    itemId?: string;
    now?: number;
    paid?: number;
    currency?: string;
    link?: string;
    unit?: string;
    watch?: 'flight' | 'stay';
    /** Flight day alerts: the watch key. */
    flight?: string;
  };
  actorId: string | null;
  readAt: string | null;
  emailedAt: string | null;
  createdAt: string;
};

type Row = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  href: string | null;
  data: AppNotification['data'] | null;
  actor_id: string | null;
  read_at: string | null;
  emailed_at: string | null;
  /** False when they turned the 🔔 off for this kind but still get it by email or push (email-templates.sql). */
  in_bell?: boolean;
  created_at: string;
};

const toNote = (r: Row): AppNotification => ({
  id: r.id,
  kind: r.kind,
  title: r.title,
  body: r.body,
  href: r.href,
  data: r.data ?? {},
  actorId: r.actor_id,
  readAt: r.read_at,
  emailedAt: r.emailed_at,
  createdAt: r.created_at,
});

/** How many the feed keeps in memory (the page shows them all, the dropdown the first few). */
const LIMIT = 100;
const REFRESH_MS = 3 * 60_000;

type State = { list: AppNotification[] | null; missingTable: boolean; userId: string | null; local: AppNotification[] };
let state: State = { list: null, missingTable: false, userId: null, local: [] };
let inflight: Promise<void> | null = null;
let loadedAt = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const put = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  emit();
};

/** Demo mode (no Supabase): a few made-up examples so the bell and page have something to show. */
function demoNotes(): AppNotification[] {
  const at = (mins: number) => new Date(Date.now() - mins * 60_000).toISOString();
  const day = (d: number) => new Date(Date.now() + d * 86400_000).toISOString().slice(0, 10);
  const fare = (to: string, toCity: string, price: number, usual: number | undefined, d: number, n: number, dates: string, stops = 1, airline = 'TAP Air Portugal'): NoteFare => ({
    to, toCity, airline, stops, price, usual, depart: day(d), return: day(d + n), dates, link: 'https://www.aviasales.com/',
  });
  const base = { href: '/alerts', actorId: null, emailedAt: null };
  return [
    {
      ...base, id: 'demo-n1', kind: 'fare_alert', title: '9 fares to Europe from $412', body: null, readAt: null, createdAt: at(14),
      data: { alertId: 'demo-europe', total: 9, route: 'San Diego → Europe', fares: [fare('LIS', 'Lisbon', 412, 690, 75, 9, 'Mar 4–13'), fare('BCN', 'Barcelona', 455, 720, 82, 7, 'Mar 11–18', 1, 'Iberia'), fare('CDG', 'Paris', 498, 760, 96, 8, 'Mar 25–Apr 2', 1, 'Air France')] },
    },
    {
      ...base, id: 'demo-n7', kind: 'price_drop', title: 'Your flight SAN → LIS is $86 cheaper', readAt: null, createdAt: at(40), href: '/trips',
      body: 'Now from $389 a person (you paid $475). Many airlines give the difference back as credit if you change to the cheaper fare.',
      data: { watch: 'flight', now: 389, paid: 475, currency: 'USD', unit: 'a person', link: 'https://www.aviasales.com/' },
    },
    {
      ...base, id: 'demo-n8', kind: 'entry', title: '🇧🇷 Brazil needs an e-visa for Rio for Carnival', readAt: null, createdAt: at(70), href: '/trips',
      body: 'Brazil: an e-visa. Open the trip to see what to do and the official sites.', data: {},
    },
    { ...base, id: 'demo-n2', kind: 'trip_invite', title: 'Ana R. invited you to Lisbon long weekend', body: 'Say if you’re going, maybe or can’t make it.', href: '/trips', readAt: null, createdAt: at(95), data: {} },
    { ...base, id: 'demo-n3', kind: 'comment_reply', title: 'Kenji M. replied on Kyoto in autumn', body: 'Yes! Let’s do Fushimi Inari at sunrise, before the crowds.', href: '/trips', readAt: null, createdAt: at(260), data: {} },
    {
      ...base, id: 'demo-n4', kind: 'fare_alert', title: 'Cancún for $289', body: null, readAt: at(600), createdAt: at(1500),
      data: { route: 'San Diego → Mexico', fares: [fare('CUN', 'Cancún', 289, 410, 40, 5, 'Jan 24–29', 0, 'Alaska')] },
    },
    { ...base, id: 'demo-n5', kind: 'todo', title: 'Sam C. gave you a to-do on Iceland ring road', body: 'Book the camper van · by Feb 1', href: '/trips', readAt: at(2000), createdAt: at(3000), data: {} },
    { ...base, id: 'demo-n9', kind: 'message', title: 'Ana R. sent you 2 messages', body: 'Want me to add it to your trip ideas?', href: '/messages/dm-ana', readAt: null, createdAt: at(34), data: {} },
    { ...base, id: 'demo-n6', kind: 'friend_request', title: 'Jess M. wants to be travel friends', body: 'Travel friends can see each other’s trips and add each other to plans.', href: '/people', readAt: at(4000), createdAt: at(5000), data: {} },
  ];
}

export async function loadNotifications(force = false): Promise<void> {
  if (!supabase) {
    if (!state.list) put({ list: demoNotes() });
    return;
  }
  if (!force && state.list && Date.now() - loadedAt < 30_000) return;
  if (inflight) return inflight;
  inflight = (async () => {
    const { data, error } = await supabase!.from('notifications').select('*').order('created_at', { ascending: false }).limit(LIMIT);
    loadedAt = Date.now();
    const missing = !!error && /relation|schema cache|does not exist/i.test(error.message);
    put({ list: error ? (state.list ?? []) : (data as Row[]).filter((r) => r.in_bell !== false).map(toNote), missingTable: missing });
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

/** Forget everything (sign out / another account). */
export function resetNotifications() {
  loadedAt = 0;
  put({ list: null, missingTable: false, userId: null, local: [] });
}

/** The feed for the signed-in traveller. Pass their id; null/undefined when signed out. */
export function useNotifications(userId?: string | null): { list: AppNotification[] | null; unread: number; missingTable: boolean } {
  const s = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
  useEffect(() => {
    if (!userId) return;
    if (state.userId !== userId) {
      state = { list: null, missingTable: false, userId, local: [] };
      loadedAt = 0;
    }
    void loadNotifications();
    // Only while the page is in front: a hidden tab catches up on focus below.
    const timer = setInterval(() => {
      if (Platform.OS !== 'web' || typeof document === 'undefined' || document.visibilityState !== 'hidden') void loadNotifications(true);
    }, REFRESH_MS);
    // Fresh when they come back to the tab or the app.
    const onFocus = () => void loadNotifications();
    let off = () => {};
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('focus', onFocus);
      off = () => window.removeEventListener('focus', onFocus);
    } else {
      const sub = AppState.addEventListener('change', (st) => st === 'active' && onFocus());
      off = () => sub.remove();
    }
    return () => {
      clearInterval(timer);
      off();
    };
  }, [userId]);
  // Reminders worked out in this browser from your own (encrypted) travel documents: the server can't read them.
  const { docs, loaded: docsLoaded } = useTravelDocs();
  const docSig = docsLoaded ? `${docs.passports.map((p) => `${p.country}:${p.expires ?? ''}`).join(',')}|${docs.ktnKind ?? ''}:${docs.ktnExpires ?? ''}` : '';
  useEffect(() => {
    if (!userId || !docsLoaded) return;
    // Dated the first time this browser saw each one, so a new reminder sits at the top of the feed.
    const seen = localSeen();
    const first = { ...seen.first };
    const now = new Date().toISOString();
    const notes = docReminders(docs, now.slice(0, 10)).map((n) => ({ ...n, createdAt: (first[n.id] ??= now) }));
    saveLocalSeen({ ...seen, first });
    put({ local: notes });
    // docs is read through docSig.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, docSig, docsLoaded]);
  const local = s.local.filter((n) => !localSeen().gone.includes(n.id)).map((n) => (localSeen().read.includes(n.id) ? { ...n, readAt: n.readAt ?? n.createdAt } : n));
  const list = userId ? (s.list ? [...local, ...s.list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : null) : null;
  return { list, unread: (list ?? []).filter((n) => !n.readAt).length, missingTable: s.missingTable };
}

/** Marks some (or, with no ids, all) as read. Shows it straight away; puts it back if the server says no. */
export async function markRead(ids?: string[]): Promise<void> {
  const localIds = state.local.map((n) => n.id).filter((id) => !ids || ids.includes(id));
  if (localIds.length) {
    const seen = localSeen();
    saveLocalSeen({ ...seen, read: [...new Set([...seen.read, ...localIds])] });
    put({ local: [...state.local] });
  }
  if (ids && ids.every((id) => id.startsWith('local-'))) return;
  const before = state.list;
  if (!before) return;
  const now = new Date().toISOString();
  const which = ids ? new Set(ids) : null;
  if (!before.some((n) => !n.readAt && (!which || which.has(n.id)))) return;
  put({ list: before.map((n) => (!n.readAt && (!which || which.has(n.id)) ? { ...n, readAt: now } : n)) });
  if (!supabase) return;
  const { error } = await supabase.rpc('mark_notifications_read', { ids: ids ?? null });
  if (error) put({ list: before });
}

export async function deleteNotification(id: string): Promise<void> {
  if (id.startsWith('local-')) {
    const seen = localSeen();
    saveLocalSeen({ ...seen, gone: [...new Set([...seen.gone, id])] });
    put({ local: state.local.filter((n) => n.id !== id) });
    return;
  }
  const before = state.list;
  if (!before) return;
  put({ list: before.filter((n) => n.id !== id) });
  if (!supabase) return;
  const { error } = await supabase.from('notifications').delete().eq('id', id);
  if (error) put({ list: before });
}

// ── Words and groups ────────────────────────────────────────────────────────────────────────────────

export type NoteGroup = 'alerts' | 'trips' | 'people';

export const groupOf = (k: NotificationKind): NoteGroup =>
  k === 'fare_alert' || k === 'points_alert' || k === 'test' || k === 'flight' || k === 'document' || k === 'data_fix' || k === 'points_watch'
    ? 'alerts'
    : k === 'friend_request' || k === 'friend_accepted' || k === 'message' || k === 'flight_follow' || k === 'flight_share' || k === 'qa_answer' || k === 'qa_hidden'
      ? 'people'
      : 'trips';

export const iconOf = (k: NotificationKind): string =>
  ({ fare_alert: '🏷️', points_alert: '💳', test: '🔔', trip_invite: '✉️', comment_reply: '💬', todo: '✅', friend_request: '👋', friend_accepted: '🤝', message: '💬', flight: '🛫', flight_follow: '🛬', flight_share: '🧳', price_drop: '📉', entry: '🛂', document: '📘', data_fix: '🙌', qa_answer: '💬', qa_hidden: '🚩', trip_check: '🧭', points_watch: '💳', email_import: '📨' })[k] ?? '🔔';

/** "Just now", "12m", "3h", "Yesterday", "Mar 4". */
export function ago(iso: string, now = Date.now()): string {
  const mins = Math.round((now - Date.parse(iso)) / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  if (hours < 48) return 'Yesterday';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ── Reminders from your own travel documents (worked out in the browser) ───────────────────────────────

const LOCAL_KEY = 'gmt-local-notes';
type LocalSeen = { read: string[]; gone: string[]; first: Record<string, string> };
function localSeen(): LocalSeen {
  try {
    const v = JSON.parse(globalThis.localStorage?.getItem(LOCAL_KEY) ?? '{}') as Partial<LocalSeen>;
    return { read: v.read ?? [], gone: v.gone ?? [], first: v.first ?? {} };
  } catch {
    return { read: [], gone: [], first: {} };
  }
}
function saveLocalSeen(v: LocalSeen) {
  try {
    globalThis.localStorage?.setItem(LOCAL_KEY, JSON.stringify({ read: v.read.slice(-200), gone: v.gone.slice(-200), first: Object.fromEntries(Object.entries(v.first).slice(-50)) }));
  } catch {
    // Not saved: shows as unread again next visit.
  }
}

const shiftMonths = (day: string, months: number) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
};
const longDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/**
 * 🔔 reminders from your travel documents, with or without a trip: a passport expired or under 9 months left
 * (many countries want 6), and Global Entry / PreCheck / NEXUS / SENTRI under 6 months left (renewals take
 * months). The feed dates each one the first time this browser sees it.
 */
export function docReminders(docs: TravelDocs, today: string): AppNotification[] {
  const out: AppNotification[] = [];
  const base = { href: '/settings/travel', actorId: null, readAt: null, emailedAt: null, data: {} };
  for (const p of docs.passports) {
    if (!p.expires) continue;
    const from = countryByCode(p.country)?.name ?? p.country;
    if (p.expires < today) {
      out.push({ ...base, id: `local-passport-${p.country}-${p.expires}-x`, kind: 'document', title: `Your passport from ${from} has expired`, body: `It ran out on ${longDay(p.expires)}. Renew it before you book anything abroad.`, createdAt: `${p.expires}T09:00:00Z` });
    } else if (p.expires < shiftMonths(today, 9)) {
      const due = shiftMonths(p.expires, -9);
      out.push({ ...base, id: `local-passport-${p.country}-${p.expires}`, kind: 'document', title: `Your passport from ${from} expires ${longDay(p.expires)}`, body: 'Many countries want 6 months left when you arrive, and airlines check. Renewing takes weeks, so start now.', createdAt: `${due}T09:00:00Z` });
    }
  }
  if (docs.ktnExpires && docs.ktnExpires < shiftMonths(today, 6)) {
    const label = TRUSTED_TRAVELLER.find((t) => t.id === docs.ktnKind)?.label ?? 'Known Traveler membership';
    const gone = docs.ktnExpires < today;
    out.push({
      ...base,
      id: `local-ktn-${docs.ktnExpires}${gone ? '-x' : ''}`,
      kind: 'document',
      title: gone ? `Your ${label} has expired` : `Your ${label} expires ${longDay(docs.ktnExpires)}`,
      body: gone ? 'Renew it to get the short lines back.' : 'Renew up to a year ahead: approval can take months, and you can usually keep using it while a renewal is pending.',
      createdAt: `${gone ? docs.ktnExpires : shiftMonths(docs.ktnExpires, -6)}T09:00:00Z`,
    });
  }
  return out;
}
