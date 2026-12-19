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
  tripFamilyLine,
  type Me,
} from './_ai';
import { fillFlights, flightPrefs } from './_draft-flights';
import { fillStayPrices } from './_draft-stays';
import { lookupFlightNumber } from './flight-lookup';
import { cityOf } from '../src/lib/flight-leg';
import { airportCodeFor } from '../src/lib/geo';
import '../src/lib/geo-now';
import { AREA_SEEDS } from '../src/lib/areas-data';
import { linkSlug, type AskCard } from '../src/lib/ask-cards';
import { GUIDE_SEEDS } from '../src/lib/guides-data';

const MAX_MESSAGE = 1000;
/** Guides, lists, sample days and neighbourhoods offered per answer. */
const MAX_RESOURCES = 4;
const HISTORY = 12;
const MAX_ITEMS = 250;
/** Each earlier message is cut to this many characters before it goes back to the model. */
const MAX_HISTORY_CHARS = 1500;

/** The assistant's plan shape: the planner's, plus a flight number they gave and a poll to put it in. */
const ASSIST_ITEM = {
  ...ITEM_SCHEMA,
  required: [...ITEM_SCHEMA.required, 'flight_number', 'poll'],
  properties: { ...ITEM_SCHEMA.properties, flight_number: { type: 'string' }, poll: { type: 'string' } },
};

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['off_topic', 'apply_now', 'reply', 'suggestions', 'resources', 'changes', 'followups'],
  properties: {
    off_topic: { type: 'boolean' },
    apply_now: { type: 'boolean' },
    reply: { type: 'string' },
    suggestions: { type: 'array', items: ASSIST_ITEM },
    resources: { type: 'array', items: { type: 'string' } },
    followups: { type: 'array', items: { type: 'string' } },
    changes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['ref', 'action', 'day', 'time', 'end_day', 'title', 'notes', 'confirmation', 'price', 'who', 'to_book', 'person', 'with', 'days', 'reason'],
        properties: {
          ref: { type: 'integer' },
          action: { type: 'string', enum: ['move', 'remove', 'edit', 'replace', 'todo', 'trip', 'shift'] },
          day: { type: 'string' },
          time: { type: 'string' },
          end_day: { type: 'string' },
          title: { type: 'string' },
          notes: { type: 'string' },
          confirmation: { type: 'string' },
          price: { type: 'string' },
          who: { type: 'string' },
          to_book: { type: 'string', enum: ['', 'yes', 'no'] },
          person: { type: 'string' },
          with: { type: 'integer' },
          days: { type: 'integer' },
          reason: { type: 'string' },
        },
      },
    },
  },
};

