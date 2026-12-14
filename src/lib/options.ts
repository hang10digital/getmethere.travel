import { itemTime } from './item-types';
import type { ItineraryItem } from './types';

/**
 * Options to choose from: a planner offers two or three alternatives for the same slot (three hotels, two
 * dinners) and the client picks one. Plans in a set share details.choice (a group id); the one that was
 * picked has details.picked. Nothing else changes, so every other view keeps working:
 *  - settled(): the plans that count (the pick, or the first option until one is picked), for the budget,
 *    trip check, map, calendar, today view and printout, so three hotel options aren't three hotels
 *  - dayUnits(): one day's plans with each undecided set gathered into one box
 */

const groupOf = (i: ItineraryItem) => i.details.choice || null;
const order = (a: ItineraryItem, b: ItineraryItem) =>
  `${a.day ?? '9'} ${a.time ?? '99'} ${a.createdAt ?? ''} ${a.id}`.localeCompare(`${b.day ?? '9'} ${b.time ?? '99'} ${b.createdAt ?? ''} ${b.id}`);

/** Every set of options with at least two plans in it, by group id. */
export function optionSets(items: ItineraryItem[]): Map<string, ItineraryItem[]> {
  const sets = new Map<string, ItineraryItem[]>();
  for (const i of items) {
    const g = groupOf(i);
    if (g) (sets.get(g) ?? sets.set(g, []).get(g)!).push(i);
  }
  for (const [g, list] of sets) {
    if (list.length < 2) sets.delete(g);
    else list.sort(order);
  }
  return sets;
}

/** The set an item belongs to (two or more plans), or null. */
export function setOf(item: ItineraryItem, items: ItineraryItem[]): ItineraryItem[] | null {
  const g = groupOf(item);
  if (!g) return null;
  const list = items.filter((i) => groupOf(i) === g).sort(order);
  return list.length > 1 ? list : null;
}

/** The plan a set stands for: the picked one, else the first. */
export const leadOf = (set: ItineraryItem[]) => set.find((i) => i.details.picked) ?? set[0];

/** The trip's plans with each set of options counted once. */
export function settled(items: ItineraryItem[]): ItineraryItem[] {
  const sets = optionSets(items);
  if (!sets.size) return items;
  const keep = new Set([...sets.values()].map((s) => leadOf(s).id));
  return items.filter((i) => {
    const g = groupOf(i);
    return !g || !sets.has(g) || keep.has(i.id);
  });
}

export type DayUnit =
  | { kind: 'plan'; item: ItineraryItem; picked?: number }
  | { kind: 'options'; id: string; items: ItineraryItem[] };

/**
 * One day's plans (already in order) ready to list: an undecided set becomes one 'options' unit where its
 * first option sits; a decided set shows only the pick, with how many options it was picked from.
 */
export function dayUnits(dayItems: ItineraryItem[], all: ItineraryItem[] = dayItems): DayUnit[] {
  const sets = optionSets(all);
  const units: DayUnit[] = [];
  const done = new Set<string>();
  for (const item of dayItems) {
    const g = groupOf(item);
    const set = g ? sets.get(g) : undefined;
    if (!g || !set) {
      units.push({ kind: 'plan', item });
      continue;
    }
    if (done.has(g)) continue;
    done.add(g);
    const pick = set.find((i) => i.details.picked);
    const here = set.filter((i) => dayItems.some((d) => d.id === i.id));
    if (pick) {
      if (here.some((i) => i.id === pick.id)) units.push({ kind: 'plan', item: pick, picked: set.length });
    } else if (here.length > 1) units.push({ kind: 'options', id: g, items: here });
    else units.push({ kind: 'plan', item });
  }
  return units;
}

/** A new group id for a set of options. */
export const newChoiceId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Details for picking `item` in its set (true) or clearing the pick (false), for every plan in the set. */
export function pickChanges(item: ItineraryItem, set: ItineraryItem[], pick: boolean): { item: ItineraryItem; picked: boolean }[] {
  return set
    .map((i) => ({ item: i, picked: pick && i.id === item.id }))
    .filter(({ item: i, picked }) => !!i.details.picked !== picked);
}

