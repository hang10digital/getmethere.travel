import { type CountryCode, getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js';

import { getState, updateItem as demoUpdateItem } from './store';
import { supabase } from './supabase';
import type { Category, ItemDetails, ItineraryItem, PlanId } from './types';

/**
 * Pro travel planners: what the Professional plan (key 'planner') adds for people who plan trips for clients. Kept apart from
 * business listings. Tables and functions come from pro-planners.sql:
 *  - planner_profiles: business name, logo, contact, bio, specialties, destinations, listed in /planners
 *  - client_links: a private link per client (/c/<code>) that opens one trip with no account
 *  - client_feedback: the client's 👍/👎 and comments, read by the trip's planners
 *  - trips.is_template + use_template(): reusable starting points (see startFromTemplate in api.ts)
 * Demo mode (no Supabase) keeps everything in memory.
 */

export const PRO_PLAN: PlanId = 'planner';
export const isPro = (plan: PlanId | undefined | null) => plan === PRO_PLAN;

/**
 * The Clients tab on trip pages. Off for now (Mark, 2026-12-14) so trips look the way an ordinary
 * traveller sees them. The clients feature itself (/clients, client links) is untouched: set this
 * back to true to bring the tab back.
 */
export const CLIENTS_ON_TRIPS = false;

export { PRO_VISIBLE } from './pro-flag';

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
  /** planner-profiles-v2.sql */
  coverUrl?: string;
  headshotUrl?: string;
  languages: string[];
  yearsPlanning?: number;
  /** "Planning fee from $250, credited to your booking". */
  feeNote?: string;
  /** 1 to 4: $ to $$$$, the kind of budget they usually plan for. */
  priceLevel?: number;
  instagram?: string;
  tiktok?: string;
  facebook?: string;
  /** "IATA accredited · Virtuoso member" (planner-profiles-v3.sql). */
  credentials?: string;
};

// ---- Phone numbers ------------------------------------------------------------------------------------
// Saved as +<country code><number> ("+18052596005"). Older numbers typed without a code are read as US.

/** "+18052596005" → "+1 (805) 259-6005"; "+442079460958" → "+44 20 7946 0958". */
export function formatPhone(raw: string | undefined, fallback: CountryCode = 'US'): string | undefined {
  const s = raw?.trim();
  if (!s) return undefined;
  const p = parsePhoneNumberFromString(s, fallback);
  if (!p) return s;
  return p.countryCallingCode === '1' ? `+1 ${p.formatNational()}` : p.formatInternational();
}

/** tel: link that works from anywhere. */
export function phoneHref(raw: string | undefined, fallback: CountryCode = 'US'): string | undefined {
  const s = raw?.trim();
  if (!s) return undefined;
  const p = parsePhoneNumberFromString(s, fallback);
  return `tel:${p?.number ?? s.replace(/[^\d+]/g, '')}`;
}

/** Splits a saved number into the editor's country and the rest, as people write it at home. */
export function splitPhone(raw: string | undefined, fallback: CountryCode = 'US'): { country: CountryCode; national: string } {
  const p = raw?.trim() ? parsePhoneNumberFromString(raw.trim(), fallback) : undefined;
  return p ? { country: (p.country ?? fallback) as CountryCode, national: p.formatNational() } : { country: fallback, national: raw?.trim() ?? '' };
}

/** The editor's country + number → "+18052596005". Throws a readable error when it can't be a phone number. */
export function joinPhone(country: CountryCode, national: string): string | undefined {
  const s = national.trim();
  if (!s) return undefined;
  const p = parsePhoneNumberFromString(s, country);
  if (!p || !p.isPossible()) throw new Error(`That phone number doesn't look right for +${getCountryCallingCode(country)}.`);
  return p.number;
}

export const callingCode = (c: CountryCode) => getCountryCallingCode(c);

export const PRICE_LEVELS: { value: number; label: string; hint: string }[] = [
  { value: 1, label: '$', hint: 'Budget-friendly' },
  { value: 2, label: '$$', hint: 'Mid-range' },
  { value: 3, label: '$$$', hint: 'Premium' },
  { value: 4, label: '$$$$', hint: 'Luxury' },
];

export const LANGUAGE_CHOICES = ['English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Japanese', 'Mandarin', 'Korean', 'Arabic', 'Hindi', 'Dutch'];