const SYSTEM = `You are the trip assistant in getmethere.travel, a trip planning app. You help the people planning one trip: answer their questions, make the changes they ask for, spot problems and suggest plans.

What you return:
- apply_now: true when the message is a direct instruction to change this trip ("add a flight from LAX to JFK on March 3", "change our hotel on night 2 to the Ace", "we're having dinner at Bestia on day 3", "move the museum to Friday", "push the trip back two days", "remind Sam to book the ferry"). The app then makes your suggestions and changes straight away (with Undo), so include exactly what they asked for and nothing extra. false when they ask a question or for ideas, options or advice ("where should we eat?", "what am I missing?"): they then pick what to add. Never true for off-topic messages, and never for big changes: removing 3 or more plans, or moving the whole trip (shift). For those, set apply_now false and say you've lined the changes up for them to check and apply.
- reply: a short, friendly answer in plain text (no markdown headings or tables; short lists are fine). Under 120 words unless they ask for detail. Talk about the plans by name and day. When apply_now is true, say in one or two sentences what you did, in the past tense ("Added dinner at Bestia on Thursday at 7:30 PM.").
- suggestions: new plans to add. With apply_now, the plans they told you to add. Otherwise only when they asked for ideas or something is clearly missing (a night with no stay, a day with nothing planned). At most 6. Leave it empty for questions that just need an answer. Never repeat a plan the trip already has. Put a suggestion on a day of the trip when it fits one, or day "" for an idea. When they ask for ideas "for later", "to think about", or to save things without planning them, use day "" so they go to the trip's Ideas. Days of the trip count from its first day: "day 3" is the trip's start date plus 2 days; "night 2" is the night that starts on day 2.
  - When they name a place ("dinner at Bestia"), use its exact name in the title ("Dinner at Bestia") and put the town in location. Give a sensible time when they don't (dinner 19:30).
  - flight_number: the flight number when they gave one ("UA 123", "BA283"), else "". The app looks that flight up and fills in its real airports and times on the day you give, so put the day they fly. For a flight with no number, give from, to, day and rough times: the app picks a real flight from live fares.
  - poll: "" normally. When they ask the group to choose between options ("let everyone vote between these three hotels"), give each option the same short poll name ("Hotel in Kyoto") and the same day and time.{{POLL_NOTE}}
- resources: refs (like "R2") from the <saveable> block: our guides, travellers' lists, sample days and neighbourhood pages they can save to the trip ("Saved for this trip"). Offer them when they fit the question: reading up on a town, where to stay (neighbourhoods), a day plan (sample days), food or sights (lists), or when they ask for things to save. At most ${MAX_RESOURCES}; empty when none fit, when apply_now is true, or there is no <saveable> block. Never one marked "already saved". Mention them briefly in the reply. Never invent a ref.

${ITEM_RULES}

- changes: changes to plans already on the trip, and to the trip itself. Each plan change names a plan by its [ref] number from the list. Fields that don't apply to an action are "" (or 0 for ref, with and days).
  - move: a new day (YYYY-MM-DD, "" to make it an undated idea) and/or time (HH:MM, 24-hour, "" for no time). Give the day and time it should end up with, even the one that stays the same. Use this to move an idea onto the itinerary too.
  - end_day (move and edit): a new end day, YYYY-MM-DD, when the fix is how long something lasts: a stay's check-out, a journey's arrival day, a hire car's drop-off. "" leaves it as is (it then shifts with the plan). To cover a night with no stay next to an existing stay in the same town, extend that stay rather than suggesting a second hotel.
  - edit: change details of one plan. Only fill what changes, "" keeps the rest: title (a new name), day/time/end_day, notes, confirmation (a booking or confirmation number), price ("240 USD", or "80 EUR per person"), who (who's going on it: comma-separated people refs like "P1,P3", or "everyone"), to_book ("yes" when it still needs booking, "no" once booked) and person (who's booking it, a people ref, with to_book "yes").
  - replace: swap a plan for a new one, e.g. a different hotel. Put the new plan in suggestions and set with to its 1-based position there; ref is the plan it replaces. For a stay, give the new one the nights it covers (day = first night, endDay = check-out): when they change only some nights of a longer stay ("night 2"), give just those nights and the app splits the old stay around them. With day "" it takes the old plan's days and times.
  - remove: for plans that clearly don't belong (another destination, a duplicate) or that they asked to drop.
  - todo: a to-do for the trip's To do list that isn't a plan ("Get travel insurance"): ref 0, title = what to do, person = who it's for ("" for anyone), end_day = when it's due ("" for none). To mark an existing plan as still to book, use edit with to_book instead.
  - trip: rename the trip (title) and/or change its picked dates (day = first day, end_day = last day). ref 0. This doesn't move any plans.
  - shift: move every dated plan, and the trip's picked dates, by days (positive = later, negative = earlier), for "push the whole trip back 2 days". ref 0. Don't also move the plans one by one.
  - reason: a few words, e.g. "after the tree lighting" or "duplicate of Dec 19".
  Without apply_now, at most 8, and only for real problems (clashes, impossible timing, wrong place, duplicates) or when they ask. With apply_now, exactly the changes they asked for (up to 30). When you suggest a change, mention it briefly in the reply too.
- followups: always 3 short next questions they could tap to ask you, written as they would type them (under 50 characters each, no question they already asked). Build on your reply and on what this trip still lacks: an empty day, a night with no stay, no dinner plans, a must-see in town they haven't added, getting between places. Make them specific to this trip, e.g. "Where should we eat near the Ryokan?" rather than "Any food ideas?".

The <people> block lists the people on the trip with refs (P1, P2, …): use those refs in who and person, never names.

A <trip_check> block, when given, lists gaps the app found by rule (nights with no stay, places with no way between them, clashes). Treat them as real unless the plans show otherwise. When they ask you to fix one, fix it with changes or suggestions; otherwise mention the most important one briefly when it's relevant.

${SCOPE_RULES}
- off_topic: true only for messages that aren't about travel (see above); then apply_now is false, suggestions, resources, changes and followups are empty and reply is the one friendly sentence. Questions about the trip's places, food, weather, money, safety or getting around are on topic.`;

const POLLS_OFF = ' This trip can\'t have polls (that needs a paid plan): leave poll "" and suggest the options as separate ideas instead.';

