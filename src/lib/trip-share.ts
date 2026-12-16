import { Accent } from '@/constants/theme';

import { flag } from './countries';
import { daysUntil, formatRange, monthLabel } from './dates';
import { shortName } from './profile';
import { brandTag, dataUrl, esc, FONT, INK, lines, SOFT, type ShareStat } from './share-image';
import { tripRecap } from './trip-recap';
import type { RouteStop } from './trip-stats';
import { tripRoute } from './trip-stats';
import type { ItineraryItem, Trip, User } from './types';

/**
 * Everything the social cards and the route video say about a trip, worked out from what the viewer already
 * has on the trip page (trip, plans, the itinerary's photo picks, the people on it). Nothing is stored: each
 * card is drawn on the device when someone opens Share (lib/share-image.ts, lib/route-video.ts).
 */

export type ShareMomentPhoto = { day: number; town?: string; title: string; photo: string };
export type ShareStay = { name: string; town?: string; nights: number; photo?: string };
export type TripShareData = {
  tripId: string;
  title: string;
  /** "Apr 2 to Apr 11, 2027", "~Jun 2027" or ''. */
  when: string;
  start: string | null;
  days: number;
  nights: number;
  /** The route with home at either end (for the map). */
  route: RouteStop[];
  /** Destinations only, short names ("Lisbon", "Porto"). */
  cities: string[];
  countries: string[];
  flags: string;
  cover: string | null;
  /** The best moment of each day: the first thing done that has a photo. */
  moments: ShareMomentPhoto[];
  stays: ShareStay[];
  stats: ShareStat[];
  faces: { name: string; photo?: string }[];
  /** "getmethere.travel/trips/…" when others can open it, else just the site. */
  link: string;
  open: boolean;
};

const short = (name: string) => name.split(',')[0].trim();

export function tripShareData(
  trip: Trip,
  items: ItineraryItem[],
  photoOf: (item: ItineraryItem) => string | null | undefined,
  people: User[],
): TripShareData {
  const recap = tripRecap(trip, items);
  const plans = items.filter((i) => i.day && !i.details.idea && !(i.details.choice && !i.details.picked));
  const route = tripRoute(plans);
  const cities = recap.stops.map((s) => short(s.name));
  const when =
    trip.startDate && trip.endDate ? formatRange(trip.startDate, trip.endDate) : trip.roughMonth ? `~${monthLabel(trip.roughMonth)}` : '';

  const moments: ShareMomentPhoto[] = [];
  for (const d of recap.dayList) {
    const pick = d.plans.find((i) => i.category === 'activity' && photoOf(i)) ?? d.plans.find((i) => i.category === 'stay' && photoOf(i));
    if (!pick) continue;
    const photo = photoOf(pick)!;
    if (moments.some((m) => m.photo === photo)) continue;
    moments.push({ day: d.index, town: d.town ? short(d.town) : undefined, title: pick.details.placeName ?? pick.title, photo });
  }

  const stays: ShareStay[] = [];
  for (const i of plans.filter((p) => p.category === 'stay')) {
    const name = i.details.placeName ?? i.title;
    if (stays.some((s) => s.name === name)) continue;
    const nights = i.details.endDay && i.day ? Math.max(0, Math.round((Date.parse(i.details.endDay) - Date.parse(i.day)) / 86400000)) : 0;
    stays.push({ name, town: i.details.location ? short(i.details.location) : undefined, nights, photo: photoOf(i) ?? undefined });
  }

  const stats: ShareStat[] = [
    recap.days ? { value: String(recap.days), label: recap.days === 1 ? 'day' : 'days' } : null,
    cities.length ? { value: String(cities.length), label: cities.length === 1 ? 'city' : 'cities' } : null,
    recap.countries.length > 1 ? { value: String(recap.countries.length), label: 'countries' } : null,
    recap.places ? { value: String(recap.places), label: recap.places === 1 ? 'place' : 'places' } : null,
    recap.flights ? { value: String(recap.flights), label: recap.flights === 1 ? 'flight' : 'flights' } : null,
    stays.length ? { value: String(stays.length), label: stays.length === 1 ? 'stay' : 'stays' } : null,
  ].filter((s): s is ShareStat => !!s);

  const open = trip.visibility !== 'private';
  return {
    tripId: trip.id,
    title: trip.title,
    when,
    start: trip.startDate,
    days: recap.days,
    nights: recap.nights,
    route,
    cities,
    countries: recap.countries,
    flags: recap.countries.map(flag).join(' '),
    cover: trip.coverUrl?.startsWith('http') ? trip.coverUrl : (moments[0]?.photo ?? null),
    moments,
    stays,
    stats,
    faces: people.slice(0, 6).map((p) => ({ name: shortName(p), photo: p.avatarUrl?.startsWith('http') ? p.avatarUrl : undefined })),
    link: open ? `getmethere.travel/trips/${trip.id.slice(0, 8)}…` : 'getmethere.travel',
    open,
  };
}

