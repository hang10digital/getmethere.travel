/**
 * Business accounts for places (supabase/migrations/20261214140000_business_accounts.sql).
 *
 * Free: claim a place's page (verified by an email code on the place's own website domain, or by an
 * admin), then add a description, photos and contact details. Paid business plan: a direct booking
 * link on the page, a stats page, and turns in the Featured spots on city pages (picked at random among
 * every paying business, one per section). Nothing here ever changes votes, saves or the order of lists.
 *
 * No payments yet: the paid plan shows "Coming soon" and records interest; admins can switch a business
 * to paid by hand in Admin → Businesses.
 */
import { useEffect, useState } from 'react';

import { supabase } from './supabase';

/** The paid business plan, per year. Mark's rule: never more than $20 a year. */
export const BUSINESS_PRICE = 20;
export const BUSINESS_PRICE_LABEL = `$${BUSINESS_PRICE}/year`;

/** Icons an owner can put by their offer. The first is the default. Saved as the emoji itself. */
export const OFFER_ICONS = ['🎁', '🏷️', '🎉', '🍽️', '🍹', '☕', '🛏️', '🎟️', '⭐', '🌅', '💆', '🚗'] as const;
export const DEFAULT_OFFER_ICON = OFFER_ICONS[0];

export const BUSINESS_LIMITS = { highlight: 40, highlights: 6, hours: 40, offer: 120, about: 1000, contactName: 80, role: 60, phone: 40, note: 1000, url: 600, email: 254, photos: 8 } as const;

export type PlaceBusiness =
  | { claimed: false; pending?: boolean; id?: undefined }
  | {
      id: string;
      claimed: boolean;
      name: string;
      about: string | null;
      website: string | null;
      phone: string | null;
      contact_email: string | null;
      photos: string[];
      cover_photo?: string | null;
      logo_url?: string | null;
      highlights?: string[];
      /** 7 lines, Monday first, or empty. */
      hours?: string[];
      /** Only while paid and not expired. */
      offer?: string | null;
      offer_until?: string | null;
      offer_icon?: string | null;
      paid: boolean;
      booking_url: string | null;
      mine: boolean;
      /** Paused by an admin: nothing of the owner's shows. */
      paused?: boolean;
      pending?: undefined;
    };

export type Business = {
  id: string;
  city_key: string;
  slug: string;
  name: string;
  location: string | null;
  category: 'stay' | 'activity' | null;
  subtype: string | null;
  owner_id: string | null;
  status: 'active' | 'suspended';
  plan: 'free' | 'paid';
  paid_until: string | null;
  featured_ok: boolean;
  about: string | null;
  booking_url: string | null;
  website: string | null;
  phone: string | null;
  contact_email: string | null;
  photos: string[];
  cover_photo: string | null;
  logo_url: string | null;
  highlights: string[];
  hours: string[];
  offer: string | null;
  offer_until: string | null;
  offer_icon: string | null;
  paid: boolean;
  created_at: string;
};

export type Claim = {
  id: string;
  city_key: string;
  slug: string;
  place_name: string;
  location: string | null;
  category: 'stay' | 'activity' | null;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  work_email: string | null;
  code_sent_at: string | null;
  email_verified_at: string | null;
  reason: string | null;
  created_at: string;
};

export type AdminClaim = Claim & {
  contact_name: string;
  role: string | null;
  phone: string | null;
  note: string | null;
  verified_by: 'email' | 'admin' | null;
  decided_at: string | null;
  user_id: string;
  user_name: string | null;
  user_email: string | null;
  website: string | null;
  code_for_site: boolean;
  owned_by_other: boolean;
};

export type AdminBusiness = Business & { owner_name: string | null; owner_email: string | null; upgrade_requested_at: string | null; views_30: number };

export type FeaturedPlace = {
  key: string;
  name: string;
  category: 'stay' | 'activity';
  subtype: string | null;
  location: string | null;
  section: 'stay' | 'eat' | 'do';
  about: string | null;
  photo_url: string | null;
  logo_url?: string | null;
};

export type StatsDay = { day: string; views: number; saves: number; trip_adds: number; clicks: number; featured_views: number; featured_clicks: number };
export type BusinessStats = {
  full: boolean;
  days: number;
  totals: Partial<Record<'views' | 'saves' | 'trip_adds' | 'clicks' | 'featured_views' | 'featured_clicks', number>>;
  clicks_by_kind: Partial<Record<'booking_click' | 'direct_click' | 'website_click' | 'phone_click', number>> | null;
  all_time: { saves: number; trips: number } | null;
  series: StatsDay[] | null;
  /** The period of the same length just before (complete: the page was counted for all of it). */
  previous?: (BusinessStats['totals'] & { complete?: boolean }) | null;
};

