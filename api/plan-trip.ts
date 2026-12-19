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
 * Paid for with Travel credits (supabase/migrations/20261214040000_ai_credits.sql): 1 credit = 1/100 of a US cent of what
 * Claude actually cost for the draft, worked out from the response's token usage. aiBegin (ai-guard.sql) sets
 * credits aside first and enforces the rate limits; aiFinish settles the real cost. Off-topic asks are turned
 * down by the model (SCOPE_RULES) and cost nothing for the first few a day.
 */
import Anthropic from '@anthropic-ai/sdk';

import { fillFlights, flightPrefs, groundProblems, MAX_DRAFT_SEARCHES, type FillResult } from './_draft-flights';
import { fillStayPrices } from './_draft-stays';
import { aiBegin, aiClient, aiFinish, aiModel, creditsFor, friendLine, runClaude, communityPicks, fallbackOptions, detailLines, familyLine, ITEM_RULES, ITEM_SCHEMA, linkPlaces, MAX_PROMPT, recordCandidates, minDraftCredits, placesIn, reply, rest, SCOPE_RULES, signedInUser, type AiRun, type ChatTurn, type DraftItem, type Me, type TripDraft } from './_ai';

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['off_topic', 'title', 'summary', 'items', 'reply', 'followups', 'travellers'],
  properties: {
    off_topic: { type: 'boolean' },
    travellers: { type: 'integer' },
    title: { type: 'string' },
    summary: { type: 'string' },
    items: { type: 'array', items: ITEM_SCHEMA },
    reply: { type: 'string' },
    followups: { type: 'array', items: { type: 'string' } },
  },
};

const SYSTEM = `You plan trips for getmethere.travel, a trip planning app. The traveller describes a trip; you return a complete, realistic itinerary they can edit.

${ITEM_RULES}

Planning rules:
- Start with the travel there and end with the travel home when you know where they're leaving from. If you don't, start on arrival.
- Trip length: "10 days", "a week" or "a long weekend" is the whole trip, door to door, from the first plan to the last, travel days included, unless they say otherwise (e.g. "10 days on the ground"). Count the calendar days before you answer.
- Every night needs a place to sleep: a stay, or an overnight flight, train or ferry. One stay's check-out day is the next stay's check-in day, with no gaps and no overlaps, and no stay runs past the day they go home. Consecutive nights in one place are one stay item.
- Whenever they change town, add the journey (flight, train, bus, drive or ferry) with realistic times, so no plan is in a town they have no way to reach. Nothing starts before they arrive: allow 1-2 hours after landing to reach town, and leave 2-3 hours before a flight.
- 2-4 activities a day, geographically sensible, with free time. Include food.
- A hire car needs its pick-up and its drop-off (end day and end time).
- Put good extras that don't fit a day in as ideas: day "" (at most 5).
- If no dates are given, pick sensible dates in the future (in the month they named, else about 2 months out).
- title: short and fun, e.g. "Ten days of Tokyo and Kyoto". summary: one sentence describing the trip.
- reply: a short chat message to them (1-3 sentences, plain text). For a new draft, say what you planned and offer to change it. When they ask for a change to the current draft, say what you changed.
- travellers: how many people are going, counting them: the Trip details' travellers, plus anyone their message brings along ("with my friend Crystal" = 2, "me, my wife and two kids" = 4). 1 when nothing says. Flights are priced for this many.
- followups: 3 short changes they might tap to ask for next, in their voice, under 45 characters each and specific to this trip, e.g. "Swap day 3 for a beach day", "Cheaper hotel in Kyoto", "Add a cooking class".

${SCOPE_RULES}
- off_topic: true only when the request isn't about a trip at all (see above); then title and summary "", no items, no followups, and reply is the one friendly sentence. A trip with odd or unusual wishes is still a trip: plan it.

Changing a draft: when a <current_draft> is given, return the whole updated trip. Change only what they asked for (and what that change forces, like a stay's dates); keep every other plan exactly as it is, same title, day and time. What they ask for now wins over the trip details and the original description.`;

const MAX_CHAT = 16;

/** Where their past trips went (newest first, up to 20 places), so a new draft can skip what they've done. */
async function pastPlaces(user: Parameters<typeof rest>[0], today: string): Promise<string> {
  const rows = await rest<{ destination: string | null; title: string }[]>(
    user,
    `trips?select=destination,title&owner_id=eq.${encodeURIComponent(user.id)}&end_date=lt.${today}&order=end_date.desc&limit=40`,
  );
  const names = [...new Set((rows ?? []).map((t) => (t.destination ?? '').split(',')[0].trim()).filter((d) => d.length >= 2))];
  return names.slice(0, 20).join(', ');
}
const MAX_TURN = 1000;
/** Most plans a draft being changed can have, and the most text in each field we pass back to the model. */
const MAX_DRAFT_ITEMS = 120;
const MAX_DETAILS_JSON = 8000;

