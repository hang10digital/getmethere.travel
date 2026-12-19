import { countryByCode, flag } from './countries';
import { daysBetween, formatDay } from './dates';
import { IDP_LINKS, type IdpAnswer } from './driving-rules';
import { entryLink, entrySource, entryTodo, needsAction, passportName, type EntryAnswer } from './entry-check';
import { placeOf } from './geo';
import { isCarRental } from './item-types';
import { formatTime } from './prefs-core';
import { airportCoords } from './airport-coords';
import { minKey, openAt } from './opening-hours';
import type { ItineraryItem } from './types';
import './geo-now';

/**
 * Trip check: plain rules (no AI, no network, no credits) that look over an itinerary for the gaps people
 * really hit on the road. Works on AI drafts and saved trips alike.
 *
 * - a night with nowhere to sleep
 * - two places far apart on consecutive plans with nothing getting you between them
 * - a plan that starts before you land, or plans that overlap
 * - a tight connection between flights
 * - a stay that runs past the day you fly home
 * - a stay or plan booked for while you're still on a long flight or overnight journey
 * - two stays on the same night
 * - changing airports on a connection
 * - landing in the small hours (or early morning) when the stay only starts that day
 * - a trip that ends far from where it started with no way home
 * - a hire car with no drop-off
 *
 * Each issue says what's wrong in plain words and carries `ask`, a message the AI can act on to fix it.
 */
export type TripIssue = {
  /** Stable for the same problem, so a dismissed one stays dismissed. */
  id: string;
  kind: 'stay' | 'gap' | 'clash' | 'connection' | 'overstay' | 'transit' | 'double' | 'airport' | 'arrival' | 'home' | 'car' | 'todo' | 'entry' | 'drive' | 'health' | 'hours';
  /** problem: something will go wrong on the trip. tip: worth a look. */
  level: 'problem' | 'tip';
  title: string;
  detail: string;
  /** The day to fix it on (first night, the day of the clash...). */
  day: string;
  /** For missing nights: the morning after the last night (a stay's check-out). */
  endDay?: string;
  /** The town it's about, for "Find a stay in Kyoto". */
  place?: string;
  /** The plans it's about. */
  itemIds: string[];
  /** What to tell the AI to fix it. */
  ask: string;
  /** Entry issues: the official page to act on, and our country page. */
  link?: { label: string; url: string };
  country?: string;
};

type Item = Pick<ItineraryItem, 'id' | 'category' | 'subtype' | 'title' | 'day' | 'time' | 'details'>;

const FAR_KM = 150;
const MIN_CONNECTION = 60;

const mins = (t?: string | null) => (t && /^\d{2}:\d{2}/.test(t) ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null);
const town = (s?: string) => (s ?? '').split(',').map((p) => p.trim()).filter(Boolean).pop() ?? '';
const shortPlace = (s?: string) => {
  const parts = (s ?? '').split(',').map((p) => p.trim()).filter(Boolean);
  // "Shinjuku, Tokyo, Japan" reads best as "Tokyo"; "Kyoto" stays "Kyoto".
  return parts.length >= 3 ? parts[parts.length - 2] : parts.length === 2 && parts[1].length > 3 ? parts[1] : (parts[0] ?? '');
};
const nextDay = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
const nightsLabel = (n: number) => `${n} ${n === 1 ? 'night' : 'nights'}`;
/** Group trips: two plans for different people (split plans) never clash. Missing or empty = everyone. */
const together = (a: Item, b: Item) => {
  const x = a.details.who ?? [];
  const y = b.details.who ?? [];
  return !x.length || !y.length || x.some((w) => y.includes(w));
};

/** Coordinates looked up on the map for places our bundled list doesn't know (towns with no airport). */
export type ExtraCoords = Record<string, [number, number] | null>;

/** Rough coordinates for a place name, from our bundled airport list (a city's own airport). */
function bundled(text?: string): [number, number] | null {
  const raw = text?.trim();
  if (!raw) return null;
  const code = raw.match(/\(([A-Z]{3})\)/)?.[1] ?? (/^[A-Z]{3}$/.test(raw) ? raw : undefined);
  if (code) return airportCoords(code);
  const place = placeOf(raw);
  if (!place || (place.kind !== 'city' && place.kind !== 'airport')) return null;
  const a = place.keys.find((k) => k.startsWith('a:'));
  return a ? airportCoords(a.slice(2)) : null;
}

