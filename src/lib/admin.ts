/**
 * Admin dashboard API. Every call goes through a database function that checks the caller is an admin
 * (see supabase/migrations/20261212010000_baseline.sql), so hiding the UI is never the only protection.
 */
import { useEffect, useState } from 'react';

import { supabase } from './supabase';
import type { PlanId, Visibility } from './types';

export type AdminStats = {
  users: number;
  users_7d: number;
  users_30d: number;
  active_7d: number;
  suspended: number;
  trips: number;
  trips_7d: number;
  public_trips: number;
  hidden_trips: number;
  featured_trips: number;
  items: number;
  likes: number;
  copies: number;
  shared_trips: number;
  plans: Partial<Record<PlanId, number>>;
  signups: { day: string; users: number; trips: number }[];
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  plan: PlanId;
  home_city: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  trip_count: number;
  is_admin: boolean;
  suspended_at: string | null;
  total: number;
};

export type AdminUserRow = AdminUser & { follower_count: number; is_sample: boolean };

export type UserQuery = {
  search: string;
  plans: PlanId[];
  statuses: ('active' | 'suspended')[];
  kinds: ('admin' | 'real' | 'sample')[];
  joinedDays: number;
  seen: 'any' | 'day' | 'week' | 'month' | 'stale' | 'never';
  trips: 'any' | 'yes' | 'no';
  city: string;
  sortKey: 'name' | 'email' | 'plan' | 'trips' | 'followers' | 'city' | 'joined' | 'seen';
  sortDir: 'asc' | 'desc';
};

export type AdminTrip = {
  id: string;
  title: string;
  owner_id: string;
  owner_name: string;
  visibility: Visibility;
  cover_url: string | null;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  like_count: number;
  copy_count: number;
  item_count: number;
  hidden_at: string | null;
  hidden_reason: string | null;
  featured_at: string | null;
  owner_suspended: boolean;
  total: number;
};

export type AdminUserDetail = Omit<AdminUser, 'trip_count' | 'total'> & {
  bio: string | null;
  email_confirmed_at: string | null;
  suspended_reason: string | null;
  followers: number;
  following: number;
  likes_given: number;
  co_planning: number;
  trips: Pick<
    AdminTrip,
    'id' | 'title' | 'visibility' | 'cover_url' | 'start_date' | 'end_date' | 'created_at' | 'like_count' | 'copy_count' | 'hidden_at' | 'featured_at' | 'item_count'
  >[];
  log: { action: string; detail: string | null; created_at: string }[];
};

export type AdminUserExtras = {
  username: string | null;
  profile_visibility: string | null;
  home_airport: string | null;
  plan_renews_at: string | null;
  paid_since: string | null;
  plan_history: { old_plan: PlanId; new_plan: PlanId; changed_at: string }[];
  active_days_30: number;
  active_days_total: number;
  first_active: string | null;
  last_active: string | null;
  activity: { day: string; value: number }[];
  tickets: { id: string; number: number; subject: string; status: string; last_message_at: string }[];
  clicks_total: number;
  clicks: { brand: string; n: number; last_at: string }[];
  saves: number;
  votes_up: number;
  votes_down: number;
  lists: number;
  friends: number;
  notes: { id: number; body: string; created_at: string; admin_name: string | null }[];
};

export type AdminEvent = {
  at: string;
  kind: string;
  user_id: string | null;
  user_name: string | null;
  trip_id: string | null;
  trip_title: string | null;
  detail: string | null;
};

export type UserFilter = 'all' | 'paid' | 'suspended' | 'admins';
export type TripFilter = 'public' | 'featured' | 'hidden' | 'private' | 'all';

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('The admin dashboard needs the live database (Supabase).');
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    if (error.code === 'PGRST202' || error.message.includes('Could not find the function')) {
      throw new Error('Admin tools are not set up yet. Run the latest admin SQL file in the Supabase SQL Editor.');
    }
    throw new Error(error.message);
  }
  return data as T;
}

export const loadStats = () => rpc<AdminStats>('admin_stats');
export const listUsers = (search: string, filter: UserFilter, offset = 0, limit = 50) =>
  rpc<AdminUser[]>('admin_list_users', { search, filter, lim: limit, off: offset });
