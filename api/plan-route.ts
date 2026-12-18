/// <reference types="node" />
/**
 * POST /api/plan-route  { prompt: "Two weeks in Italy by train, first time", stops?: [...], today: "2026-12-17" }
 *   Authorization: Bearer <the signed-in traveller's Supabase access token>
 *
 * ✨ Build a route: Claude suggests the cities to visit, in order, with nights in each and how to get between
 * them, not a day-by-day itinerary. With `stops` (the route builder's current route) it changes that route
 * the way they ask ("add a beach stop", "make it 10 nights"), keeping the rest. Nothing is saved here: the
 * route builder (src/app/routes/build.tsx) shows the route to adjust and turns it into a trip.
 *
 * Grounded in Explore → Routes (routes.sql): the most travelled routes through the places they name are given
 * to the model as <popular_routes>. Uses the assistant model (cheap; a route is short) and Travel credits
 * through aiBegin/aiFinish like every AI feature.
 */
import Anthropic from '@anthropic-ai/sdk';

import { aiBegin, aiClient, aiFinish, aiModel, fallbackOptions, MAX_PROMPT, minAskCredits, placesIn, reply, rpc, runClaude, SCOPE_RULES, signedInUser, type Me } from './_ai';

const MODES = ['flight', 'train', 'bus', 'car', 'ferry', 'other'];
const MAX_STOPS = 12;

/** Getting there from home (arrive) and home again (depart). */
const END = {
  type: 'object',
  additionalProperties: false,
  required: ['needed', 'mode', 'place', 'note'],
  properties: { needed: { type: 'boolean' }, mode: { type: 'string', enum: MODES }, place: { type: 'string' }, note: { type: 'string' } },
};

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['off_topic', 'title', 'summary', 'stops', 'legs', 'arrive', 'depart', 'reply', 'followups'],
  properties: {
    off_topic: { type: 'boolean' },
    title: { type: 'string' },
    summary: { type: 'string' },
    stops: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'country', 'nights', 'why'],
        properties: { name: { type: 'string' }, country: { type: 'string' }, nights: { type: 'integer' }, why: { type: 'string' } },
      },
    },
    legs: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['mode', 'note'],
        properties: { mode: { type: 'string', enum: MODES }, note: { type: 'string' } },
      },
    },
    arrive: END,
    depart: END,
    reply: { type: 'string' },
    followups: { type: 'array', items: { type: 'string' } },
  },
};

const SYSTEM = `You plan travel routes for getmethere.travel, a trip planning app. The traveller describes a trip; you suggest the ROUTE: which cities or towns to base themselves in, in a sensible order, and how many nights in each. Not a day-by-day itinerary: no activities, hotels or times.

Route rules:
- stops: the places they sleep, in travel order. Use the common English name of each city or town ("Florence", not "Firenze"; "Kyoto"), and the country's English name. Don't include their home city.
- nights: whole nights in each stop (1 or more). The total should match the trip length they give (a "10 day" trip is about 9 nights), else pick a sensible length. Fewer, longer stops beat rushing: usually 2-4 nights each, 1 night only for a stopover on a long journey.
- Order stops so the journey flows without backtracking, starting near where they'd fly in when that's obvious (a big international airport).
- legs: one for each hop between stops (stops minus one), in order: mode is how most people do it (flight, train, bus, car, ferry, other), note is a few words with a rough time ("2h fast train", "4h drive, scenic coast road").
- arrive: how they get from home to the first stop; depart: from the last stop back home. needed is true whenever they travel from home to the first stop (or from the last stop home), however they go: a road trip from home is needed with mode "car" ("~2h drive"), so the map can show where it starts. needed is false only when they say nothing about where they start and you don't know where they live, or the first stop is in their own home city. place is where they come from or go back to: their home city with its airport code when you know it ("San Diego (SAN)"), else the place they name, else "". note is a few words with a rough time ("~11h flight, nonstop from LAX", "fly home from Nice"). When they say "fly to France", arrive and depart are flights; start and end the route at cities with good airports for that.
- why: one short line on why that stop (under 70 characters).
- When <popular_routes> are given, they are real routes travellers on getmethere took. Lean on them when they fit, and keep their city names so they link up.
- title: short, e.g. "Italy by train: Rome to Venice". summary: one sentence.
- reply: 1-2 friendly sentences on what you suggested, or what you changed.
- followups: 3 short changes they might tap next, in their voice, under 40 characters, specific to this route ("Add a beach stop", "Make it 10 nights", "Skip the flights").

${SCOPE_RULES}
- off_topic: true only when the request isn't about travel at all; then empty title, summary, stops, legs and followups, and reply is one friendly sentence.

Changing a route: when <current_route> is given, return the whole updated route. Change only what they asked for (and what it forces, like nights elsewhere to keep the length); keep every other stop and its nights as they are.`;

