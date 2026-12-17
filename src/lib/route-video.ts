
import { project } from '@/components/world-map';

import { lookCards } from './card-looks';
import { CARD_STYLES, photoStyle, rgba, type CardStyle } from './card-styles';
import { kickerOf, tripPhotos, type Enter } from './looks/kit';
import { drawScreen, readyScreen, type ReadyScreen } from './looks/video';
import { canvasPng, dataUrl, svgImage } from './share-image';
import { loadPhotos, routeLine, type CardSize, type TripShareData } from './trip-share';
import { whereIs } from './trip-stats';
import { WORLD_SHAPES } from './world-map-data';

/**
 * The trip's route as a short vertical video for Reels and TikTok (and the route slide of the carousel):
 * the cover photo with the title, then the map with the route drawing itself stop by stop, city names and
 * the day count ticking up, then an end card with the getmethere.travel tag.
 *
 * Drawn frame by frame on a canvas in the browser and recorded with MediaRecorder (MP4 where the browser
 * can, else WebM). The map is OpenStreetMap's own tiles, the same ones the trip map shows, tinted dark,
 * with the © OpenStreetMap credit their licence asks for. Nothing is uploaded or stored.
 */

export const VIDEO_SECONDS = 10;
const FPS = 30;

type Point = { x: number; y: number; name: string; day?: number; nights: number; home?: boolean };
export type RouteScene = {
  size: CardSize;
  /** The map, already tinted, drawn a little larger than the frame so it can zoom in slowly. */
  map: HTMLCanvasElement | null;
  points: Point[];
  cover: HTMLImageElement | null;
  data: TripShareData;
  /** Days shown in the counter at the top while the route draws. */
  days: number;
  /** The map is OpenStreetMap's (credit it). */
  osm: boolean;
  /** The look (colours, type), from the style picker. */
  style: CardStyle;
  /** The opening and closing screens, for looks drawn from their own cards (lib/looks). */
  screens?: { intro: ReadyScreen; end: ReadyScreen; enter: Enter };
};

// Timeline (seconds).
const COVER_END = 2.2;
const MAP_IN = 0.6;
const ROUTE_START = COVER_END + MAP_IN;
const ROUTE_END = 8.2;
const END_FADE = 0.5;

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const pop = (t: number) => {
  const c = clamp(t);
  return c < 0.6 ? ease(c / 0.6) * 1.18 : 1.18 - 0.18 * ease((c - 0.6) / 0.4);
};

// ---------- Map ----------