/** Places on the trip that the bundled list can't place, to look up on the map (useTripCheck). */
export function unknownPlaces(all: Item[]): string[] {
  const names = new Set<string>();
  for (const i of all) {
    if (!i.day || i.category === 'other') continue;
    for (const n of ends(i)) if (n?.trim() && !bundled(n)) names.add(n.trim());
  }
  return [...names].slice(0, 30);
}

function km(a: [number, number], b: [number, number]) {
  const rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad;
  const dLng = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Where an item happens: start and end place (travel goes from → to; everything else stays put). */
function ends(i: Item): [string | undefined, string | undefined] {
  if (i.category === 'travel') return [i.details.from, i.details.to];
  return [i.details.location, i.details.location];
}

/** The words of each part of a place name, lower case: "The Westin, Mammoth" → [["the","westin"],["mammoth"]]. */
const placeParts = (s?: string) =>
  (s ?? '')
    .toLowerCase()
    .split(',')
    .map((p) => p.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean))
    .filter((w) => w.length);

/**
 * Two names for the same town, however they're typed: "mammoth" and "Mammoth Lakes", "Kyoto" and
 * "Gion, Kyoto". True when every word of one part of a name appears in a part of the other.
 */
export function samePlace(a?: string, b?: string): boolean {
  const pa = placeParts(a);
  const pb = placeParts(b);
  const inside = (x: string[], y: string[]) => x.every((w) => y.includes(w));
  return pa.some((x) => pb.some((y) => inside(x, y) || inside(y, x)));
}

