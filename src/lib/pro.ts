import { getState } from './store';
import { supabase } from './supabase';
import type { Category, ItemDetails, ItineraryItem, PlanId } from './types';

/**
 * Pro travel planners: what the Planner plan adds for people who plan trips for clients. Kept apart from
 * business listings. Tables and functions come from pro-planners.sql:
 *  - planner_profiles: business name, logo, contact, bio, specialties, destinations, listed in /planners
 *  - client_links: a private link per client (/c/<code>) that opens one trip with no account
 *  - client_feedback: the client's 👍/👎 and comments, read by the trip's planners
 *  - trips.is_template + use_template(): reusable starting points (see startFromTemplate in api.ts)
 * Demo mode (no Supabase) keeps everything in memory.
 */

export const PRO_PLAN: PlanId = 'planner';
export const isPro = (plan: PlanId | undefined | null) => plan === PRO_PLAN;

const NEEDS_SQL = 'This needs a database update first: run pro-planners.sql.';
const missing = (e: { message: string } | null) => !!e && /planner_profiles|client_links|client_feedback|client_trip|planner_page|make_client_link|schema cache|does not exist/.test(e.message);
const fail = (e: { message: string } | null) => {
  if (!e) return;
  if (missing(e)) throw new Error(NEEDS_SQL);
  throw new Error(e.message.replace(/^PRO_ONLY: /, ''));
};

export const SPECIALTIES = [
  'Honeymoons',
  'Family trips',
  'Luxury',
  'Adventure',
  'Food & wine',
  'Cruises',
  'Group trips',
  'Weddings',
  'Accessible travel',
  'Points & miles',
  'Safari',
  'Business travel',
  'Solo travel',
  'Ski',
] as const;

export type PlannerProfile = {
  userId: string;
  businessName: string;
  logoUrl?: string;
  tagline?: string;
  bio?: string;
  basedIn?: string;
  specialties: string[];
  destinations: string[];
  website?: string;
  contactEmail?: string;
  phone?: string;
  listed: boolean;
};

type ProfileRow = {
  user_id: string;
  business_name: string;
  logo_url: string | null;
  tagline: string | null;
  bio: string | null;
  based_in: string | null;
  specialties: string[] | null;
  destinations: string[] | null;
  website: string | null;
  contact_email: string | null;
  phone: string | null;
  listed?: boolean;
};

const toProfile = (r: ProfileRow): PlannerProfile => ({
  userId: r.user_id,
  businessName: r.business_name ?? '',
  logoUrl: r.logo_url ?? undefined,
  tagline: r.tagline ?? undefined,
  bio: r.bio ?? undefined,
  basedIn: r.based_in ?? undefined,
  specialties: r.specialties ?? [],
  destinations: r.destinations ?? [],
  website: r.website ?? undefined,
  contactEmail: r.contact_email ?? undefined,
  phone: r.phone ?? undefined,
  listed: !!r.listed,
});

/** "example.com" → "https://example.com", so links always open. */
export function websiteHref(url: string | undefined): string | undefined {
  const u = url?.trim();
  if (!u) return undefined;
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
}
export const websiteLabel = (url: string | undefined) => url?.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');

// ---- Demo data --------------------------------------------------------------------------------------

const demoProfiles = new Map<string, PlannerProfile>([
  [
    'u-sam',
    {
      userId: 'u-sam',
      businessName: 'Trailhead Travel Co.',
      tagline: 'Road trips and outdoor adventures, planned to the campsite',
      bio: "I've driven Iceland's Ring Road six times and camped my way across Patagonia. I plan active trips for couples and small groups: the routes, the stays, the hikes that are worth it and the ones that aren't.",
      basedIn: 'Denver, Colorado',
      specialties: ['Adventure', 'Group trips', 'Ski'],
      destinations: ['Iceland', 'Norway', 'New Zealand', 'Chile', 'Colorado'],
      website: 'trailheadtravel.example',
      contactEmail: 'hello@trailheadtravel.example',
      listed: true,
    },
  ],
]);
type DemoLink = ClientLink & { feedback: ClientFeedback[] };
const demoLinks: DemoLink[] = [];

// ---- Your planner profile ---------------------------------------------------------------------------

export async function loadMyPlannerProfile(userId: string): Promise<PlannerProfile | null> {
  if (!supabase) return demoProfiles.get(userId) ?? null;
  const { data, error } = await supabase.from('planner_profiles').select('*').eq('user_id', userId).maybeSingle<ProfileRow>();
  fail(error);
  return data ? toProfile(data) : null;
}

