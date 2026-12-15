/// <reference types="node" />
/**
 * POST /api/trip-assistant  { tripId, message: "Fill day 4 with something outdoors", today: "2026-12-13" }
 *   Authorization: Bearer <the signed-in traveller's Supabase access token>
 *
 * The trip assistant: answers questions about one trip and suggests plans (in the app's item shape) that the
 * traveller adds with one tap. It reads the trip, its plans and the recent conversation with the traveller's
 * own token, so only people who can plan the trip can use it. The conversation is saved on the trip
 * (trip_ai_messages, ai-assistant.sql) for everyone planning it. Paid with Travel credits, like the planner.
 */
import Anthropic from '@anthropic-ai/sdk';

import {
  aiBegin,
  aiClient,
  aiFinish,
  communityPicks,
  creditsFor,
  SCOPE_RULES,
  ITEM_RULES,
  ITEM_SCHEMA,
  linkPlaces,
  recordCandidates,
  aiModel,
  runClaude,
  fallbackOptions,
  minAskCredits,
  reply,
  rest,
  rpc,
  signedInUser,
  type AiRun,
  type DraftItem,
  type Me,
} from './_ai';

const MAX_MESSAGE = 1000;
const HISTORY = 12;
const MAX_ITEMS = 250;
/** Each earlier message is cut to this many characters before it goes back to the model. */
const MAX_HISTORY_CHARS = 1500;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['off_topic', 'reply', 'suggestions', 'changes', 'followups'],
  properties: {
    off_topic: { type: 'boolean' },
    reply: { type: 'string' },
    suggestions: { type: 'array', items: ITEM_SCHEMA },
    followups: { type: 'array', items: { type: 'string' } },
    changes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['ref', 'action', 'day', 'time', 'end_day', 'reason'],
        properties: {
          ref: { type: 'integer' },
          action: { type: 'string', enum: ['move', 'remove'] },
          day: { type: 'string' },
          time: { type: 'string' },
          end_day: { type: 'string' },
          reason: { type: 'string' },
        },
      },
    },
  },
};

const SYSTEM = `You are the trip assistant in getmethere.travel, a trip planning app. You help the people planning one trip: answer their questions, spot problems and suggest plans they can add with one tap.

What you return:
- reply: a short, friendly answer in plain text (no markdown headings or tables; short lists are fine). Under 120 words unless they ask for detail. Talk about the plans by name and day.
- suggestions: new plans to add, only when they asked for ideas or something is clearly missing (a night with no stay, a day with nothing planned). At most 6. Leave it empty for questions that just need an answer. Never repeat a plan the trip already has. Put a suggestion on a day of the trip when it fits one, or day "" for an idea.

${ITEM_RULES}

- changes: fixes to plans already on the trip, which they apply with one tap (nothing changes until they do). Each names a plan by its [ref] number from the list.
  - move: a new day (YYYY-MM-DD, "" to make it an undated idea) and/or time (HH:MM, 24-hour, "" for no time). Give the day and time it should end up with, even the one that stays the same.
  - end_day (move only): a new end day, YYYY-MM-DD, when the fix is how long something lasts: a stay's check-out, a journey's arrival day, a hire car's drop-off. "" leaves it as is (it then shifts with the plan). To cover a night with no stay next to an existing stay in the same town, extend that stay: move with its same day and time and the new end_day, rather than suggesting a second hotel.
  - remove: for plans that clearly don't belong (another destination, a duplicate) or that they asked to drop. day and time "".
  - reason: a few words, e.g. "after the tree lighting" or "duplicate of Dec 19".
- followups: always 3 short next questions they could tap to ask you, written as they would type them (under 50 characters each, no question they already asked). Build on your reply and on what this trip still lacks: an empty day, a night with no stay, no dinner plans, a must-see in town they haven't added, getting between places. Make them specific to this trip, e.g. "Where should we eat near the Ryokan?" rather than "Any food ideas?".
  At most 8. Only for real problems (clashes, impossible timing, wrong place, duplicates) or when they ask. When you suggest a change, mention it briefly in the reply too.

A <trip_check> block, when given, lists gaps the app found by rule (nights with no stay, places with no way between them, clashes). Treat them as real unless the plans show otherwise. When they ask you to fix one, fix it with changes or suggestions; otherwise mention the most important one briefly when it's relevant.

${SCOPE_RULES}
- off_topic: true only for messages that aren't about travel (see above); then suggestions, changes and followups are empty and reply is the one friendly sentence. Questions about the trip's places, food, weather, money, safety or getting around are on topic.`;