export const listUsersTable = (q: UserQuery, offset = 0, limit = 50) =>
  rpc<AdminUserRow[]>('admin_users_table', {
    search: q.search,
    plans: q.plans,
    statuses: q.statuses,
    kinds: q.kinds,
    joined_days: q.joinedDays,
    seen: q.seen,
    trips_filter: q.trips,
    city: q.city,
    sort_key: q.sortKey,
    sort_dir: q.sortDir,
    lim: limit,
    off: offset,
  });
export const userDetail = (id: string) => rpc<AdminUserDetail | null>('admin_user_detail', { target: id });
export const userExtras = (id: string) => rpc<AdminUserExtras | null>('admin_user_extras', { target: id });
export const addUserNote = (id: string, note: string) => rpc<void>('admin_add_note', { target: id, note });
export const deleteUserNote = (noteId: number) => rpc<void>('admin_delete_note', { note_id: noteId });
export const setPlan = (id: string, plan: PlanId) => rpc<void>('admin_set_plan', { target: id, new_plan: plan });
export const setSuspended = (id: string, suspend: boolean, reason = '') =>
  rpc<void>('admin_set_suspended', { target: id, suspend, reason });
export const deleteUser = (id: string) => rpc<void>('admin_delete_user', { target: id });
export const setAdmin = (id: string, makeAdmin: boolean) => rpc<void>('admin_set_admin', { target: id, make_admin: makeAdmin });
export const listTrips = (search: string, filter: TripFilter, offset = 0, limit = 50) =>
  rpc<AdminTrip[]>('admin_list_trips', { search, filter, lim: limit, off: offset });
export const setTripHidden = (id: string, hide: boolean, reason = '') => rpc<void>('admin_set_trip_hidden', { trip: id, hide, reason });
export const setTripFeatured = (id: string, feature: boolean) => rpc<void>('admin_set_trip_featured', { trip: id, feature });
export const deleteTrip = (id: string) => rpc<void>('admin_delete_trip', { trip: id });
export const loadActivity = (limit = 150) => rpc<AdminEvent[]>('admin_activity', { lim: limit });

// ---------- Is the signed-in user an admin? ----------

const cache = new Map<string, boolean>();

/** null while checking. Only decides whether to show admin links; the database enforces the real check. */
export function useIsAdmin(userId: string | undefined): boolean | null {
  // Kept in state (not just the module cache) so the React Compiler re-renders when the answer arrives.
  const [result, setResult] = useState<{ id: string; admin: boolean } | null>(null);
  useEffect(() => {
    if (!userId || !supabase || cache.has(userId)) return;
    let live = true;
    supabase.rpc('is_admin').then(({ data, error }) => {
      const admin = !error && data === true;
      cache.set(userId, admin);
      if (live) setResult({ id: userId, admin });
    });
    return () => {
      live = false;
    };
  }, [userId]);
  if (!userId || !supabase) return false;
  if (result?.id === userId) return result.admin;
  return cache.get(userId) ?? null;
}

// ---------- Formatting ----------