export async function savePlannerProfile(p: PlannerProfile): Promise<void> {
  const clean: PlannerProfile = {
    ...p,
    businessName: p.businessName.trim().slice(0, 80),
    tagline: p.tagline?.trim().slice(0, 120) || undefined,
    bio: p.bio?.trim().slice(0, 1500) || undefined,
    basedIn: p.basedIn?.trim().slice(0, 80) || undefined,
    website: p.website?.trim().slice(0, 200) || undefined,
    contactEmail: p.contactEmail?.trim().slice(0, 200) || undefined,
    phone: p.phone?.trim().slice(0, 40) || undefined,
    specialties: p.specialties.slice(0, 12),
    destinations: p.destinations.map((d) => d.trim()).filter(Boolean).slice(0, 20),
  };
  if (!supabase) {
    demoProfiles.set(p.userId, clean);
    return;
  }
  const { error } = await supabase.from('planner_profiles').upsert({
    user_id: clean.userId,
    business_name: clean.businessName,
    logo_url: clean.logoUrl ?? null,
    tagline: clean.tagline ?? null,
    bio: clean.bio ?? null,
    based_in: clean.basedIn ?? null,
    specialties: clean.specialties,
    destinations: clean.destinations,
    website: clean.website ?? null,
    contact_email: clean.contactEmail ?? null,
    phone: clean.phone ?? null,
    listed: clean.listed,
  });
  fail(error);
}

// ---- Find a travel planner ----------------------------------------------------------------------------

export type PlannerCard = PlannerProfile & { name: string; avatarUrl?: string };

/** Listed planners (on the Planner plan), newest profile edits first. Filters run here: the list is small. */
export async function listPlanners(): Promise<PlannerCard[]> {
  if (!supabase) {
    const users = getState().users;
    return [...demoProfiles.values()]
      .filter((p) => p.listed && users.find((u) => u.id === p.userId)?.plan === PRO_PLAN)
      .map((p) => {
        const u = users.find((x) => x.id === p.userId)!;
        return { ...p, name: u.name, avatarUrl: u.avatarUrl || undefined };
      });
  }
  // The table's read rule only returns listed planners on the Planner plan (plus your own row).
  const { data, error } = await supabase
    .from('planner_profiles')
    .select('*, profile:profiles!planner_profiles_user_id_fkey(name, avatar_url, plan)')
    .eq('listed', true)
    .order('updated_at', { ascending: false })
    .limit(500);
  fail(error);
  type Row = ProfileRow & { profile: { name: string; avatar_url: string | null; plan: PlanId } | null };
  return ((data ?? []) as Row[])
    .filter((r) => r.profile?.plan === PRO_PLAN)
    .map((r) => ({ ...toProfile(r), name: r.profile?.name || 'Travel planner', avatarUrl: r.profile?.avatar_url ?? undefined }));
}

export function matchesPlanner(p: PlannerCard, query: string, specialty: string | null): boolean {
  if (specialty && !p.specialties.includes(specialty)) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [p.businessName, p.name, p.tagline, p.basedIn, ...p.destinations, ...p.specialties].some((s) => s?.toLowerCase().includes(q));
}

export type SampleTrip = { id: string; title: string; coverUrl?: string; coverEmoji: string; startDate: string | null; endDate: string | null };
export type PlannerPage = PlannerCard & { username?: string; samples: SampleTrip[] };

export async function loadPlannerPage(userId: string): Promise<PlannerPage | null> {
  if (!supabase) {
    const card = (await listPlanners()).find((p) => p.userId === userId);
    if (!card) return null;
    const samples = getState()
      .trips.filter((t) => t.ownerId === userId && t.visibility === 'public')
      .slice(0, 6)
      .map((t) => ({ id: t.id, title: t.title, coverUrl: t.coverUrl, coverEmoji: t.coverEmoji, startDate: t.startDate, endDate: t.endDate }));
    return { ...card, samples };
  }
  const { data, error } = await supabase.rpc('planner_page', { planner: userId });
  fail(error);
  if (!data) return null;
  type Page = {
    profile: ProfileRow;
    name: string;
    avatar_url: string | null;
    username: string | null;
    samples: { id: string; title: string; cover_url: string | null; cover_emoji: string; start_date: string | null; end_date: string | null }[];
  };
  const d = data as Page;
  return {
    ...toProfile({ ...d.profile, listed: true }),
    name: d.name || 'Travel planner',
    avatarUrl: d.avatar_url ?? undefined,
    username: d.username ?? undefined,
    samples: d.samples.map((s) => ({ id: s.id, title: s.title, coverUrl: s.cover_url ?? undefined, coverEmoji: s.cover_emoji, startDate: s.start_date, endDate: s.end_date })),
  };
}

