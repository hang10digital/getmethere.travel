import { lookCards } from './card-looks';
import { CARD_STYLES, isLight, photoStyle, rgba, type CardStyle } from './card-styles';
import type { Enter } from './looks/kit';
import { drawScreen, readyScreen, type ReadyScreen } from './looks/video';
import { archClip, blockCanvas, coverFit, fitCanvas, photoIn, posterCanvas, wrap } from './route-video';
import type { ReelSlide } from './trip-recap';
import { loadPhotos, type CardSize, type TripShareData } from './trip-share';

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

type Shot = { img: HTMLImageElement; title: string; caption: string; url: string; screen?: ReadyScreen };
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
  /** First and last screens for looks drawn from their own cards (lib/looks); each shot then has its own too. */
  screens?: { intro: ReadyScreen; end: ReadyScreen; enter: Enter };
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
  trip?: TripShareData,
): Promise<ReelScene> {
  const cover = slides[0]?.key === 'cover' ? slides[0] : null;
  const rest = slides.filter((s) => s !== cover).slice(0, REEL_MAX);
  const data = await loadPhotos([cover?.url, ...rest.map((s) => s.url)]);
  const coverImg = cover && data.get(cover.url) ? await img(data.get(cover.url)!) : null;
  const shots: Shot[] = [];
  for (const s of rest) {
    const src = data.get(s.url);
    const el = src ? await img(src) : null;
    if (el) shots.push({ img: el, title: s.title, caption: s.caption, url: s.url });
  }
  if (!coverImg && !shots.length) throw new Error('None of the photos would load. Try again in a moment.');
  const scene: ReelScene = { size, style, ...info, cover: coverImg ?? shots[0]?.img ?? null, shots, seconds: INTRO + shots.length * SHOT + END };
  // Looks with their own screens: every screen drawn from the look's cards.
  const video = lookCards(style)?.video;
  if (video && trip) {
    const coverUrl = cover && data.get(cover.url) ? cover.url : rest.find((s) => data.get(s.url))?.url;
    const p = new Map(data);
    const v = { ...info, data: { ...trip, cover: coverUrl ?? trip.cover } };
    if (coverUrl) p.set(coverUrl, data.get(coverUrl)!);
    const [intro, end, ...each] = await Promise.all([
      readyScreen(video.intro(v, p), scene.cover),
      readyScreen(video.end(v, p), scene.cover),
      ...shots.map((sh, k) => readyScreen(video.shot({ title: sh.title, caption: sh.caption, photo: sh.url }, k, shots.length, p), sh.img)),
    ]);
    each.forEach((r, k) => (shots[k].screen = r));
    scene.screens = { intro, end, enter: video.enter };
  }
  return scene;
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

// ---------- Bold, Soft and Film: their own screens (Classic is above) ----------

/** A polaroid on the canvas: white frame, tilted, the photo zooming inside, a typed caption. */
function polaroid(st: CardStyle, ctx: CanvasRenderingContext2D, el: HTMLImageElement | null, cx: number, cy: number, w: number, h: number, angle: number, caption: string, zoom: number) {
  const side = Math.round(w * 0.06);
  const foot = Math.round(w * 0.2);
  const fw = w + side * 2;
  const fh = h + side + foot;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(-fw / 2 + 10, -fh / 2 + 16, fw, fh);
  ctx.fillStyle = st.frame ?? '#fff';
  ctx.fillRect(-fw / 2, -fh / 2, fw, fh);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-fw / 2 + side, -fh / 2 + side, w, h);
  ctx.clip();
  photoIn(st, ctx, el, -fw / 2 + side, -fh / 2 + side, w, h, zoom);
  ctx.restore();
  if (caption) {
    const f = fitCanvas(st, ctx, caption.toLowerCase(), fw - side * 2, Math.round(w * 0.06), 1, 700);
    ctx.fillStyle = st.ink;
    ctx.textAlign = 'center';
    ctx.fillText(f.lines[0] ?? '', 0, -fh / 2 + side + h + foot * 0.62);
    ctx.textAlign = 'left';
  }
  ctx.restore();
  return fh;
}

/** Label-maker tape with the words in white capitals, centred on cx. Returns its height. */
function tape(st: CardStyle, ctx: CanvasRenderingContext2D, body: string, cx: number, y: number, maxW: number, size: number): number {
  const f = fitCanvas(st, ctx, body.toUpperCase(), maxW - 70, size, 2, 700);
  const lw = Math.max(...f.lines.map((l) => ctx.measureText(l).width)) + 70;
  const lh = f.lines.length * f.size * 1.25 + 34;
  ctx.save();
  ctx.translate(cx, y + lh / 2);
  ctx.rotate((-2 * Math.PI) / 180);
  ctx.fillStyle = '#17161a';
  ctx.beginPath();
  ctx.roundRect(-lw / 2, -lh / 2, lw, lh, 6);
  ctx.fill();
  ctx.fillStyle = '#F4F1EA';
  ctx.textAlign = 'center';
  f.lines.forEach((l, i) => ctx.fillText(l, 0, -lh / 2 + 17 + f.size * 0.98 + i * f.size * 1.25));
  ctx.restore();
  return lh;
}