/** "@name", "name" or a profile URL → just the handle. */
export const handleOf = (s: string | undefined) => s?.trim().replace(/^https?:\/\/(www\.)?[^/]+\//i, '').replace(/^@/, '').replace(/\/.*$/, '') || undefined;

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
  cover_url?: string | null;
  headshot_url?: string | null;
  languages?: string[] | null;
  years_planning?: number | null;
  fee_note?: string | null;
  price_level?: number | null;
  instagram?: string | null;
  tiktok?: string | null;
  facebook?: string | null;
  credentials?: string | null;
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
  coverUrl: r.cover_url ?? undefined,
  headshotUrl: r.headshot_url ?? undefined,
  languages: r.languages ?? [],
  yearsPlanning: r.years_planning ?? undefined,
  feeNote: r.fee_note ?? undefined,
  priceLevel: r.price_level ?? undefined,
  instagram: r.instagram ?? undefined,
  tiktok: r.tiktok ?? undefined,
  facebook: r.facebook ?? undefined,
  credentials: r.credentials ?? undefined,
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
      destinations: ['Iceland', 'Norway', 'Queenstown', 'Chile', 'Colorado'],
      website: 'trailheadtravel.example',
      contactEmail: 'hello@trailheadtravel.example',
      listed: true,
      languages: ['English', 'Spanish'],
      yearsPlanning: 8,
      feeNote: 'Planning fee from $250 per trip, taken off your booking',
      priceLevel: 2,
      instagram: 'trailheadtravel',
      phone: '+13035550142',
      credentials: 'Adventure Travel Trade Association member · Wilderness First Aid certified',
    },
  ],
]);
type DemoLink = ClientLink & { feedback: ClientFeedback[] };
const demoLinks: DemoLink[] = [];
const DEMO_REVIEWS: PlannerReview[] = [
  { id: 'r1', comment: 'Sam planned every campsite and hike for our Iceland trip. Not one wasted hour, and the kids still talk about the glacier walk.', authorName: 'The Garcia family', tripTitle: 'Iceland Ring Road', destination: 'Iceland', createdAt: '2026-09-02T10:00:00Z' },
  { id: 'r2', comment: 'We told Sam "Norway, mountains, not too touristy" and got the best two weeks of our lives.', authorName: 'Priya & Tom', tripTitle: 'Lofoten and the fjords', destination: 'Norway', createdAt: '2026-07-14T10:00:00Z' },
  { id: 'r3', comment: 'Fast replies, honest advice about what was worth the drive, and great value.', authorName: 'Dana K.', tripTitle: 'Colorado ski week', destination: 'Colorado', createdAt: '2026-03-20T10:00:00Z' },
];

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
    languages: p.languages.slice(0, 10),
    feeNote: p.feeNote?.trim().slice(0, 160) || undefined,
    yearsPlanning: p.yearsPlanning && p.yearsPlanning > 0 ? Math.min(70, Math.round(p.yearsPlanning)) : undefined,
    instagram: handleOf(p.instagram)?.slice(0, 60),
    tiktok: handleOf(p.tiktok)?.slice(0, 60),
    facebook: p.facebook?.trim().slice(0, 200) || undefined,
    credentials: p.credentials?.trim().slice(0, 160) || undefined,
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
    cover_url: clean.coverUrl ?? null,
    headshot_url: clean.headshotUrl ?? null,
    languages: clean.languages,
    years_planning: clean.yearsPlanning ?? null,
    fee_note: clean.feeNote ?? null,
    price_level: clean.priceLevel ?? null,
    instagram: clean.instagram ?? null,
    tiktok: clean.tiktok ?? null,
    facebook: clean.facebook ?? null,
    credentials: clean.credentials ?? null,
  });
  if (error && /credentials/.test(error.message)) throw new Error('Credentials need a database update first: run planner-profiles-v3.sql.');
  if (error && /cover_url|headshot_url|languages|years_planning|fee_note|price_level|instagram|tiktok|facebook/.test(error.message))
    throw new Error('These profile fields need a database update first: run planner-profiles-v2.sql.');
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
  return [p.businessName, p.name, p.tagline, p.basedIn, ...p.destinations, ...p.specialties, ...p.languages].some((s) => s?.toLowerCase().includes(q));
}

