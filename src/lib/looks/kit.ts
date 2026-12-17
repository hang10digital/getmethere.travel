import { CARD_STYLES, type CardStyle } from '../card-styles';
import { findAirport } from '../flight-times';
import { airportLatLng } from '../geocode';
import { esc, fitLines, textWidth } from '../share-image';
import type { CardSize, PollOptionCard, TripShareData } from '../trip-share';

/**
 * Shared drawing kit for the looks that lay the cards out their own way (lib/card-looks.ts and lib/looks/*).
 * Every card is an SVG string; photos must already be data: URLs. `S` is the look being drawn: each card
 * function is wrapped so S is set before it runs (see lookCards in card-looks.ts).
 *
 * Layout rule for every look: work out how tall the words are first (fitted to the width with the real font,
 * so long titles shrink and wrap instead of clipping), then give the photo whatever room is left, or centre
 * the whole group. No fixed gaps under the words.
 */

export let S: CardStyle = CARD_STYLES.bold;
export function setLook(st: CardStyle) {
  S = st;
}

let uid = 0;
export const id = (k: string) => `${k}${++uid}`;

export type TextOpts = {
  weight?: number | string;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  spacing?: number;
  italic?: boolean;
  opacity?: number;
  font?: string;
  extra?: string;
};
export function text(x: number, y: number, size: number, body: string, o: TextOpts = {}): string {
  return `<text x="${r1(x)}" y="${r1(y)}" font-size="${r1(size)}" font-weight="${o.weight ?? 400}" fill="${o.fill ?? S.ink}"${o.font ? ` font-family="${o.font}"` : ''}${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.spacing ? ` letter-spacing="${r1(o.spacing)}"` : ''}${o.italic ? ' font-style="italic"' : ''}${o.opacity !== undefined ? ` fill-opacity="${o.opacity}"` : ''}${o.extra ? ` ${o.extra}` : ''}>${esc(body)}</text>`;
}
const r1 = (n: number) => Math.round(n * 10) / 10;
export const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') =>
  `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(Math.max(0, w))}" height="${r1(Math.max(0, h))}" fill="${fill}"${extra ? ` ${extra}` : ''}/>`;
export const svg = (size: CardSize, body: string, bg = S.bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}" font-family="${S.font}">${rect(0, 0, size.width, size.height, bg)}${body}</svg>`;
/** An SVG with no page colour behind it (the parts of a video screen drawn over the photo). */
export const svgClear = (size: CardSize, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}" font-family="${S.font}">${body}</svg>`;
export const width = (body: string, size: number, weight: number | string = 400, spacing = 0, italic = false, font = S.font) => textWidth(body, size, font, weight, spacing, italic);
export const fit = (body: string, w: number, size: number, max: number, o: { weight?: number | string; italic?: boolean; spacing?: number; min?: number; font?: string } = {}) =>
  fitLines(body, w, { size, max, font: o.font ?? S.font, weight: o.weight ?? S.titleWeight, italic: o.italic, spacing: o.spacing, min: o.min ?? Math.round(size * 0.45) });
export type Fitted = ReturnType<typeof fit>;

/** Fitted lines drawn from `top` (top of the first line's capitals) with line height `lh` × size. */
export function block(t: Fitted, x: number, top: number, o: TextOpts & { lh?: number } = {}): { svg: string; bottom: number } {
  const lh = (o.lh ?? 1.12) * t.size;
  let out = '';
  t.lines.forEach((l, k) => {
    out += text(x, top + t.size * 0.78 + k * lh, t.size, l, { weight: S.titleWeight, ...o });
  });
  return { svg: out, bottom: top + t.size * 0.78 + (t.lines.length - 1) * lh + t.size * 0.24 };
}
/** How tall `block` draws fitted lines. */
export const blockH = (t: Fitted, lh = 1.12) => t.size * 1.02 + (t.lines.length - 1) * lh * t.size;

/** A photo cropped to fill a shape: a box (with corner radius) or any SVG path. Empty boxes get the panel colour. */
export function pic(src: string | undefined, x: number, y: number, w: number, h: number, shape: { r?: number; path?: string; filter?: string } = {}): string {
  const cid = id('c');
  const clip = shape.path ? `<path d="${shape.path}"/>` : `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${shape.r ?? 0}"/>`;
  if (!src) return shape.path ? `<path d="${shape.path}" fill="${S.panel}"/>` : rect(x, y, w, h, S.panel, `rx="${shape.r ?? 0}"`);
  return `<defs><clipPath id="${cid}">${clip}</clipPath></defs><image href="${src}" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${cid})"${shape.filter ? ` filter="url(#${shape.filter})"` : ''}/>`;
}
export const get = (p: Map<string, string>, url?: string | null) => (url ? p.get(url) : undefined);