function lookIntro(ctx: CanvasRenderingContext2D, scene: ReelScene, t: number) {
  const { width: W, height: H } = scene.size;
  const st = scene.style;
  const pad = 64;
  const zoom = 1.04 + 0.1 * clamp(t / (INTRO + XFADE));
  const inT = ease((t - 0.15) / 0.8);
  const a = ctx.globalAlpha;
  ctx.fillStyle = st.bg;
  ctx.fillRect(0, 0, W, H);
  if (st.id === 'bold') {
    // Words measured first, at the bottom; the photo takes the room above.
    const titleH = posterCanvas(st, ctx, scene.title, pad, 0, W - pad * 2, 3, 220, st.ink, st.accent, false, true);
    const photoH = Math.round(Math.max(H * 0.4, Math.min(H * 0.74, H - 110 - (scene.when ? 80 : 0) - titleH - 70)));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, photoH);
    ctx.clip();
    photoIn(st, ctx, scene.cover, 0, 0, W, photoH, zoom);
    ctx.restore();
    ctx.globalAlpha = a * inT;
    if (scene.kicker) blockCanvas(st, ctx, pad, photoH - 48, scene.kicker, 40);
    const end = posterCanvas(st, ctx, scene.title, pad, photoH + 70 + (1 - inT) * 40, W - pad * 2, 3, 220, st.ink, st.accent);
    if (scene.when) {
      ctx.font = `900 40px ${st.font}`;
      ctx.fillStyle = st.sub;
      ctx.fillText(scene.when.toUpperCase(), pad, end + 80);
    }
  } else if (st.id === 'soft') {
    // Words measured first; the arch takes the room left; the group sits in the middle.
    const f = fitCanvas(st, ctx, scene.title, W - 160, 100, 2);
    const textH = 120 + 40 + f.size + (f.lines.length - 1) * f.size * 1.15 + (scene.when ? 70 : 0);
    const ah = Math.round(Math.max(H * 0.36, Math.min(H * 0.58, H - 340 - textH)));
    const aw = Math.round(Math.min(W * 0.72, ah * 0.78));
    const ax = (W - aw) / 2;
    const ay = Math.round(Math.max(170, (H - ah - textH) / 2));
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = 2.5;
    archClip(ctx, ax - 18, ay - 18, aw + 36, ah + 36);
    ctx.stroke();
    ctx.save();
    archClip(ctx, ax, ay, aw, ah);
    ctx.clip();
    photoIn(st, ctx, scene.cover, ax, ay, aw, ah, zoom);
    ctx.restore();
    ctx.globalAlpha = a * inT;
    ctx.textAlign = 'center';
    const ky = ay + ah + 120 + (1 - inT) * 30;
    ctx.font = `italic 400 48px ${st.font}`;
    ctx.fillStyle = st.accent;
    ctx.fillText(scene.kicker.toLowerCase(), W / 2, ky);
    ctx.font = `${st.titleWeight} ${f.size}px ${st.font}`;
    ctx.fillStyle = st.ink;
    f.lines.forEach((l, i) => ctx.fillText(l, W / 2, ky + 40 + f.size + i * f.size * 1.15));
    if (scene.when) {
      ctx.font = `400 30px ${st.font}`;
      ctx.fillStyle = st.sub;
      ctx.fillText(spaced(scene.when), W / 2, ky + 70 + f.size + f.lines.length * f.size * 1.15);
    }
    ctx.textAlign = 'left';
  } else {
    // Polaroid, label and dates centred together; the photo as big as fits.
    const tf = fitCanvas(st, ctx, scene.title.toUpperCase(), W - 160 - 70, 62, 2, 700);
    const rest = 90 + tf.lines.length * tf.size * 1.25 + 34 + (scene.when ? 80 : 0);
    const pw = Math.round(Math.min(W * 0.8, (H - 320 - rest) / 1.31));
    const ph = Math.round(pw * 1.05);
    const cy = Math.max(230, (H - pw * 1.31 - rest) / 2) + (ph + pw * 0.26) / 2;
    const fh = polaroid(st, ctx, scene.cover, W / 2, cy, pw, ph, -3, '', zoom);
    ctx.globalAlpha = a * inT;
    ctx.font = `700 34px ${st.font}`;
    ctx.fillStyle = st.accent;
    ctx.textAlign = 'center';
    ctx.fillText(`${scene.kicker.toUpperCase()} //`, W / 2, 190);
    ctx.textAlign = 'left';
    const ly = cy + fh / 2 + 90 + (1 - inT) * 30;
    const lh = tape(st, ctx, scene.title, W / 2, ly, W - 160, 62);
    if (scene.when) {
      ctx.font = `700 38px ${st.font}`;
      ctx.fillStyle = st.ink;
      ctx.textAlign = 'center';
      ctx.fillText(scene.when, W / 2, ly + lh + 70);
      ctx.textAlign = 'left';
    }
  }
  ctx.globalAlpha = a;
}

