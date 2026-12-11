/**
 * "A typical day" on a city page: a morning, an afternoon and an evening in the city, plus a day out,
 * built from what travellers really did there. It tries to be a day someone could actually do:
 *
 * - Each pick suits its time of day: the time travellers gave it, or, when they gave none, its kind
 *   (bars and izakaya at night, breakfasts and markets in the morning, museums before closing time).
 * - The three city picks hang together: places travellers did on the same day score higher, and once
 *   we know where places are (place-coords.ts), long hops across town score lower.
 * - It leans towards the reader's travel styles from their profile (Food, Culture, Outdoors...).
 * - "New ideas" draws a fresh batch: a little chance per pick, and last batch's picks sit out if there's
 *   anything else that fits.
 */
import type { City, Place, TimeOfDay } from './discover';
import type { LatLng } from './geocode';

export type SlotName = 'Morning' | 'Afternoon' | 'Evening' | 'Day out';
export type PlannedSlot = {
  when: SlotName;
  place: Place;
  /** When to go, e.g. "09:00": the usual time travellers gave, or a sensible default. */
  time?: string;
  /** Why it was picked, shortest first: "Matches Food", "Same day as teamLab Planets". */
  why: string[];
  /** How far it is from the stop before, when both are on the map. */
  km?: number;
};

const SLOTS: { name: Exclude<SlotName, 'Day out'>; time: TimeOfDay; from: string; to: string; fallback: string }[] = [
  { name: 'Morning', time: 'morning', from: '06:00', to: '11:59', fallback: '09:30' },
  { name: 'Afternoon', time: 'afternoon', from: '11:00', to: '17:29', fallback: '14:00' },
  { name: 'Evening', time: 'evening', from: '17:00', to: '23:59', fallback: '19:00' },
];

const MORNING_WORDS = /breakfast|brunch|coffee|caf[eé]|bakery|market|temple|shrine|sunrise|garden|park|walk|hike|run|fish/i;
const EVENING_WORDS = /dinner|izakaya|yakitori|bar\b|bars\b|pub|cocktail|wine|sake|jazz|night|show|concert|karaoke|sunset|alley|yokocho|tapas|rooftop/i;

/** The times of day a place makes sense at, from its kind and name, when travellers gave no time. */
function fitsByKind(p: Place): TimeOfDay[] {
  const name = p.title;
  switch (p.subtype) {
    case 'nightlife':
      return ['evening'];
    case 'museum':
      return ['morning', 'afternoon'];
    case 'hike':
      return ['morning'];
    case 'beach':
      return ['morning', 'afternoon'];
    case 'food':
      if (MORNING_WORDS.test(name)) return ['morning'];
      if (EVENING_WORDS.test(name)) return ['evening'];
      return ['afternoon', 'evening'];
    default:
      if (EVENING_WORDS.test(name)) return ['evening'];
      return ['morning', 'afternoon'];
  }
}

/** Whether a place suits a slot. A time travellers gave wins, unless it clearly can't be right. */
function fits(p: Place, slot: (typeof SLOTS)[number]): boolean {
  if (p.dayTrip || p.timeOfDay === 'full day') return false;
  // Never a bar crawl at breakfast, whatever someone typed.
  if (p.subtype === 'nightlife' && slot.time !== 'evening') return false;
  if (p.usualTime) return p.usualTime >= slot.from && p.usualTime <= slot.to;
  if (p.timeOfDay) return p.timeOfDay === slot.time;
  return fitsByKind(p).includes(slot.time);
}

/** Profile travel styles and what they mean in a city: kinds of place, and words in names and tips. */
const STYLE_LIKES: Record<string, { subtypes?: string[]; words?: RegExp }> = {
  Food: { subtypes: ['food'], words: /market|food|street food|ramen|sushi|tapas|tasting/i },
  Culture: { subtypes: ['museum', 'tour'], words: /museum|gallery|temple|shrine|cathedral|palace|castle|history|old town/i },
  Outdoors: { subtypes: ['hike', 'beach'], words: /park|garden|hike|walk|trail|mount|lake|river/i },
  Adventure: { subtypes: ['hike'], words: /hike|climb|kayak|surf|dive|bike|zip/i },
  Beach: { subtypes: ['beach'], words: /beach|island|bay|coast/i },
  Nightlife: { subtypes: ['nightlife'], words: /bar|club|night|cocktail|izakaya|jazz/i },
  'City breaks': { subtypes: ['tour', 'museum'], words: /view|observatory|sky|tower|district|crossing/i },
  Family: { words: /kid|family|zoo|aquarium|disney|theme park|teamlab|science/i },
  Wellness: { words: /onsen|spa|bath|yoga|sauna|garden|massage/i },
  'Slow travel': { words: /garden|park|caf[eé]|walk|neighbourhood|neighborhood|stroll|market/i },
  Budget: { words: /free|market|street|walk|park|shrine|temple/i },
  Luxury: { words: /omakase|tasting|michelin|fine dining|rooftop|spa|champagne/i },
  Backpacking: { words: /street food|market|hostel|free|walk/i },
  Solo: { words: /walk|museum|caf[eé]|market|bar/i },
};

