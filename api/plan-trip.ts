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

import { AI_PLANS, aiModel, friendLine, runClaude, communityPicks, fallbackOptions, creditsFor, detailLines, ITEM_RULES, ITEM_SCHEMA, linkPlaces, MAX_PROMPT, recordCandidates, minDraftCredits, placesIn, reply, rest, rpc, signedInUser, type Balance, type ChatTurn, type TripDraft } from './_ai';

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'summary', 'items', 'reply', 'followups'],
  properties: {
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
- followups: 3 short changes they might tap to ask for next, in their voice, under 45 characters each and specific to this trip, e.g. "Swap day 3 for a beach day", "Cheaper hotel in Kyoto", "Add a cooking class".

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

export async function POST(request: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) return reply({ error: 'The AI trip planner isn’t switched on yet.' }, 503);

  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const user = await signedInUser(token);
  if (!user) return reply({ error: 'Sign in to plan a trip with AI.' }, 401);
  let body: { prompt?: unknown; today?: unknown; details?: unknown; revise?: { draft?: Partial<TripDraft>; message?: unknown } };
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  // A whole new draft uses the drafts model; a change to a draft uses the (cheaper) assistant model.
  const [[balance], model] = await Promise.all([rpc<Balance[]>(user, 'ai_credits_get').then((b) => b ?? []), aiModel(user, body.revise ? 'assistant' : 'draft')]);
  const metered = !!balance;
  const available = balance ? balance.monthly_left + balance.extra : 0;
  if (metered && available < minDraftCredits(model)) {
    return reply({ error: 'You’re out of AI credits for now.', upgrade: true, credits: { left: available } }, 402);
  }
  if (!metered && !AI_PLANS.includes(user.plan)) return reply({ error: 'AI trip drafts come with the Explorer and Planner plans.', upgrade: true }, 403);
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, MAX_PROMPT) : '';
  if (prompt.length < 5) return reply({ error: 'Tell me a bit about the trip first.' }, 400);
  const today = typeof body.today === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : new Date().toISOString().slice(0, 10);
  const home = [user.homeCity, user.homeAirport].filter(Boolean).join(', ');
  const details = detailLines(body.details, home);
  const friends = await friendLine(user, body.details).catch(() => '');
  if (friends) details.push(friends);
  const set = body.details && typeof body.details === 'object' ? (body.details as { destinations?: unknown }).destinations : undefined;
  const wanted = Array.isArray(set) && set.length ? set.filter((x): x is string => typeof x === 'string') : placesIn(prompt);
  const [picks, been] = await Promise.all([communityPicks(user, wanted), pastPlaces(user, today)]);
  if (been && !body.revise) details.push(`Places they've already been on past trips: ${been}. Lean towards things new to them there; still go back if they ask for it.`);

  // Refining an earlier draft: the draft as it stands, the chat so far and what they want changed.
  const current = body.revise?.draft;
  const ask = typeof body.revise?.message === 'string' ? body.revise.message.trim().slice(0, MAX_TURN) : '';
  if (body.revise && (!ask || !Array.isArray(current?.items))) return reply({ error: 'Say what you’d like to change.' }, 400);
  const chat: ChatTurn[] = (Array.isArray(current?.chat) ? current.chat : [])
    .filter((t): t is ChatTurn => !!t && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string')
    .map((t) => ({ role: t.role, content: t.content.slice(0, MAX_TURN) }))
    .slice(-MAX_CHAT);
  const revising = current && ask
    ? `\n\n<current_draft>\n${JSON.stringify({ title: current.title ?? '', summary: current.summary ?? '', items: (current.items ?? []).slice(0, 120) })}\n</current_draft>${
        chat.length ? `\n\n<chat_so_far>\n${chat.map((t) => `${t.role === 'user' ? 'Them' : 'You'}: ${t.content}`).join('\n')}\n</chat_so_far>` : ''
      }\n\nWhat they want changed now:\n${ask}`
    : '';

  const client = new Anthropic();
  try {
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
    if (message.stop_reason === 'refusal') return reply({ error: 'I couldn’t plan that one. Try describing the trip differently.' }, 422);
    if (message.stop_reason === 'max_tokens') return reply({ error: 'That trip is too long to draft in one go. Try a shorter one.' }, 422);
    const out = message.content.find((b) => b.type === 'text');
    const parsed = JSON.parse(out && out.type === 'text' ? out.text : '{}') as TripDraft & { reply?: string; followups?: unknown[] };
    if (!parsed.items?.length) return reply({ error: 'The draft came back empty. Please try again.' }, 502);
    const said = (parsed.reply ?? '').trim().slice(0, MAX_TURN) || (revising ? 'Done. Have a look.' : 'Here’s a first plan. Tell me what to change.');
    const followups = (parsed.followups ?? [])
      .filter((f): f is string => typeof f === 'string')
      .map((f) => f.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 3);
    const draft: TripDraft = {
      title: parsed.title,
      summary: parsed.summary,
      items: parsed.items,
      chat: [...(revising ? [...chat, { role: 'user' as const, content: ask }] : []), { role: 'assistant' as const, content: said }].slice(-MAX_CHAT),
    };
    await linkPlaces(user, draft).catch(() => undefined);
    // Places we don't have yet become candidates for the catalog (place-candidates.sql, api/promote-places.ts).
    await recordCandidates(user, draft.items).catch(() => undefined);
    const used = creditsFor(message.usage, message.model);
    const left = metered ? await rpc<number>(user, 'ai_credits_spend', { amount: used, note: `${revising ? 'Draft change' : 'Trip draft'}: ${draft.title}` }) : null;
    // Kept for the "Recent drafts" list (ai-assistant.sql); skipped quietly until that SQL has run.
    const [saved] = (await rest<{ id: string }[]>(user, 'ai_drafts?select=id', { prompt, details: body.details ?? {}, draft })) ?? [];
    return reply({ ...draft, followups, model: message.model, id: saved?.id, credits: { used, left: left ?? (metered ? Math.max(available - used, 0) : null) } });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return reply({ error: 'Lots of trips being planned right now. Try again in a minute.' }, 429);
    if (e instanceof Anthropic.AuthenticationError) return reply({ error: 'The AI trip planner isn’t set up correctly yet.' }, 503);
    if (e instanceof Anthropic.APIError) return reply({ error: 'The planner hit a problem. Please try again.' }, 502);
    return reply({ error: 'The planner hit a problem. Please try again.' }, 500);
  }
}
