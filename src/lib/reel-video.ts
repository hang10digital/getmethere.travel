import { CARD_STYLES, photoStyle, rgba, type CardStyle } from './card-styles';
import { coverFit, wrap } from './route-video';
import type { ReelSlide } from './trip-recap';
import { loadPhotos, type CardSize } from './trip-share';

/**
 * The trip's photo reel as a short vertical video (Reels, TikTok, Stories): the cover with the title, then
 * each plan's photo for a moment with its name and day, crossfading with a slow zoom, then an end card.
 * Before a trip it counts down ("12 days to go"); after, it's the recap. Drawn on a canvas in the browser
 * and recorded like the route video (recordCanvasVideo); nothing is uploaded or stored.
 */

const INTRO = 2.4;
const SHOT = 1.7;
const END = 2.6;
const XFADE = 0.4;
/** Photos in the video at most (keeps it under about 25 seconds). */
export const REEL_MAX = 12;

type Shot = { img: HTMLImageElement; title: string; caption: string };
export type ReelScene = {
  size: CardSize;
  style: CardStyle;
  title: string;
  /** Over the title on the first screen: "12 DAYS TO GO", "TRIP RECAP". */
  kicker: string;
  /** Dates, under the title. */
  when: string;
  /** The big line on the end card: "See you in 12 days", "What a trip". */
  endLine: string;
  cover: HTMLImageElement | null;
  shots: Shot[];
  seconds: number;
};

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

async function img(src: string): Promise<HTMLImageElement | null> {
  const el = new window.Image();
  el.decoding = 'async';
  return new Promise((resolve) => {
    el.onload = () => resolve(el);
    el.onerror = () => resolve(null);
    el.src = src;
  });
}

export async function buildReelScene(
  slides: ReelSlide[],
  info: { title: string; kicker: string; when: string; endLine: string },
  size: CardSize,
  style: CardStyle = CARD_STYLES.classic,
): Promise<ReelScene> {
  const cover = slides[0]?.key === 'cover' ? slides[0] : null;
  const rest = slides.filter((s) => s !== cover).slice(0, REEL_MAX);
  const data = await loadPhotos([cover?.url, ...rest.map((s) => s.url)]);
  const coverImg = cover && data.get(cover.url) ? await img(data.get(cover.url)!) : null;
  const shots: Shot[] = [];
  for (const s of rest) {
    const src = data.get(s.url);
    const el = src ? await img(src) : null;
    if (el) shots.push({ img: el, title: s.title, caption: s.caption });
  }
  if (!coverImg && !shots.length) throw new Error('None of the photos would load. Try again in a moment.');
  return { size, style, ...info, cover: coverImg ?? shots[0]?.img ?? null, shots, seconds: INTRO + shots.length * SHOT + END };
}

function font(ctx: CanvasRenderingContext2D, st: CardStyle, size: number, weight = st.titleWeight) {
  ctx.font = `${weight} ${size}px ${st.font}`;
}

function tag(ctx: CanvasRenderingContext2D, st: CardStyle, x: number, y: number, size = 30) {
  font(ctx, st, size, 800);
  const a = 'getmethere';
  const w = ctx.measureText(`${a}.travel`).width + size * 1.6;
  const h = size * 1.9;
  ctx.fillStyle = rgba(st.bg, 0.72);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, (h / 2) * Math.min(1, st.round));
  ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = st.ink;
  ctx.fillText(a, x + size * 0.8, y + h / 2);
  ctx.fillStyle = st.accent;
  ctx.fillText('.travel', x + size * 0.8 + ctx.measureText(a).width, y + h / 2);
  ctx.textBaseline = 'alphabetic';
}

function fade(ctx: CanvasRenderingContext2D, st: CardStyle, y: number, h: number, from: number, to: number, W: number) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rgba(st.bg, from));
  g.addColorStop(1, rgba(st.bg, to));
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, h);
}

const spaced = (s: string) => s.toUpperCase().split('').join(String.fromCharCode(8202));

/** A photo filling the frame with a slow zoom (and a slight drift, alternating sides). */
function photo(ctx: CanvasRenderingContext2D, el: HTMLImageElement, W: number, H: number, p: number, n: number) {
  ctx.save();
  const dx = (n % 2 ? -1 : 1) * 24 * p;
  ctx.translate(dx, 0);
  coverFit(ctx, el, W, H, 1.04 + 0.1 * p);
  ctx.restore();
}

/** The first screen: cover, kicker, title, dates, the words sliding in. */
function intro(ctx: CanvasRenderingContext2D, scene: ReelScene, t: number) {
  const { width: W, height: H } = scene.size;
  const st = photoStyle(scene.style);
  const pad = 72;
  if (scene.cover) photo(ctx, scene.cover, W, H, clamp(t / (INTRO + XFADE)), 0);
  fade(ctx, st, H * 0.38, H * 0.62, 0, 0.94, W);
  fade(ctx, st, 0, 300, 0.45, 0, W);
  const inT = ease((t - 0.15) / 0.8);
  ctx.globalAlpha *= inT;
  const y = (1 - inT) * 40;
  font(ctx, st, 104);
  const big = wrap(ctx, st.upper ? scene.title.toUpperCase() : scene.title, W - pad * 2, 3);
  const base = H - 420 + y;
  font(ctx, st, 38, 800);
  ctx.fillStyle = st.accent;
  ctx.fillText(spaced(scene.kicker), pad, base - (big.length - 1) * 112 - 130);
  font(ctx, st, 104);
  ctx.fillStyle = st.ink;
  big.forEach((l, i) => ctx.fillText(l, pad, base - (big.length - 1 - i) * 112));
  if (scene.when) {
    font(ctx, st, 40, 400);
    ctx.fillStyle = st.sub;
    ctx.fillText(scene.when, pad, base + 82);
  }
}