const s = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
/** A plan from the app's draft, cut to the fields and lengths the model needs (the draft comes from the browser). */
function cleanItem(raw: unknown): DraftItem {
  const i = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    category: (['travel', 'stay', 'activity', 'other'].includes(i.category as string) ? i.category : 'other') as DraftItem['category'],
    subtype: s(i.subtype, 20),
    title: s(i.title, 160),
    day: s(i.day, 10),
    time: s(i.time, 5),
    from: s(i.from, 160),
    to: s(i.to, 160),
    location: s(i.location, 160),
    endDay: s(i.endDay, 10),
    endTime: s(i.endTime, 5),
    notes: s(i.notes, 300),
  };
}

export async function POST(request: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) return reply({ error: 'The AI trip planner isn’t switched on yet.' }, 503);

  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const user = await signedInUser(token);
  if (!user) return reply({ error: 'Sign in to plan a trip with AI.' }, 401);
  let body: Body;
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, MAX_PROMPT) : '';
  if (prompt.length < 5) return reply({ error: 'Tell me a bit about the trip first.' }, 400);
  if (body.details !== undefined && JSON.stringify(body.details).length > MAX_DETAILS_JSON) return reply({ error: 'Those trip details are too long.' }, 400);
  if (body.revise && (typeof body.revise.message !== 'string' || !body.revise.message.trim() || !Array.isArray(body.revise.draft?.items))) {
    return reply({ error: 'Say what you’d like to change.' }, 400);
  }
  // A whole new draft uses the drafts model; a change to a draft uses the (cheaper) assistant model.
  const kind = body.revise ? 'change' : 'draft';
  const model = await aiModel(user, body.revise ? 'assistant' : 'draft');
  // Checks the limits and sets the credits a draft needs to start (about half a typical one, the same number
  // the app checks) aside, so several requests at once can't run past the balance (ai-guard.sql).
  const started = await aiBegin(user, kind, minDraftCredits(model));
  if ('response' in started) return started.response;
  const run = started.run;
  try {
    return await draftTrip(user, run, model, prompt, body);
  } catch (e) {
    await aiFinish(user, run, 'error').catch(() => undefined);
    if (e instanceof Anthropic.RateLimitError) return reply({ error: 'Lots of trips being planned right now. Try again in a minute.' }, 429);
    if (e instanceof Anthropic.AuthenticationError) return reply({ error: 'The AI trip planner isn’t set up correctly yet.' }, 503);
    if (e instanceof Anthropic.APIConnectionTimeoutError) return reply({ error: 'That took too long. Try a shorter trip or try again.' }, 504);
    return reply({ error: 'The planner hit a problem. Please try again.' }, 502);
  }
}

type Body = { prompt?: unknown; today?: unknown; details?: unknown; revise?: { draft?: Partial<TripDraft>; message?: unknown } };