const TILE = 256;
/** Tiles are drawn at twice their size: fewer tiles to fetch, and the dark tint hides the softness. */
const SCALE = 2;
const worldPx = (z: number) => TILE * SCALE * 2 ** z;
const toPx = (lat: number, lng: number, z: number) => {
  const s = Math.sin((clamp(lat, -85, 85) * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * worldPx(z), y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * worldPx(z) };
};

function tileImage(z: number, x: number, y: number): Promise<HTMLImageElement | null> {
  const n = 2 ** z;
  if (y < 0 || y >= n) return Promise.resolve(null);
  const img = new window.Image();
  img.crossOrigin = 'anonymous';
  return new Promise((resolve) => {
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `https://tile.openstreetmap.org/${z}/${(((x % n) + n) % n)}/${y}.png`;
  });
}

type Built = { map: HTMLCanvasElement; xy: { x: number; y: number }[]; tiles: boolean };

/**
 * When the street map can't load (offline, blocked): the app's own country outlines (Natural Earth, the
 * profile world map's), with the trip's countries a shade lighter. Coarse close up, fine across countries.
 */
async function outlineMap(stops: { lat: number; lng: number }[], size: CardSize, countries: string[], st: CardStyle): Promise<Built> {
  const W = Math.round(size.width * 1.1);
  const H = Math.round(size.height * 1.1);
  const boxW = size.width * 0.66;
  const boxH = size.height * (size.height > size.width * 1.5 ? 0.42 : 0.5);
  const pts = stops.map((s) => project(s.lat, s.lng));
  const minX = Math.min(...pts.map((p) => p[0]));
  const maxX = Math.max(...pts.map((p) => p[0]));
  const minY = Math.min(...pts.map((p) => p[1]));
  const maxY = Math.max(...pts.map((p) => p[1]));
  // Never closer than about 30 map units across (a single city would be a blur of one coastline).
  const k = Math.min(boxW / Math.max(maxX - minX, 30), boxH / Math.max(maxY - minY, 30 * (boxH / boxW)));
  const left = (minX + maxX) / 2 - W / k / 2;
  const top = (minY + maxY) / 2 - H / k / 2 + (size.height * 0.02) / k;
  const mine = new Set(countries);
  const paths = Object.entries(WORLD_SHAPES)
    .filter(([, d]) => d)
    .map(([code, d]) => `<path d="${d}" fill="${mine.has(code) ? st.map.mine : st.map.land}"/>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${left} ${top} ${W / k} ${H / k}" preserveAspectRatio="none"><rect x="${left}" y="${top}" width="${W / k}" height="${H / k}" fill="${st.map.sea}"/><g stroke="${st.map.border}" stroke-width="${1.6 / k}" stroke-linejoin="round">${paths}</g></svg>`;
  const map = document.createElement('canvas');
  map.width = W;
  map.height = H;
  const ctx = map.getContext('2d')!;
  ctx.drawImage(await svgImage(svg), 0, 0, W, H);
  return { map, xy: pts.map(([x, y]) => ({ x: (x - left) * k, y: (y - top) * k })), tiles: false };
}

/** Where the stops sit on the map, and the map drawn behind them. */
async function buildMap(stops: { lat: number; lng: number }[], size: CardSize, countries: string[], st: CardStyle): Promise<Built> {
  // Minimal: plain outlines, never the street map.
  if (st.plainMap) return outlineMap(stops, size, countries, st);
  const W = Math.round(size.width * 1.1);
  const H = Math.round(size.height * 1.1);
  // The route sits in the middle of the frame, clear of the title at the top and labels at the bottom.
  const boxW = size.width * 0.66;
  const boxH = size.height * (size.height > size.width * 1.5 ? 0.42 : 0.5);
  let z = 11;
  for (; z > 1; z--) {
    const px = stops.map((s) => toPx(s.lat, s.lng, z));
    const w = Math.max(...px.map((p) => p.x)) - Math.min(...px.map((p) => p.x));
    const h = Math.max(...px.map((p) => p.y)) - Math.min(...px.map((p) => p.y));
    if (w <= boxW && h <= boxH) break;
  }
  const px = stops.map((s) => toPx(s.lat, s.lng, z));
  const cx = (Math.max(...px.map((p) => p.x)) + Math.min(...px.map((p) => p.x))) / 2;
  const cy = (Math.max(...px.map((p) => p.y)) + Math.min(...px.map((p) => p.y))) / 2;
  const left = cx - W / 2;
  const top = cy - H / 2 + size.height * 0.02;

  const map = document.createElement('canvas');
  map.width = W;
  map.height = H;
  const ctx = map.getContext('2d')!;
  ctx.fillStyle = st.map.sea;
  ctx.fillRect(0, 0, W, H);
  const step = TILE * SCALE;
  const jobs: Promise<void>[] = [];
  let tried = 0;
  let got = 0;
  for (let tx = Math.floor(left / step); tx * step < left + W; tx++) {
    for (let ty = Math.floor(top / step); ty * step < top + H; ty++) {
      tried++;
      jobs.push(
        tileImage(z, tx, ty).then((img) => {
          if (!img) return;
          got++;
          ctx.drawImage(img, tx * step - left, ty * step - top, step, step);
        }),
      );
    }
  }
  await Promise.all(jobs);
  if (got < tried * 0.6) return outlineMap(stops, size, countries, st);
  // Tint: grey it, then the style's map colour, then a wash of the page colour, so the route and words stand out.
  ctx.globalCompositeOperation = 'saturation';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = st.map.tint;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = st.map.wash;
  ctx.fillRect(0, 0, W, H);
  return { map, xy: px.map((p) => ({ x: p.x - left, y: p.y - top })), tiles: true };
}

async function loadImage(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return null;
  const src = await dataUrl(url);
  if (!src) return null;
  const img = new window.Image();
  return new Promise((resolve) => {
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Works out the stops' places, fetches the map and the cover. Takes a second or two. */
export async function buildRouteScene(data: TripShareData, size: CardSize, style: CardStyle = CARD_STYLES.classic): Promise<RouteScene> {
  // The route with home at either end; a trip back home draws as its own arc.
  const named = data.route.length ? data.route : data.cities.map((c) => ({ name: c, nights: 0 }) as TripShareData['route'][number]);
  const coords = await Promise.all(named.map((s) => whereIs(s.name).catch(() => null)));
  let stops = named.map((s, i) => ({ s, at: coords[i] })).filter((p): p is { s: (typeof named)[number]; at: { lat: number; lng: number } } => !!p.at);
  // A trip across the world to a few nearby cities: home would squash them into one dot, so the map shows
  // just the destinations (the cover and the bottom line still say where it starts).
  const away = stops.filter((p) => !p.s.home);
  const span = (list: typeof stops) =>
    Math.max(
      Math.max(...list.map((p) => p.at.lat)) - Math.min(...list.map((p) => p.at.lat)),
      Math.max(...list.map((p) => p.at.lng)) - Math.min(...list.map((p) => p.at.lng)),
    );
  if (away.length >= 2 && away.length < stops.length && span(away) < span(stops) * 0.15) stops = away;
  const start = data.start ? Date.parse(data.start) : NaN;
  const [built, cover, screens] = await Promise.all([
    stops.length ? buildMap(stops.map((p) => p.at), size, data.countries, style).catch(() => null) : Promise.resolve(null),
    loadImage(data.cover),
    lookScreens(data, style),
  ]);
  const points: Point[] = built
    ? stops.map((p, i) => ({
        ...built.xy[i],
        name: p.s.name.split(',')[0].trim(),
        nights: p.s.nights,
        home: p.s.home,
        day: p.s.day && !Number.isNaN(start) ? Math.round((Date.parse(p.s.day) - start) / 86400000) + 1 : undefined,
      }))
    : [];
  // A trip with no photos: the look's photo window shows the trip's map rather than an empty box.
  if (screens && built) for (const r of [screens.intro, screens.end]) if (r.win && !r.photo) r.photo = built.map;
  return { size, map: built?.map ?? null, points, cover, data, days: data.days, osm: !!built?.tiles, style, screens: screens ?? undefined };
}

/** The opening and closing screens for a look that has its own (Boarding pass, Postcard and the rest). */
async function lookScreens(data: TripShareData, style: CardStyle): Promise<RouteScene['screens'] | null> {
  const video = lookCards(style)?.video;
  if (!video) return null;
  const photos = await loadPhotos(tripPhotos(data));
  const info = { title: data.title, kicker: kickerOf(data), when: data.when, endLine: 'Plan a trip like this', data };
  const intro = video.intro(info, photos);
  const end = video.end(info, photos);
  const img = async (url?: string) => {
    const src = url ? photos.get(url) : undefined;
    if (!src) return null;
    const el = new window.Image();
    return new Promise<HTMLImageElement | null>((resolve) => {
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = src;
    });
  };
  const [a, b] = await Promise.all([readyScreen(intro, await img(intro.photo)), readyScreen(end, await img(end.photo))]);
  return { intro: a, end: b, enter: video.enter };
}

// ---------- Drawing ----------

export function coverFit(ctx: CanvasRenderingContext2D, img: HTMLImageElement, W: number, H: number, zoom: number) {
  const s = Math.max(W / img.width, H / img.height) * zoom;
  const w = img.width * s;
  const h = img.height * s;
  ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
}

export function wrap(ctx: CanvasRenderingContext2D, words: string, maxW: number, maxLines: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const w of words.split(/\s+/)) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxW || !cur) cur = next;
    else {
      out.push(cur);
      cur = w;
    }
  }
  if (cur) out.push(cur);
  if (out.length > maxLines) {
    const kept = out.slice(0, maxLines);
    kept[maxLines - 1] += '…';
    return kept;
  }
  return out;
}

/** The style of the frame being drawn (set at the top of drawRouteFrame; the helpers below read it). */
let S: CardStyle = CARD_STYLES.classic;
const T = (t: string) => (S.upper ? t.toUpperCase() : t);

function font(ctx: CanvasRenderingContext2D, size: number, weight = S.titleWeight) {
  ctx.font = `${weight} ${size}px ${S.font}`;
}

function tag(ctx: CanvasRenderingContext2D, x: number, y: number, size = 30, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  font(ctx, size);
  const a = 'getmethere';
  const b = '.travel';
  const w = ctx.measureText(a + b).width + size * 1.6;
  const h = size * 1.9;
  ctx.fillStyle = rgba(S.bg, 0.72);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, (h / 2) * Math.min(1, S.round));
  ctx.fill();
  ctx.fillStyle = S.ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(a, x + size * 0.8, y + h / 2);
  ctx.fillStyle = S.accent;
  ctx.fillText(b, x + size * 0.8 + ctx.measureText(a).width, y + h / 2);
  ctx.restore();
}

function fade(ctx: CanvasRenderingContext2D, y: number, h: number, from: number, to: number, W: number) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rgba(S.bg, from));
  g.addColorStop(1, rgba(S.bg, to));
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, h);
}

