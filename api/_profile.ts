/// <reference types="node" />
/**
 * Shared by api/profile-card.ts and api/profile-page.ts: reads a traveller's public profile straight from
 * Supabase's REST API with the publishable (anon) key, so it sees exactly what a signed-out visitor may see.
 *
 * Only profiles set to Public (profiles.profile_visibility, public-profiles.sql) are returned. Anything
 * else, including before that SQL has run, gives null and the callers fall back to the site's own card.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Config = { url: string; key: string };
let config: Config | null | undefined;

/**
 * The Supabase URL and publishable key: Vercel env vars when set, else the repo's .env (the same values the
 * web app is built with; vercel.json includes the file with these functions).
 */
export function supabaseConfig(): Config | null {
  if (config !== undefined) return config;
  let url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
  let key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
  if (!url || !key) {
    try {
      const text = readFileSync(join(process.cwd(), '.env'), 'utf8');
      const get = (name: string) => text.match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1]?.trim().replace(/^["']|["']$/g, '') ?? '';
      url ||= get('EXPO_PUBLIC_SUPABASE_URL');
      key ||= get('EXPO_PUBLIC_SUPABASE_ANON_KEY');
    } catch {
      // No .env in this deployment.
    }
  }
  config = url && key ? { url: url.replace(/\/$/, ''), key } : null;
  return config;
}

async function rest<T>(path: string, headers: Record<string, string> = {}): Promise<{ data: T | null; res: Response | null }> {
  const c = supabaseConfig();
  if (!c) return { data: null, res: null };
  try {
    const res = await fetch(`${c.url}/rest/v1/${path}`, { headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, ...headers } });
    if (!res.ok) return { data: null, res };
    return { data: (await res.json()) as T, res };
  } catch {
    return { data: null, res: null };
  }
}

async function rpc<T>(name: string, body: object): Promise<{ data: T | null }> {
  const c = supabaseConfig();
  if (!c) return { data: null };
  try {
    const res = await fetch(`${c.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return { data: null };
    return { data: (await res.json()) as T };
  } catch {
    return { data: null };
  }
}

export type PublicTrip = { id: string; title: string; cover_url: string | null; start_date: string | null; end_date: string | null; like_count: number };
export type PublicProfile = {
  id: string;
  name: string;
  username: string | null;
  home_city: string | null;
  avatar_url: string | null;
  bio: string | null;
  countries_visited: string[] | null;
  show_upcoming_trips: boolean | null;
  trips: PublicTrip[];
  followers: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A Public profile by handle or id, with its public trips (newest first) and follower count. */
export async function publicProfile(handleOrId: string): Promise<PublicProfile | null> {
  const who = handleOrId.trim().replace(/^@/, '').toLowerCase();
  if (!who || who.length > 64) return null;
  const filter = UUID.test(who) ? `id=eq.${who}` : /^[a-z0-9_]+$/.test(who) ? `username=eq.${who}` : null;
  if (!filter) return null;
  // Card columns from the table; bio, countries and the upcoming-trips switch from profiles_for(), which
  // applies the privacy setting (scraper-lockdown.sql). Before that SQL has run, the table still has them all.
  type Row = Omit<PublicProfile, 'trips' | 'followers'> & { profile_visibility: string | null };
  const { data: cards } = await rest<Row[]>(`profiles?select=id,name,username,home_city,avatar_url,profile_visibility&${filter}&limit=1`);
  const card = cards?.[0];
  if (!card || card.profile_visibility !== 'public') return null;
  const details =
    (await rpc<Row[]>('profiles_for', { p_ids: [card.id] })).data?.[0] ??
    (await rest<Row[]>(`profiles?select=bio,countries_visited,show_upcoming_trips&id=eq.${card.id}&limit=1`)).data?.[0];
  const p: Row = {
    ...card,
    bio: details?.bio ?? null,
    countries_visited: details?.countries_visited ?? null,
    show_upcoming_trips: details?.show_upcoming_trips ?? null,
  };
  const [owned, joined, follows] = await Promise.all([
    rest<PublicTrip[]>(`trips?select=id,title,cover_url,start_date,end_date,like_count&owner_id=eq.${p.id}&visibility=eq.public&order=created_at.desc&limit=100`),
    rest<{ trip_id: string }[]>(`trip_members?select=trip_id&user_id=eq.${p.id}&limit=100`),
    rest<unknown[]>(`follows?select=follower_id&followee_id=eq.${p.id}`, { Prefer: 'count=exact', Range: '0-0' }),
  ]);
  let trips = owned.data ?? [];
  const joinedIds = (joined.data ?? []).map((j) => j.trip_id).filter((id) => UUID.test(id) && !trips.some((t) => t.id === id));
  if (joinedIds.length) {
    const more = await rest<PublicTrip[]>(`trips?select=id,title,cover_url,start_date,end_date,like_count&id=in.(${joinedIds.join(',')})&visibility=eq.public`);
    trips = [...trips, ...(more.data ?? [])];
  }
  const today = new Date().toISOString().slice(0, 10);
  if (p.show_upcoming_trips === false) trips = trips.filter((t) => t.start_date && t.start_date <= today);
  const range = follows.res?.headers.get('content-range') ?? '';
  const followers = Number(range.split('/')[1]) || 0;
  const { profile_visibility: _v, ...rest_ } = p;
  void _v;
  return { ...rest_, trips, followers };
}

// ---------- Pictures ----------

/** Same order as ILLUSTRATIONS in src/lib/avatars.ts: the default picture is picked from the user id with it. */
const ILLUSTRATIONS = [
  'plane', 'beach', 'mountains', 'balloon', 'compass', 'camera', 'suitcase', 'surf', 'desert', 'aurora', 'lighthouse', 'sailboat',
  'camping', 'city', 'train', 'globe', 'pin', 'island', 'volcano', 'snow', 'cablecar', 'ferris', 'forest', 'passport',
];

function defaultIllustration(userId: string): string {
  let h = 0;
  for (const c of userId) h = (h * 33 + c.charCodeAt(0)) | 0;
  return ILLUSTRATIONS[Math.abs(h) % ILLUSTRATIONS.length];
}

/** Something an <img> in the card can load: the uploaded photo's URL, or a bundled illustration as a data URL. */
export function avatarImage(avatarUrl: string | null, userId: string): string | null {
  if (avatarUrl && /^https:\/\//.test(avatarUrl)) return avatarUrl;
  const name = avatarUrl?.startsWith('lib:') ? avatarUrl.slice(4) : defaultIllustration(userId);
  if (!ILLUSTRATIONS.includes(name)) return null;
  try {
    return `data:image/png;base64,${readFileSync(join(process.cwd(), 'assets', 'avatars', `${name}.png`)).toString('base64')}`;
  } catch {
    return null;
  }
}

export function font(file: string): ArrayBuffer | null {
  try {
    const b = readFileSync(join(process.cwd(), 'api', '_assets', file));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  } catch {
    return null;
  }
}

/** Same gradients as CoverGradients in src/constants/theme.ts, picked the same way. */
export function gradientFor(id: string): [string, string] {
  const G: [string, string][] = [
    ['#0E9F8B', '#0B5D73'],
    ['#F08A5D', '#B83B5E'],
    ['#4F7CAC', '#2E3F6E'],
    ['#E9B949', '#D9622B'],
    ['#6A9C78', '#2F5D50'],
    ['#9B6FCF', '#4B3A8C'],
  ];
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return G[Math.abs(h) % G.length];
}