/** A fade from clear to `color` down a box, for words over a photo. */
export function fade(x: number, y: number, w: number, h: number, color: string, to = 0.9, from = 0): string {
  const g = id('g');
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${from}"/><stop offset="1" stop-color="${color}" stop-opacity="${to}"/></linearGradient></defs>${rect(x, y, w, h, `url(#${g})`)}`;
}

/** getmethere.travel as plain words, `.travel` in the accent. */
export function brand(x: number, y: number, size: number, o: { anchor?: 'start' | 'middle' | 'end'; ink?: string; accent?: string; weight?: number; font?: string; spacing?: number } = {}): string {
  return `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" font-weight="${o.weight ?? 700}" fill="${o.ink ?? S.ink}"${o.font ? ` font-family="${o.font}"` : ''}${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.spacing ? ` letter-spacing="${o.spacing}"` : ''}>getmethere<tspan fill="${o.accent ?? S.accent}">.travel</tspan></text>`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const stayLine = (s: { town?: string; nights: number }) => [s.town, s.nights ? plural(s.nights, 'night') : ''].filter(Boolean).join(' · ');
export const momentLine = (m: { day: number; town?: string }) => `Day ${m.day}${m.town ? ` · ${m.town}` : ''}`;
export const tripPhotos = (d: TripShareData) => [d.cover, ...d.moments.map((m) => m.photo), ...d.stays.map((s) => s.photo)].filter((u, k, all): u is string => !!u && all.indexOf(u) === k);
export const LETTERS = ['A', 'B', 'C', 'D'];
export const names = (faces: { name: string }[]) =>
  faces.length > 1 ? `${faces.slice(0, -1).map((f) => f.name.split(' ')[0]).join(', ')} & ${faces[faces.length - 1].name.split(' ')[0]}` : (faces[0]?.name.split(' ')[0] ?? '');
export const kickerOf = (d: TripShareData) => [d.days ? plural(d.days, 'day') : '', d.cities.length > 1 ? plural(d.cities.length, 'city', 'cities') : (d.cities[0] ?? '')].filter(Boolean).join(' · ');

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
/** "08 DEC 26" from "2026-12-08". */
export const ticketDate = (iso: string | null | undefined) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return y && m && d ? `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${String(y).slice(2)}` : '';
};
/** "DEC 2026" from "2026-12-08". */
export const monthYear = (iso: string | null | undefined) => {
  if (!iso) return '';
  const [y, m] = iso.split('-').map(Number);
  return y && m ? `${MONTHS[m - 1]} ${y}` : '';
};
/** The day after `iso` + n days, as ISO. */
export const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10);

/** A three-letter code for a place: its main airport's (Lisbon → LIS), else made from its name (Sintra → SNT). */
export function placeCode(name: string): string {
  const a = findAirport(name);
  if (a) return a.code;
  const w = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z ]/g, '');
  const parts = w.split(' ').filter(Boolean);
  if (parts.length >= 3) return parts.slice(0, 3).map((p) => p[0]).join('');
  const word = parts.join('');
  const cons = word[0] + word.slice(1).replace(/[AEIOU]/g, '');
  return (cons.length >= 3 ? cons : word).slice(0, 3).padEnd(3, 'X');
}

/** Where the trip starts (home, else the first city) and its main destination. */
export function fromTo(d: TripShareData): { from: string; to: string; via: string[] } {
  const home = d.route.find((s) => s.home)?.name.split(',')[0].trim();
  const cities = d.cities.length ? d.cities : [d.title];
  if (home && home !== cities[0]) return { from: home, to: cities[0], via: cities.slice(1) };
  return { from: cities[0], to: cities[cities.length - 1] ?? cities[0], via: cities.slice(1, -1) };
}

/** A barcode of thin and thick bars (made from the text, so the same trip always gets the same one). */
export function barcode(x: number, y: number, w: number, h: number, seed: string, ink = S.ink): string {
  let n = 0;
  for (const c of seed) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  let out = '';
  let at = x;
  while (at < x + w) {
    n = (n * 1103515245 + 12345) >>> 0;
    const bw = [2, 3, 5, 2, 7, 3][n % 6];
    if (at + bw > x + w) break;
    out += rect(at, y, bw, h, ink);
    at += bw + [2, 4, 3, 5][(n >> 8) % 4];
  }
  return out;
}

/** How far apart a set of places are (degrees, the larger of north-south and east-west); 0 if under two are known. */
export function spanOf(names: string[], known?: TripShareData['at']): number {
  const at = names.map((n) => known?.[n] ?? airportLatLng(findAirport(n)?.code)).filter((a): a is NonNullable<typeof a> => !!a);
  if (at.length < 2) return 0;
  return Math.max(Math.max(...at.map((a) => a.lat)) - Math.min(...at.map((a) => a.lat)), Math.max(...at.map((a) => a.lng)) - Math.min(...at.map((a) => a.lng)));
}