function shot(ctx: CanvasRenderingContext2D, scene: ReelScene, s: Shot, n: number, t: number) {
  const { width: W, height: H } = scene.size;
  const st = photoStyle(scene.style);
  const pad = 72;
  photo(ctx, s.img, W, H, clamp(t / (SHOT + XFADE)), n + 1);
  fade(ctx, st, H * 0.55, H * 0.45, 0, 0.9, W);
  fade(ctx, st, 0, 260, 0.4, 0, W);
  const inT = ease((t - 0.1) / 0.6);
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * inT;
  const y = (1 - inT) * 26;
  font(ctx, st, 76);
  const lines = wrap(ctx, st.upper ? s.title.toUpperCase() : s.title, W - pad * 2, 2);
  const base = H - 250 + y;
  ctx.fillStyle = st.ink;
  lines.forEach((l, i) => ctx.fillText(l, pad, base - (lines.length - 1 - i) * 86));
  if (s.caption) {
    font(ctx, st, 34, 800);
    ctx.fillStyle = st.accent;
    ctx.fillText(spaced(s.caption), pad, base - (lines.length - 1) * 86 - 100);
  }
  ctx.globalAlpha = a;
}

function endCard(ctx: CanvasRenderingContext2D, scene: ReelScene, t: number) {
  const { width: W, height: H } = scene.size;
  const st = scene.style;
  const pad = 72;
  ctx.fillStyle = st.bg;
  ctx.fillRect(0, 0, W, H);
  // The cover again, faint, behind the words.
  if (scene.cover) {
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * 0.22;
    photo(ctx, scene.cover, W, H, clamp(t / END), 0);
    ctx.globalAlpha = a;
  }
  const inT = ease(t / 0.7);
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * inT;
  ctx.textAlign = 'center';
  const mid = H / 2 - 120;
  font(ctx, st, 92);
  ctx.fillStyle = st.ink;
  const big = wrap(ctx, st.upper ? scene.endLine.toUpperCase() : scene.endLine, W - pad * 2, 3);
  big.forEach((l, i) => ctx.fillText(l, W / 2, mid - (big.length - 1 - i) * 100));
  font(ctx, st, 40, 700);
  ctx.fillStyle = st.accent;
  ctx.fillText(scene.title, W / 2, mid + 80, W - pad * 2);
  font(ctx, st, 36, 400);
  ctx.fillStyle = st.sub;
  ctx.fillText('Plan a trip like this, free, on', W / 2, mid + 210);
  font(ctx, st, 46);
  const w = ctx.measureText('getmethere.travel').width + 80;
  ctx.fillStyle = st.accent;
  ctx.beginPath();
  ctx.roundRect(W / 2 - w / 2, mid + 250, w, 96, 48 * Math.min(1, st.round));
  ctx.fill();
  ctx.fillStyle = st.onAccent;
  ctx.fillText('getmethere.travel', W / 2, mid + 314);
  ctx.textAlign = 'left';
  ctx.globalAlpha = a;
}

/** Story bars along the top: one per photo, filled up to where the video is. */
function bars(ctx: CanvasRenderingContext2D, scene: ReelScene, t: number) {
  const n = scene.shots.length;
  if (n < 2) return;
  const { width: W } = scene.size;
  const gap = 8;
  const pad = 40;
  const w = (W - pad * 2 - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const p = clamp((t - INTRO - i * SHOT) / SHOT);
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillRect(pad + i * (w + gap), 36, w, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pad + i * (w + gap), 36, w * p, 6);
  }
}

/** Draws the frame at `t` seconds. */
export function drawReelFrame(ctx: CanvasRenderingContext2D, scene: ReelScene, t: number) {
  const { width: W, height: H } = scene.size;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.fillStyle = scene.style.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const endAt = INTRO + scene.shots.length * SHOT;
  // Which screen, and the one before it while they crossfade.
  const screen = (k: number, local: number) => {
    if (k < 0) intro(ctx, scene, local);
    else if (k >= scene.shots.length) endCard(ctx, scene, local);
    else shot(ctx, scene, scene.shots[k], k, local);
  };
  const k = t < INTRO ? -1 : t >= endAt ? scene.shots.length : Math.floor((t - INTRO) / SHOT);
  const start = k < 0 ? 0 : k >= scene.shots.length ? endAt : INTRO + k * SHOT;
  const local = t - start;
  if (k >= 0 && local < XFADE) {
    screen(k - 1, local + (k === 0 ? INTRO : SHOT));
    ctx.globalAlpha = ease(local / XFADE);
  }
  screen(k, local);
  ctx.globalAlpha = 1;
  if (t >= INTRO - XFADE && t < endAt) bars(ctx, scene, t);
  if (t < endAt) tag(ctx, photoStyle(scene.style), 56, 72, 30);
  ctx.restore();
}