export type PlaceEvent = 'view' | 'booking_click' | 'direct_click' | 'website_click' | 'phone_click' | 'featured_view' | 'featured_click';

export const placeKeyParts = (key: string) => {
  const i = key.indexOf('/');
  return { city: key.slice(0, i), slug: key.slice(i + 1) };
};
export const businessPlaceHref = (key: string) => {
  const { city, slug } = placeKeyParts(key);
  return `/places/${city}/${slug}`;
};

function db() {
  if (!supabase) throw new Error('Business accounts need the live database.');
  return supabase;
}

function fail(error: { code?: string; message: string } | null) {
  if (!error) return;
  if (error.code === 'PGRST202' || error.code === '42P01' || error.code === '42883' || error.message.includes('Could not find')) {
    throw new Error('Business accounts aren’t set up yet. Run business-accounts.sql in the Supabase SQL Editor.');
  }
  throw new Error(error.message);
}

async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  fail(error);
  return data as T;
}

// ---------- Changes tell open screens to reload ----------

let version = 0;
const listeners = new Set<() => void>();
const changed = () => {
  version++;
  listeners.forEach((l) => l());
};
function useVersion() {
  const [v, setV] = useState(version);
  useEffect(() => {
    const l = () => setV(version);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return v;
}

/** Loads something that business changes should refresh. */
export function useBusinessLoad<T>(load: () => Promise<T>, key: string | null) {
  const v = useVersion();
  const [state, setState] = useState<{ key: string; data: T | null; error: string | null } | null>(null);
  const full = key === null ? null : `${key}#${v}`;
  useEffect(() => {
    if (full === null) return;
    let live = true;
    load().then(
      (data) => live && setState({ key: full, data, error: null }),
      (e: Error) => live && setState((s) => ({ key: full, data: s?.data ?? null, error: e.message })),
    );
    return () => {
      live = false;
    };
    // `full` says when to run it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);
  const fresh = state && full !== null && state.key.split('#')[0] === key;
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, loading: !state || state.key !== full };
}

// ---------- Public ----------

export async function placeBusiness(key: string): Promise<PlaceBusiness> {
  if (!supabase) return { claimed: false };
  const { data, error } = await supabase.rpc('place_business', { p_key: key });
  if (error) return { claimed: false }; // Not set up yet: pages just look as before.
  return data as PlaceBusiness;
}

export const usePlaceBusiness = (key: string | null) => useBusinessLoad(() => placeBusiness(key!), key);

/** Paid businesses in a city that can take a Featured spot (empty until the SQL runs). */
const featuredCache = new Map<string, Promise<FeaturedPlace[]>>();
export function featuredPlaces(city: string): Promise<FeaturedPlace[]> {
  if (!supabase) return Promise.resolve([]);
  let p = featuredCache.get(city);
  if (!p) {
    p = Promise.resolve(supabase.rpc('featured_places', { p_city: city })).then(
      ({ data, error }) => (error ? [] : ((data ?? []) as FeaturedPlace[])),
      () => [],
    );
    featuredCache.set(city, p);
    setTimeout(() => featuredCache.delete(city), 10 * 60 * 1000);
  }
  return p;
}

const logged = new Set<string>();
/** Counts a page view or a tap for the owner's stats. Views and Featured shows count once per visit. */
export function logPlaceEvent(key: string, kind: PlaceEvent) {
  if (!supabase || !key.includes('/')) return;
  if (kind === 'view' || kind === 'featured_view') {
    const k = `${kind}|${key}`;
    if (logged.has(k)) return;
    logged.add(k);
  }
  supabase.rpc('log_place_event', { p_key: key, p_kind: kind }).then(
    () => undefined,
    () => undefined,
  );
}

// ---------- Claiming ----------

export type ClaimInput = {
  placeKey: string;
  name: string;
  location?: string;
  category: 'stay' | 'activity';
  subtype?: string;
  contactName: string;
  role: string;
  phone: string;
  note: string;
};

export async function claimPlace(c: ClaimInput): Promise<string> {
  const id = await call<string>('claim_place', {
    p_key: c.placeKey,
    p_name: c.name,
    p_location: c.location ?? '',
    p_category: c.category,
    p_subtype: c.subtype ?? '',
    p_contact_name: c.contactName,
    p_role: c.role,
    p_phone: c.phone,
    p_note: c.note,
  });
  changed();
  return id;
}

export class ManualCheck extends Error {}

/**
 * Emails a 6-digit code to the claimant's work email (api/business-claim.ts). `approves`: the address is on
 * the domain of the place's website on file, so the right code approves the claim by itself.
 */
export async function sendClaimCode(claimId: string, email: string): Promise<{ to: string; approves: boolean }> {
  const session = (await db().auth.getSession()).data.session;
  let res: Response;
  try {
    res = await fetch('/api/business-claim', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ claimId, email }),
    });
  } catch {
    throw new Error('Couldn’t reach us. Check your connection and try again.');
  }
  const body = (await res.json().catch(() => ({}))) as { sent?: boolean; to?: string; approves?: boolean; error?: string; manual?: boolean };
  if (!res.ok || !body.sent) {
    const message = body.error ?? 'The email didn’t send. Please try again.';
    throw body.manual ? new ManualCheck(message) : new Error(message);
  }
  changed();
  return { to: body.to ?? email, approves: !!body.approves };
}

