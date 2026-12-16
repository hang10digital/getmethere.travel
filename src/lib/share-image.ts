import { Platform } from 'react-native';

import { worldSvg } from '@/components/world-map';
import { Accent } from '@/constants/theme';

import { CARD_STYLES, type CardStyle } from './card-styles';
import type { CityPin } from './travel-stats';
import { WORLD_HEIGHT, WORLD_WIDTH } from './world-map-data';

/**
 * Picture cards people save or post (a trip recap, their Year in travel), drawn in the browser from data
 * the viewer already has: an SVG laid out here, turned into a PNG on a canvas. Nothing goes to a server,
 * so private trips never leave the device unless the person posts the picture themselves.
 *
 * Web only (the phone app shares the link instead): `canMakeShareImage()` says whether it's available.
 */

export type ShareStat = { value: string; label: string };
export type ShareCardInput = {
  /** Small line over the title ("TRIP RECAP", "MY 2026 IN TRAVEL"). */
  kicker: string;
  title: string;
  /** Under the title: dates, route or the person's name. */
  subtitle?: string;
  stats: ShareStat[];
  /** Up to four photo URLs; any that can't be fetched are left out. */
  photos: string[];
  /** Countries to fill on a small world map (ISO codes) and city pins; no map when empty. */
  map?: { visited: string[]; pins: CityPin[] };
  /** One short line near the bottom ("First time in Japan and Portugal"). */
  note?: string;
  /** The link at the bottom, without https://. */
  footer: string;
};
export type ShareFormat = 'story' | 'post';
export const SHARE_SIZES: Record<ShareFormat, { width: number; height: number; label: string }> = {
  story: { width: 1080, height: 1920, label: 'Story (9:16)' },
  post: { width: 1080, height: 1350, label: 'Post (4:5)' },
};

export const INK = '#0f1a1d';
export const SOFT = '#b9c8c4';
export const FONT = `-apple-system, 'Segoe UI', Inter, Helvetica, Arial, sans-serif`;

export const canMakeShareImage = () => Platform.OS === 'web' && typeof document !== 'undefined';

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Splits text into at most `max` lines of about `chars` characters, ending with … when cut. */
export function lines(text: string, chars: number, max: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= chars) cur += ' ' + w;
    else {
      out.push(cur);
      cur = w;
    }
  }
  if (cur) out.push(cur);
  if (out.length > max) {
    const kept = out.slice(0, max);
    kept[max - 1] = `${kept[max - 1].slice(0, chars - 1)}…`;
    return kept;
  }
  return out.map((l) => (l.length > chars + 4 ? `${l.slice(0, chars)}…` : l));
}