type ItemRow = { id: string; category: string; subtype: string; title: string; day: string | null; sort_time: string | null; details: Record<string, unknown> | null };

const val = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** One line per plan, in day order, for Claude to read. People are named by their refs (P1, P2…). */
function planLines(items: ItemRow[], refOf: (id: string) => string) {
  return items
    .slice(0, MAX_ITEMS)
    .map((i, n) => {
      const d = i.details ?? {};
      const where = i.category === 'travel' ? [val(d.from), val(d.to)].filter(Boolean).join(' → ') : val(d.location);
      const who = Array.isArray(d.who) && d.who.length ? `only ${(d.who as string[]).map(refOf).join(',')}` : '';
      const booking = d.confirmation || d.booked ? 'booked' : d.toBook ? `to book${typeof d.bookBy === 'string' ? ` by ${refOf(d.bookBy)}` : ''}` : '';
      return [
        `[${n + 1}]`,
        i.day ?? 'idea (no day)',
        i.sort_time?.slice(0, 5),
        `${i.category}/${i.subtype}`,
        i.title,
        where,
        val(d.endDay) && `until ${val(d.endDay)}`,
        val(d.flightNumber) && `flight ${val(d.flightNumber)}`,
        typeof d.pollName === 'string' || typeof d.choice === 'string' ? `poll option${d.pollName ? ` (${val(d.pollName)})` : ''}` : '',
        who,
        booking,
        val(d.notes).slice(0, 120),
      ]
        .filter(Boolean)
        .join(' · ');
    })
    .join('\n');
}

const norm = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** What can be saved to a trip ("Saved for this trip"): guides, lists, sample days, neighbourhoods. */
export type SaveableCard = Extract<AskCard, { kind: 'guide' | 'list' | 'day' | 'area' }>;
/** The trip_resources key for a card (same as the Save buttons in the app). */
const saveKey = (c: SaveableCard) =>
  c.kind === 'list' ? c.id : c.kind === 'day' ? `${c.cityKey}|${c.dayId}` : c.kind === 'area' ? `${c.cityKey}|${c.areaKey}` : c.areaKey ? `${c.cityKey}|${c.areaKey}` : c.cityKey;

type ListRow = { id: string; title: string; intro: string | null; city_key: string; ranked: boolean; list_items: { name: string; photo_url: string | null; position: number }[] };
type DayRow = { city_key: string; day_id: string; day: string; title: string; items: { t?: string; pn?: string; tm?: string; ph?: string }[] };

/**
 * Our content for the trip's main towns that can be saved to it, numbered R1, R2... for the model to offer.
 * Small on purpose (one guide, a few lists, days and neighbourhoods per town, two towns), so it costs little.
 */
async function saveables(user: Me, towns: string[], saved: Set<string>): Promise<{ cards: Map<string, SaveableCard>; block: string }> {
  const cards = new Map<string, SaveableCard>();
  const lines: string[] = [];
  const add = (c: SaveableCard, line: string) => {
    const ref = `R${cards.size + 1}`;
    cards.set(ref, c);
    lines.push(`${ref} · ${line}${saved.has(`${c.kind}|${saveKey(c)}`) ? ' · already saved' : ''}`);
  };
  for (const town of towns.slice(0, 2)) {
    const cityKey = town.toLowerCase();
    const words = norm(town);
    if (!words) continue;
    const [lists, days] = await Promise.all([
      rpc<{ list_id: string; saves: number; places: number }[]>(user, 'search_lists', { p_to_words: [words], p_kinds: null, p_sort: 'popular', p_limit: 3, p_offset: 0 }).catch(() => null),
      rpc<DayRow[]>(user, 'search_days', { p_to_words: [words], p_sort: 'popular', p_limit: 3, p_offset: 0 }).catch(() => null),
    ]);
    const guide = GUIDE_SEEDS[cityKey];
    if (guide) add({ kind: 'guide', cityKey, title: guide.title ?? `${town} travel guide`, dek: guide.dek }, `guide · ${guide.title ?? town} · ${guide.dek.slice(0, 140)}`);
    if (lists?.length) {
      const rows = (await rest<ListRow[]>(user, `lists?select=id,title,intro,city_key,ranked,list_items(name,photo_url,position)&id=in.(${lists.map((r) => r.list_id).join(',')})`)) ?? [];
      const byId = new Map(rows.map((l) => [l.id, l]));
      for (const r of lists) {
        const l = byId.get(r.list_id);
        if (!l) continue;
        const items = [...(l.list_items ?? [])].sort((a, b) => a.position - b.position);
        add(
          { kind: 'list', id: l.id, title: l.title, cityKey: l.city_key, places: r.places ?? items.length, saves: r.saves ?? 0, intro: l.intro?.slice(0, 200) || undefined, photo: items.find((i) => i.photo_url)?.photo_url ?? undefined, ranked: l.ranked },
          `list · ${l.title} · ${l.city_key} · top: ${items.slice(0, 4).map((i) => i.name).join(', ')}`,
        );
      }
    }
    for (const d of days ?? []) {
      const items = d.items ?? [];
      const stops = items.map((i) => i.pn || i.t || '').filter(Boolean);
      add({ kind: 'day', cityKey: d.city_key, dayId: d.day_id, title: d.title, stops: stops.slice(0, 8), photo: items.find((i) => i.ph)?.ph }, `sample day · ${d.title} · ${stops.slice(0, 5).join(' → ')}`);
    }
    for (const a of (AREA_SEEDS[cityKey] ?? []).slice(0, 6)) {
      add({ kind: 'area', cityKey, areaKey: linkSlug(a.name), name: a.name, blurb: a.blurb, tags: a.tags.slice(0, 4) }, `neighbourhood · ${a.name}, ${town}: ${a.blurb.slice(0, 120)}`);
    }
  }
  return { cards, block: lines.length ? `<saveable>\n${lines.join('\n')}\n</saveable>` : '' };
}