function lookShot(ctx: CanvasRenderingContext2D, scene: ReelScene, s: Shot, n: number, t: number) {
  const { width: W, height: H } = scene.size;
  const st = scene.style;
  const pad = 64;
  const p = clamp(t / (SHOT + XFADE));
  const inT = ease((t - 0.1) / 0.6);
  const a = ctx.globalAlpha;
  if (st.id === 'bold') {
    photo(ctx, s.img, W, H, p, n + 1);
    // The band fits its words; the photo shows above it.
    const band = 70 + posterCanvas(st, ctx, s.title, pad, 0, W - pad * 2, 2, 150, st.ink, st.ink, false, true) + 90;
    ctx.fillStyle = st.bg;
    ctx.fillRect(0, H - band, W, band);
    ctx.globalAlpha = a * inT;
    if (s.caption) blockCanvas(st, ctx, pad, H - band - 40, s.caption, 34);
    posterCanvas(st, ctx, s.title, pad, H - band + 70 + (1 - inT) * 26, W - pad * 2, 2, 150, st.ink);
  } else if (st.id === 'soft') {
    ctx.fillStyle = st.bg;
    ctx.fillRect(0, 0, W, H);
    const x = 80;
    const y = 190;
    const w = W - 160;
    const h = Math.round(H * 0.62);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 48);
    ctx.clip();
    photoIn(st, ctx, s.img, x, y, w, h, 1.04 + 0.1 * p);
    ctx.restore();
    ctx.globalAlpha = a * inT;
    ctx.textAlign = 'center';
    const cy = y + h + 110 + (1 - inT) * 20;
    if (s.caption) {
      ctx.font = `italic 400 42px ${st.font}`;
      ctx.fillStyle = st.accent;
      ctx.fillText(s.caption, W / 2, cy);
    }
    const f = fitCanvas(st, ctx, s.title, W - 180, 80, 2);
    ctx.fillStyle = st.ink;
    f.lines.forEach((l, i) => ctx.fillText(l, W / 2, cy + 30 + f.size + i * f.size * 1.15));
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = st.bg;
    ctx.fillRect(0, 0, W, H);
    // Polaroid and label measured together and centred in the frame; the photo as big as fits.
    const tf = fitCanvas(st, ctx, s.title.toUpperCase(), W - 160 - 70, 54, 2, 700);
    const rest = 80 + tf.lines.length * tf.size * 1.25 + 34;
    const pw = Math.round(Math.min(W * 0.8, (H - 300 - rest) / (1.1 + 0.26)));
    const ph = Math.round(pw * 1.1);
    const fh0 = ph + Math.round(pw * 0.06) + Math.round(pw * 0.2);
    const top = Math.max(150, (H - fh0 - rest) / 2);
    const cy = top + fh0 / 2;
    const fh = polaroid(st, ctx, s.img, W / 2 + (n % 2 ? 14 : -14), cy, pw, ph, n % 2 ? 3 : -3, s.caption, 1.04 + 0.1 * p);
    ctx.globalAlpha = a * inT;
    tape(st, ctx, s.title, W / 2, cy + fh / 2 + 80 + (1 - inT) * 20, W - 160, 54);
  }
  ctx.globalAlpha = a;
}