/** "Lisbon → Porto → Douro Valley", shortened to fit. */
export function routeLine(cities: string[], max = 4): string {
  if (!cities.length) return '';
  if (cities.length <= max) return cities.join(' → ');
  return `${cities.slice(0, max - 1).join(' → ')} → +${cities.length - max + 1}`;
}

/** "Lisbon" for one city, "Portugal" when the trip names it, else the first two cities. */
export function whereLabel(data: TripShareData, destination?: string): string {
  if (data.cities.length === 1) return data.cities[0];
  if (destination) return short(destination);
  // Where the nights are (Tokyo & Kyoto), not a day trip (Osaka).
  const slept = data.route.filter((s) => !s.home && s.nights > 0).map((s) => short(s.name));
  const list = slept.length ? slept : data.cities;
  return list.length > 2 ? `${list[0]} & more` : list.join(' & ') || data.title;
}

export const daysToGo = (data: Pick<TripShareData, 'start'>) => (data.start ? daysUntil(data.start) : null);

// ---------- Card drawing (SVG strings; photos must already be data: URLs) ----------

export type CardSize = { width: number; height: number };
export const POST: CardSize = { width: 1080, height: 1350 };
export const STORY: CardSize = { width: 1080, height: 1920 };

/** Loads every photo a card needs as data: URLs, in one go. Missing ones come back undefined. */
export async function loadPhotos(urls: (string | null | undefined)[]): Promise<Map<string, string>> {
  const unique = [...new Set(urls.filter((u): u is string => !!u))];
  const got = await Promise.all(unique.map((u) => dataUrl(u).catch(() => null)));
  const out = new Map<string, string>();
  unique.forEach((u, i) => got[i] && out.set(u, got[i]!));
  return out;
}

let clipN = 0;
/** A photo filling a box (cropped), with rounded corners. */
function photo(src: string | undefined, x: number, y: number, w: number, h: number, r = 0, fallback = '#22363b'): string {
  const id = `c${++clipN}`;
  if (!src) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fallback}"/>`;
  return `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath></defs><image href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`;
}

