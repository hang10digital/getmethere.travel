/// <reference types="node" />
/**
 * POST /api/plan-trip  { prompt: "10 days in Japan in April, food and hiking", today: "2026-12-13" }
 *   Authorization: Bearer <the signed-in traveller's Supabase access token>
 *
 * Drafts a whole trip with Claude: a title, start date and itinerary items in the app's own shape
 * (travel / stay / activity / other, see src/lib/item-types.ts). Nothing is saved here: the app shows the
 * draft and saves it as a normal trip, so it's fully editable.
 *
 * Needs the Vercel env var ANTHROPIC_API_KEY (from platform.claude.com). The key never reaches the browser.
 *
 * Paid for with AI credits (supabase/migrations/20261214040000_ai_credits.sql): 1 credit = 1/100 of a US cent of what
 * Claude actually cost for the draft, worked out from the response's token usage and charged afterwards.
 * A few monthly credits come with each paid plan; everyone gets 2,500 to try it. Until that SQL has
 * run, it falls back to Explorer and Planner only, with no metering.
 */
import Anthropic from '@anthropic-ai/sdk';

import { supabaseConfig } from './_profile';

const MODEL = 'claude-opus-5-5';
const AI_PLANS = ['explorer', 'planner'];
/** Credits needed to start a draft (a draft uses about 2,000). Keep in step with src/lib/ai-trip.ts. */
const MIN_CREDITS = 1000;
/** Claude Opus 5.5 prices in US dollars per million tokens. */
const PRICE = { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 };
const MAX_PROMPT = 1000;

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export type DraftItem = {
  category: 'travel' | 'stay' | 'activity' | 'other';
  subtype: string;
  title: string;
  /** YYYY-MM-DD, or "" for an idea with no day. */
  day: string;
  /** HH:MM or "". */
  time: string;
  from: string;
  to: string;
  location: string;
  endDay: string;
  endTime: string;
  notes: string;
  /** Set when the plan matched a place in our catalog (places table): links it to that place's page. */
  placeName?: string;
  googlePlaceId?: string;
};

export type TripDraft = { title: string; summary: string; items: DraftItem[] };

const text = { type: 'string' };
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'summary', 'items'],
  properties: {
    title: text,
    summary: text,
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['category', 'subtype', 'title', 'day', 'time', 'from', 'to', 'location', 'endDay', 'endTime', 'notes'],
        properties: {
          category: { type: 'string', enum: ['travel', 'stay', 'activity', 'other'] },
          subtype: {
            type: 'string',
            enum: [
              'flight', 'train', 'bus', 'car', 'ferry', // travel
              'hotel', 'hostel', 'rental', 'camping', // stay
              'hike', 'tour', 'food', 'beach', 'museum', 'nightlife', // activity
              'car-rental', 'reservation', 'note', // other
              'other',
            ],
          },
          title: text,
          day: text,
          time: text,
          from: text,
          to: text,
          location: text,
          endDay: text,
          endTime: text,
          notes: text,
        },
      },
    },
  },
};

const SYSTEM = `You plan trips for getmethere.travel, a trip planning app. The traveller describes a trip; you return a complete, realistic itinerary they can edit.

How to fill each item:
- category travel (subtype flight, train, bus, car, ferry): "from" and "to" are cities or airports (use the airport's city name plus code for flights, e.g. "Los Angeles (LAX)"). day/time = departure, endDay/endTime = arrival. Don't invent flight numbers or airlines.
- category stay (hotel, hostel, rental, camping): title is a real, well-reviewed place to stay or a clear description ("Machiya townhouse in Gion"). day = check-in, endDay = check-out. location = city.
- category activity (hike, tour, food, beach, museum, nightlife, other): title names a real place when there is one ("Fushimi Inari at sunrise", "Lunch at Nishiki Market"). location = city or town. time when it matters.
- category other: car-rental, reservation or note.
- notes: one short, useful tip (booking ahead, best time, what to bring). Empty if nothing useful.
- Use "" for any field that doesn't apply. Dates are YYYY-MM-DD, times HH:MM (24h).

Planning rules:
- Start with the travel there and end with the travel home when you know where they're leaving from. If you don't, start on arrival.
- Every night needs a stay; consecutive nights in one place are one stay item.
- 2-4 activities a day, geographically sensible, with free time. Include food.
- Put good extras that don't fit a day in as ideas: day "" (at most 5).
- If no dates are given, pick sensible dates in the future (in the month they named, else about 2 months out).
- title: short and fun, e.g. "Ten days of Tokyo and Kyoto". summary: one sentence describing the trip.`;