export function checkTrip(all: Item[], extra: ExtraCoords = {}): TripIssue[] {
  const where = (text?: string) => bundled(text) ?? (text ? (extra[text.trim()] ?? extra[text.trim().toLowerCase()] ?? null) : null);
  // Looked up on the map rather than known from our list: a bare "mammoth" can land on the wrong
  // Mammoth, so these are trusted less (see the far-apart check).
  const guessed = (text?: string) => !!text && !bundled(text);
  const dated = all
    .filter((i) => i.day)
    .sort((a, b) => `${a.day} ${a.time ?? '99'}`.localeCompare(`${b.day} ${b.time ?? '99'}`));
  if (!dated.length) return [];
  const issues: TripIssue[] = [];
  const stays = dated.filter((i) => i.category === 'stay');
  const travel = dated.filter((i) => i.category === 'travel');
  const first = dated[0].day!;
  const last = dated.reduce((m, i) => [m, i.day!, i.details.endDay && i.category !== 'stay' ? i.details.endDay : ''].sort().pop()!, first);

  // 1. Every night needs a bed: a stay, or an overnight journey (or a multi-day tour, cruise, trek).
  // A list of plans around home (no stays and no travel) isn't a trip away, so it's left alone.
  if ((stays.length || travel.length) && first < last) {
    const covered = (night: string) =>
      dated.some((i) => {
        const end = i.details.endDay;
        if (i.category === 'stay') return end ? i.day! <= night && night < end : i.day === night;
        return !!end && end > i.day! && i.day! <= night && night < end;
      });
    // The traveller's base that night, for "Find a stay in …".
    const placeOn = (night: string) => {
      const that = dated.filter((i) => i.day === night && i.category !== 'stay');
      const lastThere = [...that].reverse().find((i) => i.category === 'travel' ? i.details.to : i.details.location);
      if (lastThere) return shortPlace(lastThere.category === 'travel' ? lastThere.details.to : lastThere.details.location);
      const before = [...stays].reverse().find((s) => s.day! <= night);
      return shortPlace(before?.details.location);
    };
    const nights = daysBetween(first, last).slice(0, -1);
    let run: string[] = [];
    const flush = () => {
      if (!run.length) return;
      const place = placeOn(run[0]);
      const span = run.length === 1 ? `the night of ${formatDay(run[0])}` : `${formatDay(run[0])} to ${formatDay(run[run.length - 1])} (${nightsLabel(run.length)})`;
      issues.push({
        id: `stay:${run[0]}:${run.length}`,
        kind: 'stay',
        level: 'problem',
        title: run.length === 1 ? `Nowhere to stay on ${formatDay(run[0])}` : `Nowhere to stay for ${nightsLabel(run.length)}`,
        detail: `Nothing covers ${span}${place ? ` in ${place}` : ''}.`,
        day: run[0],
        endDay: nextDay(run[run.length - 1]),
        place: place || undefined,
        itemIds: [],
        ask: `There's no place to stay for ${span}${place ? ` in ${place}` : ''}. Add a stay that covers ${run.length === 1 ? 'that night' : 'those nights'}, or extend a nearby stay if that makes more sense. Keep everything else.`,
      });
      run = [];
    };
    for (const n of nights) {
      if (covered(n)) flush();
      else run.push(n);
    }
    flush();
  }

  // 2. Far apart with nothing between: the end of one plan and the start of the next are 150+ km apart
  // and neither is a journey. Only places we can place on the map count, so it rarely cries wolf.
  type Spot = { place: string; pt: [number, number]; item: Item; before?: [number, number] };
  let at: Spot | null = null as Spot | null;
  const placed = dated.filter((i) => i.category !== 'other');
  for (const [n, i] of placed.entries()) {
    const [start, end] = ends(i);
    const startPt = where(start);
    if (at && startPt && i.category !== 'travel' && !samePlace(at.place, start)) {
      const d = km(at.pt, startPt);
      // A map guess that's far from both its neighbours while they're close to each other is the
      // wrong town of that name (a hotel's "mammoth" between two days in Mammoth Lakes), not a gap.
      const nextPt = placed.slice(n + 1).map((j) => where(ends(j)[0])).find((p): p is [number, number] => !!p);
      const wrongHere = guessed(start) && !!nextPt && km(at.pt, nextPt) <= FAR_KM;
      const wrongBefore = guessed(at.place) && !!at.before && km(at.before, startPt) <= FAR_KM;
      if (d > FAR_KM && !wrongHere && !wrongBefore) {
        const a = shortPlace(at.place) || town(at.place);
        const b = shortPlace(start) || town(start);
        issues.push({
          id: `gap:${at.item.id}:${i.id}`,
          kind: 'gap',
          level: 'problem',
          title: `No way to get from ${a} to ${b}`,
          detail: `${at.item.title} is in ${a}, then ${i.title} is in ${b} (${formatDay(i.day!)}), about ${Math.round(d / 10) * 10} km away, with no journey in between.`,
          day: i.day!,
          place: b,
          itemIds: [at.item.id, i.id],
          ask: `There's no travel between ${a} and ${b}: "${at.item.title}" (${formatDay(at.item.day!)}) is in ${a} and "${i.title}" (${formatDay(i.day!)}) is in ${b}, about ${Math.round(d)} km apart. Add the journey between them (train, flight, drive or bus, with realistic times), moving plans if needed.`,
        });
      }
    }
    // A travel item with a start the map knows also bridges from wherever they were.
    const endPt = where(end);
    const prev: Spot | null = at;
    if (endPt && prev && samePlace(prev.place, end)) {
      // Same town under another name: keep the point we trust more (our list over a map guess).
      at = guessed(end) && !guessed(prev.place) ? { ...prev, item: i } : { place: end!, pt: endPt, item: i, before: prev.before };
    } else if (endPt) at = { place: end!, pt: endPt, item: i, before: prev?.pt };
    else if (i.category === 'travel') at = null;
  }

  // 3. Clashes: something planned before you land, or two timed plans that overlap.
  for (const t of travel) {
    const arriveDay = t.details.endDay || t.day!;
    const arrive = mins(t.details.endTime);
    if (arrive === null) continue;
    for (const i of dated) {
      if (i.id === t.id || i.category === 'stay' || i.category === 'other' || i.day !== arriveDay) continue;
      const start = mins(i.time);
      const leave = mins(t.time);
      // Only plans after this journey sets off (or on the next day for overnight journeys) can clash with its landing.
      if (start === null || start >= arrive || (arriveDay === t.day && leave !== null && start < leave)) continue;
      // A stop along a drive (Calico on the way to Vegas) happens during it, not after it: only a plan at
      // the drive's destination can start before you get there.
      if (t.subtype === 'car' && !samePlace(i.details.location ?? '', t.details.to ?? '')) continue;
      issues.push({
        id: `clash:${t.id}:${i.id}`,
        kind: 'clash',
        level: 'problem',
        title: `${i.title} starts before you arrive`,
        detail: `It's at ${formatTime(i.time)} on ${formatDay(i.day!)}, but ${t.title} gets in at ${formatTime(t.details.endTime)}.`,
        day: i.day!,
        itemIds: [t.id, i.id],
        ask: `"${i.title}" is at ${i.time} on ${i.day}, but "${t.title}" only arrives at ${t.details.endTime}. Move it to a time that works after arrival (allow time to get from the station or airport), or to another day.`,
      });
    }
  }
  const timed = dated.filter((i) => i.category === 'activity' && mins(i.time) !== null && mins(i.details.endTime) !== null && (!i.details.endDay || i.details.endDay === i.day));
  for (let n = 1; n < timed.length; n++) {
    const a = timed[n - 1];
    const b = timed[n];
    if (a.day !== b.day || mins(b.time)! >= mins(a.details.endTime)!) continue;
    issues.push({
      id: `clash:${a.id}:${b.id}`,
      kind: 'clash',
      level: 'problem',
      title: `${a.title} and ${b.title} overlap`,
      detail: `On ${formatDay(a.day!)}, ${a.title} runs until ${formatTime(a.details.endTime)} but ${b.title} starts at ${formatTime(b.time)}.`,
      day: a.day!,
      itemIds: [a.id, b.id],
      ask: `"${a.title}" and "${b.title}" overlap on ${a.day}. Re-time one of them, or move one to another day.`,
    });
  }

  // 4. Tight connections between flights on the same journey.
  const flights = travel.filter((t) => t.subtype === 'flight');
  for (let n = 1; n < flights.length; n++) {
    const a = flights[n - 1];
    const b = flights[n];
    const land = mins(a.details.endTime);
    const leave = mins(b.time);
    if (land === null || leave === null || (a.details.endDay || a.day) !== b.day) continue;
    const gap = leave - land;
    if (gap < 0 || gap >= MIN_CONNECTION) continue;
    issues.push({
      id: `connection:${a.id}:${b.id}`,
      kind: 'connection',
      level: 'tip',
      title: `Only ${gap} min to change planes`,
      detail: `${a.title} lands at ${formatTime(a.details.endTime)} and ${b.title} leaves at ${formatTime(b.time)}. That's tight, especially if you change terminals.`,
      day: b.day!,
      itemIds: [a.id, b.id],
      ask: `The connection between "${a.title}" and "${b.title}" on ${b.day} is only ${gap} minutes. Suggest a safer connection with at least 90 minutes, or a later second flight.`,
    });
  }

  // 5. A stay that runs past the trip's last journey (paying for nights you're not there).
  const home = travel[travel.length - 1];
  if (home && home.day && home !== travel[0]) {
    for (const s of stays) {
      if (!s.details.endDay || s.details.endDay <= home.day || s.day! >= home.day) continue;
      issues.push({
        id: `overstay:${s.id}`,
        kind: 'overstay',
        level: 'problem',
        title: `${s.title} runs past your trip`,
        detail: `Check-out is ${formatDay(s.details.endDay)}, but you leave on ${formatDay(home.day)} (${home.title}).`,
        day: home.day,
        itemIds: [s.id, home.id],
        ask: `"${s.title}" checks out on ${s.details.endDay}, but they leave on ${home.day} with "${home.title}". Change the check-out to ${home.day}.`,
      });
    }
  }

  // 5b. Booked for while you're still on a long journey (a 2-day flight to Lisbon with the hotel starting
  // the day you leave, or a dinner in Lisbon the day before you land). Every night from the day you set
  // off to the day you get in is spent travelling. Plans and stays at a stop along the way (an overnight
  // layover hotel) are fine, and so are drives: one road-trip plan can run for days with motels en route.
  for (const t of travel) {
    const arriveDay = t.details.endDay;
    if (!t.day || !arriveDay || arriveDay <= t.day || t.subtype === 'car') continue;
    const legs = t.details.legs ?? [];
    const stops = legs.slice(0, -1).flatMap((l) => [l.to, l.toCode]).filter((s): s is string => !!s);
    const atStop = (place?: string) => {
      if (!place) return false;
      if (stops.some((s) => samePlace(s, place))) return true;
      const pt = where(place);
      return !!pt && legs.slice(0, -1).some((l) => {
        const stopPt = airportCoords(l.toCode) ?? where(l.to);
        return !!stopPt && km(pt, stopPt) <= 80;
      });
    };
    const landing = `${t.title} gets ${t.details.to ? `to ${shortPlace(t.details.to) || town(t.details.to)}` : 'in'}${t.details.endTime ? ` at ${formatTime(t.details.endTime)}` : ''} on ${formatDay(arriveDay)}`;
    for (const s of stays) {
      const out = s.details.endDay ?? nextDay(s.day!);
      const from = s.day! > t.day ? s.day! : t.day;
      const to = out < arriveDay ? out : arriveDay;
      if (from >= to || atStop(s.details.location) || !together(s, t)) continue;
      // Already flagged as running past the trip (same stay, same flight home): that fix covers it.
      if (issues.some((x) => x.id === `overstay:${s.id}` && x.itemIds.includes(t.id))) continue;
      const lost = daysBetween(from, to).length - 1;
      const all = s.day! >= t.day && out <= arriveDay;
      issues.push({
        id: `transit:${t.id}:${s.id}`,
        kind: 'transit',
        level: 'problem',
        title: all ? `${s.title} is while you're still travelling` : `${nightsLabel(lost)} at ${s.title} while you're still travelling`,
        detail: all
          ? `${landing}, but the stay is ${formatDay(s.day!)} to ${formatDay(out)}.`
          : `${landing}, but ${s.title} starts ${formatDay(s.day!)}, so ${lost === 1 ? 'one night is' : `${lost} nights are`} paid for while you're on the way.`,
        day: s.day!,
        itemIds: [t.id, s.id],
        ask: `"${s.title}" checks in on ${s.day} and out on ${out}, but "${t.title}" only arrives on ${arriveDay}${t.details.endTime ? ` at ${t.details.endTime}` : ''}, so they're still travelling for ${nightsLabel(lost)} of it. ${s.day! < arriveDay && out > arriveDay ? `Move the check-in to ${arriveDay} and keep the check-out` : `Move the stay to after they arrive`}, unless the stay should be somewhere along the way.`,
      });
    }
    // Plans in between: any day strictly inside the journey, or later the same day it sets off.
    // (The arrival day itself is the clash check above.)
    const leave = mins(t.time);
    for (const i of dated) {
      if (i.category !== 'activity' || !together(i, t) || atStop(i.details.location)) continue;
      const during = (i.day! > t.day && i.day! < arriveDay) || (i.day === t.day && leave !== null && (mins(i.time) ?? -1) > leave);
      if (!during) continue;
      issues.push({
        id: `transit:${t.id}:${i.id}`,
        kind: 'transit',
        level: 'problem',
        title: `${i.title} is while you're still travelling`,
        detail: `It's ${i.time ? `at ${formatTime(i.time)} ` : ''}on ${formatDay(i.day!)}, but ${landing}.`,
        day: i.day!,
        itemIds: [t.id, i.id],
        ask: `"${i.title}" is on ${i.day}${i.time ? ` at ${i.time}` : ''}, but they're still on "${t.title}" until ${arriveDay}${t.details.endTime ? ` ${t.details.endTime}` : ''}. Move it to a day after they arrive.`,
      });
    }
  }

  // 5c. Two stays on the same night (a double booking, or an old booking never cancelled). On group trips,
  // stays for different people (split plans) are fine.
  for (let a = 0; a < stays.length; a++) {
    for (let b = a + 1; b < stays.length; b++) {
      const x = stays[a];
      const y = stays[b];
      const xOut = x.details.endDay ?? nextDay(x.day!);
      const yOut = y.details.endDay ?? nextDay(y.day!);
      const from = x.day! > y.day! ? x.day! : y.day!;
      const to = xOut < yOut ? xOut : yOut;
      if (from >= to || !together(x, y)) continue;
      const n = daysBetween(from, to).length - 1;
      const span = n === 1 ? `the night of ${formatDay(from)}` : `${nightsLabel(n)} from ${formatDay(from)}`;
      issues.push({
        id: `double:${x.id}:${y.id}`,
        kind: 'double',
        level: 'problem',
        title: n === 1 ? `Two places to stay on ${formatDay(from)}` : `Two places to stay for ${nightsLabel(n)}`,
        detail: `${x.title} and ${y.title} both cover ${span}. If one is an old booking, cancel it.`,
        day: from,
        itemIds: [x.id, y.id],
        ask: `"${x.title}" (${x.day} to ${xOut}) and "${y.title}" (${y.day} to ${yOut}) both cover ${span}. Change the dates so each night has one stay, or remove the one that doesn't fit the route.`,
      });
    }
  }

  // 5d. Changing airports on a connection: one flight lands at JFK and the next leaves from LaGuardia
  // (within one ticket, or two flights within a day and a half). Only explicit airport codes count.
  type Hop = { item: Item; land?: string; landDay: string; landAt: number | null; next?: string; nextDay: string; nextAt: number | null; nextItem: Item };
  const hops: Hop[] = [];
  for (const f of flights) {
    const legs = f.details.legs ?? [];
    for (let k = 1; k < legs.length; k++) {
      const p = legs[k - 1];
      const q = legs[k];
      hops.push({ item: f, land: p.toCode, landDay: p.endDay || p.day || f.day!, landAt: mins(p.endTime), next: q.fromCode, nextDay: q.day || p.endDay || f.day!, nextAt: mins(q.time), nextItem: f });
    }
  }
  for (let n = 1; n < flights.length; n++) {
    const a = flights[n - 1];
    const b = flights[n];
    const aLegs = a.details.legs ?? [];
    const bLegs = b.details.legs ?? [];
    const landDay = a.details.endDay || a.day!;
    if (daysBetween(landDay, b.day!).length > 2) continue;
    hops.push({ item: a, land: aLegs.length > 1 ? aLegs[aLegs.length - 1].toCode : a.details.toCode, landDay, landAt: mins(a.details.endTime), next: bLegs.length > 1 ? bLegs[0].fromCode : b.details.fromCode, nextDay: b.day!, nextAt: mins(b.time), nextItem: b });
  }
  for (const h of hops) {
    if (!h.land || !h.next || h.land.toUpperCase() === h.next.toUpperCase() || !together(h.item, h.nextItem)) continue;
    const gap = h.landAt !== null && h.nextAt !== null ? (daysBetween(h.landDay, h.nextDay).length - 1) * 1440 + h.nextAt - h.landAt : null;
    const p = airportCoords(h.land);
    const q = airportCoords(h.next);
    const apart = p && q ? Math.round(km(p, q)) : null;
    // Different cities altogether (land in Lisbon, next flight from Porto) is a missing journey.
    const far = apart !== null && apart > FAR_KM;
    issues.push({
      id: `airport:${h.item.id}:${h.nextItem.id}:${h.land}:${h.next}`,
      kind: 'airport',
      level: far || (gap !== null && gap < 240) ? 'problem' : 'tip',
      title: far ? `No way to get from ${h.land} to ${h.next}` : `You change airports, ${h.land} to ${h.next}`,
      detail: `${h.item === h.nextItem ? 'One flight' : h.item.title} lands at ${h.land}, then ${h.item === h.nextItem ? 'the next' : h.nextItem.title} leaves from ${h.next}${apart !== null ? ` (about ${apart} km away)` : ''}${gap !== null ? ` ${gap < 120 ? `${gap} min` : `${Math.round(gap / 6) / 10} hours`} later` : ''}.${far ? '' : ' Allow time to cross town and check in again.'}`,
      day: h.nextDay,
      itemIds: h.item === h.nextItem ? [h.item.id] : [h.item.id, h.nextItem.id],
      ask: far
        ? `"${h.item.title}" lands at ${h.land} but "${h.nextItem.title}" leaves from ${h.next}, about ${apart} km away, with nothing in between. Add the journey between them or change a flight.`
        : `The connection from ${h.land} to ${h.next} means changing airports${gap !== null ? ` with ${gap} minutes` : ''}. Suggest a connection through one airport, or allow at least 4 hours and add the transfer between airports.`,
    });
  }

  // 5e. Landing in the small hours or early morning after an overnight journey, when the stay only starts
  // that day: land at 1 AM and the room isn't yours until the afternoon (book the night before), land at
  // 7 AM and it probably isn't ready yet (bag drop, early check-in).
  for (const t of travel) {
    const arriveDay = t.details.endDay;
    const land = mins(t.details.endTime);
    if (!arriveDay || land === null || land >= 11 * 60 || t.subtype === 'car') continue;
    const overnight = arriveDay > t.day!;
    const prev = new Date(Date.parse(`${arriveDay}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
    const dest = t.details.to;
    const there = (s: Item) => {
      if (samePlace(s.details.location, dest)) return true;
      const p = where(s.details.location);
      const q = where(dest) ?? airportCoords(t.details.toCode);
      return !!p && !!q && km(p, q) <= 80;
    };
    const s = stays.find((x) => x.day === arriveDay && there(x) && together(x, t));
    if (!s) continue;
    if (stays.some((x) => x !== s && x.day! <= prev && prev < (x.details.endDay ?? arriveDay) && there(x))) continue;
    const late = land < 6 * 60;
    if (!late && !overnight) continue;
    issues.push({
      id: `arrival:${t.id}:${s.id}`,
      kind: 'arrival',
      level: 'tip',
      title: late ? `You land at ${formatTime(t.details.endTime)}, but ${s.title} starts that night` : `Your room may not be ready when you land`,
      detail: late
        ? `${t.title} gets in at ${formatTime(t.details.endTime)} on ${formatDay(arriveDay)}. To have a bed when you arrive, the stay needs to start ${formatDay(prev)}.`
        : `${t.title} gets in at ${formatTime(t.details.endTime)} and check-in is usually mid-afternoon. Ask ${s.title} about early check-in or leaving your bags.`,
      day: arriveDay,
      itemIds: [t.id, s.id],
      ask: late
        ? `"${t.title}" lands at ${t.details.endTime} on ${arriveDay}, but "${s.title}" only starts on ${arriveDay}. Move the check-in to ${prev} so there's a room when they arrive, keeping the check-out.`
        : `"${t.title}" lands at ${t.details.endTime} on ${arriveDay} after an overnight journey, and "${s.title}" check-in is usually mid-afternoon. Suggest an easy first morning near the hotel (bag drop, breakfast, a walk) or starting the stay the night before.`,
    });
  }

  // 5f. No way home: the trip sets off from somewhere with a journey, but ends far from there with
  // nothing taking you back.
  const out0 = dated[0];
  const origin = out0.category === 'travel' ? out0.details.from : undefined;
  const homePt = where(origin) ?? airportCoords(out0.details.fromCode);
  const lastWhere = [...placed].reverse().find((i) => where(ends(i)[1]) || (i.category === 'travel' && airportCoords(i.details.toCode)));
  const backHome = travel.some((t) => t !== out0 && (samePlace(t.details.to, origin) || (() => {
    const p = where(t.details.to) ?? airportCoords(t.details.toCode);
    return !!p && !!homePt && km(p, homePt) <= FAR_KM;
  })()));
  if (origin && homePt && lastWhere && lastWhere !== out0 && !backHome && (stays.length || first < last)) {
    const endAt = ends(lastWhere)[1];
    const endPt = where(endAt) ?? airportCoords(lastWhere.details.toCode)!;
    if (!samePlace(endAt, origin) && km(endPt, homePt) > FAR_KM) {
      const home = shortPlace(origin) || town(origin);
      const away = shortPlace(endAt) || town(endAt);
      issues.push({
        id: `home:${lastWhere.id}`,
        kind: 'home',
        level: 'tip',
        title: `No way back to ${home}`,
        detail: `The trip starts with ${out0.title} from ${home}, but ends in ${away} with nothing getting you home.`,
        day: last,
        place: away,
        itemIds: [out0.id, lastWhere.id],
        ask: `The trip starts from ${home} but ends in ${away} with no journey back. Add the trip home from ${away} to ${home} on the last day (${last}), with realistic times.`,
      });
    }
  }
  // 6. A hire car with no drop-off day.
  for (const c of dated) {
    const hire = isCarRental(c);
    if (!hire || c.details.endDay) continue;
    issues.push({
      id: `car:${c.id}`,
      kind: 'car',
      level: 'tip',
      title: 'When does the car go back?',
      detail: `${c.title} (${formatDay(c.day!)}) has no drop-off day, so it's easy to forget.`,
      day: c.day!,
      itemIds: [c.id],
      ask: `"${c.title}" has no drop-off date. Set its end date and time to when they'll return the car, based on the rest of the trip.`,
    });
  }

  return issues.sort((a, b) => (a.level === b.level ? a.day.localeCompare(b.day) : a.level === 'problem' ? -1 : 1));
}