let measurer: CanvasRenderingContext2D | null | undefined;
/** How wide `text` draws in pixels, measured with the real font (cards are drawn with the same fonts). */
export function textWidth(text: string, size: number, font: string, weight: number | string = 400, spacing = 0, italic = false): number {
  if (measurer === undefined) measurer = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  if (!measurer) return text.length * size * (font.includes('Courier') ? 0.6 : 0.56) + spacing * text.length;
  measurer.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`;
  return measurer.measureText(text).width + spacing * text.length;
}

/**
 * Wraps text to a width at the biggest size (from `size` down to `min`) that fits in `max` lines. Measures the
 * real font, so long words and wide fonts (capitals, typewriter) shrink instead of running off the card.
 * Anything still too long at the smallest size ends with "…".
 */
export function fitLines(
  text: string,
  width: number,
  o: { size: number; min?: number; max: number; font: string; weight?: number | string; spacing?: number; italic?: boolean },
): { lines: string[]; size: number } {
  const words = text.split(/\s+/).filter(Boolean);
  const min = o.min ?? Math.round(o.size * 0.55);
  const wrap = (size: number) => {
    const w = (t: string) => textWidth(t, size, o.font, o.weight, o.spacing, o.italic);
    const out: string[] = [];
    let cur = '';
    for (const word of words) {
      const next = cur ? `${cur} ${word}` : word;
      if (!cur || w(next) <= width) cur = next;
      else {
        out.push(cur);
        cur = word;
      }
    }
    if (cur) out.push(cur);
    return { out, fits: out.length <= o.max && out.every((l) => w(l) <= width), w };
  };
  for (let size = o.size; size > min; size = Math.max(min, Math.floor(size * 0.92))) {
    const r = wrap(size);
    if (r.fits) return { lines: r.out, size };
  }
  const r = wrap(min);
  const kept = r.out.slice(0, o.max).map((l) => {
    let t = l;
    while (t.length > 1 && r.w(t) > width) t = t.slice(0, -1);
    return t === l ? l : `${t.slice(0, -1).trimEnd()}…`;
  });
  if (r.out.length > o.max) {
    let last = kept[o.max - 1];
    while (last.length > 1 && r.w(`${last}…`) > width) last = last.slice(0, -1);
    kept[o.max - 1] = `${last.trimEnd()}…`;
  }
  return { lines: kept, size: min };
}

/** A photo as a data: URL, so the canvas isn't blocked from saving it. Null when it can't be fetched. */
export async function dataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/') || blob.size > 8_000_000) return null;
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(typeof r.result === 'string' ? r.result : null);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** The photos at the top: one wide, or one big and up to three small under it. */
function mosaic(photos: string[], w: number, h: number): string {
  const clip = (id: string, x: number, y: number, cw: number, ch: number, r = 0) =>
    `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="${r}"/></clipPath>`;
  const pic = (src: string, id: string, x: number, y: number, cw: number, ch: number) =>
    `<image href="${src}" x="${x}" y="${y}" width="${cw}" height="${ch}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`;
  if (!photos.length) {
    return `<defs><linearGradient id="g0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${Accent}"/><stop offset="1" stop-color="#0B5D73"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g0)"/>`;
  }
  // One big photo unless there are enough for a full row under it (a lone small one looks like a stray band).
  if (photos.length < 3) return `<defs>${clip('p0', 0, 0, w, h)}</defs>${pic(photos[0], 'p0', 0, 0, w, h)}`;
  const gap = 8;
  const small = photos.slice(1, 4);
  const bigH = Math.round(h * 0.66);
  const sh = h - bigH - gap;
  const sw = (w - gap * (small.length - 1)) / small.length;
  const defs = [clip('p0', 0, 0, w, bigH), ...small.map((_, i) => clip(`p${i + 1}`, i * (sw + gap), bigH + gap, sw, sh))].join('');
  const imgs = [pic(photos[0], 'p0', 0, 0, w, bigH), ...small.map((p, i) => pic(p, `p${i + 1}`, i * (sw + gap), bigH + gap, sw, sh))].join('');
  return `<defs>${defs}</defs>${imgs}`;
}