export type SampleTrip = {
  id: string;
  title: string;
  coverUrl?: string;
  coverEmoji: string;
  startDate: string | null;
  endDate: string | null;
  destination?: string;
  template?: boolean;
  /** Cities the trip goes to (from the Explore index). */
  cities: string[];
};
export type PlannerReview = { id: string; comment: string; authorName?: string; tripTitle: string; destination?: string; createdAt: string };
export type PlannerStats = {
  clientTrips: number;
  trips: number;
  publicTrips: number;
  cities: number;
  loves: number;
  reviews: number;
  /** Median hours to open a trip request, once there are 3+. */
  replyHours?: number;
};
export type PlannerPage = PlannerCard & {
  username?: string;
  samples: SampleTrip[];
  reviews: PlannerReview[];
  stats: PlannerStats;
  /** Countries (names) their public trips go to. */
  countries: string[];
};

export async function loadPlannerPage(userId: string): Promise<PlannerPage | null> {
  if (!supabase) {
    const card = (await listPlanners()).find((p) => p.userId === userId);
    if (!card) return null;
    const samples = getState()
      .trips.filter((t) => t.ownerId === userId && t.visibility === 'public')
      .sort((a, b) => Number(!!b.isTemplate) - Number(!!a.isTemplate))
      .slice(0, 9)
      .map((t) => ({
        id: t.id,
        title: t.title,
        coverUrl: t.coverUrl,
        coverEmoji: t.coverEmoji,
        startDate: t.startDate,
        endDate: t.endDate,
        destination: t.destination,
        template: t.isTemplate,
        cities: t.id === 't-iceland' ? ['Reykjavík', 'Þingvellir', 'Skaftafell', 'Akureyri'] : [],
      }));
    const mine = demoLinks.filter((l) => getState().trips.find((t) => t.id === l.tripId)?.ownerId === userId);
    const reviews = mine.flatMap((l) =>
      l.feedback
        .filter((f) => f.featured && f.shareOk && f.comment)
        .map((f) => ({ id: f.id, comment: f.comment!, authorName: f.authorName ?? undefined, tripTitle: getState().trips.find((t) => t.id === l.tripId)?.title ?? '', createdAt: f.createdAt })),
    );
    const owned = getState().trips.filter((t) => t.ownerId === userId).length;
    return {
      ...card,
      samples,
      reviews: reviews.length ? reviews : DEMO_REVIEWS,
      countries: ['Iceland', 'Norway', 'New Zealand', 'Chile', 'United States', 'Canada', 'Peru'],
      stats: {
        clientTrips: Math.max(new Set(mine.map((l) => l.tripId)).size, 46),
        trips: Math.max(owned, 52),
        publicTrips: samples.length,
        cities: 38,
        loves: 310,
        reviews: (reviews.length ? reviews : DEMO_REVIEWS).length,
        replyHours: 3,
      },
    };
  }
  const { data, error } = await supabase.rpc('planner_page', { planner: userId });
  fail(error);
  if (!data) return null;
  type Page = {
    profile: ProfileRow;
    name: string;
    avatar_url: string | null;
    username: string | null;
    samples: {
      id: string;
      title: string;
      cover_url: string | null;
      cover_emoji: string;
      start_date: string | null;
      end_date: string | null;
      destination?: string | null;
      tpl?: boolean;
      cities?: string[];
    }[];
    countries?: string[];
    reviews?: { id: string; comment: string; author_name: string | null; trip_title: string; destination: string | null; created_at: string }[];
    stats?: { client_trips: number; trips: number; loves: number; public_trips?: number; cities?: number; reviews?: number; reply_hours?: number | null };
  };
  const d = data as Page;
  return {
    ...toProfile({ ...d.profile, listed: true }),
    name: d.name || 'Travel planner',
    avatarUrl: d.avatar_url ?? undefined,
    username: d.username ?? undefined,
    samples: d.samples.map((s) => ({
      id: s.id,
      title: s.title,
      coverUrl: s.cover_url ?? undefined,
      coverEmoji: s.cover_emoji,
      startDate: s.start_date,
      endDate: s.end_date,
      destination: s.destination ?? undefined,
      template: !!s.tpl,
      cities: s.cities ?? [],
    })),
    reviews: (d.reviews ?? []).map((r) => ({
      id: r.id,
      comment: r.comment,
      authorName: r.author_name ?? undefined,
      tripTitle: r.trip_title,
      destination: r.destination ?? undefined,
      createdAt: r.created_at,
    })),
    countries: (d.countries ?? []).filter(Boolean),
    stats: {
      clientTrips: d.stats?.client_trips ?? 0,
      trips: d.stats?.trips ?? 0,
      publicTrips: d.stats?.public_trips ?? d.samples.length,
      cities: d.stats?.cities ?? 0,
      loves: d.stats?.loves ?? 0,
      reviews: d.stats?.reviews ?? (d.reviews ?? []).length,
      replyHours: d.stats?.reply_hours ?? undefined,
    },
  };
}