/** A gentle arc from a to b (bulging to one side), so a trip home doesn't sit on top of the way out. */
function arcCtrl(a: Point, b: Point) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const k = 0.22;
  return { x: mx - dy * k, y: my + dx * k };
}
const bez = (a: number, c: number, b: number, t: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t * t * b;

// ---------- Looks: Bold, Soft and Film open and close the video their own way ----------

/** Words wrapped to a width at the biggest size (down to half) that fits in `max` lines. */
export function fitCanvas(st: CardStyle, ctx: CanvasRenderingContext2D, words: string, maxW: number, size: number, max: number, weight: number | string = st.titleWeight, italic = false) {
  for (let s = size; ; s = Math.floor(s * 0.92)) {
    ctx.font = `${italic ? 'italic ' : ''}${weight} ${s}px ${st.font}`;
    const lines = wrap(ctx, words, maxW, 99);
    if ((lines.length <= max && lines.every((l) => ctx.measureText(l).width <= maxW)) || s <= size * 0.5) return { lines: lines.slice(0, max), size: s };
  }
}

/** Poster type: capitals stacked so each line fills the width. Returns where it ends. */
export function posterCanvas(st: CardStyle, ctx: CanvasRenderingContext2D, body: string, x: number, top: number, w: number, maxLines: number, maxSize: number, fill: string, lastFill = fill, center = false, dry = false): number {
  const t = body.toUpperCase();
  const words = t.split(/\s+/).filter(Boolean);
  let rows: string[] = [t];
  for (let k = Math.min(maxLines, words.length); k >= 1; k--) {
    const target = t.length / k;
    const out: string[] = [];
    let cur = '';
    for (const word of words) {
      if (cur && (cur + ' ' + word).length > target + 3 && out.length < k - 1) {
        out.push(cur);
        cur = word;
      } else cur = cur ? `${cur} ${word}` : word;
    }
    out.push(cur);
    if (k > 1 && out.some((l) => l.length <= 2)) continue;
    rows = out;
    break;
  }
  let y = top;
  ctx.textAlign = center ? 'center' : 'left';
  rows.forEach((l, k) => {
    ctx.font = `900 100px ${st.font}`;
    const size = Math.max(40, Math.min(maxSize, Math.floor((w / Math.max(1, ctx.measureText(l).width)) * 100)));
    ctx.font = `900 ${size}px ${st.font}`;
    y += size * 0.84;
    ctx.fillStyle = k === rows.length - 1 ? lastFill : fill;
    // maxWidth squeezes a line still too wide at the smallest size, instead of running off the frame.
    if (!dry) ctx.fillText(l, center ? x + w / 2 : x, y, w);
    y += size * 0.1;
  });
  ctx.textAlign = 'left';
  return y;
}

/** A yellow (accent) label block with dark capitals. */
export function blockCanvas(st: CardStyle, ctx: CanvasRenderingContext2D, x: number, y: number, body: string, size: number, bg = st.accent, ink = st.onAccent, center = false) {
  ctx.font = `900 ${size}px ${st.font}`;
  const t = body.toUpperCase();
  const w = ctx.measureText(t).width + size * 1.1;
  const h = size * 1.75;
  const left = center ? x - w / 2 : x;
  ctx.fillStyle = bg;
  ctx.fillRect(left, y, w, h);
  ctx.fillStyle = ink;
  ctx.fillText(t, left + size * 0.55, y + h / 2 + size * 0.36);
}

export function archClip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

/** The photo filling a box, zoomed a little (for the slow push-in). */
export function photoIn(st: CardStyle, ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, w: number, h: number, zoom: number) {
  if (!img) {
    ctx.fillStyle = st.panel;
    ctx.fillRect(x, y, w, h);
    return;
  }
  const s = Math.max(w / img.width, h / img.height) * zoom;
  ctx.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s);
}