// ---- Client links (for the trip's planners) -------------------------------------------------------------

export type ClientLink = { code: string; tripId: string; clientName: string; createdAt: string; revoked: boolean; opens: number; openedAt?: string };
export type ClientFeedback = {
  id: string;
  code: string;
  itemId: string | null;
  vote: 1 | -1 | null;
  comment: string | null;
  authorName: string | null;
  createdAt: string;
  seen?: boolean;
};

type LinkRow = { code: string; trip_id: string; client_name: string; created_at: string; revoked_at: string | null; opens: number; opened_at: string | null };
type FeedbackRow = { id: string; link_code?: string; item_id: string | null; vote: number | null; comment: string | null; author_name: string | null; created_at: string; seen_at?: string | null };
const toLink = (r: LinkRow): ClientLink => ({
  code: r.code,
  tripId: r.trip_id,
  clientName: r.client_name,
  createdAt: r.created_at,
  revoked: !!r.revoked_at,
  opens: r.opens,
  openedAt: r.opened_at ?? undefined,
});
const toFeedback = (r: FeedbackRow, code = r.link_code ?? ''): ClientFeedback => ({
  id: r.id,
  code,
  itemId: r.item_id,
  vote: r.vote === 1 ? 1 : r.vote === -1 ? -1 : null,
  comment: r.comment,
  authorName: r.author_name,
  createdAt: r.created_at,
  seen: !!r.seen_at,
});

export const clientPath = (code: string) => `/c/${code}`;

export async function loadClientLinks(tripId: string): Promise<{ links: ClientLink[]; feedback: ClientFeedback[] }> {
  if (!supabase) {
    const links = demoLinks.filter((l) => l.tripId === tripId);
    return { links: links.map(({ feedback: _f, ...l }) => l), feedback: links.flatMap((l) => l.feedback) };
  }
  const [links, feedback] = await Promise.all([
    supabase.from('client_links').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }),
    supabase.from('client_feedback').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }).limit(500),
  ]);
  fail(links.error);
  fail(feedback.error);
  return { links: (links.data as LinkRow[]).map(toLink), feedback: (feedback.data as FeedbackRow[]).map((r) => toFeedback(r)) };
}

export async function makeClientLink(tripId: string, clientName: string): Promise<string> {
  if (!supabase) {
    const code = Math.random().toString(36).slice(2, 12);
    demoLinks.unshift({ code, tripId, clientName: clientName.trim().slice(0, 80), createdAt: new Date().toISOString(), revoked: false, opens: 0, feedback: [] });
    return code;
  }
  const { data, error } = await supabase.rpc('make_client_link', { trip: tripId, client: clientName });
  fail(error);
  return data as string;
}

/** Switches a link off (or back on). Old feedback stays. */
export async function setClientLinkOn(code: string, on: boolean): Promise<void> {
  if (!supabase) {
    const l = demoLinks.find((x) => x.code === code);
    if (l) l.revoked = !on;
    return;
  }
  const { error } = await supabase.from('client_links').update({ revoked_at: on ? null : new Date().toISOString() }).eq('code', code);
  fail(error);
}

export async function markFeedbackSeen(ids: string[]): Promise<void> {
  if (!ids.length) return;
  if (!supabase) {
    for (const l of demoLinks) for (const f of l.feedback) if (ids.includes(f.id)) f.seen = true;
    return;
  }
  const { error } = await supabase.from('client_feedback').update({ seen_at: new Date().toISOString() }).in('id', ids);
  fail(error);
}

// ---- The client's page (no account) -------------------------------------------------------------------

export type ClientBranding = {
  /** The planner's own name (always), and business details while they're on the Planner plan. */
  name: string;
  avatarUrl?: string;
  pro: boolean;
  businessName?: string;
  logoUrl?: string;
  website?: string;
  contactEmail?: string;
  phone?: string;
  /** Listed in Find a travel planner, so the page can link to their profile. */
  listed: boolean;
  userId?: string;
};

export type ClientTrip = {
  code: string;
  clientName: string;
  trip: { id: string; title: string; coverUrl?: string; coverEmoji: string; destination?: string; startDate: string | null; endDate: string | null };
  items: ItineraryItem[];
  planner: ClientBranding;
  feedback: ClientFeedback[];
};