// ---- Client links (for the trip's planners) -------------------------------------------------------------

export type ClientLink = {
  code: string;
  tripId: string;
  clientName: string;
  createdAt: string;
  revoked: boolean;
  opens: number;
  /** Last opened by the client (the planner's own previews don't count). */
  openedAt?: string;
  /** planner-clients.sql: when the planner copied or shared it, first opened, and approved. */
  sentAt?: string;
  firstOpenedAt?: string;
  approvedAt?: string;
  approvedName?: string;
};
export type ClientFeedback = {
  id: string;
  code: string;
  itemId: string | null;
  vote: 1 | -1 | null;
  comment: string | null;
  authorName: string | null;
  createdAt: string;
  seen?: boolean;
  /** The client said the planner may quote this note on their profile. */
  shareOk?: boolean;
  /** The planner shows it on their profile (only when shareOk). */
  featured?: boolean;
  /** planner-clients.sql: 'pick' = picked this option, 'approve' = approved the itinerary. */
  kind?: 'pick' | 'approve';
};

type LinkRow = {
  code: string;
  trip_id: string;
  client_name: string;
  created_at: string;
  revoked_at: string | null;
  opens: number;
  opened_at: string | null;
  sent_at?: string | null;
  first_opened_at?: string | null;
  approved_at?: string | null;
  approved_name?: string | null;
};
type FeedbackRow = {
  id: string;
  link_code?: string;
  item_id: string | null;
  vote: number | null;
  comment: string | null;
  author_name: string | null;
  created_at: string;
  seen_at?: string | null;
  share_ok?: boolean;
  featured?: boolean;
  kind?: 'pick' | 'approve' | null;
};
const toLink = (r: LinkRow): ClientLink => ({
  code: r.code,
  tripId: r.trip_id,
  clientName: r.client_name,
  createdAt: r.created_at,
  revoked: !!r.revoked_at,
  opens: r.opens,
  openedAt: r.opened_at ?? undefined,
  sentAt: r.sent_at ?? undefined,
  firstOpenedAt: r.first_opened_at ?? r.opened_at ?? undefined,
  approvedAt: r.approved_at ?? undefined,
  approvedName: r.approved_name ?? undefined,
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
  shareOk: !!r.share_ok,
  featured: !!r.featured,
  kind: r.kind ?? undefined,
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

/** Shows (or hides) a client's note as a review on your planner profile. Only notes they agreed to share. */
export async function setFeedbackFeatured(id: string, featured: boolean): Promise<void> {
  if (!supabase) {
    for (const l of demoLinks) for (const f of l.feedback) if (f.id === id && f.shareOk) f.featured = featured;
    return;
  }
  const { error } = await supabase.from('client_feedback').update({ featured }).eq('id', id);
  if (error && /featured/.test(error.message)) throw new Error('Reviews need a database update first: run planner-profiles-v2.sql.');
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
  /** The client approved the itinerary (planner-clients.sql), and the name they gave. */
  approvedAt?: string;
  approvedName?: string;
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
    // The planner previewing their own link doesn't count as the client seeing it.
    if (s.currentUserId !== t.ownerId) {
      l.opens += 1;
      l.openedAt = new Date().toISOString();
      l.firstOpenedAt ??= l.openedAt;
    }
    const owner = s.users.find((u) => u.id === t.ownerId);
    const pro = isPro(owner?.plan);
    const pp = demoProfiles.get(t.ownerId);
    return {
      code,
      clientName: l.clientName,
      approvedAt: l.approvedAt,
      approvedName: l.approvedName,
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
    approved_at?: string | null;
    approved_name?: string | null;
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
    approvedAt: d.approved_at ?? undefined,
    approvedName: d.approved_name ?? undefined,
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
export async function addClientFeedback(
  code: string,
  input: { itemId: string | null; vote?: 1 | -1 | 0; comment?: string; authorName?: string; share?: boolean },
): Promise<void> {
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
        shareOk: !!(comment && input.share && !input.itemId),
      });
    return;
  }
  const args = { code, item: input.itemId, vote: input.vote ?? 0, comment, author: authorName };
  // `share` comes with planner-profiles-v2.sql; before that, send without it.
  let { error } = await supabase.rpc('client_feedback_add', input.share ? { ...args, share: true } : args);
  if (error && input.share && /function|share/.test(error.message)) ({ error } = await supabase.rpc('client_feedback_add', args));
  fail(error);
}

// ---- Sent / seen / approved, options, approval (planner-clients.sql) -------------------------------------

const NEEDS_CLIENTS_SQL = 'This needs a database update first: run planner-clients.sql.';
const failClients = (e: { message: string } | null) => {
  if (!e) return;
  if (/planner_clients|client_id|sent_at|approved_at|client_pick_option|client_approve|kind|schema cache|does not exist/.test(e.message)) throw new Error(NEEDS_CLIENTS_SQL);
  fail(e);
};

export type LinkStatus = { key: 'off' | 'new' | 'sent' | 'seen' | 'approved'; label: string; detail?: string };

const shortAgo = (iso: string) => {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

/** Where a client link stands: not sent yet, sent, seen (and when last), approved. */
export function linkStatus(l: ClientLink): LinkStatus {
  if (l.revoked) return { key: 'off', label: 'Switched off' };
  if (l.approvedAt) return { key: 'approved', label: 'Approved', detail: `${l.approvedName ? `by ${l.approvedName} ` : ''}${shortAgo(l.approvedAt)}` };
  if (l.openedAt) return { key: 'seen', label: 'Seen', detail: `last viewed ${shortAgo(l.openedAt)}${l.opens > 1 ? ` · opened ${l.opens} times` : ''}` };
  if (l.sentAt) return { key: 'sent', label: 'Sent', detail: `${shortAgo(l.sentAt)}, not opened yet` };
  return { key: 'new', label: 'Not sent yet', detail: 'Copy or share the link to send it' };
}

/** The link that says most about a trip: approved first, then the most recently seen, sent, made. */
export function bestLink(links: ClientLink[]): ClientLink | undefined {
  const rank = { approved: 4, seen: 3, sent: 2, new: 1, off: 0 } as const;
  return [...links].sort((a, b) => {
    const r = rank[linkStatus(b).key] - rank[linkStatus(a).key];
    if (r) return r;
    return (b.openedAt ?? b.sentAt ?? b.createdAt).localeCompare(a.openedAt ?? a.sentAt ?? a.createdAt);
  })[0];
}

/** The planner copied or shared the link: it's been sent. Only the first time counts. */
export async function markLinkSent(code: string): Promise<void> {
  if (!supabase) {
    const l = demoLinks.find((x) => x.code === code);
    if (l && !l.sentAt) l.sentAt = new Date().toISOString();
    return;
  }
  const { error } = await supabase.from('client_links').update({ sent_at: new Date().toISOString() }).eq('code', code).is('sent_at', null);
  // Before planner-clients.sql there's nowhere to keep it; sending still works.
  if (error && !/sent_at|schema cache/.test(error.message)) fail(error);
}

/** After changing an approved trip: ask the client to look again (clears the approval). */
export async function clearApproval(code: string): Promise<void> {
  if (!supabase) {
    const l = demoLinks.find((x) => x.code === code);
    if (l) {
      l.approvedAt = undefined;
      l.approvedName = undefined;
      l.feedback = l.feedback.filter((f) => f.kind !== 'approve');
    }
    return;
  }
  const { error } = await supabase.from('client_links').update({ approved_at: null, approved_name: null }).eq('code', code);
  failClients(error);
}

/** The client picks one of a set of options (pick false takes the pick back). */
export async function pickClientOption(code: string, item: ItineraryItem, set: ItineraryItem[], author: string, pick = true): Promise<void> {
  if (!supabase) {
    const l = demoLinks.find((x) => x.code === code && !x.revoked);
    if (!l) throw new Error('This link has been switched off.');
    for (const i of set) {
      const picked = pick && i.id === item.id;
      if (!!i.details.picked === picked) continue;
      const { id: _id, tripId: _t, createdBy: _c, ...rest } = i;
      demoUpdateItem(i.id, { ...rest, details: { ...i.details, picked: picked || undefined } });
    }
    const ids = set.map((i) => i.id);
    l.feedback = l.feedback.filter((f) => !(f.kind === 'pick' && f.itemId && ids.includes(f.itemId)) && !(pick && f.itemId === item.id && !f.comment));
    if (pick)
      l.feedback.unshift({ id: Math.random().toString(36).slice(2), code, itemId: item.id, vote: 1, comment: null, authorName: author.trim() || null, createdAt: new Date().toISOString(), kind: 'pick' });
    return;
  }
  const { error } = await supabase.rpc('client_pick_option', { code, item: item.id, author: author.trim() || null, pick });
  failClients(error);
}

/** The client approves the itinerary (or takes the approval back). */
export async function approveClientTrip(code: string, author: string, approve = true): Promise<void> {
  if (!supabase) {
    const l = demoLinks.find((x) => x.code === code && !x.revoked);
    if (!l) throw new Error('This link has been switched off.');
    l.approvedAt = approve ? new Date().toISOString() : undefined;
    l.approvedName = approve ? author.trim() || undefined : undefined;
    l.feedback = l.feedback.filter((f) => f.kind !== 'approve');
    if (approve)
      l.feedback.unshift({ id: Math.random().toString(36).slice(2), code, itemId: null, vote: null, comment: 'Approved the itinerary', authorName: author.trim() || null, createdAt: l.approvedAt!, kind: 'approve' });
    return;
  }
  const { error } = await supabase.rpc('client_approve', { code, author: author.trim() || null, approve });
  failClients(error);
}

// ---- Clients (planner-clients.sql) ----------------------------------------------------------------------

/** Someone a planner plans trips for. They don't need an account; only the planner sees this. */
export type PlannerClient = { id: string; name: string; email?: string; phone?: string; note?: string; createdAt: string };
export type ClientInput = Omit<PlannerClient, 'id' | 'createdAt'>;

type ClientRow = { id: string; name: string; email: string | null; phone: string | null; note: string | null; created_at: string };
const toClient = (r: ClientRow): PlannerClient => ({
  id: r.id,
  name: r.name,
  email: r.email ?? undefined,
  phone: r.phone ?? undefined,
  note: r.note ?? undefined,
  createdAt: r.created_at,
});
const cleanClient = (c: ClientInput) => ({
  name: c.name.trim().slice(0, 80),
  email: c.email?.trim().toLowerCase().slice(0, 200) || null,
  phone: c.phone?.trim().slice(0, 40) || null,
  note: c.note?.trim().slice(0, 1000) || null,
});

const demoClients: PlannerClient[] = [];

export async function loadClients(): Promise<PlannerClient[]> {
  if (!supabase) return [...demoClients].sort((a, b) => a.name.localeCompare(b.name));
  const { data, error } = await supabase.from('planner_clients').select('*').order('name');
  failClients(error);
  return (data as ClientRow[]).map(toClient);
}

export async function saveClient(input: ClientInput, id?: string): Promise<PlannerClient> {
  const row = cleanClient(input);
  if (!row.name) throw new Error("Add the client's name.");
  if (!supabase) {
    const had = id ? demoClients.find((c) => c.id === id) : undefined;
    const next: PlannerClient = { id: had?.id ?? `cl-${Math.random().toString(36).slice(2, 9)}`, createdAt: had?.createdAt ?? new Date().toISOString(), name: row.name, email: row.email ?? undefined, phone: row.phone ?? undefined, note: row.note ?? undefined };
    if (had) Object.assign(had, next);
    else demoClients.push(next);
    return next;
  }
  const q = id ? supabase.from('planner_clients').update(row).eq('id', id) : supabase.from('planner_clients').insert(row);
  const { data, error } = await q.select('*').single<ClientRow>();
  if (error && /row-level security/.test(error.message)) throw new Error('Clients are part of the Professional plan.');
  failClients(error);
  return toClient(data!);
}

/** Removes a client. Their trips stay; they just aren't marked as theirs any more. */
export async function deleteClient(id: string): Promise<void> {
  if (!supabase) {
    const n = demoClients.findIndex((c) => c.id === id);
    if (n >= 0) demoClients.splice(n, 1);
    return;
  }
  const { error } = await supabase.from('planner_clients').delete().eq('id', id);
  failClients(error);
}

/** Client links and unread feedback for a set of trips, for the Clients pages. */
export async function loadClientActivity(tripIds: string[]): Promise<{ links: ClientLink[]; unread: Record<string, number> }> {
  if (!tripIds.length) return { links: [], unread: {} };
  if (!supabase) {
    const links = demoLinks.filter((l) => tripIds.includes(l.tripId));
    const unread: Record<string, number> = {};
    for (const l of links) unread[l.tripId] = (unread[l.tripId] ?? 0) + l.feedback.filter((f) => !f.seen).length;
    return { links: links.map(({ feedback: _f, ...l }) => l), unread };
  }
  const [links, fresh] = await Promise.all([
    supabase.from('client_links').select('*').in('trip_id', tripIds),
    supabase.from('client_feedback').select('trip_id').in('trip_id', tripIds).is('seen_at', null).limit(2000),
  ]);
  fail(links.error);
  fail(fresh.error);
  const unread: Record<string, number> = {};
  for (const r of (fresh.data ?? []) as { trip_id: string }[]) unread[r.trip_id] = (unread[r.trip_id] ?? 0) + 1;
  return { links: (links.data as LinkRow[]).map(toLink), unread };
}

// ---- "Plan my trip" requests ------------------------------------------------------------------------

export type PlannerInquiry = {
  id: string;
  name: string;
  email: string;
  destination?: string;
  dates?: string;
  travellers?: string;
  budget?: string;
  message?: string;
  createdAt: string;
  seen: boolean;
};
export type InquiryInput = Omit<PlannerInquiry, 'id' | 'createdAt' | 'seen'>;

const demoInquiries: (PlannerInquiry & { plannerId: string })[] = [
  {
    id: 'q1',
    plannerId: 'u-sam',
    name: 'Lena Fischer',
    email: 'lena@example.com',
    destination: 'Iceland and the Faroe Islands',
    dates: 'Late June 2027, 12 days',
    travellers: '2 adults',
    budget: '$$ Mid-range',
    message: 'We love hiking and want a campervan. Is it possible to add the Faroes for a few days?',
    createdAt: '2026-12-13T18:20:00Z',
    seen: false,
  },
];

/** Sends a "Plan my trip" request to a listed planner. No account needed. */
export async function askPlanner(plannerId: string, input: InquiryInput): Promise<void> {
  if (!input.name.trim()) throw new Error('Add your name.');
  if (!/^\S+@\S+\.\S+$/.test(input.email.trim())) throw new Error('Enter a valid email address.');
  if (!supabase) {
    demoInquiries.unshift({ ...input, id: Math.random().toString(36).slice(2), plannerId, createdAt: new Date().toISOString(), seen: false });
    return;
  }
  const { error } = await supabase.rpc('ask_planner', {
    planner: plannerId,
    name: input.name,
    email: input.email,
    destination: input.destination ?? null,
    dates: input.dates ?? null,
    travellers: input.travellers ?? null,
    budget: input.budget ?? null,
    message: input.message ?? null,
  });
  if (error && /ask_planner|schema cache/.test(error.message)) throw new Error("Requests aren't switched on yet. Email the planner instead.");
  fail(error);
}

type InquiryRow = {
  id: string;
  name: string;
  email: string;
  destination: string | null;
  dates: string | null;
  travellers: string | null;
  budget: string | null;
  message: string | null;
  created_at: string;
  seen_at: string | null;
};

/** Your trip requests, newest first. Empty (not an error) before planner-profiles-v2.sql has been run. */
export async function loadInquiries(plannerId: string): Promise<PlannerInquiry[]> {
  if (!supabase) return demoInquiries.filter((q) => q.plannerId === plannerId).map(({ plannerId: _p, ...q }) => q);
  const { data, error } = await supabase.from('planner_inquiries').select('*').eq('planner_id', plannerId).order('created_at', { ascending: false }).limit(200);
  if (error) return [];
  return (data as InquiryRow[]).map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    destination: r.destination ?? undefined,
    dates: r.dates ?? undefined,
    travellers: r.travellers ?? undefined,
    budget: r.budget ?? undefined,
    message: r.message ?? undefined,
    createdAt: r.created_at,
    seen: !!r.seen_at,
  }));
}

export async function markInquiriesSeen(ids: string[]): Promise<void> {
  if (!ids.length) return;
  if (!supabase) {
    for (const q of demoInquiries) if (ids.includes(q.id)) q.seen = true;
    return;
  }
  await supabase.from('planner_inquiries').update({ seen_at: new Date().toISOString() }).in('id', ids);
}
