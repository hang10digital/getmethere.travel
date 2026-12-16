
import { project } from '@/components/world-map';

import { CARD_STYLES, photoStyle, rgba, type CardStyle } from './card-styles';
import { canvasPng, dataUrl, svgImage } from './share-image';
import { routeLine, type CardSize, type TripShareData } from './trip-share';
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
  const [built, cover] = await Promise.all([
    stops.length ? buildMap(stops.map((p) => p.at), size, data.countries, style).catch(() => null) : Promise.resolve(null),
    loadImage(data.cover),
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
  return { size, map: built?.map ?? null, points, cover, data, days: data.days, osm: !!built?.tiles, style };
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
    ctx.fillStyle = rgba(S.bg, 0.86);
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 18 * Math.min(1, S.round));
    ctx.fill();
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
  if (coverA > 0) {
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
  if (endA > 0) {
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