/** Sets nobody has picked from yet: the trip's open polls. */
export const openSets = (items: ItineraryItem[]) => [...optionSets(items).values()].filter((s) => !s.some((i) => i.details.picked));

/** Options that lost: every plan in a decided set except the pick. They fold away (the pick shows instead). */
export function foldedIds(items: ItineraryItem[]): Set<string> {
  const out = new Set<string>();
  for (const set of optionSets(items).values()) {
    if (set.some((i) => i.details.picked)) for (const i of set) if (!i.details.picked) out.add(i.id);
  }
  return out;
}

/** The option the group likes best (most 👍 minus 👎), or null when nobody's ahead. */
export function leaderOf(set: ItineraryItem[], scoreOf: (item: ItineraryItem) => number): string | null {
  const scored = set.map((i) => ({ id: i.id, s: scoreOf(i) })).sort((a, b) => b.s - a.s);
  return scored[0] && scored[0].s > 0 && (!scored[1] || scored[1].s < scored[0].s) ? scored[0].id : null;
}

/**
 * For views with one spot per plan (calendar, map): an undecided set's stand-in says it's still a choice,
 * "Lunch in Mammoth · 3 options", so it isn't mistaken for the plan.
 */
export function markUndecided(list: ItineraryItem[], all: ItineraryItem[]): ItineraryItem[] {
  const open = new Map(openSets(all).map((s) => [s[0].id, s]));
  if (!open.size) return list;
  return list.map((i) => {
    const set = open.get(i.id);
    return set ? { ...i, title: `${pollName(set)} · ${set.length} options` } : i;
  });
}

/** The most common town of a set's options, when most of them share one ("Mammoth Lakes"). */
function sharedPlace(set: ItineraryItem[]): string | null {
  const counts = new Map<string, number>();
  for (const i of set) {
    const l = (i.details.location ?? '').split(',')[0].trim();
    if (l) counts.set(l, (counts.get(l) ?? 0) + 1);
  }
  const [best] = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return best && best[1] * 2 > set.length ? best[0] : null;
}

/**
 * A poll's name: the planner's own (details.pollName), else worked out from the options. All food at noon
 * is "Lunch in Mammoth"; all hotels "Where to stay in Lisbon"; a mix (lunch, a hike, a museum) is named
 * for the time of day ("Afternoon in Mammoth") or, with no time, "Things to do".
 */
export function pollName(set: ItineraryItem[]): string {
  const own = set.find((i) => i.details.pollName?.trim())?.details.pollName?.trim();
  if (own) return own;
  const kinds = new Set(set.map((i) => `${i.category}/${i.subtype}`));
  const cats = new Set(set.map((i) => i.category));
  const time = set.map((i) => i.time).find(Boolean) ?? (set[0] ? (itemTime(set[0]) === '99:99' ? null : itemTime(set[0])) : null);
  const hour = time ? Number(time.slice(0, 2)) : null;
  const part = hour === null ? null : hour < 11 ? 'Morning' : hour < 14 ? 'Midday' : hour < 17 ? 'Afternoon' : 'Evening';
  const meal = hour === null ? 'Where to eat' : hour < 11 ? 'Breakfast' : hour < 15 ? 'Lunch' : hour < 17 ? 'Snack stop' : 'Dinner';
  let what: string;
  if (kinds.size === 1 && set[0]?.subtype === 'food') what = meal;
  else if (cats.size === 1 && set[0]?.category === 'stay') what = 'Where to stay';
  else if (cats.size === 1 && set[0]?.category === 'travel') what = 'Getting there';
  else if (kinds.size === 1 && set[0]?.subtype === 'hike') what = 'Which hike';
  else what = part ?? 'Things to do';
  const place = sharedPlace(set);
  return place ? `${what} in ${place}` : what;
}