export function ago(iso: string | null | undefined): string {
  if (!iso) return 'never';
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

// ---------- Business overview (admin_dashboard) ----------

export type DashboardCounts = {
  total_users: number;
  new_users: number;
  active_users: number;
  returning_users: number;
  dau: number;
  wau: number;
  mau: number;
  trips: number;
  public_trips: number;
  copies: number;
  trip_creators: number;
  saves: number;
  votes: number;
  comments: number;
  upgrades: number;
  cancellations: number;
  tickets: number;
  clicks: number;
};

export type DashboardBucket = 'hour' | 'day' | 'week' | 'month';

export type Dashboard = {
  bucket: DashboardBucket;
  current: DashboardCounts;
  previous: DashboardCounts;
  series: { at: string; signups: number; active: number; trips: number; clicks: number }[];
  plans: Partial<Record<PlanId, number>>;
  users_now: number;
  suspended: number;
  open_tickets: number;
  sample_accounts: number;
  plans_since: string | null;
  clicks_since: string | null;
  tracking_since: string | null;
  top_brands: { brand: string; clicks: number }[];
  top_cities: { city: string; trips: number }[];
};

export type DashboardRange = { start: Date; end: Date; prevStart: Date; prevEnd: Date };

export const loadDashboard = (r: DashboardRange, includeSamples: boolean) =>
  rpc<Dashboard>('admin_dashboard', {
    range_start: r.start.toISOString(),
    range_end: r.end.toISOString(),
    prev_start: r.prevStart.toISOString(),
    prev_end: r.prevEnd.toISOString(),
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    include_samples: includeSamples,
  }).catch((e: Error) => {
    throw e.message.startsWith('Admin tools are not set up')
      ? new Error('The business dashboard needs business-dashboard.sql. Run it in the Supabase SQL Editor.')
      : e;
  });

/** "3 days", "5 months", "1 yr 2 mo": how long ago an account was made. */
export function accountAge(iso: string): string {
  const days = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
  if (days < 1) return 'Today';
  if (days < 60) return `${days} ${days === 1 ? 'day' : 'days'}`;
  const months = Math.floor(days / 30.4);
  if (months < 24) return `${months} months`;
  return `${Math.floor(months / 12)} yr ${months % 12} mo`;
}

/** AI usage for a date range (ai-report.sql). 1 credit = 1/100 cent of Claude cost, so credits_spent / 10,000 = dollars. */
export type AiReport = {
  credits_spent: number;
  drafts: number;
  questions: number;
  draft_credits: number;
  question_credits: number;
  active_users: number;
  trial_given: number;
  admin_given: number;
  purchased: number;
  balance_outstanding: number;
  daily: { day: string; credits: number }[];
  top_users: { user_id: string; name: string | null; plan: string | null; credits: number; drafts: number; questions: number }[];
};
export const loadAiReport = (start: Date, end: Date) => rpc<AiReport>('admin_ai_report', { p_start: start.toISOString(), p_end: end.toISOString() });

export type AiUser = {
  /** monthly_left includes rollover_left (last month's unused plan credits, expiring this month). */
  balance: { monthly_left: number; rollover_left?: number; extra: number; month_allowance: number; month: string } | null;
  spent_30d: number;
  spent_all: number;
  log: { delta: number; reason: string; note: string | null; at: string }[];
};
export const loadAiUser = (id: string) => rpc<AiUser>('admin_ai_user', { target: id });
export const grantAiCredits = (id: string, amount: number, note: string) => rpc<void>('admin_grant_ai_credits', { target: id, amount, note });

/** Admin → Safety "AI use": today's totals and the heaviest AI users (ai-guard.sql). Credits are 1/100 cent. */
export type AiUsageUser = {
  user_id: string;
  name: string | null;
  email: string | null;
  plan: string | null;
  suspended: boolean;
  requests: number;
  today: number;
  /** What Claude cost us, in credits. */
  cost: number;
  charged: number;
  /** Cost past their balance that we absorbed. */
  unpaid: number;
  off_topic: number;
  refused: number;
  /** Times a limit turned them away (logged at most once a minute). */
  blocked: number;
  last_at: string;
};
export type AiUsage = {
  budget: number;
  today: { requests: number; cost: number; charged: number; blocked: number; off_topic: number; people: number };
  users: AiUsageUser[];
};
export const loadAiUsage = (days = 7) =>
  rpc<AiUsage>('admin_ai_usage', { p_days: days }).catch((e: Error) => {
    throw /not set up yet/.test(e.message) ? new Error('AI use needs a database update first: run ai-guard.sql in the Supabase SQL Editor.') : e;
  });

/** Admin → AI "AI-suggested places": the nightly job that adds popular AI suggestions to the catalog (place-candidates.sql). */
export type PlaceCandidateRun = { at: string; checked: number; added: number; rejected: number; exceptions: number; google_calls: number; hidden: number; note: string | null };
export type PlaceCandidateException = { id: number; name: string; location: string; category: string; match: string | null; googleId: string | null; note: string | null; people: number; trips: number };
export type PlaceCandidates = {
  waiting: number;
  ready: number;
  added: number;
  addedMonth: number;
  rejected: number;
  hidden: number;
  spentCents: number;
  capCents: number;
  googleMonth: number;
  runs: PlaceCandidateRun[];
  exceptions: PlaceCandidateException[];
};
export const loadPlaceCandidates = () => rpc<PlaceCandidates>('admin_place_candidates');
export const decidePlaceCandidate = (id: number, add: boolean) => rpc<void>('admin_place_candidate_decide', { p_id: id, p_add: add });

/** Runs the nightly place job now (api/promote-places.ts). */
export async function runPlaceJob(): Promise<{ checked: number; added: number; rejected: number; exceptions: number; googleCalls: number; hidden: number; notes: string[] }> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const res = await fetch('/api/promote-places', { method: 'POST', headers: session ? { authorization: `Bearer ${session.access_token}` } : {} });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? 'The job didn’t run. Try again.');
  return body;
}

// ---------- Making accounts (api/admin-users.ts) ----------