/** The opening seconds for Bold (poster), Soft (arch) and Film (polaroid). */
function lookCover(ctx: CanvasRenderingContext2D, scene: RouteScene, t: number, alpha: number) {
  const { width: W, height: H } = scene.size;
  const { data } = scene;
  const tall = H > W * 1.5;
  const pad = 64;
  const zoom = 1 + 0.08 * clamp(t / COVER_END);
  const inT = ease((t - 0.2) / 0.7);
  const yOff = (1 - inT) * 40;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = S.bg;
  ctx.fillRect(0, 0, W, H);
  const kicker = [data.days ? `${data.days} days` : '', data.cities.length > 1 ? `${data.cities.length} cities` : (data.cities[0] ?? '')].filter(Boolean).join(' · ');
  if (S.id === 'bold') {
    // The words are measured first and sit at the bottom; the photo takes everything above them.
    const titleH = posterCanvas(S, ctx, data.title, pad, 0, W - pad * 2, 3, tall ? 220 : 170, S.ink, S.accent, false, true);
    const wordsH = (tall ? 110 : 70) + (data.when ? (tall ? 80 : 66) : 0) + titleH + 70;
    // No cover photo: no empty photo box; the words sit in the middle of the frame instead.
    const photoH = scene.cover ? Math.round(Math.max(H * 0.4, Math.min(H * 0.74, H - wordsH))) : Math.round(Math.max(tall ? 240 : 160, (H - wordsH - 40) / 2));
    if (scene.cover) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, photoH);
      ctx.clip();
      photoIn(S, ctx, scene.cover, 0, 0, W, photoH, zoom);
      ctx.restore();
    }
    tag(ctx, pad - 8, tall ? 70 : 48, tall ? 30 : 26);
    ctx.globalAlpha = alpha * inT;
    if (kicker) blockCanvas(S, ctx, pad, photoH - 46, kicker, tall ? 40 : 34);
    const end = posterCanvas(S, ctx, data.title, pad, photoH + 70 + yOff, W - pad * 2, 3, tall ? 220 : 170, S.ink, S.accent);
    if (data.when) {
      ctx.font = `900 ${tall ? 40 : 34}px ${S.font}`;
      ctx.fillStyle = S.sub;
      ctx.fillText(data.when.toUpperCase(), pad, end + (tall ? 80 : 66));
    }
  } else if (S.id === 'soft') {
    // Words measured first; the arch takes the room left and the whole group sits in the middle.
    const f = fitCanvas(S, ctx, data.title, W - 160, tall ? 100 : 80, 2);
    const textH = (tall ? 120 : 90) + 40 + f.size + (f.lines.length - 1) * f.size * 1.15 + (data.when ? 60 : 0);
    const ah = Math.round(Math.max(H * 0.36, Math.min(H * 0.58, H - (tall ? 340 : 200) - textH)));
    const aw = Math.round(Math.min(W * 0.72, ah * (tall ? 0.78 : 0.95)));
    const ax = (W - aw) / 2;
    const ay = Math.round(Math.max(tall ? 170 : 100, (H - ah - textH) / 2));
    ctx.strokeStyle = S.accent;
    ctx.lineWidth = 2.5;
    archClip(ctx, ax - 18, ay - 18, aw + 36, ah + 36);
    ctx.stroke();
    ctx.save();
    archClip(ctx, ax, ay, aw, ah);
    ctx.clip();
    photoIn(S, ctx, scene.cover, ax, ay, aw, ah, zoom);
    ctx.restore();
    ctx.globalAlpha = alpha * inT;
    ctx.textAlign = 'center';
    ctx.font = `italic 400 ${tall ? 48 : 40}px ${S.font}`;
    ctx.fillStyle = S.accent;
    const ky = ay + ah + (tall ? 120 : 90) + yOff;
    ctx.fillText(kicker.toLowerCase(), W / 2, ky);
    ctx.font = `${S.titleWeight} ${f.size}px ${S.font}`;
    ctx.fillStyle = S.ink;
    f.lines.forEach((l, i) => ctx.fillText(l, W / 2, ky + 40 + f.size + i * f.size * 1.15));
    if (data.when) {
      ctx.font = `400 ${tall ? 30 : 26}px ${S.font}`;
      ctx.fillStyle = S.sub;
      ctx.fillText(data.when.toUpperCase().split('').join(String.fromCharCode(8202)), W / 2, ky + 40 + f.size + f.lines.length * f.size * 1.15 + 30);
    }
    ctx.textAlign = 'left';
    tag(ctx, pad - 8, tall ? 70 : 40, tall ? 28 : 24);
  } else {
    // Film: a polaroid, a little crooked, with the title on label-maker tape under it.
    // The polaroid, the label and the dates sit together in the middle of the frame; the photo as big as fits.
    const tape = fitCanvas(S, ctx, data.title.toUpperCase(), W - 200, tall ? 62 : 52, 2, 700);
    const rest = (tall ? 90 : 50) + tape.lines.length * tape.size * 1.25 + 34 + (data.when ? (tall ? 80 : 66) : 0);
    const k = tall ? 1.05 : 0.9;
    const pw = Math.round(Math.min(W * 0.8, (H - (tall ? 300 : 160) - rest) / (k + 0.26)));
    const ph = Math.round(pw * k);
    const side = Math.round(pw * 0.06);
    const foot = Math.round(pw * 0.2);
    const cx = W / 2;
    const groupH = ph + side + foot + (tall ? 90 : 50) + tape.lines.length * tape.size * 1.25 + 34 + (data.when ? (tall ? 80 : 66) : 0);
    const cy = Math.max(tall ? 150 : 80, (H - groupH) / 2) + (ph + side + foot) / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((-3 * Math.PI) / 180);
    const fx = -(pw + side * 2) / 2;
    const fy = -(ph + side + foot) / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(fx + 10, fy + 16, pw + side * 2, ph + side + foot);
    ctx.fillStyle = S.frame ?? '#fff';
    ctx.fillRect(fx, fy, pw + side * 2, ph + side + foot);
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx + side, fy + side, pw, ph);
    ctx.clip();
    photoIn(S, ctx, scene.cover, fx + side, fy + side, pw, ph, zoom);
    ctx.restore();
    if (data.start) {
      const [y, m, d] = data.start.split('-').map(Number);
      ctx.font = `700 ${Math.round(pw * 0.06)}px ${S.font}`;
      ctx.fillStyle = '#FF7A1A';
      ctx.textAlign = 'right';
      ctx.fillText(`'${String(y).slice(2)} ${m} ${d}`, fx + side + pw - 20, fy + side + ph - 24);
      ctx.textAlign = 'left';
    }
    ctx.font = `700 ${Math.round(pw * 0.065)}px ${S.font}`;
    ctx.fillStyle = S.ink;
    ctx.textAlign = 'center';
    ctx.fillText(data.cities.slice(0, 3).join(' · ').toLowerCase(), 0, fy + side + ph + foot * 0.62);
    ctx.fillStyle = 'rgba(243,230,184,0.8)';
    ctx.fillRect(-pw * 0.16, fy - 26, pw * 0.32, 60);
    ctx.restore();
    ctx.globalAlpha = alpha * inT;
    const f = fitCanvas(S, ctx, data.title.toUpperCase(), W - 200, tall ? 62 : 52, 2, 700);
    const lw = Math.max(...f.lines.map((l) => ctx.measureText(l).width)) + 70;
    const lh = f.lines.length * f.size * 1.25 + 34;
    const ly = cy + (ph + side + foot) / 2 + (tall ? 90 : 50) + yOff;
    ctx.save();
    ctx.translate(W / 2, ly + lh / 2);
    ctx.rotate((-2 * Math.PI) / 180);
    ctx.fillStyle = '#17161a';
    ctx.beginPath();
    ctx.roundRect(-lw / 2, -lh / 2, lw, lh, 6);
    ctx.fill();
    ctx.fillStyle = '#F4F1EA';
    ctx.textAlign = 'center';
    f.lines.forEach((l, i) => ctx.fillText(l, 0, -lh / 2 + 17 + f.size * 0.98 + i * f.size * 1.25));
    ctx.restore();
    if (data.when) {
      ctx.font = `700 ${tall ? 38 : 32}px ${S.font}`;
      ctx.fillStyle = S.ink;
      ctx.textAlign = 'center';
      ctx.fillText(data.when, W / 2, ly + lh + 70);
    }
    ctx.textAlign = 'left';
    tag(ctx, pad - 8, tall ? 60 : 30, tall ? 26 : 22);
  }
  ctx.globalAlpha = 1;
}