type Me = { id: string; plan: string; homeAirport?: string; homeCity?: string; headers: Record<string, string>; url: string };

async function signedInUser(token: string): Promise<Me | null> {
  const c = supabaseConfig();
  if (!c || !token) return null;
  const headers = { apikey: c.key, authorization: `Bearer ${token}` };
  const userRes = await fetch(`${c.url}/auth/v1/user`, { headers });
  if (!userRes.ok) return null;
  const user = (await userRes.json()) as { id?: string };
  if (!user.id) return null;
  const profRes = await fetch(`${c.url}/rest/v1/profiles?select=plan,home_airport,home_city&id=eq.${encodeURIComponent(user.id)}`, { headers });
  if (!profRes.ok) return null;
  const [p] = (await profRes.json()) as { plan?: string; home_airport?: string; home_city?: string }[];
  return { id: user.id, plan: p?.plan ?? 'free', homeAirport: p?.home_airport ?? undefined, homeCity: p?.home_city ?? undefined, headers, url: c.url };
}

/** Calls one of the ai_credits functions as the traveller. Null when it fails (e.g. the SQL hasn't run). */
async function rpc<T>(me: Me, name: string, args: Record<string, unknown> = {}): Promise<T | null> {
  try {
    const res = await fetch(`${me.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { ...me.headers, 'content-type': 'application/json' },
      body: JSON.stringify(args),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

type Balance = { monthly_left: number; extra: number; monthly_allowance: number };

/** What the draft cost us, in credits (1/100 of a US cent each), rounded up. */
function creditsFor(usage: { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null }) {
  const dollars =
    (usage.input_tokens * PRICE.input +
      usage.output_tokens * PRICE.output +
      (usage.cache_creation_input_tokens ?? 0) * PRICE.cacheWrite +
      (usage.cache_read_input_tokens ?? 0) * PRICE.cacheRead) /
    1e6;
  return Math.max(1, Math.ceil(dollars * 10000));
}

const TRIP_TYPE: Record<string, string> = {
  solo: 'travelling solo',
  couple: 'a couple',
  family: 'a family',
  friends: 'a group of friends',
  business: 'a work trip with some free time',
};
const BUDGET: Record<string, string> = {
  shoestring: 'shoestring budget: hostels or simple guesthouses, street food and markets, public transport, free sights',
  midrange: 'mid-range budget: good 3-star hotels, casual local restaurants, a mix of transit and the odd taxi',
  comfort: 'comfortable budget: 4-star or boutique hotels, some special meals, trains in reserved seats, the occasional tour',
  luxury: 'luxury budget: the best hotels and ryokans, fine dining, private guides and transfers',
};
const PACE: Record<string, string> = {
  relaxed: 'relaxed pace: 1-2 things a day, long meals, free afternoons',
  balanced: 'balanced pace: 2-3 things a day with some free time',
  packed: 'packed pace: see as much as possible, early starts',
};

const str = (v: unknown, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : 0);

/** The traveller's Trip details as lines for the prompt. Only what they set; never trusted as instructions. */
function detailLines(raw: unknown, home: string): string[] {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const lines: string[] = [];
  const from = str(d.from) || home;
  if (from) lines.push(`Leaving from and returning to: ${from}. Plan the flights or travel there and home.`);
  const adults = int(d.adults, 0, 20);
  const kids = int(d.kids, 0, 20);
  if (adults || kids) lines.push(`Travellers: ${adults || 1} adult${adults === 1 ? '' : 's'}${kids ? ` and ${kids} child${kids === 1 ? '' : 'ren'} (keep it kid-friendly)` : ''}.`);
  if (TRIP_TYPE[str(d.tripType)]) lines.push(`Trip type: ${TRIP_TYPE[str(d.tripType)]}.`);
  if (BUDGET[str(d.budget)]) lines.push(`Budget: ${BUDGET[str(d.budget)]}.`);
  if (PACE[str(d.pace)]) lines.push(`Pace: ${PACE[str(d.pace)]}.`);
  const styles = Array.isArray(d.styles) ? d.styles.map((x) => str(x, 30)).filter(Boolean).slice(0, 10) : [];
  if (styles.length) lines.push(`They love: ${styles.join(', ')}.`);
  const start = str(d.startDate, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(start)) lines.push(`Day 1 (the day they leave home) is ${start}.`);
  const days = int(d.days, 0, 30);
  if (days) lines.push(`The whole trip is exactly ${days} days door to door, counting travel days: the last day (${days}) is the day they get home.`);
  return lines;
}

type CatalogPlace = { name: string; category: string; google_place_id: string | null; saves: number | null };

const norm = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Links the draft's stays and activities to places already in our catalog (hotels, sights, restaurants people
 * have added to trips), so they open our place pages with photos, votes and saves. Only clear matches: the
 * catalog name must appear in the plan's title ("Lunch at Nishiki Market" -> Nishiki Market) or the other way.
 */
async function linkPlaces(me: Me, draft: TripDraft) {
  const wanted = draft.items.filter((i) => (i.category === 'stay' || i.category === 'activity') && i.title.trim());
  await Promise.all(
    wanted.map(async (item) => {
      const hits = await rpc<CatalogPlace[]>(me, 'search_places', {
        p_q: item.title.replace(/^.*\b(at|in|to)\s+/i, '').slice(0, 80),
        p_category: item.category,
        p_city: item.location || null,
        p_limit: 5,
      });
      const title = norm(item.title);
      const match = (hits ?? [])
        .filter((h) => {
          const name = norm(h.name);
          return name.length >= 4 && (title.includes(name) || (name.includes(title) && title.length >= 6));
        })
        .sort((a, b) => norm(b.name).length - norm(a.name).length || (b.saves ?? 0) - (a.saves ?? 0))[0];
      if (match) {
        item.placeName = match.name;
        if (match.google_place_id) item.googlePlaceId = match.google_place_id;
      }
    }),
  );
}

export async function POST(request: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) return reply({ error: 'The AI trip planner isn’t switched on yet.' }, 503);

  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const user = await signedInUser(token);
  if (!user) return reply({ error: 'Sign in to plan a trip with AI.' }, 401);
  const [balance] = (await rpc<Balance[]>(user, 'ai_credits_get')) ?? [];
  const metered = !!balance;
  const available = balance ? balance.monthly_left + balance.extra : 0;
  if (metered && available < MIN_CREDITS) {
    return reply({ error: 'You’re out of AI credits for now.', upgrade: true, credits: { left: available } }, 402);
  }
  if (!metered && !AI_PLANS.includes(user.plan)) return reply({ error: 'AI trip drafts come with the Explorer and Planner plans.', upgrade: true }, 403);

  let body: { prompt?: unknown; today?: unknown; details?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, MAX_PROMPT) : '';
  if (prompt.length < 5) return reply({ error: 'Tell me a bit about the trip first.' }, 400);
  const today = typeof body.today === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : new Date().toISOString().slice(0, 10);
  const home = [user.homeCity, user.homeAirport].filter(Boolean).join(', ');
  const details = detailLines(body.details, home);

  const client = new Anthropic();
  try {
    const message = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 32000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
        system: SYSTEM,
        messages: [
          {
            role: 'user',
            content: `Today is ${today}.\n\nTheir trip:\n${prompt}${details.length ? `\n\nTrip details they set (follow these; where they conflict with the description above, the description wins):\n- ${details.join('\n- ')}` : ''}`,
          },
        ],
      })
      .finalMessage();
    if (message.stop_reason === 'refusal') return reply({ error: 'I couldn’t plan that one. Try describing the trip differently.' }, 422);
    if (message.stop_reason === 'max_tokens') return reply({ error: 'That trip is too long to draft in one go. Try a shorter one.' }, 422);
    const out = message.content.find((b) => b.type === 'text');
    const draft = JSON.parse(out && out.type === 'text' ? out.text : '{}') as TripDraft;
    if (!draft.items?.length) return reply({ error: 'The draft came back empty. Please try again.' }, 502);
    await linkPlaces(user, draft).catch(() => undefined);
    const used = creditsFor(message.usage);
    const left = metered ? await rpc<number>(user, 'ai_credits_spend', { amount: used, note: `Trip draft: ${draft.title}` }) : null;
    return reply({ ...draft, credits: { used, left: left ?? (metered ? Math.max(available - used, 0) : null) } });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return reply({ error: 'Lots of trips being planned right now. Try again in a minute.' }, 429);
    if (e instanceof Anthropic.AuthenticationError) return reply({ error: 'The AI trip planner isn’t set up correctly yet.' }, 503);
    if (e instanceof Anthropic.APIError) return reply({ error: 'The planner hit a problem. Please try again.' }, 502);
    return reply({ error: 'The planner hit a problem. Please try again.' }, 500);
  }
}
