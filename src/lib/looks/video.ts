import { svgImage } from '../share-image';
import type { Enter, Screen, Win } from './kit';

/**
 * Plays the screens of a look (lib/looks/*) in the route video and the photo reel. A screen is drawn as an
 * SVG card made ahead of time; the photo in it gets a slow zoom of its own, and each screen comes in the way
 * its look does (a ticket slides up, a postcard drops in, a stamp thuds down, a flap flips).
 */

export type ReadyScreen = { under: HTMLImageElement; over: HTMLImageElement | null; win?: Win; photo: HTMLImageElement | HTMLCanvasElement | null };

/** Turns a screen's SVG into images, ready to draw every frame. `photo` is the photo the window shows. */
export async function readyScreen(s: Screen, photo: HTMLImageElement | null): Promise<ReadyScreen> {
  const [under, over] = await Promise.all([svgImage(s.under), s.over ? svgImage(s.over) : Promise.resolve(null)]);
  return { under, over, win: s.win, photo: s.win ? photo : null };
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const back = (t: number) => {
  const c = clamp(t);
  const k = 1.7;
  return 1 + (k + 1) * Math.pow(c - 1, 3) + k * Math.pow(c - 1, 2);
};

function photoIn(ctx: CanvasRenderingContext2D, img: HTMLImageElement | HTMLCanvasElement, w: Win, zoom: number) {
  ctx.save();
  ctx.translate(w.x + w.w / 2, w.y + w.h / 2);
  if (w.rot) ctx.rotate((w.rot * Math.PI) / 180);
  ctx.beginPath();
  if (w.round) ctx.ellipse(0, 0, w.w / 2, w.h / 2, 0, 0, Math.PI * 2);
  else ctx.roundRect(-w.w / 2, -w.h / 2, w.w, w.h, w.r ?? 0);
  ctx.clip();
  const s = Math.max(w.w / img.width, w.h / img.height) * zoom;
  ctx.drawImage(img, (-img.width * s) / 2, (-img.height * s) / 2, img.width * s, img.height * s);
  ctx.restore();
}

/**
 * Draws a screen `t` seconds after it started, out of `life` seconds on screen. `bg` fills behind it while
 * it comes in. Alpha already set on ctx (crossfades) is kept.
 */
export function drawScreen(ctx: CanvasRenderingContext2D, r: ReadyScreen, W: number, H: number, t: number, life: number, enter: Enter, bg: string) {
  const a = ctx.globalAlpha;
  const p = clamp(t / Math.max(0.1, life));
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const e = ease(t / 0.7);
  if (enter === 'rise') {
    ctx.globalAlpha = a * clamp(t / 0.25);
    ctx.translate(0, (1 - e) * H * 0.18);
  } else if (enter === 'drop') {
    ctx.globalAlpha = a * clamp(t / 0.25);
    ctx.translate(W / 2, H / 2);
    ctx.rotate(((1 - e) * -7 * Math.PI) / 180);
    ctx.translate(-W / 2, -H / 2 - (1 - e) * 140);
  } else if (enter === 'stamp') {
    const s = 1 + 0.16 * (1 - back(t / 0.45));
    ctx.globalAlpha = a * clamp(t / 0.15);
    ctx.translate(W / 2, H / 2);
    ctx.scale(s, s);
    ctx.translate(-W / 2, -H / 2);
  } else if (enter === 'flip') {
    // A flap falling: squashed from the middle line, opening out.
    const f = ease(t / 0.4);
    ctx.globalAlpha = a * clamp(t / 0.1);
    ctx.translate(0, H / 2);
    ctx.scale(1, Math.max(0.02, f));
    ctx.translate(0, -H / 2);
  } else if (enter === 'wipe') {
    ctx.beginPath();
    ctx.rect(0, 0, W * e, H);
    ctx.clip();
  } else {
    ctx.globalAlpha = a * e;
  }
  if (!r.win) {
    // No moving photo: the whole card drifts in slowly.
    const z = 1 + 0.035 * p;
    ctx.translate(W / 2, H / 2);
    ctx.scale(z, z);
    ctx.translate(-W / 2, -H / 2);
  }
  ctx.drawImage(r.under, 0, 0, W, H);
  if (r.win && r.photo) photoIn(ctx, r.photo, r.win, 1.03 + 0.09 * p);
  if (r.over) ctx.drawImage(r.over, 0, 0, W, H);
  ctx.restore();
  ctx.globalAlpha = a;
}