/** One message asking the AI to fix several issues at once. */
export function fixAllAsk(issues: TripIssue[]) {
  return `Please fix these problems with the plan, changing as little else as possible:\n${issues.map((i, n) => `${n + 1}. ${i.ask}`).join('\n')}`;
}

/**
 * Visa and entry: one issue per country on the trip that needs something before you fly (an online permit,
 * e-visa or visa) on your easiest passport. Per person: built from the viewer's own private nationality.
 */
export function entryIssues(answers: EntryAnswer[], day: string): TripIssue[] {
  return answers
    .filter((a) => needsAction(a.kind))
    .map((a) => {
      const name = countryByCode(a.dest)?.name ?? a.dest;
      const what = a.kind === 'eta' ? 'needs an online travel permit' : a.kind === 'evisa' ? 'needs an e-visa' : a.kind === 'visa' ? 'needs a visa' : 'isn’t letting visitors in';
      return {
        id: `entry-${a.dest}-${a.passport}-${a.kind}`,
        kind: 'entry' as const,
        level: a.kind === 'eta' ? ('tip' as const) : ('problem' as const),
        title: `${flag(a.dest)} ${name} ${what} on your ${passportName(a.passport)}`,
        detail: `${entryTodo(a)} (${entrySource(a)}: confirm before you go.)`,
        day,
        itemIds: [],
        ask: '',
        link: entryLink(a),
        country: a.dest,
      };
    });
}