type Stop = { name: string; country: string; nights: number; why: string };
type Leg = { mode: string; note: string };
type End = { needed?: boolean; mode?: string; place?: string; note?: string };
type Out = { off_topic?: boolean; title?: string; summary?: string; stops?: Stop[]; legs?: Leg[]; arrive?: End; depart?: End; reply?: string; followups?: unknown[] };

const endOf = (e: End | undefined) => (e?.needed && e.mode && MODES.includes(e.mode) ? { mode: e.mode, place: str(e.place, 80), note: str(e.note, 80) } : null);
type RouteRow = { names: string[]; countries: string[]; nights: number[]; modes: string[]; travellers: number };

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '');

/** The route builder's current route, cleaned (it comes from the browser). */
function currentRoute(raw: unknown): { name: string; country: string; nights: number }[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, MAX_STOPS)
    .map((s) => {
      const o = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
      const n = Number(o.nights);
      return { name: str(o.name, 80), country: str(o.country, 60), nights: Number.isFinite(n) ? Math.min(30, Math.max(0, Math.round(n))) : 2 };
    })
    .filter((s) => s.name);
}

/** The most travelled routes through the places they name, as a short block for the prompt ('' when none). */
async function popularRoutes(me: Me, places: string[]): Promise<string> {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const p of places.slice(0, 4)) {
    const rows =
      (await rpc<RouteRow[]>(me, 'list_routes', { p_city: p.toLowerCase(), p_limit: 5 })) ??
      [];
    const more = rows.length ? [] : ((await rpc<RouteRow[]>(me, 'list_routes', { p_words: [p], p_limit: 5 })) ?? []);
    for (const r of [...rows, ...more]) {
      const line = `${r.names.map((n, i) => (r.nights[i] ? `${n} ${r.nights[i]}n` : n)).join(' → ')} (${r.travellers} travellers${r.modes.some(Boolean) ? `, by ${[...new Set(r.modes.filter(Boolean))].join('/')}` : ''})`;
      if (!seen.has(line)) lines.push(line);
      seen.add(line);
    }
  }
  return lines.length ? `<popular_routes>\n${lines.slice(0, 14).join('\n')}\n</popular_routes>` : '';
}