/**
 * The route's stops placed on a plain map: real places where we know them (looked up, else airport cities),
 * the rest put between their neighbours. Fitted into the box; null when there's under two stops.
 */
export function routePoints(names: string[], box: { x: number; y: number; w: number; h: number }, looked?: TripShareData['at']): { x: number; y: number; name: string }[] | null {
  if (names.length < 1) return null;
  const known = names.map((n) => {
    if (looked?.[n]) return looked[n];
    const a = findAirport(n);
    const at = a ? airportLatLng(a.code) : null;
    return at ? { lng: at.lng, lat: at.lat } : null;
  });
  const have = known.filter(Boolean).length;
  let pts: { x: number; y: number }[];
  if (have >= 2) {
    // Fill gaps between known neighbours.
    const filled = known.map((k, i) => {
      if (k) return k;
      let a = i - 1;
      while (a >= 0 && !known[a]) a--;
      let b = i + 1;
      while (b < known.length && !known[b]) b++;
      const A = known[a] ?? known[b]!;
      const B = known[b] ?? known[a]!;
      const t = b > a ? (i - a) / (b - a) : 0.5;
      return { lng: A.lng + (B.lng - A.lng) * t + 0.15, lat: A.lat + (B.lat - A.lat) * t + 0.15 };
    });
    pts = filled.map((p) => {
      const s = Math.sin((Math.max(-85, Math.min(85, p.lat)) * Math.PI) / 180);
      return { x: p.lng, y: (-Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 360 };
    });
  } else {
    // A gentle zigzag when we can't place them.
    pts = names.map((_, i) => ({ x: i, y: i % 2 ? 0.6 : 0 }));
  }
  const minX = Math.min(...pts.map((p) => p.x));
  const maxX = Math.max(...pts.map((p) => p.x));
  const minY = Math.min(...pts.map((p) => p.y));
  const maxY = Math.max(...pts.map((p) => p.y));
  const spanX = Math.max(maxX - minX, 1e-6);
  const spanY = Math.max(maxY - minY, 1e-6);
  const k = Math.min(box.w / spanX, box.h / spanY, pts.length === 1 ? 1 : Infinity);
  const ox = box.x + (box.w - spanX * k) / 2;
  const oy = box.y + (box.h - spanY * k) / 2;
  return pts.map((p, i) => ({ x: pts.length === 1 ? box.x + box.w / 2 : ox + (p.x - minX) * k, y: pts.length === 1 ? box.y + box.h / 2 : oy + (p.y - minY) * k, name: names[i] }));
}

// ---------- Video screens ----------

/** Where the moving photo goes on a video screen (drawn by the canvas, zooming slowly), and its corners and tilt. */
export type Win = { x: number; y: number; w: number; h: number; r?: number; rot?: number; round?: boolean };
/**
 * One screen of a video in a look: `under` is the whole card (photo included, still); `win` is where the
 * video draws the photo again with a slow zoom; `over` is anything that sits on top of the photo.
 */
export type Screen = { under: string; win?: Win; photo?: string; over?: string };
/** How a screen comes in: slides up, drops in tilted, thuds down like a stamp, fades, flips like a flap, wipes. */
export type Enter = 'rise' | 'drop' | 'stamp' | 'fade' | 'flip' | 'wipe';
/** What the first and last screens say. */
export type VideoInfo = {
  title: string;
  kicker: string;
  when: string;
  endLine: string;
  data: TripShareData;
};
export type ShotInfo = { title: string; caption: string; photo: string };
export type LookVideo = {
  enter: Enter;
  intro: (v: VideoInfo, p: Map<string, string>) => Screen;
  shot: (s: ShotInfo, n: number, total: number, p: Map<string, string>) => Screen;
  end: (v: VideoInfo, p: Map<string, string>) => Screen;
};

export type LookCards = {
  cover: (d: TripShareData, p: Map<string, string>, n: number) => string;
  moments: (d: TripShareData, p: Map<string, string>, i: number, n: number) => string;
  stays: (d: TripShareData, p: Map<string, string>, i: number, n: number) => string;
  stats: (d: TripShareData, p: Map<string, string>, i: number, n: number) => string;
  trip: (d: TripShareData, p: Map<string, string>, next: boolean) => string;
  going: (d: TripShareData, where: string, p: Map<string, string>) => string;
  countdown: (d: TripShareData, where: string, left: number, p: Map<string, string>) => string;
  poll: (question: string, options: PollOptionCard[], voteAt: string, p: Map<string, string>) => string;
  video?: LookVideo;
};

/** Slide number "2 / 5" in a corner. */
export function slideNo(i: number, n: number, x: number, y: number, o: TextOpts = {}): string {
  return text(x, y, 26, `${i + 1} / ${n}`, { anchor: 'end', weight: 700, fill: S.sub, spacing: 2, ...o });
}