type ItemRow = { id: string; category: string; subtype: string; title: string; day: string | null; sort_time: string | null; details: Record<string, unknown> | null };

const val = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** One line per plan, in day order, for Claude to read. */
function planLines(items: ItemRow[]) {
  return items
    .slice(0, MAX_ITEMS)
    .map((i, n) => {
      const d = i.details ?? {};
      const where = i.category === 'travel' ? [val(d.from), val(d.to)].filter(Boolean).join(' → ') : val(d.location);
      return [
        `[${n + 1}]`,
        i.day ?? 'idea (no day)',
        i.sort_time?.slice(0, 5),
        `${i.category}/${i.subtype}`,
        i.title,
        where,
        val(d.endDay) && `until ${val(d.endDay)}`,
        val(d.notes).slice(0, 120),
      ]
        .filter(Boolean)
        .join(' · ');
    })
    .join('\n');
}

type RawChange = { ref: number; action: string; day: string; time: string; end_day?: string; reason: string };
/** A change to a plan already on the trip, ready for the app's Apply button. */
export type PlanChange = { itemId: string; title: string; action: 'move' | 'remove'; fromDay: string | null; fromTime: string | null; day: string | null; time: string | null; reason: string };

/** The model's changes, checked: real plans only, valid dates and times, nothing that changes nothing. */
function toChanges(raw: RawChange[], items: ItemRow[]): PlanChange[] {
  const out: PlanChange[] = [];
  const seen = new Set<string>();
  for (const c of raw.slice(0, 8)) {
    const item = items[c.ref - 1];
    if (!item || seen.has(item.id) || (c.action !== 'move' && c.action !== 'remove')) continue;
    const day = /^\d{4}-\d{2}-\d{2}$/.test(c.day) ? c.day : null;
    const time = /^\d{2}:\d{2}$/.test(c.time) ? c.time : null;
    const fromTime = item.sort_time?.slice(0, 5) ?? null;
    const fromEndDay = val(item.details?.endDay) || null;
    const endDay = c.action === 'move' && /^\d{4}-\d{2}-\d{2}$/.test(c.end_day ?? '') && c.end_day !== fromEndDay && (!day || c.end_day! >= day) ? c.end_day! : null;
    if (c.action === 'move' && day === item.day && time === fromTime && !endDay) continue;
    seen.add(item.id);
    out.push({
      itemId: item.id,
      title: item.title,
      action: c.action,
      fromDay: item.day,
      fromTime,
      day: c.action === 'move' ? day : null,
      time: c.action === 'move' ? time : null,
      ...(endDay ? { endDay, fromEndDay } : {}),
      reason: val(c.reason).slice(0, 120),
    });
  }
  return out;
}