/** The closing card for Bold, Soft and Film. */
function lookEnd(ctx: CanvasRenderingContext2D, scene: RouteScene, a: number) {
  const { width: W, height: H } = scene.size;
  const { data } = scene;
  const tall = H > W * 1.5;
  const pad = 64;
  ctx.globalAlpha = a;
  if (S.id === 'bold') {
    const ink = '#0a0a0a';
    ctx.fillStyle = S.accent;
    ctx.fillRect(0, 0, W, H);
    // Title and kicker measured, then centred in the room above the sign-off, so there's no empty band.
    const ks = tall ? 40 : 34;
    const titleH = posterCanvas(S, ctx, data.title, pad, 0, W - pad * 2, 3, tall ? 200 : 160, ink, ink, false, true);
    const room0 = tall ? 140 : 90;
    const room1 = H - (tall ? 330 : 230) - (tall ? 44 : 36) - 60;
    const group = titleH + 50 + ks * 1.75;
    const end = posterCanvas(S, ctx, data.title, pad, room0 + Math.max(0, (room1 - room0 - group) / 2), W - pad * 2, 3, tall ? 200 : 160, ink);
    blockCanvas(S, ctx, pad, end + 50, [data.days ? `${data.days} days` : '', data.cities.length ? `${data.cities.length} ${data.cities.length === 1 ? 'city' : 'cities'}` : ''].filter(Boolean).join(' · ') || 'Our trip', ks, ink, S.accent);
    ctx.font = `900 ${tall ? 44 : 36}px ${S.font}`;
    ctx.fillStyle = ink;
    ctx.fillText('PLAN A TRIP LIKE THIS', pad, H - (tall ? 330 : 230));
    blockCanvas(S, ctx, pad, H - (tall ? 290 : 200), 'getmethere.travel', tall ? 60 : 50, ink, S.accent);
  } else if (S.id === 'soft') {
    ctx.fillStyle = S.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    const mid = H / 2 - 100;
    ctx.font = `italic 400 ${tall ? 46 : 40}px ${S.font}`;
    ctx.fillStyle = S.accent;
    ctx.fillText('that was', W / 2, mid - (tall ? 200 : 160));
    const f = fitCanvas(S, ctx, data.title, W - 160, tall ? 96 : 80, 3);
    ctx.fillStyle = S.ink;
    f.lines.forEach((l, i) => ctx.fillText(l, W / 2, mid - (tall ? 120 : 90) + f.size + i * f.size * 1.15));
    const below = mid - (tall ? 120 : 90) + f.size + f.lines.length * f.size * 1.15;
    ctx.fillStyle = S.accent;
    ctx.fillRect(W / 2 - 60, below + 30, 120, 2);
    ctx.font = `italic 400 ${tall ? 36 : 30}px ${S.font}`;
    ctx.fillStyle = S.sub;
    ctx.fillText('plan a trip like this, free, on', W / 2, below + 120);
    ctx.font = `700 ${tall ? 44 : 38}px ${S.font}`;
    const w = ctx.measureText('getmethere.travel').width + 100;
    ctx.strokeStyle = S.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(W / 2 - w / 2, below + 160, w, 96, 48);
    ctx.stroke();
    ctx.fillStyle = S.ink;
    ctx.fillText('getmethere.travel', W / 2, below + 224);
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = S.bg;
    ctx.fillRect(0, 0, W, H);
    const bw = W - 160;
    const bh = tall ? 760 : 620;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate((-1.5 * Math.PI) / 180);
    ctx.fillStyle = S.frame ?? '#fff';
    ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = S.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(-bw / 2 + 24, -bh / 2 + 24, bw - 48, bh - 48);
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.font = `700 ${tall ? 32 : 28}px ${S.font}`;
    ctx.fillStyle = S.accent;
    ctx.fillText('ADMIT ONE — TRIP LOG', 0, -bh / 2 + 110);
    const f = fitCanvas(S, ctx, data.title, bw - 120, tall ? 64 : 54, 3, 700);
    ctx.fillStyle = S.ink;
    f.lines.forEach((l, i) => ctx.fillText(l, 0, -bh / 2 + 200 + i * f.size * 1.2));
    ctx.font = `400 ${tall ? 32 : 28}px ${S.font}`;
    ctx.fillStyle = S.sub;
    ctx.fillText([data.days ? `${data.days} days` : '', data.when].filter(Boolean).join(' · '), 0, bh / 2 - 210);
    ctx.font = `700 ${tall ? 40 : 34}px ${S.font}`;
    ctx.fillStyle = S.ink;
    ctx.fillText('plan yours: getmethere.travel', 0, bh / 2 - 110);
    ctx.restore();
    ctx.textAlign = 'left';
  }
  ctx.globalAlpha = 1;
}