/** Driving permits for rental cars and yellow fever certificates, as Trip check issues (per person, like entry). */
export function permitIssues({ idp, yellowFever }: { idp: IdpAnswer[]; yellowFever: string[] }, day: string): TripIssue[] {
  const out: TripIssue[] = [];
  for (const i of idp) {
    const name = countryByCode(i.dest)?.name ?? i.dest;
    out.push({
      id: `drive-${i.dest}-${i.licence}-${i.need}`,
      kind: 'drive',
      level: i.need === 'recommended' ? 'tip' : 'problem',
      title: i.need === 'not-valid' ? `${flag(i.dest)} Your licence isn’t valid in ${name}` : `${flag(i.dest)} ${name}: International Driving Permit ${i.need === 'required' ? 'needed' : 'advised'} for your rental car`,
      detail: i.note,
      day,
      itemIds: [],
      ask: '',
      link: i.need === 'not-valid' ? undefined : i.licence === 'GB' ? IDP_LINKS[1] : i.licence === 'US' ? IDP_LINKS[0] : undefined,
      country: i.dest,
    });
  }
  for (const c of yellowFever) {
    out.push({
      id: `health-yf-${c}`,
      kind: 'health',
      level: 'problem',
      title: `${flag(c)} ${countryByCode(c)?.name ?? c} wants a yellow fever certificate`,
      detail: 'Every arriving traveller must show proof of yellow fever vaccination. Get it at least 10 days before you arrive.',
      day,
      itemIds: [],
      ask: '',
      link: { label: 'Health entry rules', url: '/how-to/health-entry-rules' },
      country: c,
    });
  }
  return out;
}