/** A dark fade over part of a photo so white words read on it. */
function shade(x: number, y: number, w: number, h: number, from: number, to: number, id = `s${++clipN}`): string {
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity="${from}"/><stop offset="1" stop-color="${INK}" stop-opacity="${to}"/></linearGradient></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`;
}

const text = (x: number, y: number, size: number, body: string, opts: { weight?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; spacing?: number } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${opts.weight ?? 400}" fill="${opts.fill ?? '#fff'}"${opts.anchor ? ` text-anchor="${opts.anchor}"` : ''}${opts.spacing ? ` letter-spacing="${opts.spacing}"` : ''}>${esc(body)}</text>`;

const svg = (size: CardSize, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}" font-family="${FONT}"><rect width="${size.width}" height="${size.height}" fill="${INK}"/>${body}</svg>`;

/** Slide dots ("2 of 5") at the top right of a carousel slide. */
function dots(i: number, n: number, W: number): string {
  let out = '';
  for (let k = 0; k < n; k++) out += `<circle cx="${W - 80 - (n - 1 - k) * 26}" cy="92" r="${k === i ? 8 : 6}" fill="#fff" fill-opacity="${k === i ? 1 : 0.45}"/>`;
  return out;
}

/** The title in big words, wrapped to at most `max` lines, bottom-up from `bottom`. Returns the SVG and the top y. */
function titleBlock(title: string, x: number, bottom: number, size: number, chars: number, max = 2): { svg: string; top: number } {
  const ls = lines(title, chars, max);
  let out = '';
  ls.forEach((l, i) => {
    out += text(x, bottom - (ls.length - 1 - i) * size * 1.08, size, l, { weight: 800 });
  });
  return { svg: out, top: bottom - ls.length * size * 1.08 };
}

// ----- Carousel slides (post size, 4:5) -----

export function coverSlide(d: TripShareData, p: Map<string, string>, n = 5): string {
  const { width: W, height: H } = POST;
  const kicker = [d.days ? `${d.days} days` : '', d.flags].filter(Boolean).join('  ');
  const t = titleBlock(d.title, 72, H - 250, 96, 18);
  return svg(
    POST,
    photo(d.cover ? p.get(d.cover) : undefined, 0, 0, W, H) +
      shade(0, H * 0.35, W, H * 0.65, 0, 0.92) +
      shade(0, 0, W, 220, 0.55, 0) +
      brandTag(56, 56) +
      dots(0, n, W) +
      text(72, t.top - 10, 32, kicker.toUpperCase(), { weight: 800, fill: Accent, spacing: 4 }) +
      t.svg +
      (d.when ? text(72, H - 180, 38, d.when, { fill: SOFT }) : '') +
      (d.cities.length ? text(72, H - 110, 38, routeLine(d.cities), { weight: 700 }) : ''),
  );
}

export function momentsSlide(d: TripShareData, p: Map<string, string>, i = 2, n = 5): string {
  const { width: W, height: H } = POST;
  const picks = d.moments.slice(0, 6);
  const cols = picks.length <= 2 ? 1 : 2;
  const rows = Math.ceil(picks.length / cols) || 1;
  const top = 180;
  const gap = 16;
  const pad = 56;
  const cw = (W - pad * 2 - gap * (cols - 1)) / cols;
  const ch = (H - top - 110 - gap * (rows - 1)) / rows;
  let tiles = '';
  picks.forEach((m, k) => {
    const x = pad + (k % cols) * (cw + gap);
    const y = top + Math.floor(k / cols) * (ch + gap);
    tiles +=
      photo(p.get(m.photo), x, y, cw, ch, 22) +
      shade(x, y + ch * 0.45, cw, ch * 0.55, 0, 0.85) +
      text(x + 26, y + ch - 70, 24, `DAY ${m.day}${m.town ? ` · ${m.town.toUpperCase()}` : ''}`, { weight: 800, fill: Accent, spacing: 2 }) +
      lines(m.title, cols === 1 ? 34 : 18, 1)
        .map((l) => text(x + 26, y + ch - 28, cols === 1 ? 40 : 32, l, { weight: 800 }))
        .join('');
  });
  return svg(
    POST,
    text(pad, 118, 54, 'Best moments', { weight: 800 }) + dots(i, n, W) + tiles + brandTag(W / 2, H - 86, { size: 26, align: 'center' }),
  );
}

export function staysSlide(d: TripShareData, p: Map<string, string>, i = 3, n = 5): string {
  const { width: W, height: H } = POST;
  const list = d.stays.slice(0, 4);
  const pad = 56;
  const top = 180;
  const rowH = Math.min(250, (H - top - 120) / Math.max(1, list.length));
  let rows = '';
  list.forEach((s, k) => {
    const y = top + k * rowH;
    const ph = rowH - 28;
    rows +=
      photo(s.photo ? p.get(s.photo) : undefined, pad, y, ph * 1.3, ph, 20) +
      lines(s.name, 24, 2)
        .map((l, j) => text(pad + ph * 1.3 + 36, y + 56 + j * 50, 42, l, { weight: 800 }))
        .join('') +
      text(pad + ph * 1.3 + 36, y + ph - 22, 30, [s.town, s.nights ? `${s.nights} ${s.nights === 1 ? 'night' : 'nights'}` : ''].filter(Boolean).join(' · '), {
        fill: SOFT,
      });
  });
  return svg(POST, text(pad, 118, 54, 'Where we stayed', { weight: 800 }) + dots(i, n, W) + rows + brandTag(W / 2, H - 86, { size: 26, align: 'center' }));
}

export function statsSlide(d: TripShareData, p: Map<string, string>, i = 4, n = 5): string {
  const { width: W, height: H } = POST;
  const pad = 72;
  const stats = d.stats.slice(0, 6);
  let grid = '';
  stats.forEach((s, k) => {
    const x = pad + (k % 2) * ((W - pad * 2) / 2);
    const y = 330 + Math.floor(k / 2) * 230;
    grid += text(x, y, 128, s.value, { weight: 800 }) + text(x + 4, y + 56, 30, s.label.toUpperCase(), { fill: Accent, weight: 800, spacing: 3 });
  });
  const bg = d.cover ? p.get(d.cover) : undefined;
  return svg(
    POST,
    (bg ? photo(bg, 0, 0, W, H) + `<rect width="${W}" height="${H}" fill="${INK}" fill-opacity="0.86"/>` : '') +
      text(pad, 150, 54, 'The trip in numbers', { weight: 800 }) +
      dots(i, n, W) +
      grid +
      (d.flags ? text(pad, H - 290, 64, d.flags) : '') +
      text(pad, H - 190, 36, d.open ? 'See every day of it, or copy it:' : 'Plan your own trip like this on', { fill: SOFT }) +
      text(pad, H - 132, 40, d.link, { weight: 800 }) +
      brandTag(W / 2, H - 86, { size: 26, align: 'center' }),
  );
}

// ----- Story cards (9:16) -----

/** "We're going to Lisbon!" with the cover, dates and the faces of everyone going. */
export function goingCard(d: TripShareData, where: string, p: Map<string, string>): string {
  const { width: W, height: H } = STORY;
  const pad = 80;
  const big = lines(`${where}!`, 12, 2);
  const size = big.some((l) => l.length > 9) ? 128 : 160;
  // Laid out from the bottom: route line, names, faces, dates, the big words, the kicker.
  const faces = d.faces.slice(0, 6);
  const r = 62;
  const facesY = H - 330;
  const dateY = faces.length ? facesY - r - 60 : H - 260;
  const bigBottom = d.when ? dateY - 96 : dateY;
  let words = text(pad, bigBottom - (big.length - 1) * size * 1.02 - size - 20, 46, "WE'RE GOING TO", { weight: 800, fill: Accent, spacing: 6 });
  big.forEach((l, k) => {
    words += text(pad, bigBottom - (big.length - 1 - k) * size * 1.02, size, l, { weight: 800 });
  });
  if (d.when) words += text(pad, dateY, 44, d.when, { fill: SOFT });
  // Faces in a row, overlapping a little.
  let row = '';
  faces.forEach((f, k) => {
    const cx = pad + r + k * (r * 1.6);
    const cy = facesY;
    const id = `face${k}`;
    const src = f.photo ? p.get(f.photo) : undefined;
    row += `<circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="${INK}"/>`;
    row += src
      ? `<defs><clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs><image href="${src}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`
      : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${Accent}"/>` + text(cx, cy + 22, 60, f.name.charAt(0).toUpperCase(), { weight: 800, anchor: 'middle' });
  });
  const names = faces.length > 1 ? `${faces.slice(0, -1).map((f) => f.name.split(' ')[0]).join(', ')} & ${faces[faces.length - 1].name.split(' ')[0]}` : '';
  return svg(
    STORY,
    photo(d.cover ? p.get(d.cover) : undefined, 0, 0, W, H) +
      shade(0, H * 0.4, W, H * 0.6, 0, 0.95) +
      shade(0, 0, W, 300, 0.5, 0) +
      brandTag(pad - 16, 90) +
      words +
      row +
      (names ? text(pad, H - 200, 40, names, { weight: 700 }) : '') +
      text(pad, H - 120, 34, d.days ? `${d.days} days · ${routeLine(d.cities, 3)}` : routeLine(d.cities, 3), { fill: SOFT }),
  );
}

/** A big countdown: "12 days until Lisbon". */
export function countdownCard(d: TripShareData, where: string, left: number, p: Map<string, string>): string {
  const { width: W, height: H } = STORY;
  const pad = 80;
  const num = left === 0 ? 'Today' : String(left);
  const numSize = num.length > 3 ? 240 : 420;
  return svg(
    STORY,
    photo(d.cover ? p.get(d.cover) : undefined, 0, 0, W, H) +
      `<rect width="${W}" height="${H}" fill="${INK}" fill-opacity="0.55"/>` +
      shade(0, H * 0.5, W, H * 0.5, 0, 0.9) +
      brandTag(pad - 16, 90) +
      text(W / 2, 760, numSize, num, { weight: 800, anchor: 'middle' }) +
      text(W / 2, 860, 52, left === 0 ? "WE'RE OFF" : left === 1 ? 'DAY TO GO' : 'DAYS TO GO', { weight: 800, fill: Accent, anchor: 'middle', spacing: 8 }) +
      lines(`until ${where}`, 20, 2)
        .map((l, k) => text(W / 2, 1010 + k * 84, 76, l, { weight: 800, anchor: 'middle' }))
        .join('') +
      (d.when ? text(W / 2, 1220, 42, d.when, { fill: SOFT, anchor: 'middle' }) : '') +
      text(W / 2, H - 140, 34, routeLine(d.cities, 4), { fill: '#e4ecea', anchor: 'middle' }),
  );
}

export type PollOptionCard = { title: string; sub?: string; photo?: string };

/** "Help us pick": two (up to four) options side by side or stacked, and where to vote. */
export function pollCard(question: string, options: PollOptionCard[], voteAt: string, p: Map<string, string>): string {
  const { width: W, height: H } = STORY;
  const pad = 64;
  const opts = options.slice(0, 4);
  const top = 470;
  const bottom = H - 300;
  const gap = 20;
  const h = (bottom - top - gap * (opts.length - 1)) / opts.length;
  const letters = ['A', 'B', 'C', 'D'];
  let tiles = '';
  opts.forEach((o, k) => {
    const y = top + k * (h + gap);
    tiles +=
      photo(o.photo ? p.get(o.photo) : undefined, pad, y, W - pad * 2, h, 28) +
      shade(pad, y + h * 0.35, W - pad * 2, h * 0.65, 0, 0.88) +
      `<circle cx="${pad + 70}" cy="${y + 70}" r="44" fill="${Accent}"/>` +
      text(pad + 70, y + 86, 46, letters[k], { weight: 800, anchor: 'middle' }) +
      lines(o.title, 26, 2)
        .map((l, j, all) => text(pad + 36, y + h - 40 - (o.sub ? 48 : 0) - (all.length - 1 - j) * 56, 50, l, { weight: 800 }))
        .join('') +
      (o.sub ? text(pad + 36, y + h - 36, 32, o.sub, { fill: SOFT }) : '');
  });
  const q = lines(question, 24, 2);
  return svg(
    STORY,
    brandTag(pad - 8, 90) +
      text(pad, 270, 40, 'HELP US PICK', { weight: 800, fill: Accent, spacing: 6 }) +
      q.map((l, k) => text(pad, 350 + k * 76, 68, l, { weight: 800 })).join('') +
      tiles +
      `<rect x="${pad}" y="${H - 230}" width="${W - pad * 2}" height="120" rx="60" fill="${Accent}"/>` +
      text(W / 2, H - 186, 30, 'VOTE AT', { weight: 800, anchor: 'middle', spacing: 4, fill: '#dff5f1' }) +
      text(W / 2, H - 138, 40, voteAt, { weight: 800, anchor: 'middle' }),
  );
}