/** Draws the frame at `t` seconds. `still` draws the finished route with no cover or end card (carousel slide). */
export function drawRouteFrame(ctx: CanvasRenderingContext2D, scene: RouteScene, t: number, still = false) {
  const { width: W, height: H } = scene.size;
  const { data, points } = scene;
  const tall = H > W * 1.5;
  S = scene.style;
  ctx.save();
  ctx.fillStyle = S.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';

  // --- The map, zooming in slowly. ---
  const routeT = still ? 1 : clamp((t - ROUTE_START) / (ROUTE_END - ROUTE_START));
  if (scene.map) {
    const z = still ? 1.03 : 1 + 0.05 * clamp((t - COVER_END) / (VIDEO_SECONDS - COVER_END));
    const mw = scene.map.width * z;
    const mh = scene.map.height * z;
    ctx.drawImage(scene.map, (W - mw) / 2, (H - mh) / 2, mw, mh);
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, S.panel);
    g.addColorStop(1, S.bg);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  // Map coordinates to the frame, matching the zoom above.
  const z = still ? 1.03 : 1 + 0.05 * clamp((t - COVER_END) / (VIDEO_SECONDS - COVER_END));
  const mapW = scene.map?.width ?? W;
  const mapH = scene.map?.height ?? H;
  const P = (p: { x: number; y: number }) => ({ x: (W - mapW * z) / 2 + p.x * z, y: (H - mapH * z) / 2 + p.y * z });
  fade(ctx, 0, tall ? 420 : 300, 0.85, 0, W);
  fade(ctx, H - (tall ? 520 : 360), tall ? 520 : 360, 0, 0.9, W);

  // --- The route. ---
  const pts = points.map((p) => ({ ...p, ...P(p) }));
  const legs = Math.max(1, pts.length - 1);
  const progress = routeT * legs; // e.g. 1.5 = halfway along the second leg
  let reached = 0;
  if (pts.length > 1) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      const part = clamp(progress - i);
      if (part <= 0) break;
      const a = pts[i];
      const b = pts[i + 1];
      const c = arcCtrl(a, b);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      const steps = 40;
      for (let k = 1; k <= Math.ceil(steps * part); k++) {
        const u = Math.min(part, k / steps);
        ctx.lineTo(bez(a.x, c.x, b.x, u), bez(a.y, c.y, b.y, u));
      }
      ctx.strokeStyle = rgba(S.accent, 0.35);
      ctx.lineWidth = 22;
      ctx.stroke();
      ctx.strokeStyle = S.accent;
      ctx.lineWidth = 9;
      if (b.home) ctx.setLineDash([2, 18]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (part < 1) {
        // A small moving dot at the tip.
        const u = part;
        ctx.beginPath();
        ctx.arc(bez(a.x, c.x, b.x, u), bez(a.y, c.y, b.y, u), 14, 0, Math.PI * 2);
        ctx.fillStyle = S.ink;
        ctx.fill();
      }
      if (part >= 1) reached = i + 1;
    }
  }

  // --- Pins and names. Each stop pops in as the line reaches it. ---
  const labelSize = tall ? 40 : 34;
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  pts.forEach((p, i) => {
    const appear = pts.length > 1 ? (still ? 1 : clamp((progress - (i - 0.05)) / 0.35 + (i === 0 ? 1 : 0))) : still ? 1 : clamp((t - ROUTE_START) / 0.5);
    if (appear <= 0) return;
    // A home stop at the end, back where it started, needs no second pin.
    if (i > 0 && pts.slice(0, i).some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 4)) return;
    const s = still ? 1 : pop(appear);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22 * s, 0, Math.PI * 2);
    ctx.fillStyle = p.home ? S.ink : S.accent;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    if (pts.length === 1 && !still) {
      // One stop: a ring that keeps pulsing.
      const ring = ((t - ROUTE_START) % 1.4) / 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 22 + ring * 90, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(S.accent, 0.8 * (1 - ring));
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    // The name in a dark pill beside the pin (left of it when the pin is on the right half).
    ctx.globalAlpha = clamp(appear * 2);
    font(ctx, labelSize);
    const sub = p.home ? 'Home' : [p.day ? `Day ${p.day}` : '', p.nights ? `${p.nights} ${p.nights === 1 ? 'night' : 'nights'}` : ''].filter(Boolean).join(' · ');
    const nameW = ctx.measureText(p.name).width;
    font(ctx, labelSize * 0.62, 700);
    const subW = sub ? ctx.measureText(sub).width : 0;
    const bw = Math.max(nameW, subW) + 44;
    const bh = sub ? labelSize * 2.05 : labelSize * 1.45;
    // Beside the pin, on the side with more room; moved down past any name already there.
    const right = p.x < W * 0.6;
    const bx = right ? p.x + 40 : p.x - 40 - bw;
    let by = Math.max(tall ? 360 : 230, Math.min(H - (tall ? 460 : 300), p.y - bh / 2));
    for (const o of placed) {
      if (bx < o.x + o.w && o.x < bx + bw && by < o.y + o.h + 10 && o.y < by + bh + 10) by = o.y + o.h + 12;
    }
    placed.push({ x: bx, y: by, w: bw, h: bh });
    if (!S.plainMap) {
      ctx.fillStyle = rgba(S.bg, 0.86);
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 18 * Math.min(1, S.round));
      ctx.fill();
    }
    ctx.fillStyle = S.ink;
    font(ctx, labelSize);
    ctx.fillText(p.name, bx + 22, by + labelSize * 1.05);
    if (sub) {
      font(ctx, labelSize * 0.62, 700);
      ctx.fillStyle = S.accent;
      ctx.fillText(sub.toUpperCase(), bx + 22, by + labelSize * 1.72);
    }
    ctx.globalAlpha = 1;
  });
  if (scene.osm) {
    font(ctx, 18, 400);
    ctx.fillStyle = rgba(S.ink, 0.55);
    ctx.textAlign = 'right';
    ctx.fillText('© OpenStreetMap contributors', W - 24, H - 18);
    ctx.textAlign = 'left';
  }

  // --- Header: the title and a day counter that follows the route. ---
  const pad = 64;
  tag(ctx, pad - 8, tall ? 70 : 48, tall ? 30 : 26);
  font(ctx, tall ? 64 : 54);
  ctx.fillStyle = S.ink;
  const titleLines = wrap(ctx, T(data.title), W - pad * 2, 2);
  titleLines.forEach((l, i) => ctx.fillText(l, pad, (tall ? 230 : 170) + i * (tall ? 72 : 60)));
  if (scene.days) {
    const lastDay = pts.slice(0, reached + 1).reduce((d, p) => (p.day && !p.home ? Math.max(d, p.day) : d), 1);
    const day = still ? scene.days : Math.min(scene.days, Math.max(1, Math.round(routeT >= 1 ? scene.days : lastDay)));
    font(ctx, tall ? 34 : 28, 800);
    ctx.fillStyle = S.accent;
    ctx.fillText(`DAY ${day} OF ${scene.days}`.split('').join(String.fromCharCode(8202)), pad, (tall ? 230 : 170) + titleLines.length * (tall ? 72 : 60) - 6);
  }
  // Bottom line: the route in words.
  font(ctx, tall ? 40 : 34, 700);
  ctx.fillStyle = S.ink;
  const line = wrap(ctx, routeLine(data.cities, 5) || data.when, W - pad * 2, 2);
  line.forEach((l, i) => ctx.fillText(l, pad, H - (tall ? 210 : 120) + i * 50));
  if (data.when && tall) {
    font(ctx, 32, 400);
    ctx.fillStyle = S.sub;
    ctx.fillText(data.when, pad, H - 120);
  }

  if (still) {
    ctx.restore();
    return;
  }

  // --- The cover at the start, fading into the map. ---
  const coverA = 1 - clamp((t - COVER_END) / MAP_IN);
  if (coverA > 0 && scene.screens) {
    ctx.globalAlpha = coverA;
    drawScreen(ctx, scene.screens.intro, W, H, t, COVER_END + MAP_IN, scene.screens.enter, S.bg);
    ctx.globalAlpha = 1;
  } else if (coverA > 0 && S.id !== 'classic') lookCover(ctx, scene, t, coverA);
  else if (coverA > 0) {
    const page = S;
    S = photoStyle(page);
    ctx.globalAlpha = coverA;
    ctx.fillStyle = S.bg;
    ctx.fillRect(0, 0, W, H);
    if (scene.cover) coverFit(ctx, scene.cover, W, H, 1 + 0.08 * clamp(t / COVER_END));
    fade(ctx, H * 0.4, H * 0.6, 0, 0.92, W);
    fade(ctx, 0, 300, 0.5, 0, W);
    tag(ctx, pad - 8, tall ? 70 : 48, tall ? 30 : 26);
    const inT = ease((t - 0.2) / 0.7);
    ctx.globalAlpha = coverA * inT;
    const yOff = (1 - inT) * 40;
    font(ctx, tall ? 104 : 88);
    const big = wrap(ctx, T(data.title), W - pad * 2, 3);
    const base = H - (tall ? 420 : 300) + yOff;
    font(ctx, tall ? 36 : 30, 800);
    ctx.fillStyle = S.accent;
    const kicker = [data.days ? `${data.days} DAYS` : '', data.cities.length > 1 ? `${data.cities.length} CITIES` : data.cities[0]?.toUpperCase() ?? ''].filter(Boolean).join(' · ');
    ctx.fillText(kicker, pad, base - (big.length - 1) * (tall ? 110 : 94) - (tall ? 104 : 88) - 28);
    font(ctx, tall ? 104 : 88);
    ctx.fillStyle = S.ink;
    big.forEach((l, i) => ctx.fillText(l, pad, base - (big.length - 1 - i) * (tall ? 110 : 94)));
    if (data.when) {
      font(ctx, tall ? 40 : 34, 400);
      ctx.fillStyle = S.sub;
      ctx.fillText(data.when, pad, base + (tall ? 80 : 64));
    }
    ctx.globalAlpha = 1;
    S = page;
  }

  // --- End card. ---
  const endA = clamp((t - ROUTE_END) / END_FADE);
  if (endA > 0 && scene.screens) {
    ctx.globalAlpha = endA;
    drawScreen(ctx, scene.screens.end, W, H, t - ROUTE_END, VIDEO_SECONDS - ROUTE_END, scene.screens.enter, S.bg);
    ctx.globalAlpha = 1;
  } else if (endA > 0 && S.id !== 'classic') lookEnd(ctx, scene, endA);
  else if (endA > 0) {
    ctx.globalAlpha = endA * 0.93;
    ctx.fillStyle = S.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = endA;
    ctx.textAlign = 'center';
    font(ctx, tall ? 88 : 72);
    ctx.fillStyle = S.ink;
    const big = wrap(ctx, T(data.title), W - pad * 2, 3);
    const mid = H / 2 - 120;
    big.forEach((l, i) => ctx.fillText(l, W / 2, mid - (big.length - 1 - i) * (tall ? 96 : 80)));
    font(ctx, tall ? 40 : 34, 700);
    ctx.fillStyle = S.accent;
    ctx.fillText([data.days ? `${data.days} days` : '', data.flags].filter(Boolean).join('  '), W / 2, mid + 80);
    font(ctx, tall ? 36 : 30, 400);
    ctx.fillStyle = S.sub;
    ctx.fillText('Plan a trip like this, free, on', W / 2, mid + 210);
    ctx.textAlign = 'left';
    font(ctx, tall ? 46 : 40);
    const w = ctx.measureText('getmethere.travel').width + 80;
    ctx.fillStyle = S.accent;
    ctx.beginPath();
    ctx.roundRect(W / 2 - w / 2, mid + 250, w, 96, 48 * Math.min(1, S.round));
    ctx.fill();
    ctx.fillStyle = S.onAccent;
    ctx.textAlign = 'center';
    ctx.fillText('getmethere.travel', W / 2, mid + 314);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** The finished route as a picture (carousel slide 2). */
export async function routeStill(scene: RouteScene): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = scene.size.width;
  c.height = scene.size.height;
  drawRouteFrame(c.getContext('2d')!, scene, VIDEO_SECONDS, true);
  return canvasPng(c);
}