/** Activities whose opening hours are worth checking: places with doors, not hikes or beaches. */
const HOURS_KINDS = new Set(['food', 'museum', 'tour', 'nightlife', 'other', 'reservation']);

/** The plans to look up opening hours for (timed, dated, from today on), with the name and town to search. */
export function hoursWanted(items: Item[], today: string): { key: string; name: string; town: string }[] {
  return items
    .filter((i) => i.day && i.time && i.day >= today && (i.category === 'activity' || i.subtype === 'reservation') && HOURS_KINDS.has(i.subtype) && !i.details.idea)
    .map((i) => ({ key: i.id, name: (i.details.placeName || i.title.replace(/^.*\b(at|in)\s+/i, '')).trim(), town: (i.details.location ?? '').split(',')[0].trim() }))
    .filter((p) => p.name.length >= 3 && p.town)
    .slice(0, 30);
}

/**
 * Plans at a time the place is shut, from its OpenStreetMap opening hours ("Tu-Su 10:00-18:00"): the museum
 * on its closed Monday, dinner before the kitchen opens. Places whose hours we can't read fully never warn.
 */
export function hoursIssues(items: Item[], hours: Record<string, string | undefined>, fmt: (t: string) => string = (t) => t): TripIssue[] {
  const out: TripIssue[] = [];
  for (const i of items) {
    const raw = hours[i.id];
    if (!raw || !i.day || !i.time) continue;
    const check = openAt(raw, i.day, i.time.slice(0, 5));
    if (!check || check.open) continue;
    const when = check.opens != null ? `It opens at ${fmt(minKey(check.opens))} that day.` : check.closes != null ? `It shuts at ${fmt(minKey(check.closes))} that day.` : 'It’s closed all that day.';
    out.push({
      id: `hours:${i.id}:${i.day}:${i.time.slice(0, 5)}`,
      kind: 'hours',
      level: 'problem',
      title: `${i.title} looks closed then`,
      detail: `${when} Opening hours from OpenStreetMap (${raw.slice(0, 60)}), so check before you go.`,
      day: i.day,
      itemIds: [i.id],
      ask: `"${i.title}" on ${i.day} at ${i.time.slice(0, 5)} looks closed then (opening hours: ${raw.slice(0, 80)}). Move it to a time or day it's open, keeping the rest of the day sensible.`,
    });
  }
  return out;
}