function lookEndCard(ctx: CanvasRenderingContext2D, scene: ReelScene, t: number) {
  const { width: W, height: H } = scene.size;
  const st = scene.style;
  const pad = 64;
  const a = ctx.globalAlpha;
  const inT = ease(t / 0.7);
  if (st.id === 'bold') {
    const ink = '#0a0a0a';
    ctx.fillStyle = st.accent;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a * inT;
    // End line and title measured, then centred in the room above the sign-off.
    const lineH = posterCanvas(st, ctx, scene.endLine, pad, 0, W - pad * 2, 3, 220, ink, ink, false, true);
    const room1 = H - 330 - 44 - 60;
    const end = posterCanvas(st, ctx, scene.endLine, pad, 140 + Math.max(0, (room1 - 140 - (lineH + 50 + 70)) / 2), W - pad * 2, 3, 220, ink);
    const f = fitCanvas(st, ctx, scene.title.toUpperCase(), W - pad * 2 - 60, 40, 1, 900);
    blockCanvas(st, ctx, pad, end + 50, f.lines[0] ?? '', f.size, ink, st.accent);
    ctx.font = `900 44px ${st.font}`;
    ctx.fillStyle = ink;
    ctx.fillText('PLAN A TRIP LIKE THIS', pad, H - 330);
    blockCanvas(st, ctx, pad, H - 290, 'getmethere.travel', 60, ink, st.accent);
  } else if (st.id === 'soft') {
    ctx.fillStyle = st.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a * inT;
    ctx.textAlign = 'center';
    const f = fitCanvas(st, ctx, scene.endLine, W - 160, 110, 3);
    const top = H / 2 - 260;
    ctx.fillStyle = st.ink;
    f.lines.forEach((l, i) => ctx.fillText(l, W / 2, top + f.size + i * f.size * 1.15));
    const below = top + f.size + f.lines.length * f.size * 1.15;
    ctx.font = `italic 400 44px ${st.font}`;
    ctx.fillStyle = st.accent;
    ctx.fillText(scene.title, W / 2, below + 40, W - 160);
    ctx.fillRect(W / 2 - 60, below + 90, 120, 2);
    ctx.font = `italic 400 36px ${st.font}`;
    ctx.fillStyle = st.sub;
    ctx.fillText('plan a trip like this, free, on', W / 2, below + 180);
    ctx.font = `700 44px ${st.font}`;
    const w = ctx.measureText('getmethere.travel').width + 100;
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(W / 2 - w / 2, below + 220, w, 96, 48);
    ctx.stroke();
    ctx.fillStyle = st.ink;
    ctx.fillText('getmethere.travel', W / 2, below + 284);
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = st.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a * inT;
    const bw = W - 160;
    const bh = 800;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate((-1.5 * Math.PI) / 180);
    ctx.fillStyle = st.frame ?? '#fff';
    ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = st.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(-bw / 2 + 24, -bh / 2 + 24, bw - 48, bh - 48);
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.font = `700 32px ${st.font}`;
    ctx.fillStyle = st.accent;
    ctx.fillText('ADMIT ONE — TRIP LOG', 0, -bh / 2 + 110);
    const f = fitCanvas(st, ctx, scene.endLine, bw - 120, 76, 2, 700);
    ctx.fillStyle = st.ink;
    f.lines.forEach((l, i) => ctx.fillText(l, 0, -bh / 2 + 220 + i * f.size * 1.2));
    const g = fitCanvas(st, ctx, scene.title, bw - 120, 36, 2, 400);
    ctx.fillStyle = st.sub;
    g.lines.forEach((l, i) => ctx.fillText(l, 0, bh / 2 - 260 + i * g.size * 1.2));
    ctx.font = `700 40px ${st.font}`;
    ctx.fillStyle = st.ink;
    ctx.fillText('plan yours: getmethere.travel', 0, bh / 2 - 110);
    ctx.restore();
    ctx.textAlign = 'left';
  }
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
    // White on photos (Classic, Bold, Magazine); the page's ink on the paper looks.
    const on = scene.style.id === 'soft' || scene.style.id === 'film' || (scene.screens && isLight(scene.style)) ? scene.style.ink : '#ffffff';
    ctx.fillStyle = rgba(on, 0.28);
    ctx.fillRect(pad + i * (w + gap), 36, w, 6);
    ctx.fillStyle = on;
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
  const own = scene.style.id !== 'classic';
  const sc = scene.screens;
  const screen = (k: number, local: number) => {
    if (sc) {
      const bg = scene.style.bg;
      if (k < 0) drawScreen(ctx, sc.intro, W, H, local, INTRO, sc.enter, bg);
      else if (k >= scene.shots.length) drawScreen(ctx, sc.end, W, H, local, END, sc.enter, bg);
      else if (scene.shots[k].screen) drawScreen(ctx, scene.shots[k].screen!, W, H, local, SHOT, sc.enter, bg);
      return;
    }
    if (k < 0) (own ? lookIntro : intro)(ctx, scene, local);
    else if (k >= scene.shots.length) (own ? lookEndCard : endCard)(ctx, scene, local);
    else (own ? lookShot : shot)(ctx, scene, scene.shots[k], k, local);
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
  // The tag sits on a photo for Classic and Bold, on the paper for Soft and Film.
  // (Looks with their own screens carry the name on every screen already.)
  if (t < endAt && !sc) tag(ctx, own && scene.style.id !== 'bold' ? scene.style : photoStyle(scene.style), 56, 72, 30);
  ctx.restore();
}