/** Video formats this browser can record, best first. Instagram and TikTok take MP4; WebM is the fallback. */
function videoType(): { mime: string; ext: string } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const list = [
    { mime: 'video/mp4;codecs=avc1.42E01F', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  return list.find((t) => MediaRecorder.isTypeSupported(t.mime)) ?? null;
}

export const canRecordVideo = () => typeof document !== 'undefined' && !!videoType() && typeof HTMLCanvasElement.prototype.captureStream === 'function';
/** True when what we record is MP4 (Instagram/TikTok ready); false means WebM. */
export const recordsMp4 = () => videoType()?.ext === 'mp4';

/**
 * Plays the animation once on an off-screen canvas and records it. Takes as long as the video (10s);
 * `onProgress` gets 0 to 1.
 */
export const recordRouteVideo = (scene: RouteScene, onProgress?: (p: number) => void) =>
  recordCanvasVideo(scene.size, VIDEO_SECONDS, (ctx, t) => drawRouteFrame(ctx, scene, t), onProgress);

/**
 * Records any canvas animation: `draw(ctx, t)` paints the frame at t seconds, played once in real time for
 * `seconds` (the route video, the photo reel). `onProgress` gets 0 to 1.
 */
export async function recordCanvasVideo(
  size: CardSize,
  seconds: number,
  draw: (ctx: CanvasRenderingContext2D, t: number) => void,
  onProgress?: (p: number) => void,
): Promise<{ blob: Blob; ext: string }> {
  const type = videoType();
  if (!type) throw new Error('This browser can’t make videos. Try Chrome or Safari.');
  const c = document.createElement('canvas');
  c.width = size.width;
  c.height = size.height;
  const ctx = c.getContext('2d')!;
  draw(ctx, 0);
  const stream = c.captureStream(FPS);
  const rec = new MediaRecorder(stream, { mimeType: type.mime, videoBitsPerSecond: 8_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((resolve) => (rec.onstop = () => resolve()));
  rec.start(500);
  const t0 = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      draw(ctx, Math.min(t, seconds));
      onProgress?.(clamp(t / seconds));
      if (t >= seconds + 0.15) return resolve();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((tr) => tr.stop());
  return { blob: new Blob(chunks, { type: type.mime.split(';')[0] }), ext: type.ext };
}