export type CodeResult = { status: 'approved'; business_id: string } | { status: 'email_verified' } | { status: 'wrong'; tries_left: number };

export async function confirmClaimCode(claimId: string, code: string): Promise<CodeResult> {
  const r = await call<CodeResult>('confirm_claim_code', { p_claim: claimId, p_code: code });
  if (r.status !== 'wrong') changed();
  return r;
}

export async function cancelClaim(claimId: string) {
  await call('cancel_claim', { p_claim: claimId });
  changed();
}

// ---------- Owners ----------

export const myBusinesses = () => call<{ businesses: Business[]; claims: Claim[] }>('my_businesses');
export const useMyBusinesses = (userId: string | null | undefined) => useBusinessLoad(myBusinesses, userId ? `mine:${userId}` : null);

export type BusinessPatch = Pick<Business, 'about' | 'website' | 'phone' | 'contact_email' | 'booking_url' | 'photos'> &
  Partial<Pick<Business, 'cover_photo' | 'logo_url' | 'highlights' | 'hours' | 'offer' | 'offer_until' | 'offer_icon'>>;

export async function updateBusiness(id: string, p: BusinessPatch) {
  await call('update_business', {
    p_id: id,
    p_about: p.about ?? '',
    p_website: p.website ?? '',
    p_phone: p.phone ?? '',
    p_contact_email: p.contact_email ?? '',
    p_booking_url: p.booking_url ?? '',
    p_photos: p.photos,
    // Left out = keep; '' or [] = clear.
    ...(p.cover_photo !== undefined ? { p_cover_photo: p.cover_photo ?? '' } : {}),
    ...(p.logo_url !== undefined ? { p_logo_url: p.logo_url ?? '' } : {}),
    ...(p.highlights !== undefined ? { p_highlights: p.highlights } : {}),
    ...(p.hours !== undefined ? { p_hours: p.hours.length ? p.hours : Array(7).fill('') } : {}),
    ...(p.offer !== undefined ? { p_offer: p.offer ?? '', p_offer_until: p.offer_until || null, p_offer_icon: p.offer_icon || null } : {}),
  });
  changed();
}

export const businessStats = (id: string, days: number) => call<BusinessStats>('business_stats', { p_id: id, p_days: days });

export async function requestUpgrade(id: string) {
  await call('request_business_upgrade', { p_id: id });
  changed();
}

/** "https://www.hoteldel.com/x" -> "hoteldel.com" (the email-code check uses the same rule on the server). */
export function siteDomain(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.toLowerCase().replace(/^www\./, '') || null;
  } catch {
    return null;
  }
}

/** A typed link made safe to store: https only. Empty stays empty; anything else is an error. */
export function cleanLink(raw: string, label: string): string {
  const v = raw.trim();
  if (!v) return '';
  const url = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(url);
    if (!u.hostname.includes('.')) throw new Error();
    return u.toString().replace(/^http:/, 'https:');
  } catch {
    throw new Error(`${label} doesn’t look like a web address.`);
  }
}

// ---------- Admin ----------

export const adminClaims = (status: 'pending' | 'approved' | 'rejected' | 'all') => call<AdminClaim[]>('admin_business_claims', { p_status: status });

export async function adminDecideClaim(id: string, approve: boolean, reason?: string) {
  await call('admin_decide_claim', { p_claim: id, p_approve: approve, p_reason: reason ?? null });
  changed();
}

export const adminBusinesses = (search: string) => call<AdminBusiness[]>('admin_businesses', { p_search: search });

export async function adminSetBusiness(
  id: string,
  p: { plan?: 'free' | 'paid'; paidUntil?: string | null; status?: 'active' | 'suspended'; featuredOk?: boolean; removeOwner?: boolean },
) {
  await call('admin_set_business', {
    p_id: id,
    p_plan: p.plan ?? null,
    p_paid_until: p.paidUntil ?? null,
    p_status: p.status ?? null,
    p_featured_ok: p.featuredOk ?? null,
    p_remove_owner: p.removeOwner ?? false,
  });
  changed();
}

/** Today plus one year, for "Paid for a year". */
export const yearFromToday = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
};