async function draftTrip(user: Me, run: AiRun, model: string, prompt: string, body: Body): Promise<Response> {
  const today = typeof body.today === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : new Date().toISOString().slice(0, 10);
  const home = [user.homeCity, user.homeAirport].filter(Boolean).join(', ');
  const details = detailLines(body.details, home);
  const friends = await friendLine(user, body.details).catch(() => '');
  if (friends) details.push(friends);
  const family = await familyLine(user, body.details, today).catch(() => '');
  if (family) details.push(family);
  const set = body.details && typeof body.details === 'object' ? (body.details as { destinations?: unknown }).destinations : undefined;
  const wanted = Array.isArray(set) && set.length ? set.filter((x): x is string => typeof x === 'string') : placesIn(prompt);
  const [picks, been] = await Promise.all([communityPicks(user, wanted), pastPlaces(user, today)]);
  if (been && !body.revise) details.push(`Places they've already been on past trips: ${been}. Lean towards things new to them there; still go back if they ask for it.`);

  // Refining an earlier draft: the draft as it stands, the chat so far and what they want changed.
  const current = body.revise?.draft;
  const ask = typeof body.revise?.message === 'string' ? body.revise.message.trim().slice(0, MAX_TURN) : '';
  const chat: ChatTurn[] = (Array.isArray(current?.chat) ? current.chat : [])
    .filter((t): t is ChatTurn => !!t && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string')
    .slice(-MAX_CHAT)
    .map((t) => ({ role: t.role, content: t.content.slice(0, MAX_TURN) }));
  const revising = current && ask
    ? `\n\n<current_draft>\n${JSON.stringify({ title: s(current.title, 120), summary: s(current.summary, 300), items: (current.items ?? []).slice(0, MAX_DRAFT_ITEMS).map(cleanItem) })}\n</current_draft>${
        chat.length ? `\n\n<chat_so_far>\n${chat.map((t) => `${t.role === 'user' ? 'Them' : 'You'}: ${t.content}`).join('\n')}\n</chat_so_far>` : ''
      }\n\nWhat they want changed now:\n${ask}`
    : '';

  const client = aiClient(run.kind);
  {
    // Whole trips can be long (3 weeks is ~100 plans), so the cap is generous; it's still the most one draft can cost.
    const message = await runClaude(client, {
        model,
        max_tokens: 32000,
        ...fallbackOptions(model),
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
        system: SYSTEM,
        messages: [
          {
            role: 'user',
            content: `Today is ${today}.\n\nTheir trip:\n${prompt}${details.length ? `\n\nTrip details they set (follow these; where they conflict with the description above, the description wins):\n- ${details.join('\n- ')}` : ''}${picks ? `\n\n${picks}` : ''}${revising}`,
          },
        ],
      });
    if (message.stop_reason === 'refusal') {
      await aiFinish(user, run, 'refused', message);
      return reply({ error: 'I couldn’t plan that one. Try describing the trip differently.' }, 422);
    }
    if (message.stop_reason === 'max_tokens') {
      // They got nothing back, so charge at most a typical draft (what was set aside), not the whole cost.
      await aiFinish(user, run, 'ok', message, { charge: Math.min(creditsFor(message.usage, message.model), minDraftCredits(model) * 2), note: 'Trip draft (too long)' });
      return reply({ error: 'That trip is too long to draft in one go. Try a shorter one.' }, 422);
    }
    const out = message.content.find((b) => b.type === 'text');
    const parsed = JSON.parse(out && out.type === 'text' ? out.text : '{}') as TripDraft & { reply?: string; followups?: unknown[]; off_topic?: boolean; travellers?: number };
    const startedAt = Date.now();
    if (parsed.off_topic) {
      const credits = await aiFinish(user, run, 'off_topic', message);
      const said = (parsed.reply ?? '').trim().slice(0, 300) || 'I can only help plan trips. Tell me where you’d like to go!';
      return reply({ error: said, offTopic: true, credits }, 422);
    }
    if (!parsed.items?.length) {
      await aiFinish(user, run, 'error', message);
      return reply({ error: 'The draft came back empty. Please try again.' }, 502);
    }
    const said = (parsed.reply ?? '').trim().slice(0, MAX_TURN) || (revising ? 'Done. Have a look.' : 'Here’s a first plan. Tell me what to change.');
    const followups = (parsed.followups ?? [])
      .filter((f): f is string => typeof f === 'string')
      .map((f) => f.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 3);
    // Make it a trip someone could follow: real flights from live fares, then one quick pass to fit the days
    // around their real times and swap any drive or bus that can't really be done (api/_draft-flights.ts).
    const followable = await makeFollowable(user, run, prompt, today, parsed.items, current?.items, body.details, startedAt, parsed.travellers).catch(() => null);
    const items = followable?.items ?? parsed.items;
    // Hotel prices for the stays (Stay22): a stay that's the same as before keeps the price it had.
    for (const i of items) {
      const was = (current?.items ?? []).find((b) => b?.category === 'stay' && b.title === i.title && b.day === i.day && b.endDay === i.endDay && b.stayPrice);
      if (i.category === 'stay' && was?.stayPrice) i.stayPrice = was.stayPrice;
    }
    await linkPlaces(user, { items }).catch(() => undefined);
    const stayNote = await fillStayPrices(items.filter((i) => !i.stayPrice), partySize(body.details, parsed.travellers)).catch(() => '');
    const extra = `${followable?.fill.summary ? ` ${followable.fill.summary}${followable.refit ? ' I moved a few plans to fit the real flight times.' : ''}` : ''}${stayNote ? ` ${stayNote}` : ''}`;
    const draft: TripDraft = {
      title: parsed.title,
      summary: parsed.summary,
      items,
      chat: [...(revising ? [...chat, { role: 'user' as const, content: ask }] : []), { role: 'assistant' as const, content: `${said}${extra}`.slice(0, MAX_TURN * 2) }].slice(-MAX_CHAT),
    };
    // Places we don't have yet become candidates for the catalog (place-candidates.sql, api/promote-places.ts).
    await recordCandidates(user, draft.items).catch(() => undefined);
    // The fit pass (when it ran) is part of this draft: one charge for both.
    const fitCost = followable?.fitMessage ? creditsFor(followable.fitMessage.usage, followable.fitMessage.model) : 0;
    const charge = creditsFor(message.usage, message.model) + fitCost;
    const { used, left } = await aiFinish(user, run, 'ok', message, { charge, extraCost: fitCost, note: `${revising ? 'Draft change' : 'Trip draft'}: ${draft.title}` });
    // Kept for the "Recent drafts" list (ai-assistant.sql); skipped quietly until that SQL has run.
    const [saved] = (await rest<{ id: string }[]>(user, 'ai_drafts?select=id', { prompt, details: body.details ?? {}, draft })) ?? [];
    const flights = followable ? { searched: followable.fill.searched, filled: followable.fill.filled, pending: followable.fill.pending } : undefined;
    return reply({ ...draft, followups, flights, model: message.model, id: saved?.id, credits: { used, left: left ?? Math.max(run.available - used, 0) } });
  }
}

/**
 * Everyone going, for fares and hotel prices: the Trip details' numbers, the travel friends picked there, or
 * people their message brings along ("with my friend Crystal"), whichever is most (up to 9, the search's limit).
 */
function partySize(details: unknown, travellers?: number) {
  const friends = details && typeof details === 'object' && Array.isArray((details as { friends?: unknown }).friends) ? (details as { friends: unknown[] }).friends.length : 0;
  const said = typeof travellers === 'number' && Number.isFinite(travellers) ? Math.round(travellers) : 0;
  return Math.min(9, Math.max(flightPrefs(details).adults, 1 + friends, said));
}

/** Longest the whole request may run before we skip the fit pass (the Vercel function stops at 300s). */
const FIT_DEADLINE_MS = 250_000;

/**
 * Real flights for every flight plan, then, if the real times moved things or a ground journey can't be done,
 * one pass on the quick model to re-time the days around them. Flights the fit pass adds get filled too
 * (within the same search budget). Any failure keeps what we have: the draft's Trip check still shows issues.
 */
async function makeFollowable(user: Me, run: AiRun, prompt: string, today: string, raw: DraftItem[], before: unknown, details: unknown, startedAt: number, travellers?: number) {
  const prefs = flightPrefs(details);
  prefs.adults = partySize(details, travellers);
  const previous = Array.isArray(before) ? (before as DraftItem[]).filter((i) => i && typeof i === 'object') : [];
  const items = raw.map((i) => ({ ...i }));
  const fill: FillResult = await fillFlights(user, items, prefs, { before: previous });
  const problems = [...fill.moved, ...groundProblems(items)];
  if (!problems.length) return { items, fill, refit: false, fitMessage: null };
  const left = FIT_DEADLINE_MS - (Date.now() - startedAt);
  if (left < 40_000) return { items, fill, refit: false, fitMessage: null };

  const model = await aiModel(user, 'assistant');
  const client = new Anthropic({ timeout: Math.min(left - 10_000, 150_000), maxRetries: 0 });
  const fitMessage = await runClaude(client, {
    model,
    max_tokens: 32000,
    ...fallbackOptions(model),
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    system: SYSTEM,
    messages: [
      {
        role: 'user',
        content: `Today is ${today}.\n\nTheir trip:\n${prompt}\n\n<current_draft>\n${JSON.stringify({ items: items.map(cleanItem) })}\n</current_draft>\n\nWhat they want changed now:\nMake this a trip they can really follow. Fix these, changing as little else as possible:\n${problems.map((p, n) => `${n + 1}. ${p}`).join('\n')}`,
      },
    ],
  });
  if (fitMessage.stop_reason !== 'end_turn') return { items, fill, refit: false, fitMessage };
  const out = fitMessage.content.find((b) => b.type === 'text');
  const fixed = JSON.parse(out && out.type === 'text' ? out.text : '{}') as { items?: DraftItem[]; off_topic?: boolean };
  if (fixed.off_topic || !fixed.items?.length) return { items, fill, refit: false, fitMessage };
  // Real flights carry over by route and day; a flight the fit pass added (in place of a drive) gets looked up.
  const again = await fillFlights(user, fixed.items, prefs, { before: items, maxSearches: Math.max(0, MAX_DRAFT_SEARCHES - fill.searched) });
  return {
    items: fixed.items,
    fill: { ...again, searched: fill.searched + again.searched, summary: again.summary || fill.summary },
    refit: true,
    fitMessage,
  };
}
