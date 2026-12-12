/**
 * A sample day's title from what's in it, so a list of days reads as different days:
 * "Beaches, tacos and drinks in Pacific Beach", "Museums and a ballgame", rather than
 * "A day in San Diego" over and over.
 */
import { planKind } from './plan-kind';
import type { ItineraryItem } from './types';

type Theme = { key: string; noun: string };

const THEMES: { key: string; noun: string; test: (sub: string, text: string) => boolean }[] = [
  { key: 'game', noun: 'a ballgame', test: (_s, t) => /\b(game|stadium|ballpark|petco park)\b/i.test(t) },
  { key: 'concert', noun: 'a concert', test: (_s, t) => /\b(concert|live music|gig|shell)\b/i.test(t) },
  { key: 'show', noun: 'a show', test: (_s, t) => /\b(comedy|theat(re|er)|show|opera)\b/i.test(t) },
  { key: 'zoo', noun: 'the zoo', test: (_s, t) => /\b(zoo|safari|aquarium|seaworld)\b/i.test(t) },
  { key: 'theme', noun: 'rides', test: (_s, t) => /\b(legoland|belmont park|theme park|coaster)\b/i.test(t) },
  { key: 'water', noun: 'time on the water', test: (_s, t) => /\b(kayak\w*|surf\w*|paddle|snorkel\w*|sail\w*|cruises?|ferry|boat)\b/i.test(t) },
  { key: 'brunch', noun: 'brunch', test: (s, t) => s === 'food' && /\b(breakfast|brunch|pancakes?)\b/i.test(t) },
  { key: 'coffee', noun: 'coffee', test: (s, t) => s === 'food' && /\b(coffee|caf[eé])\b/i.test(t) },
  { key: 'tacos', noun: 'tacos', test: (s, t) => s === 'food' && /\b(tacos?|taqueria|burritos?)\b/i.test(t) },
  { key: 'beer', noun: 'breweries', test: (_s, t) => /\b(beer|brew\w*|ipa)\b/i.test(t) },
  { key: 'dessert', noun: 'dessert', test: (s, t) => s === 'food' && /\b(desserts?|ice cream|gelato)\b/i.test(t) },
  { key: 'tasting', noun: 'a tasting menu', test: (s, t) => s === 'food' && /\btasting menu\b/i.test(t) },
  { key: 'market', noun: 'a market', test: (s, t) => s === 'food' && /\bmarket\b/i.test(t) },
  { key: 'food', noun: 'good food', test: (s) => s === 'food' },
  { key: 'drinks', noun: 'drinks', test: (s, t) => s === 'nightlife' || /\b(drinks|cocktails?|bars?)\b/i.test(t) },
  { key: 'beach', noun: 'beaches', test: (s, t) => s === 'beach' || /\b(beach|cove|tide ?pools?)\b/i.test(t) },
  { key: 'hike', noun: 'a hike', test: (s) => s === 'hike' },
  { key: 'museum', noun: 'museums', test: (s) => s === 'museum' },
  { key: 'sights', noun: 'sights', test: () => true },
];

function themeOf(item: Pick<ItineraryItem, 'subtype' | 'title' | 'details'>): Theme {
  const text = [item.title, item.details.placeName ?? ''].join(' ');
  const t = THEMES.find((x) => x.test(item.subtype, text))!;
  return { key: t.key, noun: t.noun };
}

const listWords = (w: string[]) => (w.length < 2 ? (w[0] ?? '') : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`);

/**
 * "Beaches, tacos and drinks in Pacific Beach". The top three things the day is about, in the order they
 * happen; the part of town when most of the day is there. `away` names a town for a day out.
 */
export function dayTitle(items: Pick<ItineraryItem, 'category' | 'subtype' | 'title' | 'details'>[], city: string, away?: string): string {
  if (away) return `A day out to ${away}`;
  const acts = items.filter((i) => i.category === 'activity');
  if (!acts.length) return `A day in ${city}`;
  const nameOf = (i: (typeof acts)[number]) => {
    const k = planKind(i, city);
    return k.kind === 'place' ? k.name : undefined;
  };
  // Two stops: just name them ("USS Midway Museum and Seaport Village").
  const names = acts.map(nameOf);
  if (acts.length <= 2 && names.every(Boolean) && names.join('').length <= 48) return listWords(names as string[]);
  const counts = new Map<string, { theme: Theme; n: number; first: number }>();
  acts.forEach((i, n) => {
    let th = themeOf(i);
    // A lone vague stop reads better by its name: "Balboa Park", not "sights".
    if (th.key === 'sights' && nameOf(i) && nameOf(i)!.length <= 24 && acts.filter((x) => themeOf(x).key === 'sights').length === 1) th = { key: `name:${nameOf(i)}`, noun: nameOf(i)! };
    const c = counts.get(th.key) ?? { theme: th, n: 0, first: n };
    c.n++;
    counts.set(th.key, c);
  });
  // "Good food" and "sights" are vague: use them only when there's nothing more specific.
  const vague = new Set(['food', 'sights']);
  let picked = [...counts.values()].sort((a, b) => Number(vague.has(a.theme.key)) - Number(vague.has(b.theme.key)) || b.n - a.n || a.first - b.first).slice(0, 3);
  if (picked.length === 3 && vague.has(picked[2].theme.key)) picked = picked.slice(0, 2);
  picked.sort((a, b) => a.first - b.first);
  const words = picked.map((p) => p.theme.noun);
  const areas = new Map<string, number>();
  for (const i of acts) {
    const k = planKind(i, city);
    const area = k.area;
    if (area) areas.set(area, (areas.get(area) ?? 0) + 1);
  }
  const [topArea, inArea] = [...areas].sort((a, b) => b[1] - a[1])[0] ?? [];
  const where = topArea && inArea! * 2 > acts.length && !words.some((w) => w.toLowerCase().includes(topArea.toLowerCase())) ? ` in ${topArea}` : '';
  const text = listWords(words) + where;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Easy day", "Full day", "Packed day" by how many stops. */
export function dayPace(stops: number): string {
  return stops <= 3 ? 'Easy day' : stops >= 6 ? 'Packed day' : 'Full day';
}