export async function POST(request: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) return reply({ error: 'The AI route planner isn’t switched on yet.' }, 503);
  const user = await signedInUser((request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''));
  if (!user) return reply({ error: 'Sign in to plan a route with AI.' }, 401);
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const prompt = str(body.prompt, MAX_PROMPT);
  if (prompt.length < 3) return reply({ error: 'Tell me a bit about the trip first.' }, 400);
  const today = typeof body.today === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : new Date().toISOString().slice(0, 10);
  const current = currentRoute(body.stops);
  // What they asked before in this chat (the first is their brief), so a change keeps the trip's spirit.
  const earlier = (Array.isArray(body.earlier) ? body.earlier : [])
    .map((x) => str(x, MAX_PROMPT))
    .filter(Boolean)
    .slice(-6);
  // Route details they set (from, when, how long, getting around, pace, start and end), as firm rules.
  const details = (Array.isArray(body.details) ? body.details : [])
    .map((x) => str(x, 160))
    .filter(Boolean)
    .slice(0, 8);
  const rules = details.length ? `\n\n<route_details>\nFollow these as firm rules:\n${details.map((x) => `- ${x}`).join('\n')}\n</route_details>` : '';

  const model = await aiModel(user, 'assistant');
  const started = await aiBegin(user, 'assistant', minAskCredits(model));
  if ('response' in started) return started.response;
  const run = started.run;
  try {
    const home = [user.homeCity, user.homeAirport].filter(Boolean).join(', ');
    const named = [...new Set([...placesIn(prompt), ...current.map((s) => s.name)])];
    const popular = await popularRoutes(user, named).catch(() => '');
    const route = current.length
      ? `${earlier.length ? `\n\n<earlier_asks>\n${earlier.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n</earlier_asks>` : ''}\n\n<current_route>\n${current.map((s, i) => `${i + 1}. ${s.name}${s.country ? `, ${s.country}` : ''}: ${s.nights} nights`).join('\n')}\n</current_route>\n\nWhat they want changed now:\n${prompt}`
      : `\n\nTheir trip:\n${prompt}`;
    const ask = `${rules}${route}`;
    const message = await runClaude(aiClient('assistant'), {
      model,
      max_tokens: 4000,
      ...fallbackOptions(model),
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: 'user', content: `Today is ${today}.${home ? ` They live in ${home}.` : ''}${popular ? `\n\n${popular}` : ''}${ask}` }],
    });
    if (message.stop_reason === 'refusal') {
      await aiFinish(user, run, 'refused', message);
      return reply({ error: 'I couldn’t plan that one. Try describing the trip differently.' }, 422);
    }
    const text = message.content.find((b) => b.type === 'text');
    const out = JSON.parse(text && text.type === 'text' ? text.text : '{}') as Out;
    if (out.off_topic) {
      const credits = await aiFinish(user, run, 'off_topic', message);
      return reply({ error: str(out.reply, 300) || 'I can only help plan trips. Tell me where you’d like to go!', offTopic: true, credits }, 422);
    }
    const stops = (out.stops ?? [])
      .slice(0, MAX_STOPS)
      .map((s) => ({ name: str(s.name, 80), country: str(s.country, 60), nights: Math.min(30, Math.max(1, Math.round(Number(s.nights) || 1))), why: str(s.why, 120) }))
      .filter((s) => s.name);
    if (!stops.length) {
      await aiFinish(user, run, 'error', message);
      return reply({ error: 'The route came back empty. Please try again.' }, 502);
    }
    const legs = stops.slice(1).map((_, i) => {
      const l = out.legs?.[i];
      return { mode: l && MODES.includes(l.mode) ? l.mode : '', note: str(l?.note, 80) };
    });
    const followups = (out.followups ?? []).filter((f): f is string => typeof f === 'string').map((f) => f.trim().slice(0, 60)).filter(Boolean).slice(0, 3);
    const title = str(out.title, 120) || 'My route';
    const { used, left } = await aiFinish(user, run, 'ok', message, { note: `Route: ${title}` });
    return reply({
      title,
      summary: str(out.summary, 300),
      stops,
      legs,
      arrive: endOf(out.arrive),
      depart: endOf(out.depart),
      reply: str(out.reply, 600) || 'Here’s a route. Tell me what to change.',
      followups,
      credits: { used, left: left ?? Math.max(run.available - used, 0) },
    });
  } catch (e) {
    await aiFinish(user, run, 'error').catch(() => undefined);
    if (e instanceof Anthropic.RateLimitError) return reply({ error: 'Lots of routes being planned right now. Try again in a minute.' }, 429);
    if (e instanceof Anthropic.APIConnectionTimeoutError) return reply({ error: 'That took too long. Please try again.' }, 504);
    return reply({ error: 'The route planner hit a problem. Please try again.' }, 502);
  }
}