export async function POST(request: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) return reply({ error: 'The AI assistant isn’t switched on yet.' }, 503);

  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const user = await signedInUser(token);
  if (!user) return reply({ error: 'Sign in to use the trip assistant.' }, 401);

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Bad request.' }, 400);
  }
  const tripId = typeof body.tripId === 'string' && /^[0-9a-f-]{36}$/i.test(body.tripId) ? body.tripId : '';
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, MAX_MESSAGE) : '';
  if (!tripId || !message) return reply({ error: 'Ask me something about the trip.' }, 400);
  const today = typeof body.today === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : new Date().toISOString().slice(0, 10);

  if ((await rpc<boolean>(user, 'can_edit_trip', { t: tripId })) !== true) {
    return reply({ error: 'Only people planning this trip can use its assistant.' }, 403);
  }
  // Every plan can use the assistant: it runs on Travel credits. aiBegin checks the limits and sets a typical
  // answer's credits aside (ai-guard.sql); aiFinish settles the real cost.
  const model = await aiModel(user, 'assistant');
  const started = await aiBegin(user, 'assistant', minAskCredits(model), tripId);
  if ('response' in started) return started.response;
  const run = started.run;
  try {
    return await askAssistant(user, run, model, tripId, message, today, body);
  } catch (e) {
    await aiFinish(user, run, 'error').catch(() => undefined);
    if (e instanceof Anthropic.RateLimitError) return reply({ error: 'Lots of people asking right now. Try again in a minute.' }, 429);
    if (e instanceof Anthropic.APIConnectionTimeoutError) return reply({ error: 'That took too long. Please try again.' }, 504);
    return reply({ error: 'The assistant hit a problem. Please try again.' }, 502);
  }
}

type Body = { tripId?: unknown; message?: unknown; today?: unknown; regenerate?: unknown; checks?: unknown };