/** null when the link doesn't exist or was switched off. */
export async function loadClientTrip(code: string): Promise<ClientTrip | null> {
  if (!supabase) {
    const l = demoLinks.find((x) => x.code === code && !x.revoked);
    const s = getState();
    const t = l && s.trips.find((x) => x.id === l.tripId);
    if (!l || !t) return null;
    l.opens += 1;
    l.openedAt = new Date().toISOString();
    const owner = s.users.find((u) => u.id === t.ownerId);
    const pro = isPro(owner?.plan);
    const pp = demoProfiles.get(t.ownerId);
    return {
      code,
      clientName: l.clientName,
      trip: { id: t.id, title: t.title, coverUrl: t.coverUrl, coverEmoji: t.coverEmoji, destination: t.destination, startDate: t.startDate, endDate: t.endDate },
      items: s.items.filter((i) => i.tripId === t.id),
      planner: {
        name: owner?.name ?? 'Your planner',
        avatarUrl: owner?.avatarUrl || undefined,
        pro,
        businessName: pro ? pp?.businessName : undefined,
        logoUrl: pro ? pp?.logoUrl : undefined,
        website: pro ? pp?.website : undefined,
        contactEmail: pro ? pp?.contactEmail : undefined,
        phone: pro ? pp?.phone : undefined,
        listed: pro && !!pp?.listed,
        userId: t.ownerId,
      },
      feedback: [...l.feedback].reverse(),
    };
  }
  const { data, error } = await supabase.rpc('client_trip', { code });
  fail(error);
  if (!data) return null;
  type Data = {
    code: string;
    client_name: string;
    trip: { id: string; title: string; cover_url: string | null; cover_emoji: string; destination: string | null; start_date: string | null; end_date: string | null };
    items: { id: string; category: Category; subtype: string; day: string | null; sort_time: string | null; title: string; details: ItemDetails }[];
    planner: {
      name: string;
      avatar_url: string | null;
      pro: boolean;
      business_name: string | null;
      logo_url: string | null;
      website: string | null;
      contact_email: string | null;
      phone: string | null;
      listed: boolean;
    } | null;
    feedback: FeedbackRow[];
  };
  const d = data as Data;
  const p = d.planner;
  return {
    code: d.code,
    clientName: d.client_name,
    trip: {
      id: d.trip.id,
      title: d.trip.title,
      coverUrl: d.trip.cover_url ?? undefined,
      coverEmoji: d.trip.cover_emoji,
      destination: d.trip.destination ?? undefined,
      startDate: d.trip.start_date,
      endDate: d.trip.end_date,
    },
    items: d.items.map((i) => ({
      id: i.id,
      tripId: d.trip.id,
      category: i.category,
      subtype: i.subtype,
      day: i.day,
      time: i.sort_time ? i.sort_time.slice(0, 5) : null,
      title: i.title,
      details: i.details ?? {},
      createdBy: '',
    })),
    planner: {
      name: p?.name || 'Your planner',
      avatarUrl: p?.avatar_url ?? undefined,
      pro: !!p?.pro,
      businessName: p?.business_name || undefined,
      logoUrl: p?.logo_url ?? undefined,
      website: p?.website ?? undefined,
      contactEmail: p?.contact_email ?? undefined,
      phone: p?.phone ?? undefined,
      listed: !!p?.listed,
    },
    feedback: d.feedback.map((f) => toFeedback(f, d.code)),
  };
}

/**
 * The client's 👍 / 👎 (vote 0 takes it back) or a comment, on one plan or (itemId null) the whole trip.
 */
export async function addClientFeedback(code: string, input: { itemId: string | null; vote?: 1 | -1 | 0; comment?: string; authorName?: string }): Promise<void> {
  const comment = input.comment?.trim().slice(0, 1000) || null;
  const authorName = input.authorName?.trim().slice(0, 60) || null;
  if (!supabase) {
    const l = demoLinks.find((x) => x.code === code && !x.revoked);
    if (!l) throw new Error('This link has been switched off.');
    if (!comment) l.feedback = l.feedback.filter((f) => !(f.itemId === input.itemId && !f.comment));
    if (comment || input.vote)
      l.feedback.unshift({
        id: Math.random().toString(36).slice(2),
        code,
        itemId: input.itemId,
        vote: comment ? null : (input.vote as 1 | -1),
        comment,
        authorName,
        createdAt: new Date().toISOString(),
      });
    return;
  }
  const { error } = await supabase.rpc('client_feedback_add', { code, item: input.itemId, vote: input.vote ?? 0, comment, author: authorName });
  fail(error);
}