/** Which of the reader's styles a place matches. */
export function stylesMatched(p: Place, styles: string[]): string[] {
  // The name only: tips mention all sorts ("walk over from the station") and would match everything.
  const text = p.title;
  return styles.filter((st) => {
    const like = STYLE_LIKES[st];
    return !!like && (like.subtypes?.includes(p.subtype) || like.words?.test(text));
  });
}

/** A small seeded random number generator, so a batch stays put until "New ideas" is pressed. */
function random(seed: number) {
  let t = seed * 2654435761 + 1;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function kmBetween(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/**
 * Plans a day in a city. `seed` 0 is the best-known day; other seeds shuffle among good options.
 * `avoid` holds the last batch's place keys, so a refresh shows something new when it can.
 */
export function planDay(
  city: City,
  { styles = [], seed = 0, avoid = [], where = {} }: { styles?: string[]; seed?: number; avoid?: string[]; where?: Record<string, LatLng | null> },
): PlannedSlot[] {
  const rand = random(seed + 1);
  const jitter = seed === 0 ? 0 : 3;
  const used = new Set<string>();
  const out: PlannedSlot[] = [];
  const popularity = (p: Place) => Math.log2(1 + p.trips.length) * 2;

  let lastTime = '00:00';
  for (const slot of SLOTS) {
    const before = out.filter((s) => s.when !== 'Day out');
    let best: { p: Place; score: number; why: string[]; km?: number } | null = null;
    for (const p of city.places) {
      if (used.has(p.key) || !fits(p, slot)) continue;
      // Keep the day in order: no afternoon pick that travellers usually start before the morning's.
      if (p.usualTime && p.usualTime < lastTime) continue;
      const why: string[] = [];
      let score = popularity(p);
      const liked = stylesMatched(p, styles);
      if (liked.length) {
        score += 2 + liked.length;
        why.push(`Matches ${liked.slice(0, 2).join(' and ')}`);
      }
      for (const prev of before) {
        const together = city.together[prev.place.key]?.[p.key] ?? 0;
        if (together) {
          score += 2 + together;
          why.unshift(`Same day as ${prev.place.title} in ${together} ${together === 1 ? 'trip' : 'trips'}`);
        }
      }
      // Distance from the previous stop, when both are on the map.
      const prev = before[before.length - 1];
      const a = prev ? where[prev.place.key] : null;
      const b = where[p.key];
      const km = a && b ? kmBetween(a, b) : undefined;
      if (km !== undefined) score += km < 3 ? 2 : km < 8 ? 0.5 : km < 15 ? -2 : -5;
      if (avoid.includes(p.key)) score -= 6;
      score += rand() * jitter;
      if (!best || score > best.score) best = { p, score, why, km };
    }
    if (best) {
      used.add(best.p.key);
      const time = best.p.usualTime ?? slot.fallback;
      lastTime = time;
      out.push({ when: slot.name, place: best.p, time, why: best.why, km: best.km });
    }
  }

  // The day out: popular, liked, and different from last time when there's a choice.
  let out2: { p: Place; score: number; why: string[] } | null = null;
  for (const p of city.dayTrips) {
    const liked = stylesMatched(p, styles);
    let score = popularity(p) + (liked.length ? 2 + liked.length : 0) + rand() * jitter;
    if (avoid.includes(p.key)) score -= 6;
    if (!out2 || score > out2.score) out2 = { p, score, why: liked.length ? [`Matches ${liked.slice(0, 2).join(' and ')}`] : [] };
  }
  if (out2) out.push({ when: 'Day out', place: out2.p, why: out2.why });
  return out;
}

/** How many different days the planner could make, roughly: whether "New ideas" is worth showing. */
export function hasAlternatives(city: City): boolean {
  return city.places.length > 3 || city.dayTrips.length > 1;
}