async function askAssistant(
  user: Me,
  run: AiRun,
  model: string,
  tripId: string,
  message: string,
  today: string,
  body: Body,
): Promise<Response> {

  const enc = encodeURIComponent(tripId);
  const [trips, items, history] = await Promise.all([
    rest<{ title: string; destination: string | null; start_date: string | null; end_date: string | null }[]>(
      user,
      `trips?select=title,destination,start_date,end_date&id=eq.${enc}`,
    ),
    rest<ItemRow[]>(user, `itinerary_items?select=id,category,subtype,title,day,sort_time,details&trip_id=eq.${enc}&order=day.asc.nullslast,sort_time.asc.nullslast`),
    rest<{ role: 'user' | 'assistant'; content: string }[]>(
      user,
      `trip_ai_messages?select=role,content&trip_id=eq.${enc}&order=created_at.desc&limit=${HISTORY}`,
    ),
  ]);
  const trip = trips?.[0];
  if (!trip) {
    await aiFinish(user, run, 'error');
    return reply({ error: 'Trip not found.' }, 404);
  }

  // Try again: the question is already saved, so ask it afresh without the answer they didn't like.
  const regenerate = body.regenerate === true;
  const asked = regenerate
    ? []
    : await rest<{ id: number; created_at: string }[]>(user, 'trip_ai_messages?select=id,created_at', {
        trip_id: tripId,
        user_id: user.id,
        role: 'user',
        content: message,
      });
  if (!asked) {
    await aiFinish(user, run, 'error');
    return reply({ error: 'The trip assistant isn’t set up yet.' }, 503);
  }

  // Earlier turns, oldest first, starting with one of theirs (the API wants user first).
  const earlier = (history ?? []).reverse().map((m) => ({ role: m.role, content: (m.content ?? '').slice(0, MAX_HISTORY_CHARS) }));
  if (regenerate) {
    if (earlier[earlier.length - 1]?.role === 'assistant') earlier.pop();
    if (earlier[earlier.length - 1]?.role === 'user' && earlier[earlier.length - 1].content === message) earlier.pop();
  }
  while (earlier[0]?.role === 'assistant') earlier.shift();
  const context = [
    `Today is ${today}.`,
    `Trip: ${trip.title}${trip.destination ? ` (${trip.destination})` : ''}${trip.start_date ? `, ${trip.start_date} to ${trip.end_date}` : ', no dates yet'}.`,
    `Plans so far (${items?.length ?? 0}):`,
    planLines(items ?? []) || '(none yet)',
  ].join('\n');
  // What the app's Trip check found (src/lib/trip-check.ts), so the model doesn't have to hunt for gaps.
  const checks = (Array.isArray(body.checks) ? body.checks : []).filter((c): c is string => typeof c === 'string').map((c) => c.slice(0, 300)).slice(0, 12);
  const checkBlock = checks.length ? `\n\n<trip_check>\n- ${checks.join('\n- ')}\n</trip_check>` : '';

  // The trip's towns, most-used first, for what our travellers love there.
  const towns = new Map<string, number>();
  for (const t of [trip.destination, ...(items ?? []).map((i) => (i.category === 'travel' ? '' : val(i.details?.location)))]) {
    const town = (t ?? '').split(',')[0].trim();
    if (town.length >= 2 && !/^[A-Z]{3}$/.test(town)) towns.set(town, (towns.get(town) ?? 0) + 1);
  }
  const picks = await communityPicks(user, [...towns.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t).slice(0, 6));

  const client = aiClient('assistant');
  {
    // Replies are short (under 120 words, at most 6 suggestions and 8 changes): 8,000 leaves room for thinking.
    const answer = await runClaude(client, {
        model,
        max_tokens: 8000,
        ...fallbackOptions(model),
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
        system: SYSTEM,
        messages: [
          ...earlier.map((m) => ({ role: m.role, content: m.content })),
          { role: 'user' as const, content: `<trip>\n${context}\n</trip>${checkBlock}\n${picks ? `\n${picks}\n` : ''}\n${message}` },
        ],
      });
    if (answer.stop_reason === 'refusal') {
      await aiFinish(user, run, 'refused', answer);
      return reply({ error: 'I can’t help with that one. I’m here for this trip’s plans.' }, 422);
    }
    if (answer.stop_reason === 'max_tokens') {
      // Nothing usable came back: charge at most a typical answer (what was set aside).
      await aiFinish(user, run, 'ok', answer, { charge: Math.min(creditsFor(answer.usage, answer.model), minAskCredits(model)), note: `Trip assistant: ${trip.title} (too long)` });
      return reply({ error: 'That answer ran too long. Try a narrower question.' }, 422);
    }
    const out = answer.content.find((b) => b.type === 'text');
    const parsed = JSON.parse(out && out.type === 'text' ? out.text : '{}') as { off_topic?: boolean; reply?: string; suggestions?: DraftItem[]; changes?: RawChange[]; followups?: unknown[] };
    const offTopic = parsed.off_topic === true;
    const result = {
      reply: (parsed.reply ?? '').trim().slice(0, 2000) || (offTopic ? 'I can only help with this trip and travel plans.' : 'Sorry, I lost my train of thought. Try again?'),
      suggestions: offTopic ? [] : (parsed.suggestions ?? []).slice(0, 6),
      changes: offTopic ? [] : toChanges(parsed.changes ?? [], (items ?? []).slice(0, MAX_ITEMS)),
      // Not saved with the message: only the latest answer's follow-ups are shown.
      followups: (offTopic ? [] : (parsed.followups ?? []))
        .filter((f): f is string => typeof f === 'string')
        .map((f) => f.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 3),
    };
    await linkPlaces(user, { items: result.suggestions }).catch(() => undefined);
    await recordCandidates(user, result.suggestions).catch(() => undefined);

    // Off-topic asks are free for the first few a day (ai_finish), then charged like any other.
    const { used, left } = await aiFinish(user, run, offTopic ? 'off_topic' : 'ok', answer, { note: `Trip assistant: ${trip.title}` });
    const row = { trip_id: tripId, role: 'assistant', content: result.reply, suggestions: result.suggestions };
    // Changes need the column from ai-report.sql; without it the answer is still saved, minus its changes.
    const [saved] =
      (result.changes.length ? await rest<{ id: number; created_at: string }[]>(user, 'trip_ai_messages?select=id,created_at', { ...row, changes: result.changes }) : null) ??
      (await rest<{ id: number; created_at: string }[]>(user, 'trip_ai_messages?select=id,created_at', row)) ??
      [];
    return reply({
      question: { id: asked[0]?.id, createdAt: asked[0]?.created_at },
      answer: { id: saved?.id, createdAt: saved?.created_at, model: answer.model, ...result },
      credits: { used, left: left ?? Math.max(run.available - used, 0) },
    });
  }
}