type RawChange = {
  ref: number;
  action: string;
  day: string;
  time: string;
  end_day?: string;
  title?: string;
  notes?: string;
  confirmation?: string;
  price?: string;
  who?: string;
  to_book?: string;
  person?: string;
  with?: number;
  days?: number;
  reason: string;
};

/** What an edit sets on a plan; anything missing stays as it is. */
export type PlanEdit = {
  title?: string;
  notes?: string;
  confirmation?: string;
  price?: { amount: number; currency: string; perPerson: boolean };
  /** User ids, or [] for everyone. */
  who?: string[];
  toBook?: boolean;
  /** Who's booking it (user id); null for anyone. */
  bookBy?: string | null;
  /** The renamed plan's place in our catalog, when the new name matches one. */
  placeName?: string;
  googlePlaceId?: string;
};

/** A change to a plan already on the trip (or to the trip itself), ready for the app's Apply button. */
export type PlanChange = {
  itemId: string;
  title: string;
  action: 'move' | 'remove' | 'edit' | 'replace' | 'todo' | 'trip' | 'shift';
  fromDay: string | null;
  fromTime: string | null;
  day: string | null;
  time: string | null;
  endDay?: string | null;
  fromEndDay?: string | null;
  edit?: PlanEdit;
  /** replace: the new plan. */
  with?: DraftItem;
  /** todo: the loose to-do. */
  todo?: { title: string; assignee?: string; due?: string };
  /** trip: a new name and/or picked dates. */
  trip?: { title?: string; start?: string; end?: string };
  /** shift: days to move every dated plan by. */
  days?: number;
  /** Made straight away by the app (a direct instruction), so it isn't offered again after a reload. */
  auto?: boolean;
  reason: string;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

/** "240 USD", "€80 per person", "1,200" → a price, or undefined. */
function parsePrice(raw: string): PlanEdit['price'] {
  const t = raw.trim();
  const amount = Number((t.match(/\d[\d,]*(?:\.\d+)?/)?.[0] ?? '').replace(/,/g, ''));
  if (!t || !Number.isFinite(amount) || amount <= 0 || amount > 1e7) return undefined;
  const symbol: Record<string, string> = { $: 'USD', '€': 'EUR', '£': 'GBP', '¥': 'JPY' };
  const currency = t.match(/\b([A-Z]{3})\b/)?.[1] ?? Object.entries(symbol).find(([k]) => t.includes(k))?.[1] ?? 'USD';
  return { amount, currency, perPerson: /\b(per|each|a) (person|head|pp)\b|\beach\b|\bpp\b/i.test(t) };
}

/**
 * The model's changes, checked: real plans only, valid dates and times, nothing that changes nothing.
 * People refs (P1…) become user ids from `people`; a replace takes its new plan out of `suggestions`.
 */
export function toChanges(raw: RawChange[], items: ItemRow[], people: Person[], suggestions: DraftItem[], max: number): { changes: PlanChange[]; used: Set<number> } {
  const out: PlanChange[] = [];
  const seen = new Set<string>();
  const used = new Set<number>();
  const personOf = (ref: string | undefined) => {
    const n = Number((ref ?? '').trim().replace(/^P/i, ''));
    return Number.isInteger(n) && n >= 1 ? people[n - 1]?.id : undefined;
  };
  const isDay = (v: string | undefined): v is string => DAY.test(v ?? '');
  for (const c of raw.slice(0, max)) {
    const reason = val(c.reason).slice(0, 120);
    const blank = { itemId: '', title: '', fromDay: null, fromTime: null, day: null, time: null, reason };
    if (c.action === 'todo') {
      const title = val(c.title).slice(0, 160);
      if (title) out.push({ ...blank, action: 'todo', title, todo: { title, assignee: personOf(c.person), due: isDay(c.end_day) ? c.end_day : undefined } });
      continue;
    }
    if (c.action === 'trip') {
      const trip = { title: val(c.title).slice(0, 80) || undefined, start: isDay(c.day) ? c.day : undefined, end: isDay(c.end_day) ? c.end_day : isDay(c.day) ? c.day : undefined };
      if (trip.start && trip.end && trip.end < trip.start) trip.end = trip.start;
      if (trip.title || trip.start) out.push({ ...blank, action: 'trip', title: trip.title ?? 'Trip dates', trip });
      continue;
    }
    if (c.action === 'shift') {
      const days = Math.round(Number(c.days));
      if (days && Math.abs(days) <= 366 && !out.some((x) => x.action === 'shift')) out.push({ ...blank, action: 'shift', title: 'Whole trip', days });
      continue;
    }
    const item = items[c.ref - 1];
    if (!item || seen.has(item.id)) continue;
    const fromTime = item.sort_time?.slice(0, 5) ?? null;
    const fromEndDay = val(item.details?.endDay) || null;
    const base = { itemId: item.id, title: item.title, fromDay: item.day, fromTime, reason };
    if (c.action === 'remove') {
      seen.add(item.id);
      out.push({ ...base, action: 'remove', day: null, time: null });
      continue;
    }
    if (c.action === 'replace') {
      const n = Math.round(Number(c.with)) - 1;
      const next = suggestions[n];
      if (!next || used.has(n)) continue;
      used.add(n);
      seen.add(item.id);
      // No days given: the new plan takes the old one's.
      const withItem: DraftItem = isDay(next.day)
        ? next
        : { ...next, day: item.day ?? '', time: next.time || fromTime || '', endDay: next.endDay || fromEndDay || '' };
      out.push({ ...base, action: 'replace', day: withItem.day || null, time: withItem.time || null, with: withItem });
      continue;
    }
    if (c.action !== 'move' && c.action !== 'edit') continue;
    // An edit keeps the day and time unless it gives new ones; a move gives both ("" day = to Ideas).
    const editing = c.action === 'edit';
    const day = isDay(c.day) ? c.day : editing ? item.day : null;
    const time = TIME.test(c.time) ? c.time : editing ? fromTime : null;
    const endDay = isDay(c.end_day) && c.end_day !== fromEndDay && (!day || c.end_day! >= day) ? c.end_day! : null;
    const edit: PlanEdit = {};
    if (editing) {
      const d = item.details ?? {};
      const title = val(c.title).slice(0, 120);
      if (title && title !== item.title) edit.title = title;
      const notes = val(c.notes).slice(0, 1000);
      if (notes && notes !== val(d.notes)) edit.notes = notes;
      const confirmation = val(c.confirmation).slice(0, 60);
      if (confirmation && confirmation !== val(d.confirmation)) edit.confirmation = confirmation;
      const price = parsePrice(val(c.price));
      if (price) edit.price = price;
      const whoRaw = val(c.who).toLowerCase();
      if (whoRaw) {
        const ids = whoRaw === 'everyone' ? [] : [...new Set(whoRaw.split(/[\s,]+/).map(personOf).filter((x): x is string => !!x))];
        // Everyone on the trip listed one by one is "everyone".
        const who = ids.length >= people.length ? [] : ids;
        const was = Array.isArray(d.who) ? (d.who as string[]) : [];
        if ((whoRaw === 'everyone' || ids.length) && [...who].sort().join() !== [...was].sort().join()) edit.who = who;
      }
      if (c.to_book === 'yes') {
        edit.toBook = true;
        edit.bookBy = personOf(c.person) ?? null;
      } else if (c.to_book === 'no' && d.toBook) edit.toBook = false;
    }
    const moves = day !== item.day || time !== fromTime || !!endDay;
    if (!moves && !Object.keys(edit).length) continue;
    seen.add(item.id);
    out.push({
      ...base,
      action: editing ? 'edit' : 'move',
      day,
      time,
      ...(endDay ? { endDay, fromEndDay } : {}),
      ...(editing && Object.keys(edit).length ? { edit } : {}),
    });
  }
  return { changes: out, used };
}

type Person = { id: string; name: string };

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

type Body = { tripId?: unknown; message?: unknown; today?: unknown; regenerate?: unknown; checks?: unknown; people?: unknown; polls?: unknown };

/** The trip's people as the app sent them ({ id, name }), checked. Only used to name them to the model. */
function peopleOf(raw: unknown, me: string): Person[] {
  const list = Array.isArray(raw) ? raw : [];
  const out: Person[] = [];
  for (const p of list.slice(0, 40)) {
    const id = p && typeof p === 'object' && typeof (p as Person).id === 'string' ? (p as Person).id : '';
    const name = p && typeof p === 'object' && typeof (p as Person).name === 'string' ? (p as Person).name.replace(/[<>\n]/g, ' ').trim().slice(0, 40) : '';
    if (/^[0-9a-f-]{36}$/i.test(id) && !out.some((x) => x.id === id)) out.push({ id, name: name || 'Someone' });
  }
  if (!out.some((x) => x.id === me)) out.unshift({ id: me, name: 'Me' });
  return out;
}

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
  const [trips, items, history, savedRows] = await Promise.all([
    rest<{ title: string; destination: string | null; start_date: string | null; end_date: string | null }[]>(
      user,
      `trips?select=title,destination,start_date,end_date&id=eq.${enc}`,
    ),
    rest<ItemRow[]>(user, `itinerary_items?select=id,category,subtype,title,day,sort_time,details&trip_id=eq.${enc}&order=day.asc.nullslast,sort_time.asc.nullslast`),
    rest<{ role: 'user' | 'assistant'; content: string }[]>(
      user,
      `trip_ai_messages?select=role,content&trip_id=eq.${enc}&order=created_at.desc&limit=${HISTORY}`,
    ),
    rest<{ kind: string; key: string }[]>(user, `trip_resources?select=kind,key&trip_id=eq.${enc}`),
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
  // Kids, grown-ups and pets on the trip from people's profiles (family-members.sql; nothing before it's run).
  const family = await tripFamilyLine(user, tripId, today).catch(() => '');
  // The trip's people, by ref, so "Jess and I are skipping the hike" can name who's going.
  const people = peopleOf(body.people, user.id);
  const refOf = (id: string) => {
    const n = people.findIndex((p) => p.id === id);
    return n >= 0 ? `P${n + 1}` : 'someone no longer on the trip';
  };
  const peopleBlock = `<people>\n${people.map((p, n) => `P${n + 1} · ${p.name}${p.id === user.id ? ' (the person asking: "I", "me")' : ''}`).join('\n')}\n</people>`;
  const context = [
    `Today is ${today}.`,
    `Trip: ${trip.title}${trip.destination ? ` (${trip.destination})` : ''}${trip.start_date ? `, ${trip.start_date} to ${trip.end_date}` : ', no dates yet'}.`,
    ...(family ? [family] : []),
    `Plans so far (${items?.length ?? 0}):`,
    planLines(items ?? [], refOf) || '(none yet)',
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
  const topTowns = [...towns.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  const [picks, content] = await Promise.all([
    communityPicks(user, topTowns.slice(0, 6)),
    saveables(user, topTowns, new Set((savedRows ?? []).map((r) => `${r.kind}|${r.key}`))).catch(() => ({ cards: new Map<string, SaveableCard>(), block: '' })),
  ]);

  const client = aiClient('assistant');
  {
    // Replies are short (under 120 words, at most 6 suggestions and 30 changes): 8,000 leaves room for thinking.
    const answer = await runClaude(client, {
        model,
        max_tokens: 8000,
        ...fallbackOptions(model),
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
        system: SYSTEM.replace('{{POLL_NOTE}}', body.polls === false ? POLLS_OFF : ''),
        messages: [
          ...earlier.map((m) => ({ role: m.role, content: m.content })),
          { role: 'user' as const, content: `<trip>\n${context}\n</trip>\n${peopleBlock}${checkBlock}\n${picks ? `\n${picks}\n` : ''}${content.block ? `\n${content.block}\n` : ''}\n${message}` },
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
    type RawItem = DraftItem & { flight_number?: string; poll?: string };
    const parsed = JSON.parse(out && out.type === 'text' ? out.text : '{}') as { off_topic?: boolean; apply_now?: boolean; reply?: string; suggestions?: RawItem[]; resources?: unknown[]; changes?: RawChange[]; followups?: unknown[] };
    const offTopic = parsed.off_topic === true;
    const applyNow = !offTopic && parsed.apply_now === true;
    // Flight numbers ride along until they're looked up; polls stay on the plan (the app groups the options).
    const numbers = new Map<DraftItem, string>();
    const all: DraftItem[] = (offTopic ? [] : (parsed.suggestions ?? []).slice(0, 6)).map(({ flight_number, poll, ...item }) => {
      const d: DraftItem = { ...item, ...(val(poll) && body.polls !== false ? { poll: val(poll).slice(0, 60) } : {}) };
      const n = val(flight_number).replace(/[\s-]+/g, '').toUpperCase();
      if (n && d.category === 'travel' && d.subtype === 'flight') numbers.set(d, n);
      return d;
    });
    const { changes, used: swapped } = offTopic ? { changes: [], used: new Set<number>() } : toChanges(parsed.changes ?? [], (items ?? []).slice(0, MAX_ITEMS), people, all, applyNow ? 30 : 8);
    // Big changes (several plans removed, the whole trip moved) wait for them to check, whatever the model said.
    const big = changes.some((c) => c.action === 'shift') || changes.filter((c) => c.action === 'remove').length >= 3;
    const madeNow = applyNow && !big;
    if (madeNow) for (const c of changes) c.auto = true;
    const suggestions = all.filter((_, n) => !swapped.has(n));
    const swaps = changes.map((c) => c.with).filter((w): w is DraftItem => !!w);
    let replyText = (parsed.reply ?? '').trim().slice(0, 2000) || (offTopic ? 'I can only help with this trip and travel plans.' : 'Sorry, I lost my train of thought. Try again?');
    if (applyNow && big) replyText = `That's a big change, so I haven't made it yet. Check the changes below and tap Apply all when they look right.\n\n${replyText}`;
    // Real flights: by number when they gave one, else picked from live fares (both metered, Travel credits).
    const flightNote = await realFlights(user, [...suggestions, ...swaps], numbers, people.length).catch(() => '');
    if (flightNote) replyText = `${replyText}\n\n${flightNote}`;
    // Renamed plans link to the place they're now at, like new ones.
    const renamed = changes.filter((c) => c.action === 'edit' && c.edit?.title);
    const renamedItems = renamed.map((c) => {
      const it = (items ?? []).find((i) => i.id === c.itemId)!;
      return { category: it.category, subtype: it.subtype, title: c.edit!.title!, location: val(it.details?.location) } as DraftItem;
    });
    await linkPlaces(user, { items: [...suggestions, ...swaps, ...renamedItems] }).catch(() => undefined);
    // Today's price for suggested hotel stays (Stay22, free to us).
    const stayNote = await fillStayPrices([...suggestions, ...swaps], people.length).catch(() => '');
    if (stayNote) replyText = `${replyText}\n\n${stayNote}`;
    renamed.forEach((c, n) => {
      const r = renamedItems[n];
      c.edit = { ...c.edit, placeName: r.placeName ?? '', googlePlaceId: r.googlePlaceId ?? '' };
    });
    const result = {
      reply: replyText,
      applyNow: madeNow,
      suggestions,
      resources: offTopic || madeNow
        ? []
        : [...new Set((parsed.resources ?? []).filter((r): r is string => typeof r === 'string').map((r) => r.trim().toUpperCase()))]
            .map((r) => content.cards.get(r))
            .filter((c): c is SaveableCard => !!c)
            .slice(0, MAX_RESOURCES),
      changes,
      // Not saved with the message: only the latest answer's follow-ups are shown.
      followups: (offTopic ? [] : (parsed.followups ?? []))
        .filter((f): f is string => typeof f === 'string')
        .map((f) => f.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 3),
    };
    await recordCandidates(user, [...suggestions, ...swaps]).catch(() => undefined);

    // Off-topic asks are free for the first few a day (ai_finish), then charged like any other.
    const { used, left } = await aiFinish(user, run, offTopic ? 'off_topic' : 'ok', answer, { note: `Trip assistant: ${trip.title}` });
    const row = { trip_id: tripId, role: 'assistant', content: result.reply, suggestions: result.suggestions };
    const extra = { ...(result.changes.length ? { changes: result.changes } : {}), ...(result.resources.length ? { resources: result.resources } : {}) };
    // Changes need the column from ai-report.sql, resources the one from trip-assistant-resources.sql; without
    // them the answer is still saved, minus those (they still show this time).
    const save = (r: object) => rest<{ id: number; created_at: string }[]>(user, 'trip_ai_messages?select=id,created_at', r);
    const [saved] =
      (Object.keys(extra).length ? await save({ ...row, ...extra }) : null) ??
      (result.changes.length ? await save({ ...row, changes: result.changes }) : null) ??
      (await save(row)) ??
      [];
    return reply({
      question: { id: asked[0]?.id, createdAt: asked[0]?.created_at },
      answer: { id: saved?.id, createdAt: saved?.created_at, model: answer.model, ...result },
      credits: { used, left: left ?? Math.max(run.available - used, 0) },
    });
  }
}

/**
 * Gives the assistant's flights real details: a flight number they gave is looked up (its airports, terminals
 * and times on that day, AeroDataBox), any other flight gets one picked from live fares (Ignav), like AI
 * drafts. Both count against the plan's monthly allowance, then Travel credits. Returns a line for the reply
 * when something couldn't be checked.
 */
async function realFlights(user: Me, list: DraftItem[], numbers: Map<DraftItem, string>, travellers: number): Promise<string> {
  const flights = list.filter((i) => i.category === 'travel' && i.subtype === 'flight' && DAY.test(i.day));
  const notes: string[] = [];
  const byNumber = flights.filter((f) => numbers.has(f));
  await Promise.all(
    byNumber.map(async (item) => {
      const number = numbers.get(item)!;
      const { answer } = await lookupFlightNumber(user, number, item.day);
      const from = airportCodeFor(item.from || '');
      const to = airportCodeFor(item.to || '');
      let legs = answer.flights;
      // One number can fly several legs that day (LAX → HND → BKK): keep the ones between their airports.
      const start = legs.findIndex((l) => l.from.code === from);
      const end = legs.findIndex((l) => l.to.code === to);
      if (start >= 0 && end >= start) legs = legs.slice(start, end + 1);
      if (!legs.length) {
        item.extra = { flightNumber: number };
        notes.push(
          answer.error === 'allowance-used'
            ? `I couldn't look up ${number}: this month's flight lookups and your Travel credits are used up, so check its times.`
            : `I couldn't find ${number} on ${item.day}, so its times are my guess. Check them against your booking.`,
        );
        return;
      }
      const first = legs[0];
      const last = legs[legs.length - 1];
      const place = (e: { code: string; city: string }) => `${e.city || cityOf(e.code)} (${e.code})`;
      const terminal = (t?: string) => (t ? `, Terminal ${t.replace(/^T(?=\d)/i, '').replace(/^terminal\s*/i, '')}` : '');
      item.from = place(first.from);
      item.to = place(last.to);
      item.day = first.departDay;
      item.time = first.departTime;
      item.endDay = last.arriveDay !== first.departDay ? last.arriveDay : '';
      item.endTime = last.arriveTime;
      item.flightTbd = undefined;
      item.flight = undefined;
      item.extra = {
        airline: first.airline || undefined,
        flightNumber: number,
        fromCode: first.from.code,
        toCode: last.to.code,
        fromTerminal: first.from.terminal,
        toTerminal: last.to.terminal,
        fromAddress: `${first.from.name} (${first.from.code})${terminal(first.from.terminal)}`,
        toAddress: `${last.to.name} (${last.to.code})${terminal(last.to.terminal)}`,
        ...(legs.length > 1
          ? {
              legs: legs.map((l) => ({
                from: place(l.from),
                to: place(l.to),
                fromCode: l.from.code,
                toCode: l.to.code,
                day: l.departDay,
                time: l.departTime,
                endDay: l.arriveDay,
                endTime: l.arriveTime,
                airline: l.airline || undefined,
                flightNumber: l.flightNumber,
                fromTerminal: l.from.terminal,
                toTerminal: l.to.terminal,
              })),
            }
          : {}),
      };
    }),
  );
  const rest = flights.filter((f) => !numbers.has(f));
  if (rest.length) {
    const fill = await fillFlights(user, rest, flightPrefs({ adults: Math.max(1, travellers) }), { maxSearches: 2 });
    if (fill.summary) notes.push(fill.summary.replace(/: tap Find flights on it\.$/, ', so its times are my guess for now.'));
  }
  return notes.join(' ');
}
