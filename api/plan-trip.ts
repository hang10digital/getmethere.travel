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
 * Only Explorer and Planner plans can use it (src/lib/plans.ts), checked here against the traveller's
 * profile, read with their own token so they can't claim another plan.
 */
import Anthropic from '@anthropic-ai/sdk';

import { supabaseConfig } from './_profile';

const MODEL = 'claude-opus-5-5';
const AI_PLANS = ['explorer', 'planner'];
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

async function signedInUser(token: string): Promise<{ id: string; plan: string; homeAirport?: string; homeCity?: string } | null> {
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
  return { id: user.id, plan: p?.plan ?? 'free', homeAirport: p?.home_airport ?? undefined, homeCity: p?.home_city ?? undefined };
}

export async function POST(request: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) return reply({ error: 'The AI trip planner isn’t switched on yet.' }, 503);

  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const user = await signedInUser(token);
  if (!user) return reply({ error: 'Sign in to plan a trip with AI.' }, 401);
  if (!AI_PLANS.includes(user.plan)) return reply({ error: 'AI trip drafts come with the Explorer and Planner plans.', upgrade: true }, 403);

  let body: { prompt?: unknown; today?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, MAX_PROMPT) : '';
  if (prompt.length < 5) return reply({ error: 'Tell me a bit about the trip first.' }, 400);
  const today = typeof body.today === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : new Date().toISOString().slice(0, 10);
  const home = [user.homeCity, user.homeAirport].filter(Boolean).join(', ');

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
            content: `Today is ${today}.${home ? ` The traveller's home is ${home} (use it as the starting point unless they say otherwise).` : ''}\n\nTheir trip:\n${prompt}`,
          },
        ],
      })
      .finalMessage();
    if (message.stop_reason === 'refusal') return reply({ error: 'I couldn’t plan that one. Try describing the trip differently.' }, 422);
    if (message.stop_reason === 'max_tokens') return reply({ error: 'That trip is too long to draft in one go. Try a shorter one.' }, 422);
    const out = message.content.find((b) => b.type === 'text');
    const draft = JSON.parse(out && out.type === 'text' ? out.text : '{}') as TripDraft;
    if (!draft.items?.length) return reply({ error: 'The draft came back empty. Please try again.' }, 502);
    return reply(draft);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return reply({ error: 'Lots of trips being planned right now. Try again in a minute.' }, 429);
    if (e instanceof Anthropic.AuthenticationError) return reply({ error: 'The AI trip planner isn’t set up correctly yet.' }, 503);
    if (e instanceof Anthropic.APIError) return reply({ error: 'The planner hit a problem. Please try again.' }, 502);
    return reply({ error: 'The planner hit a problem. Please try again.' }, 500);
  }
}