export type NewUser = { email: string; name?: string; plan: PlanId; password?: string };
export type NewUserResult = { id: string; emailed: boolean; link?: string; notes: string[] };

/** Makes an account: with a password (no email goes out), or by emailing them an invite to pick their own. */
export async function createUser(u: NewUser): Promise<NewUserResult> {
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const res = await fetch('/api/admin-users', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
    body: JSON.stringify(u),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? 'The account wasn’t made. Try again.');
  return body;
}

// ---------- Safety: fake accounts and vote bursts (account-trust.sql) ----------

export type FlagReason = 'burst' | 'fast' | 'network' | 'held';
export type FlaggedAccount = {
  user_id: string;
  name: string | null;
  email: string;
  created_at: string;
  /** 'trusted' (by the rules), 'held', or 'new' (not decided yet). */
  status: string;
  /** Whether its votes count toward public scores right now. */
  counted: boolean;
  votes_7d: number;
  votes_all: number;
  /** New accounts from the same network in the last 7 days (0 when not flagged for that). */
  network_accounts: number;
  reasons: FlagReason[];
};

const NEEDS_TRUST_SQL = 'Safety tools need a database update first: run account-trust.sql in the Supabase SQL Editor.';
const trustRpc = <T>(fn: string, args?: Record<string, unknown>) =>
  rpc<T>(fn, args).catch((e: Error) => {
    throw /not set up yet/.test(e.message) ? new Error(NEEDS_TRUST_SQL) : e;
  });

/** Accounts worth a look: vote bursts from new accounts, very fast voters, busy networks, held accounts. */
export const loadFlaggedAccounts = () => trustRpc<FlaggedAccount[]>('admin_flagged_accounts').then((r) => r ?? []);

/** Accounts sharing one inbox (mark@… and mark+1@…), made before email-aliases.sql. The oldest keeps the key. */
export type SharedInboxAccount = {
  email_key: string;
  user_id: string;
  name: string | null;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  /** true for the later accounts; they still work, new ones like them can't be made. */
  grandfathered: boolean;
};
export const loadSharedInboxes = () =>
  rpc<SharedInboxAccount[]>('admin_duplicate_emails')
    .then((r) => r ?? [])
    .catch((e: Error) => {
      throw /not set up yet/.test(e.message) ? new Error('Shared inboxes need a database update first: run email-aliases.sql in the Supabase SQL Editor.') : e;
    });

/** Trusts accounts (their votes count) or holds them (their votes stop counting). */
export const trustAccounts = (ids: string[], trusted: boolean) => trustRpc<void>('admin_trust_accounts', { p_users: ids, p_trusted: trusted });

/** Deletes every vote and vote comment from these accounts, and suspends them unless `suspend` is false. */
export const removeVotes = (ids: string[], suspend = true) => trustRpc<number>('admin_remove_votes', { p_users: ids, p_suspend: suspend });

// ── Reports (friend-messages.sql): messages and people reported by travellers; later Q&A and comments ──────

export type ContentReport = {
  id: string;
  kind: string;
  target_id: string;
  target_user: string | null;
  target_name: string | null;
  target_email: string | null;
  reporter_id: string;
  reporter_name: string | null;
  reason: 'spam' | 'harassment' | 'scam' | 'inappropriate' | 'other';
  note: string | null;
  /** A copy of the reported words (admins can't read anything else of a private chat). */
  excerpt: string | null;
  status: 'open' | 'dismissed' | 'actioned';
  created_at: string;
  /** Different people with open reports about this account in the last 30 days. */
  reporters: number;
  /** 3+ reporters: its messaging is paused until the reports are dismissed. */
  paused: boolean;
  suspended: boolean;
};
const NEEDS_REPORTS_SQL = 'Reports need a database update first: run friend-messages.sql in the Supabase SQL Editor.';
const reportsRpc = <T>(fn: string, args?: Record<string, unknown>) =>
  rpc<T>(fn, args).catch((e: Error) => {
    throw /not set up yet/.test(e.message) ? new Error(NEEDS_REPORTS_SQL) : e;
  });
export const loadReports = (status: 'open' | 'all' = 'open') => reportsRpc<ContentReport[]>('admin_reports', { p_status: status }).then((r) => r ?? []);
/** Dismiss reports (unpauses the account when none are left open) or suspend the accounts they're about. */
export const handleReports = (ids: string[], action: 'dismiss' | 'suspend') => reportsRpc<number>('admin_handle_reports', { p_ids: ids, p_action: action });