/** The card as an SVG string (photos already as data: URLs). */
export function shareCardSvg(input: ShareCardInput, format: ShareFormat, photos: string[], st: CardStyle = CARD_STYLES.classic): string {
  const T = (t: string) => (st.upper ? t.toUpperCase() : t);
  const { width: W, height: H } = SHARE_SIZES[format];
  const tall = format === 'story';
  const pad = 80;
  const photoH = tall ? 820 : 520;
  const fade = `<defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${st.bg}" stop-opacity="0"/><stop offset="1" stop-color="${st.bg}"/></linearGradient></defs>`;
  let y = photoH - 40;
  const parts: string[] = [];
  parts.push(`<rect width="${W}" height="${H}" fill="${st.bg}"/>`);
  parts.push(mosaic(photos, W, photoH));
  parts.push(fade, `<rect x="0" y="${photoH - 260}" width="${W}" height="260" fill="url(#fade)"/>`);
  // Brand, top left over the photos.
  parts.push(
    `<rect x="${pad - 24}" y="56" width="${tall ? 380 : 360}" height="72" rx="${36 * Math.min(1, st.round)}" fill="${st.bg}" fill-opacity="0.72"/>`,
    `<text x="${pad}" y="104" font-size="34" font-weight="800" fill="${st.ink}">getmethere<tspan fill="${st.accent}">.travel</tspan></text>`,
  );

  y += 20;
  parts.push(`<text x="${pad}" y="${y}" font-size="30" font-weight="800" fill="${st.accent}" letter-spacing="4">${esc(input.kicker.toUpperCase())}</text>`);
  const fitted = fitLines(T(input.title), W - pad * 2, { size: tall ? 88 : 76, min: 48, max: 2, font: st.font, weight: st.titleWeight });
  const titleLines = fitted.lines;
  const titleSize = fitted.size;
  for (const l of titleLines) {
    y += titleSize * 1.1;
    parts.push(`<text x="${pad}" y="${y}" font-size="${titleSize}" font-weight="${st.titleWeight}" fill="${st.ink}">${esc(l)}</text>`);
  }
  if (input.subtitle) {
    for (const l of lines(input.subtitle, tall ? 44 : 50, 2)) {
      y += 50;
      parts.push(`<text x="${pad}" y="${y}" font-size="36" fill="${st.sub}">${esc(l)}</text>`);
    }
  }

  // Numbers: two or three across, up to two rows.
  const stats = input.stats.slice(0, tall ? 6 : 3);
  const cols = 3;
  const colW = (W - pad * 2) / cols;
  const numSize = tall ? 92 : 80;
  y += tall ? 70 : 50;
  stats.forEach((s, i) => {
    const cx = pad + (i % cols) * colW;
    const row = Math.floor(i / cols);
    const top = y + row * (numSize + 90);
    const size = s.value.length > 6 ? numSize * 0.7 : numSize;
    parts.push(
      `<text x="${cx}" y="${top + numSize}" font-size="${size}" font-weight="${st.titleWeight}" fill="${st.ink}">${esc(s.value)}</text>`,
      `<text x="${cx}" y="${top + numSize + 46}" font-size="26" fill="${st.sub}" letter-spacing="2">${esc(s.label.toUpperCase())}</text>`,
    );
  });
  y += Math.ceil(stats.length / cols) * (numSize + 90);

  const footerY = H - (tall ? 110 : 70);
  if (input.map && tall && (input.map.visited.length || input.map.pins.length)) {
    const mapW = W - pad * 2;
    const mapH = Math.round((mapW * WORLD_HEIGHT) / WORLD_WIDTH);
    const room = footerY - 110 - y;
    if (room > mapH * 0.6) {
      const h = Math.min(mapH, room);
      const w = Math.round((h * WORLD_WIDTH) / WORLD_HEIGHT);
      const svg = worldSvg(new Set(input.map.visited.map((c) => c.toUpperCase())), input.map.pins, st.map.land, st.accent, st.bg, st.ink)
        .replace('width="100%" height="100%" style="display:block"', `x="${(W - w) / 2}" y="${y + 10}" width="${w}" height="${h}"`)
        .replace(/<title>[^<]*<\/title>/g, '');
      parts.push(svg);
      y += h + 20;
    }
  }
  if (input.note) {
    for (const l of lines(input.note, tall ? 46 : 52, 2)) {
      y += 46;
      if (y > footerY - 90) break;
      parts.push(`<text x="${pad}" y="${y}" font-size="32" fill="${st.ink}">${esc(l)}</text>`);
    }
  }
  // The link, as a pill at the bottom.
  const footer = input.footer.length > 44 ? `${input.footer.slice(0, 43)}…` : input.footer;
  const pillW = Math.min(W - pad * 2, footer.length * 19 + 90);
  parts.push(
    `<rect x="${(W - pillW) / 2}" y="${footerY - 56}" width="${pillW}" height="84" rx="${42 * Math.min(1, st.round)}" fill="${st.accent}"/>`,
    `<text x="${W / 2}" y="${footerY}" font-size="34" font-weight="800" fill="${st.onAccent}" text-anchor="middle">${esc(footer)}</text>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${st.font}">${parts.join('')}</svg>`;
}

/** Draws the card and returns it as a PNG blob (web only). */
export async function makeShareImage(input: ShareCardInput, format: ShareFormat, style?: CardStyle): Promise<Blob> {
  if (!canMakeShareImage()) throw new Error('Saving a picture works on the website for now.');
  const photos = (await Promise.all(input.photos.slice(0, 4).map(dataUrl))).filter((p): p is string => !!p);
  const { width, height } = SHARE_SIZES[format];
  return svgToPng(shareCardSvg(input, format, photos, style), width, height);
}

/** An SVG string loaded as an image (photos inside must already be data: URLs). */
export async function svgImage(svg: string): Promise<HTMLImageElement> {
  const img = new window.Image();
  img.decoding = 'async';
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Couldn’t draw the picture.'));
      img.src = url;
    });
    return img;
  } finally {
    // Safari draws a loaded SVG image fine after its object URL is revoked.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/** A canvas as a PNG blob. */
export const canvasPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Couldn’t save the picture.'))), 'image/png'));

/** Any SVG card as a PNG blob of the given size. */
export async function svgToPng(svg: string, width: number, height: number): Promise<Blob> {
  const img = await svgImage(svg);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Couldn’t draw the picture.');
  ctx.drawImage(img, 0, 0, width, height);
  return canvasPng(canvas);
}

/**
 * The small "getmethere.travel" tag every card carries, as SVG: a dark pill with the name, the ".travel" in
 * the accent colour. `x`/`y` is its top left; `align: 'right'` puts its right edge at x.
 */
export function brandTag(
  x: number,
  y: number,
  opts: { size?: number; align?: 'left' | 'right' | 'center'; style?: Pick<CardStyle, 'bg' | 'ink' | 'accent' | 'font'> } = {},
): string {
  const size = opts.size ?? 30;
  const st = opts.style ?? CARD_STYLES.classic;
  // Monospace and heavy faces run wider than the default.
  const w = Math.round(size * (st.font.includes('Courier') ? 11.2 : st.font.includes('Arial Black') ? 11 : 9.6));
  const h = Math.round(size * 1.9);
  const left = opts.align === 'right' ? x - w : opts.align === 'center' ? x - w / 2 : x;
  return (
    `<rect x="${left}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${st.bg}" fill-opacity="0.78"/>` +
    `<text x="${left + w / 2}" y="${y + h / 2 + size * 0.36}" font-size="${size}" font-weight="800" fill="${st.ink}" text-anchor="middle" font-family="${st.font}">getmethere<tspan fill="${st.accent}">.travel</tspan></text>`
  );
}

/** Downloads the picture, or opens the phone's share sheet with it when the browser can share files. */
export const saveOrShareImage = (blob: Blob, fileName: string, title: string) => saveOrShareFiles([{ blob, name: fileName }], title);

/**
 * Pictures or a video to post: phones get the share sheet with every file at once (so five slides go to
 * Instagram as one carousel), computers download each file.
 */
export async function saveOrShareFiles(list: { blob: Blob; name: string }[], title: string): Promise<'shared' | 'saved' | 'cancelled'> {
  const files = typeof File !== 'undefined' ? list.map((f) => new File([f.blob], f.name, { type: f.blob.type || 'image/png' })) : [];
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { canShare?: (d: ShareData) => boolean }) : null;
  const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  if (touch && files.length && nav?.canShare?.({ files })) {
    try {
      await nav.share({ files, title });
      return 'shared';
    } catch (e) {
      // They closed the share sheet: leave it there. Anything else falls back to a download.
      if ((e as Error)?.name === 'AbortError') return 'cancelled';
    }
  }
  list.forEach((f, i) => {
    // Browsers allow a few downloads from one tap when they're spaced out a little.
    setTimeout(() => {
      const url = URL.createObjectURL(f.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = f.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, i * 350);
  });
  return 'saved';
}
