import { CARD_STYLES, type CardStyle, type CardStyleId } from './card-styles';
import { esc, fitLines, textWidth } from './share-image';
import { POST, routeLine, STORY, type CardSize, type PollOptionCard, type TripShareData } from './trip-share';

/**
 * Bold, Soft and Film each lay the social cards out their own way (Classic is trip-share.ts):
 * - Bold is a poster: one big photo with hard edges, words stacked to fill the width, yellow blocks.
 * - Soft is a magazine page: cream, photos in arches and circles, centred serif words, thin rules.
 * - Film is a scrapbook: tilted polaroids with tape, typed captions, label-maker titles, a receipt.
 * Same SVG-string approach as trip-share.ts; photos must already be data: URLs.
 */

export type LookCards = {
  cover: (d: TripShareData, p: Map<string, string>, n: number) => string;
  moments: (d: TripShareData, p: Map<string, string>, i: number, n: number) => string;
  stays: (d: TripShareData, p: Map<string, string>, i: number, n: number) => string;
  stats: (d: TripShareData, p: Map<string, string>, i: number, n: number) => string;
  trip: (d: TripShareData, p: Map<string, string>, next: boolean) => string;
  going: (d: TripShareData, where: string, p: Map<string, string>) => string;
  countdown: (d: TripShareData, where: string, left: number, p: Map<string, string>) => string;
  poll: (question: string, options: PollOptionCard[], voteAt: string, p: Map<string, string>) => string;
};

// ---------- Drawing helpers (read the style being drawn from S) ----------

let S: CardStyle = CARD_STYLES.bold;
let uid = 0;
const id = (k: string) => `${k}${++uid}`;

type TextOpts = {
  weight?: number | string;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  spacing?: number;
  italic?: boolean;
  opacity?: number;
};
function text(x: number, y: number, size: number, body: string, o: TextOpts = {}): string {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${o.weight ?? 400}" fill="${o.fill ?? S.ink}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.spacing ? ` letter-spacing="${o.spacing}"` : ''}${o.italic ? ' font-style="italic"' : ''}${o.opacity !== undefined ? ` fill-opacity="${o.opacity}"` : ''}>${esc(body)}</text>`;
}
const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra ? ` ${extra}` : ''}/>`;
const svg = (size: CardSize, body: string, bg = S.bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}" font-family="${S.font}">${rect(0, 0, size.width, size.height, bg)}${body}</svg>`;
const width = (body: string, size: number, weight: number | string = 400, spacing = 0, italic = false) => textWidth(body, size, S.font, weight, spacing, italic);
const fit = (body: string, w: number, size: number, max: number, o: { weight?: number; italic?: boolean; spacing?: number; min?: number } = {}) =>
  fitLines(body, w, { size, max, font: S.font, weight: o.weight ?? S.titleWeight, italic: o.italic, spacing: o.spacing, min: o.min ?? Math.round(size * 0.45) });

/** A photo cropped to fill a shape: a box (with corner radius) or any SVG path. Empty boxes get the panel colour. */
function pic(src: string | undefined, x: number, y: number, w: number, h: number, shape: { r?: number; path?: string } = {}): string {
  const cid = id('c');
  const clip = shape.path ? `<path d="${shape.path}"/>` : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${shape.r ?? 0}"/>`;
  if (!src) return shape.path ? `<path d="${shape.path}" fill="${S.panel}"/>` : rect(x, y, w, h, S.panel, `rx="${shape.r ?? 0}"`);
  return `<defs><clipPath id="${cid}">${clip}</clipPath></defs><image href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${cid})"/>`;
}
const get = (p: Map<string, string>, url?: string | null) => (url ? p.get(url) : undefined);

/** A fade from clear to `color` down a box, for words over a photo. */
function fade(x: number, y: number, w: number, h: number, color: string, to = 0.9, from = 0): string {
  const g = id('g');
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${from}"/><stop offset="1" stop-color="${color}" stop-opacity="${to}"/></linearGradient></defs>${rect(x, y, w, h, `url(#${g})`)}`;
}

/** getmethere.travel as plain words (no pill), `.travel` in the accent. */
function brand(x: number, y: number, size: number, o: { anchor?: 'start' | 'middle' | 'end'; ink?: string; accent?: string; weight?: number } = {}): string {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${o.weight ?? 700}" fill="${o.ink ?? S.ink}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}>getmethere<tspan fill="${o.accent ?? S.accent}">.travel</tspan></text>`;
}

/** Slide dots for a carousel: squares (Bold), small circles (Soft), frame numbers (Film). */
function slideMark(i: number, n: number, W: number, y = 92, ink = S.ink): string {
  if (S.id === 'film') return text(W - 64, y + 12, 30, `${i + 1}/${n}`, { anchor: 'end', fill: ink, weight: 700 });
  let out = '';
  for (let k = 0; k < n; k++) {
    const x = W - 80 - (n - 1 - k) * 28;
    const on = k === i;
    out +=
      S.id === 'bold'
        ? rect(x - 8, y - 8, 16, 16, on ? S.accent : ink, on ? '' : 'fill-opacity="0.4"')
        : `<circle cx="${x}" cy="${y}" r="${on ? 7 : 5}" fill="${on ? S.accent : ink}" fill-opacity="${on ? 1 : 0.35}"/>`;
  }
  return out;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const stayLine = (s: { town?: string; nights: number }) => [s.town, s.nights ? plural(s.nights, 'night') : ''].filter(Boolean).join(' · ');
const momentLine = (m: { day: number; town?: string }) => `Day ${m.day}${m.town ? ` · ${m.town}` : ''}`;
const tripPhotos = (d: TripShareData) => [d.cover, ...d.moments.map((m) => m.photo), ...d.stays.map((s) => s.photo)].filter((u, k, all): u is string => !!u && all.indexOf(u) === k);

// ====================================================================================================
// BOLD: a poster.
// ====================================================================================================

/** Words stacked so each line fills the width (poster type). Returns the SVG and where it ends. */
function poster(body: string, x: number, top: number, w: number, o: { maxLines: number; maxSize: number; minSize?: number; fill?: string; anchor?: 'start' | 'middle'; lastFill?: string }): { svg: string; bottom: number; height: number } {
  const t = body.toUpperCase();
  const words = t.split(/\s+/).filter(Boolean);
  // Fewest lines that keep each line about as long as the others.
  let rows: string[] = [];
  for (let k = Math.min(o.maxLines, words.length); k >= 1; k--) {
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
    // A tiny word alone on a line looks odd; take the next option down.
    if (k > 1 && out.some((l) => l.length <= 2) && k > 1) continue;
    rows = out;
    break;
  }
  if (!rows.length) rows = [t];
  let y = top;
  let out = '';
  rows.forEach((l, k) => {
    const size = Math.max(o.minSize ?? 40, Math.min(o.maxSize, Math.floor((w / Math.max(1, width(l, 100, 900))) * 100)));
    y += size * 0.84;
    const lx = o.anchor === 'middle' ? x + w / 2 : x;
    out += text(lx, y, size, l, { weight: 900, fill: k === rows.length - 1 && o.lastFill ? o.lastFill : (o.fill ?? S.ink), anchor: o.anchor });
    y += size * 0.1;
  });
  return { svg: out, bottom: y, height: y - top };
}

/** A solid block with words on it (yellow label). */
function block(x: number, y: number, body: string, size: number, o: { bg?: string; ink?: string; anchor?: 'start' | 'middle' } = {}): { svg: string; w: number; h: number } {
  const t = body.toUpperCase();
  const w = width(t, size, 900, size * 0.12) + size * 1.1;
  const h = size * 1.75;
  const left = o.anchor === 'middle' ? x - w / 2 : x;
  return {
    svg: rect(left, y, w, h, o.bg ?? S.accent) + text(left + size * 0.55, y + h / 2 + size * 0.36, size, t, { weight: 900, fill: o.ink ?? S.onAccent, spacing: size * 0.12 }),
    w,
    h,
  };
}

function boldStatsBand(stats: TripShareData['stats'], y: number, W: number, h: number): string {
  const list = stats.slice(0, 3);
  if (!list.length) return '';
  const colW = W / list.length;
  let out = rect(0, y, W, h, S.accent);
  list.forEach((s, k) => {
    const cx = colW * k + colW / 2;
    if (k) out += rect(colW * k - 2, y + 30, 4, h - 60, S.onAccent);
    out += text(cx, y + h * 0.58, h * 0.5, s.value, { weight: 900, fill: S.onAccent, anchor: 'middle' });
    out += text(cx, y + h * 0.82, h * 0.15, s.label.toUpperCase(), { weight: 900, fill: S.onAccent, anchor: 'middle', spacing: 3 });
  });
  return out;
}

const bold: LookCards = {
  trip(d, p, next) {
    const { width: W, height: H } = STORY;
    const pad = 64;
    const photoH = 1000;
    const kick = block(pad, photoH - 52, next ? 'Our next trip' : 'Our trip', 40);
    const title = poster(d.title, pad, photoH + 90, W - pad * 2, { maxLines: 3, maxSize: 200, minSize: 70 });
    const sub = [d.when, d.cities.length ? routeLine(d.cities, 3) : ''].filter(Boolean);
    let y = title.bottom + 70;
    let subs = '';
    for (const l of sub) {
      subs += text(pad, y, 40, l, { weight: 700, fill: S.sub });
      y += 56;
    }
    return svg(
      STORY,
      pic(get(p, d.cover), 0, 0, W, photoH) +
        brand(pad, 110, 34, { ink: '#fff', weight: 900 }) +
        kick.svg +
        title.svg +
        subs +
        boldStatsBand(d.stats, H - 330, W, 200) +
        brand(pad, H - 58, 30, { weight: 900 }) +
        text(W - pad, H - 58, 28, d.open ? d.link.replace('…', '') : '', { anchor: 'end', fill: S.sub, weight: 700 }),
    );
  },
  going(d, where, p) {
    const { width: W, height: H } = STORY;
    const pad = 64;
    const faces = d.faces.slice(0, 5);
    const facesTop = H - 380;
    const words = poster(`${where}!`, pad, 0, W - pad * 2, { maxLines: 3, maxSize: 280, minSize: 90, lastFill: S.accent });
    const top = (faces.length ? facesTop - 90 : H - 260) - words.height - (d.when ? 110 : 0);
    const placed = poster(`${where}!`, pad, top, W - pad * 2, { maxLines: 3, maxSize: 280, minSize: 90, lastFill: S.accent });
    const kick = block(pad, top - 110, "We're going to", 44);
    const when = d.when ? block(pad, placed.bottom + 30, d.when, 34, { bg: '#ffffff', ink: '#0a0a0a' }) : null;
    let row = '';
    const fs = 132;
    faces.forEach((f, k) => {
      const x = pad + k * (fs + 18);
      row += rect(x - 6, facesTop - 6, fs + 12, fs + 12, S.accent);
      const src = get(p, f.photo);
      row += src ? pic(src, x, facesTop, fs, fs) : rect(x, facesTop, fs, fs, '#0a0a0a') + text(x + fs / 2, facesTop + fs * 0.68, fs * 0.5, f.name.charAt(0).toUpperCase(), { weight: 900, fill: S.accent, anchor: 'middle' });
    });
    const names = faces.length > 1 ? `${faces.slice(0, -1).map((f) => f.name.split(' ')[0]).join(', ')} & ${faces[faces.length - 1].name.split(' ')[0]}` : '';
    return svg(
      STORY,
      pic(get(p, d.cover), 0, 0, W, H) +
        rect(0, 0, W, H, '#0a0a0a', 'fill-opacity="0.35"') +
        fade(0, H * 0.35, W, H * 0.65, '#0a0a0a', 0.92) +
        brand(pad, 110, 34, { ink: '#fff', weight: 900 }) +
        kick.svg +
        placed.svg +
        (when?.svg ?? '') +
        row +
        (names ? text(pad, H - 170, 38, names.toUpperCase(), { weight: 900, spacing: 2 }) : '') +
        text(pad, H - 100, 32, d.days ? `${d.days} DAYS · ${routeLine(d.cities, 3).toUpperCase()}` : routeLine(d.cities, 3).toUpperCase(), { fill: S.sub, weight: 700, spacing: 2 }),
    );
  },
  countdown(d, where, left, p) {
    const { width: W, height: H } = STORY;
    const pad = 64;
    const ink = '#0a0a0a';
    const num = left === 0 ? 'TODAY' : String(left);
    const numSize = Math.min(620, Math.floor(((W - pad * 2) / width(num, 100, 900)) * 100));
    const numBase = 240 + numSize * 0.74;
    const label = block(W / 2, numBase + 40, left === 0 ? "We're off" : left === 1 ? 'Day to go' : 'Days to go', 48, { bg: ink, ink: S.accent, anchor: 'middle' });
    const until = poster(`until ${where}`, pad, numBase + 200, W - pad * 2, { maxLines: 2, maxSize: 150, minSize: 70, fill: ink, anchor: 'middle' });
    const photoTop = Math.max(until.bottom + (d.when ? 120 : 60), 1360);
    return svg(
      STORY,
      brand(pad, 110, 34, { ink, accent: ink, weight: 900 }) +
        text(W / 2, numBase, numSize, num, { weight: 900, fill: ink, anchor: 'middle' }) +
        label.svg +
        until.svg +
        (d.when ? text(W / 2, until.bottom + 70, 40, d.when.toUpperCase(), { weight: 900, fill: ink, anchor: 'middle', spacing: 2 }) : '') +
        rect(pad - 12, photoTop - 12, W - pad * 2 + 24, H - 110 - photoTop + 24, ink) +
        pic(get(p, d.cover), pad, photoTop, W - pad * 2, H - 110 - photoTop),
      S.accent,
    );
  },
  poll(question, options, voteAt, p) {
    const { width: W, height: H } = STORY;
    const pad = 64;
    const opts = options.slice(0, 4);
    const kick = block(pad, 170, 'Help us pick', 40);
    const q = poster(question, pad, 300, W - pad * 2, { maxLines: 2, maxSize: 150, minSize: 70 });
    const top = q.bottom + 50;
    const bottom = H - 300;
    const gap = opts.length === 2 ? 90 : 24;
    const h = (bottom - top - gap * (opts.length - 1)) / opts.length;
    const letters = ['A', 'B', 'C', 'D'];
    let tiles = '';
    opts.forEach((o, k) => {
      const y = top + k * (h + gap);
      const t = fit(o.title.toUpperCase(), W - pad * 2 - 60, 50, 2, { weight: 900 });
      const band = t.lines.length * t.size * 1.1 + (o.sub ? 50 : 0) + 40;
      tiles +=
        pic(get(p, o.photo), pad, y, W - pad * 2, h) +
        rect(pad, y + h - band, W - pad * 2, band, '#0a0a0a', 'fill-opacity="0.82"') +
        rect(pad, y, 110, 110, S.accent) +
        text(pad + 55, y + 82, 76, letters[k], { weight: 900, fill: S.onAccent, anchor: 'middle' }) +
        t.lines.map((l, j) => text(pad + 30, y + h - band + 30 + t.size * 0.9 + j * t.size * 1.1, t.size, l, { weight: 900 })).join('') +
        (o.sub ? text(pad + 30, y + h - 26, 30, o.sub.toUpperCase(), { fill: S.accent, weight: 700, spacing: 2 }) : '');
    });
    const vs =
      opts.length === 2
        ? `<circle cx="${W / 2}" cy="${top + h + gap / 2}" r="64" fill="${S.accent}"/>` + text(W / 2, top + h + gap / 2 + 20, 56, 'VS', { weight: 900, fill: S.onAccent, anchor: 'middle' })
        : '';
    return svg(
      STORY,
      brand(pad, 110, 34, { weight: 900 }) +
        kick.svg +
        q.svg +
        tiles +
        vs +
        rect(0, H - 240, W, 240, S.accent) +
        text(W / 2, H - 150, 34, 'VOTE AT', { weight: 900, fill: S.onAccent, anchor: 'middle', spacing: 6 }) +
        text(W / 2, H - 85, Math.min(52, Math.floor(((W - pad * 2) / width(voteAt, 100, 900)) * 100)), voteAt.toUpperCase(), { weight: 900, fill: S.onAccent, anchor: 'middle' }),
    );
  },
  cover(d, p, n) {
    const { width: W, height: H } = POST;
    const pad = 56;
    const photoH = 780;
    const kick = block(pad, photoH - 46, [d.days ? `${d.days} days` : '', d.cities.length > 1 ? `${d.cities.length} cities` : d.cities[0] ?? ''].filter(Boolean).join(' · ') || 'Our trip', 34);
    const title = poster(d.title, pad, photoH + 60, W - pad * 2, { maxLines: 3, maxSize: 160, minSize: 64 });
    return svg(
      POST,
      pic(get(p, d.cover), 0, 0, W, photoH) +
        brand(pad, 96, 30, { ink: '#fff', weight: 900 }) +
        slideMark(0, n, W) +
        kick.svg +
        title.svg +
        (d.when ? text(pad, Math.max(H - 60, title.bottom + 60), 38, `${d.when.toUpperCase()}  ${d.flags}`, { weight: 900, fill: S.accent, spacing: 2 }) : ''),
    );
  },
  moments(d, p, i, n) {
    const { width: W, height: H } = POST;
    const pad = 56;
    const head = poster('Best moments', pad, 60, W * 0.62, { maxLines: 1, maxSize: 110 });
    const picks = d.moments.slice(0, 4);
    const cols = picks.length <= 1 ? 1 : 2;
    const rows = Math.ceil(picks.length / cols) || 1;
    const top = head.bottom + 40;
    const gap = 16;
    const cw = (W - pad * 2 - gap * (cols - 1)) / cols;
    const ch = (H - top - 60 - gap * (rows - 1)) / rows;
    let tiles = '';
    picks.forEach((m, k) => {
      const x = pad + (k % cols) * (cw + gap);
      const y = top + Math.floor(k / cols) * (ch + gap);
      // An odd one out at the end takes the whole row.
      const tw = k === picks.length - 1 && k % cols === 0 ? W - pad * 2 : cw;
      const t = fit(m.title.toUpperCase(), tw - 40, 30, 1, { weight: 900 });
      tiles +=
        pic(get(p, m.photo), x, y, tw, ch) +
        rect(x, y + ch - 70, tw, 70, '#0a0a0a', 'fill-opacity="0.85"') +
        text(x + 20, y + ch - 24, t.size, t.lines[0] ?? '', { weight: 900 }) +
        block(x, y, `Day ${m.day}`, 26).svg;
    });
    return svg(POST, head.svg + slideMark(i, n, W, 100) + tiles);
  },
  stays(d, p, i, n) {
    const { width: W, height: H } = POST;
    const pad = 56;
    const head = poster('Where we stayed', pad, 60, W * 0.75, { maxLines: 1, maxSize: 110 });
    const list = d.stays.slice(0, 4);
    const top = head.bottom + 50;
    const rowH = Math.min(list.length <= 2 ? 460 : 270, (H - top - 50) / Math.max(1, list.length));
    let rows = '';
    list.forEach((s, k) => {
      const y = top + k * rowH;
      const ph = rowH - 26;
      const pw = Math.min(ph * 1.25, 420);
      const x = pad + 150;
      const t = fit(s.name.toUpperCase(), W - x - pw - 40 - pad, 42, 3, { weight: 900 });
      rows +=
        text(pad, y + 110, 120, String(k + 1).padStart(2, '0'), { weight: 900, fill: S.accent }) +
        pic(get(p, s.photo), x, y, pw, ph) +
        t.lines.map((l, j) => text(x + pw + 32, y + 30 + t.size + j * t.size * 1.1, t.size, l, { weight: 900 })).join('') +
        text(x + pw + 32, y + ph - 16, 28, stayLine(s).toUpperCase(), { fill: S.sub, weight: 700, spacing: 2 });
    });
    return svg(POST, head.svg + slideMark(i, n, W, 100) + rows);
  },
  stats(d, _p, i, n) {
    const { width: W, height: H } = POST;
    const pad = 56;
    const ink = '#0a0a0a';
    const head = poster('The trip in numbers', pad, 60, W * 0.8, { maxLines: 2, maxSize: 96, fill: ink });
    const list = d.stats.slice(0, 5);
    const top = head.bottom + 40;
    const rowH = Math.min(190, (H - top - 130) / Math.max(1, list.length));
    let rows = '';
    list.forEach((s, k) => {
      const y = top + k * rowH;
      rows += rect(pad, y, W - pad * 2, 5, ink);
      rows += text(pad, y + rowH * 0.84, rowH * 0.78, s.value, { weight: 900, fill: ink });
      rows += text(W - pad, y + rowH * 0.7, Math.min(64, rowH * 0.36), s.label.toUpperCase(), { weight: 900, fill: ink, anchor: 'end' });
    });
    return svg(
      POST,
      head.svg + slideMark(i, n, W, 100, ink) + rows + rect(pad, top + list.length * rowH, W - pad * 2, 5, ink) + text(pad, H - 60, 32, d.link.toUpperCase(), { weight: 900, fill: ink }) + text(W - pad, H - 60, 44, d.flags, { anchor: 'end' }),
      S.accent,
    );
  },
};

// ====================================================================================================
// SOFT: an editorial page.
// ====================================================================================================

/** An arch (round top, square bottom). */
const archPath = (x: number, y: number, w: number, h: number) => `M${x},${y + h} L${x},${y + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w},${y + w / 2} L${x + w},${y + h} Z`;
/** A photo in an arch with a thin outline a little outside it. */
function arch(src: string | undefined, x: number, y: number, w: number, h: number, gap = 18): string {
  return `<path d="${archPath(x - gap, y - gap, w + gap * 2, h + gap * 2)}" fill="none" stroke="${S.accent}" stroke-width="2.5"/>` + pic(src, x, y, w, h, { path: archPath(x, y, w, h) });
}
/** A photo in a circle with a thin ring around it. */
function roundPic(src: string | undefined, cx: number, cy: number, r: number, gap = 16): string {
  const cid = id('c');
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r + gap}" fill="none" stroke="${S.accent}" stroke-width="2.5"/>` +
    (src
      ? `<defs><clipPath id="${cid}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs><image href="${src}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${cid})"/>`
      : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${S.panel}"/>`)
  );
}
const rule = (cx: number, y: number, w: number) => rect(cx - w / 2, y, w, 2, S.accent);
/** Small capitals with wide spacing (dates, labels). */
const caps = (x: number, y: number, size: number, body: string, o: TextOpts = {}) => text(x, y, size, body.toUpperCase(), { spacing: size * 0.22, fill: S.sub, ...o });
/** Centred title lines from `top`; returns the svg and the bottom. */
function centred(body: string, cx: number, top: number, w: number, size: number, max: number, o: TextOpts & { min?: number } = {}): { svg: string; bottom: number } {
  const t = fit(body, w, size, max, { weight: Number(o.weight ?? S.titleWeight), italic: o.italic, min: o.min });
  let y = top;
  let out = '';
  t.lines.forEach((l) => {
    y += t.size;
    out += text(cx, y, t.size, l, { weight: S.titleWeight, anchor: 'middle', ...o });
    y += t.size * 0.18;
  });
  return { svg: out, bottom: y };
}
function softStats(stats: TripShareData['stats'], cx: number, y: number, w: number, size = 76): string {
  const list = stats.slice(0, 3);
  if (!list.length) return '';
  const colW = w / list.length;
  let out = '';
  list.forEach((s, k) => {
    const x = cx - w / 2 + colW * k + colW / 2;
    if (k) out += rect(cx - w / 2 + colW * k - 1, y - size * 0.8, 2, size * 1.4, S.accent, 'fill-opacity="0.5"');
    out += text(x, y, size, s.value, { weight: 700, anchor: 'middle' });
    out += text(x, y + size * 0.6, size * 0.4, s.label, { italic: true, fill: S.sub, anchor: 'middle' });
  });
  return out;
}

const soft: LookCards = {
  trip(d, p, next) {
    const { width: W, height: H } = STORY;
    const aw = 740;
    const ah = 900;
    const head = brand(W / 2, 100, 32, { anchor: 'middle' });
    const kicker = text(W / 2, 1200, 46, next ? 'our next trip' : 'our trip', { italic: true, fill: S.accent, anchor: 'middle' });
    const title = centred(d.title, W / 2, 1230, W - 180, 96, 2);
    let y = title.bottom + 64;
    const when = d.when ? caps(W / 2, y, 28, d.when, { anchor: 'middle' }) : '';
    if (d.when) y += 50;
    return svg(
      STORY,
      head +
        arch(get(p, d.cover), (W - aw) / 2, 180, aw, ah) +
        kicker +
        title.svg +
        when +
        rule(W / 2, y + 10, 120) +
        softStats(d.stats, W / 2, y + 150, W - 220) +
        rule(W / 2, H - 150, W - 220) +
        text(W / 2, H - 90, 30, d.open ? d.link.replace('…', '') : 'Plan yours on getmethere.travel', { italic: true, fill: S.sub, anchor: 'middle' }),
    );
  },
  going(d, where, p) {
    const { width: W, height: H } = STORY;
    const faces = d.faces.slice(0, 6);
    const r = 56;
    const fy = H - 270;
    // Laid out from the bottom (faces, dates, the place, the kicker); the arch fills what's left above.
    const big = fit(`${where}!`, W - 160, 130, 2);
    const whenY = faces.length ? fy - r - 70 : H - 180;
    const titleBottom = d.when ? whenY - 70 : whenY;
    const titleTop = titleBottom - big.lines.length * big.size * 1.18;
    let title = '';
    big.lines.forEach((l, k) => {
      title += text(W / 2, titleTop + big.size + k * big.size * 1.18, big.size, l, { weight: S.titleWeight, anchor: 'middle' });
    });
    const kickerY = titleTop - 10;
    const aTop = 190;
    const ah = Math.max(500, kickerY - 120 - aTop);
    const aw = Math.min(780, ah * 0.82);
    const kicker = text(W / 2, kickerY, 54, "we're going to", { italic: true, fill: S.accent, anchor: 'middle' });
    const when = d.when ? caps(W / 2, whenY, 30, d.when, { anchor: 'middle' }) : '';
    const fw = faces.length ? r * 2 + (faces.length - 1) * r * 1.5 : 0;
    let row = '';
    faces.forEach((f, k) => {
      const cx = W / 2 - fw / 2 + r + k * r * 1.5;
      const src = get(p, f.photo);
      const cid = id('c');
      row += `<circle cx="${cx}" cy="${fy}" r="${r + 6}" fill="${S.bg}"/>`;
      row += src
        ? `<defs><clipPath id="${cid}"><circle cx="${cx}" cy="${fy}" r="${r}"/></clipPath></defs><image href="${src}" x="${cx - r}" y="${fy - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${cid})"/>`
        : `<circle cx="${cx}" cy="${fy}" r="${r}" fill="${S.accent}"/>` + text(cx, fy + 18, 50, f.name.charAt(0).toUpperCase(), { weight: 700, fill: S.onAccent, anchor: 'middle' });
    });
    const names = faces.length > 1 ? `${faces.slice(0, -1).map((f) => f.name.split(' ')[0]).join(', ')} & ${faces[faces.length - 1].name.split(' ')[0]}` : '';
    return svg(
      STORY,
      brand(W / 2, 100, 30, { anchor: 'middle' }) +
        arch(get(p, d.cover), (W - aw) / 2, aTop, aw, ah) +
        kicker +
        title +
        when +
        row +
        (names ? text(W / 2, H - 140, 36, names, { italic: true, anchor: 'middle' }) : '') +
        caps(W / 2, H - 76, 24, routeLine(d.cities, 3), { anchor: 'middle' }),
    );
  },
  countdown(d, where, left, p) {
    const { width: W, height: H } = STORY;
    const num = left === 0 ? 'Today' : String(left);
    const numSize = num.length > 3 ? 220 : 330;
    const until = centred(where, W / 2, 1300, W - 200, 104, 2);
    return svg(
      STORY,
      brand(W / 2, 100, 30, { anchor: 'middle' }) +
        roundPic(get(p, d.cover), W / 2, 520, 280) +
        text(W / 2, 1110, numSize, num, { weight: 700, anchor: 'middle' }) +
        text(W / 2, 1210, 56, left === 0 ? "and we're off to" : left === 1 ? 'day until' : 'days until', { italic: true, fill: S.accent, anchor: 'middle' }) +
        until.svg +
        (d.when ? caps(W / 2, until.bottom + 70, 30, d.when, { anchor: 'middle' }) : '') +
        rule(W / 2, H - 170, 120) +
        caps(W / 2, H - 100, 24, routeLine(d.cities, 4), { anchor: 'middle' }),
    );
  },
  poll(question, options, voteAt, p) {
    const { width: W, height: H } = STORY;
    const opts = options.slice(0, 4);
    const q = centred(question, W / 2, 230, W - 160, 84, 2);
    let tiles = '';
    const letters = ['A', 'B', 'C', 'D'];
    if (opts.length === 2) {
      const aw = 400;
      const ah = 620;
      const top = q.bottom + 110;
      opts.forEach((o, k) => {
        const x = k === 0 ? 80 : W - 80 - aw;
        tiles += arch(get(p, o.photo), x, top, aw, ah, 14);
        tiles += text(x + aw / 2, top + ah + 90, 44, `${letters[k]}.`, { italic: true, fill: S.accent, anchor: 'middle' });
        const t = centred(o.title, x + aw / 2, top + ah + 100, aw, 44, 3);
        tiles += t.svg;
        if (o.sub) tiles += text(x + aw / 2, t.bottom + 44, 30, o.sub, { italic: true, fill: S.sub, anchor: 'middle' });
      });
      tiles += `<circle cx="${W / 2}" cy="${top + ah / 2}" r="46" fill="${S.bg}" stroke="${S.accent}" stroke-width="2.5"/>` + text(W / 2, top + ah / 2 + 16, 46, 'or', { italic: true, fill: S.accent, anchor: 'middle' });
    } else {
      const top = q.bottom + 80;
      const h = (H - 300 - top - 30 * (opts.length - 1)) / opts.length;
      opts.forEach((o, k) => {
        const y = top + k * (h + 30);
        const pw = h * 1.15;
        tiles += pic(get(p, o.photo), 90, y, pw, h, { r: 40 });
        const t = fit(o.title, W - 90 - pw - 140, 46, 2);
        tiles += text(90 + pw + 50, y + 70, 40, `${letters[k]}.`, { italic: true, fill: S.accent });
        tiles += t.lines.map((l, j) => text(90 + pw + 50, y + 70 + (j + 1) * t.size * 1.15, t.size, l, { weight: 700 })).join('');
        if (o.sub) tiles += text(90 + pw + 50, y + h - 20, 30, o.sub, { italic: true, fill: S.sub });
      });
    }
    const pillW = Math.min(W - 160, width(voteAt, 40, 700) + 120);
    return svg(
      STORY,
      brand(W / 2, 100, 30, { anchor: 'middle' }) +
        text(W / 2, 200, 46, 'help us pick', { italic: true, fill: S.accent, anchor: 'middle' }) +
        q.svg +
        tiles +
        text(W / 2, H - 210, 32, 'vote at', { italic: true, fill: S.sub, anchor: 'middle' }) +
        `<rect x="${(W - pillW) / 2}" y="${H - 180}" width="${pillW}" height="96" rx="48" fill="none" stroke="${S.accent}" stroke-width="3"/>` +
        text(W / 2, H - 118, 40, voteAt, { weight: 700, anchor: 'middle' }),
    );
  },
  cover(d, p, n) {
    const { width: W, height: H } = POST;
    const aw = 600;
    const ah = 720;
    const title = centred(d.title, W / 2, 935, W - 160, 84, 2);
    return svg(
      POST,
      brand(80, 100, 28) +
        slideMark(0, n, W) +
        arch(get(p, d.cover), (W - aw) / 2, 150, aw, ah) +
        title.svg +
        (d.when ? caps(W / 2, Math.min(H - 110, title.bottom + 56), 26, d.when, { anchor: 'middle' }) : '') +
        text(W / 2, Math.min(H - 50, title.bottom + 116), 34, routeLine(d.cities, 4), { italic: true, anchor: 'middle' }),
    );
  },
  moments(d, p, i, n) {
    const { width: W, height: H } = POST;
    const pad = 80;
    const picks = d.moments.slice(0, 4);
    const cols = picks.length <= 1 ? 1 : 2;
    const rows = Math.ceil(picks.length / cols) || 1;
    const top = 210;
    const gapX = 40;
    const cap = 96;
    const cw = (W - pad * 2 - gapX * (cols - 1)) / cols;
    const ch = (H - top - 50 - rows * cap - 30 * (rows - 1)) / rows;
    let tiles = '';
    picks.forEach((m, k) => {
      const x = pad + (k % cols) * (cw + gapX);
      const y = top + Math.floor(k / cols) * (ch + cap + 30);
      const tw = k === picks.length - 1 && k % cols === 0 ? W - pad * 2 : cw;
      const t = fit(m.title, tw, 32, 1, { weight: 700 });
      tiles += pic(get(p, m.photo), x, y, tw, ch, { r: 36 }) + text(x, y + ch + 44, 28, momentLine(m), { italic: true, fill: S.accent }) + text(x, y + ch + 84, t.size, t.lines[0] ?? '', { weight: 700 });
    });
    return svg(POST, text(W / 2, 130, 68, 'Best moments', { weight: 700, anchor: 'middle' }) + rule(W / 2, 160, 90) + slideMark(i, n, W, 60) + tiles);
  },
  stays(d, p, i, n) {
    const { width: W, height: H } = POST;
    const pad = 80;
    const list = d.stays.slice(0, 3);
    const top = 220;
    const rowH = (H - top - 40) / Math.max(1, list.length);
    let rows = '';
    list.forEach((s, k) => {
      const y = top + k * rowH;
      const ph = rowH - 40;
      const pw = Math.min(460, ph * 1.3);
      const left = k % 2 === 0;
      const px = left ? pad : W - pad - pw;
      const tx = left ? pad + pw + 50 : pad;
      const tw = W - pad * 2 - pw - 50;
      const t = fit(s.name, tw, 46, 2);
      rows += pic(get(p, s.photo), px, y, pw, ph, { r: 40 });
      rows += t.lines.map((l, j) => text(tx, y + ph / 2 - (t.lines.length - 1) * t.size * 0.6 + j * t.size * 1.15, t.size, l, { weight: 700 })).join('');
      rows += text(tx, y + ph / 2 + t.size * 0.6 + 40, 30, stayLine(s), { italic: true, fill: S.accent });
    });
    return svg(POST, text(W / 2, 130, 68, 'Where we stayed', { weight: 700, anchor: 'middle' }) + rule(W / 2, 160, 90) + slideMark(i, n, W, 60) + rows);
  },
  stats(d, _p, i, n) {
    const { width: W, height: H } = POST;
    const list = d.stats.slice(0, 5);
    const top = 230;
    const rowH = Math.min(180, (H - top - 170) / Math.max(1, list.length));
    let rows = '';
    list.forEach((s, k) => {
      const y = top + k * rowH;
      if (k) rows += rule(W / 2, y, 420);
      rows += text(W / 2 - 30, y + rowH * 0.72, rowH * 0.6, s.value, { weight: 700, anchor: 'end' });
      rows += text(W / 2, y + rowH * 0.66, rowH * 0.26, s.label, { italic: true, fill: S.accent });
    });
    return svg(
      POST,
      text(W / 2, 130, 68, 'The trip in numbers', { weight: 700, anchor: 'middle' }) +
        rule(W / 2, 160, 90) +
        slideMark(i, n, W, 60) +
        rows +
        (d.flags ? text(W / 2, H - 140, 56, d.flags, { anchor: 'middle' }) : '') +
        text(W / 2, H - 64, 30, d.link, { italic: true, fill: S.sub, anchor: 'middle' }),
    );
  },
};

// ====================================================================================================
// FILM: a scrapbook.
// ====================================================================================================

const STAMP = '#FF7A1A';
/** A polaroid: white frame (thick at the bottom) around a square-ish photo, tilted, with a shadow and a typed caption. */
function polaroid(src: string | undefined, cx: number, cy: number, w: number, h: number, angle: number, caption = '', o: { tape?: boolean; stamp?: string; captionSize?: number } = {}): string {
  const side = Math.round(w * 0.06);
  const foot = Math.round(w * 0.2);
  const fw = w + side * 2;
  const fh = h + side + foot;
  const x = cx - fw / 2;
  const y = cy - fh / 2;
  const cap = caption ? fit(caption, fw - side * 2, o.captionSize ?? Math.round(w * 0.065), 1, { weight: 700, min: 18 }) : null;
  return (
    `<g transform="rotate(${angle} ${cx} ${cy})">` +
    rect(x + 10, y + 16, fw, fh, '#000', 'fill-opacity="0.16"') +
    rect(x, y, fw, fh, S.frame ?? '#fff') +
    pic(src, x + side, y + side, w, h) +
    (o.stamp ? text(x + side + w - 20, y + side + h - 24, Math.round(w * 0.06), o.stamp, { weight: 700, fill: STAMP, anchor: 'end', spacing: 2 }) : '') +
    (cap ? text(cx, y + side + h + foot * 0.62, cap.size, cap.lines[0] ?? '', { weight: 700, anchor: 'middle' }) : '') +
    (o.tape ? rect(cx - w * 0.16, y - 26, w * 0.32, 60, '#f3e6b8', `fill-opacity="0.78" transform="rotate(${-angle * 0.6 - 3} ${cx} ${y})"`) : '') +
    `</g>`
  );
}
/** A label-maker strip: black tape, white raised capitals. Returns the svg and its height. */
function labelTape(body: string, cx: number, y: number, maxW: number, size: number, angle = -2, max = 2): { svg: string; h: number } {
  const t = fit(body.toUpperCase(), maxW - 70, size, max, { weight: 700, spacing: size * 0.08 });
  const lw = Math.max(...t.lines.map((l) => width(l, t.size, 700, t.size * 0.08))) + 70;
  const lh = t.lines.length * t.size * 1.25 + 34;
  let out = `<g transform="rotate(${angle} ${cx} ${y + lh / 2})">` + rect(cx - lw / 2, y, lw, lh, '#17161a', 'rx="6"');
  t.lines.forEach((l, k) => {
    out += text(cx, y + 17 + t.size * 0.98 + k * t.size * 1.25, t.size, l, { weight: 700, fill: '#F4F1EA', anchor: 'middle', spacing: t.size * 0.08 });
  });
  return { svg: out + '</g>', h: lh };
}
/** The orange date stamp an old camera prints in the corner ("'27 4 2"). */
const stampOf = (iso: string | null) => {
  if (!iso) return undefined;
  const [y, m, dd] = iso.split('-').map(Number);
  return y && m && dd ? `'${String(y).slice(2)} ${m} ${dd}` : undefined;
};
/** A dashed box (ticket stub). */
const dashed = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${S.ink}" stroke-width="3" stroke-dasharray="14 10"/>`;
/** A rubber stamp: a tilted outlined box with words, in the accent. */
function rubber(cx: number, cy: number, body: string, size: number, angle: number): string {
  const w = width(body, size, 700, size * 0.1) + size * 1.2;
  const h = size * 1.7;
  return `<g transform="rotate(${angle} ${cx} ${cy})" opacity="0.88"><rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" fill="none" stroke="${S.accent}" stroke-width="7" rx="8"/>${text(cx, cy + size * 0.35, size, body, { weight: 700, fill: S.accent, anchor: 'middle', spacing: size * 0.1 })}</g>`;
}

const film: LookCards = {
  trip(d, p, next) {
    const { width: W, height: H } = STORY;
    const photos = tripPhotos(d);
    const extra = photos.slice(1, 3);
    let pics = '';
    if (extra[0]) pics += polaroid(get(p, extra[0]), 300, 1080, 380, 380, -8, d.moments[0] ? momentLine(d.moments[0]).toLowerCase() : '');
    if (extra[1]) pics += polaroid(get(p, extra[1]), 790, 1060, 360, 360, 7, d.moments[1] ? momentLine(d.moments[1]).toLowerCase() : '');
    pics += polaroid(get(p, photos[0]), W / 2, extra.length ? 620 : 760, extra.length ? 660 : 760, extra.length ? 620 : 760, -3, d.cities.slice(0, 3).join(' · ').toLowerCase(), { tape: true, stamp: stampOf(d.start) });
    const labelY = extra.length ? 1400 : 1330;
    const label = labelTape(d.title, W / 2, labelY, W - 140, 62);
    const after = labelY + label.h + 70;
    const list = d.stats.slice(0, 3).map((s) => `${s.value} ${s.label}`.toUpperCase());
    return svg(
      STORY,
      text(70, 110, 30, next ? 'NEXT TRIP //' : 'TRIP //', { weight: 700, fill: S.accent, spacing: 3 }) +
        brand(W - 70, 110, 30, { anchor: 'end' }) +
        pics +
        label.svg +
        (d.when ? text(W / 2, after, 36, d.when, { weight: 700, anchor: 'middle' }) : '') +
        (list.length ? dashed(110, after + 50, W - 220, 110) + text(W / 2, after + 120, 32, list.join('  ·  '), { weight: 700, anchor: 'middle' }) : '') +
        text(W / 2, H - 70, 28, d.link.replace('…', ''), { anchor: 'middle', fill: S.sub }),
    );
  },
  going(d, where, p) {
    const { width: W, height: H } = STORY;
    const faces = d.faces.slice(0, 5);
    let row = '';
    const fs = 150;
    const fw = faces.length * (fs + 40) - 40;
    faces.forEach((f, k) => {
      const src = get(p, f.photo);
      row += polaroid(src, W / 2 - fw / 2 + fs / 2 + k * (fs + 40) + 10, H - 330, fs, fs, k % 2 ? 5 : -4, f.name.split(' ')[0].toLowerCase(), { captionSize: 26 });
    });
    return svg(
      STORY,
      brand(70, 110, 30) +
        polaroid(get(p, d.cover), W / 2, 760, 820, 900, -3, `we're going to ${where}!`.toLowerCase(), { tape: true, stamp: stampOf(d.start), captionSize: 46 }) +
        rubber(W - 250, 330, "WE'RE GOING", 58, 12) +
        (d.when ? text(W / 2, 1420, 40, d.when, { weight: 700, anchor: 'middle' }) : '') +
        text(W / 2, 1480, 30, routeLine(d.cities, 3), { anchor: 'middle', fill: S.sub }) +
        row,
    );
  },
  countdown(d, where, left, p) {
    const { width: W, height: H } = STORY;
    const num = left === 0 ? '0' : String(left);
    const cw = 760;
    const cx = (W - cw) / 2;
    const top = 220;
    const ch = 860;
    const until = fit(left === 0 ? `we're off to ${where}` : `until ${where}`, cw - 80, 50, 2, { weight: 700 });
    return svg(
      STORY,
      brand(70, 110, 30) +
        rect(cx + 12, top + 18, cw, ch, '#000', 'fill-opacity="0.14"') +
        rect(cx, top, cw, ch, S.frame ?? '#fff') +
        rect(cx, top, cw, 160, S.accent) +
        `<circle cx="${cx + 160}" cy="${top}" r="26" fill="${S.bg}" stroke="${S.ink}" stroke-width="4"/><circle cx="${cx + cw - 160}" cy="${top}" r="26" fill="${S.bg}" stroke="${S.ink}" stroke-width="4"/>` +
        text(W / 2, top + 106, 56, left === 1 ? 'DAY TO GO' : 'DAYS TO GO', { weight: 700, fill: '#fff', anchor: 'middle', spacing: 6 }) +
        text(W / 2, top + 560, num.length > 2 ? 300 : 400, num, { weight: 700, anchor: 'middle' }) +
        until.lines.map((l, k) => text(W / 2, top + 690 + k * until.size * 1.2, until.size, l, { weight: 700, anchor: 'middle' })).join('') +
        polaroid(get(p, d.cover), W / 2 + 40, 1440, 520, 420, 4, d.when.toLowerCase(), { stamp: stampOf(d.start) }) +
        text(W / 2, H - 50, 26, routeLine(d.cities, 4), { anchor: 'middle', fill: S.sub }),
    );
  },
  poll(question, options, voteAt, p) {
    const { width: W, height: H } = STORY;
    const opts = options.slice(0, 4);
    const letters = ['A', 'B', 'C', 'D'];
    const label = labelTape(question, W / 2, 230, W - 140, 60);
    let tiles = '';
    if (opts.length <= 2) {
      opts.forEach((o, k) => {
        const cx = opts.length === 1 ? W / 2 : k === 0 ? 290 : W - 290;
        tiles += polaroid(get(p, o.photo), cx, 1000, 430, 540, k ? 5 : -5, `${letters[k]}. ${o.title}`.toLowerCase(), { captionSize: 28, tape: true });
        tiles += rect(cx - 30, 1420, 52, 52, 'none', `stroke="${S.ink}" stroke-width="4"`) + text(cx + 46, 1460, 34, letters[k], { weight: 700 });
        if (o.sub) tiles += text(cx, 1530, 28, o.sub, { anchor: 'middle', fill: S.sub });
      });
    } else {
      opts.forEach((o, k) => {
        const cx = k % 2 === 0 ? 290 : W - 290;
        const cy = 720 + Math.floor(k / 2) * 560;
        tiles += polaroid(get(p, o.photo), cx, cy, 360, 330, k % 2 ? 4 : -4, `${letters[k]}. ${o.title}`.toLowerCase(), { captionSize: 24 });
      });
    }
    return svg(
      STORY,
      brand(70, 110, 30) +
        text(W / 2, 200, 32, 'HELP US PICK — TICK ONE', { weight: 700, fill: S.accent, anchor: 'middle', spacing: 3 }) +
        label.svg +
        tiles +
        dashed(90, H - 300, W - 180, 190) +
        text(W / 2, H - 230, 30, 'VOTE AT', { weight: 700, anchor: 'middle', spacing: 6, fill: S.accent }) +
        text(W / 2, H - 160, Math.min(44, Math.floor(((W - 260) / width(voteAt, 100, 700)) * 100)), voteAt, { weight: 700, anchor: 'middle' }),
    );
  },
  cover(d, p, n) {
    const { width: W, height: H } = POST;
    const label = labelTape(d.title, W / 2, 940, W - 140, 56);
    return svg(
      POST,
      brand(60, 90, 28) +
        slideMark(0, n, W, 80) +
        polaroid(get(p, d.cover), W / 2, 520, 640, 600, -2.5, d.cities.slice(0, 3).join(' · ').toLowerCase(), { tape: true, stamp: stampOf(d.start) }) +
        label.svg +
        (d.when ? text(W / 2, Math.min(H - 50, 940 + label.h + 70), 34, d.when, { weight: 700, anchor: 'middle' }) : ''),
    );
  },
  moments(d, p, i, n) {
    const { width: W, height: H } = POST;
    const picks = d.moments.slice(0, 6);
    const cols = 2;
    const rows = Math.max(1, Math.ceil(picks.length / cols));
    const top = 170;
    const sx = 50;
    const sw = W - sx * 2;
    const stripH = (H - top - 40) / rows;
    const film = '#1b1a18';
    let out = '';
    for (let r = 0; r < rows; r++) {
      const y = top + r * stripH;
      out += rect(sx, y, sw, stripH - 14, film);
      // Sprocket holes along both edges.
      for (let x = sx + 20; x < sx + sw - 20; x += 46) {
        out += rect(x, y + 12, 24, 18, S.bg, 'rx="3"') + rect(x, y + stripH - 14 - 30, 24, 18, S.bg, 'rx="3"');
      }
      for (let c = 0; c < cols; c++) {
        const m = picks[r * cols + c];
        const fw = (sw - 60 - 30) / cols;
        const fx = sx + 30 + c * (fw + 30);
        const fy = y + 46;
        const fh = stripH - 14 - 92 - 40;
        out += m ? pic(get(p, m.photo), fx, fy, fw, fh) : rect(fx, fy, fw, fh, '#2a2825');
        if (m) {
          const t = fit(`${r * cols + c + 1}A  ${momentLine(m).toUpperCase()} — ${m.title.toUpperCase()}`, fw, 22, 1, { weight: 700, min: 14 });
          out += text(fx, fy + fh + 32, t.size, t.lines[0] ?? '', { weight: 700, fill: STAMP });
        }
      }
    }
    return svg(POST, text(60, 110, 50, 'BEST MOMENTS', { weight: 700, spacing: 4 }) + slideMark(i, n, W, 90) + out);
  },
  stays(d, p, i, n) {
    const { width: W } = POST;
    const list = d.stays.slice(0, 4);
    const spots =
      list.length <= 1
        ? [[W / 2, 700, 600, 0]]
        : list.length === 2
          ? [
              [300, 540, 420, -5],
              [780, 780, 420, 5],
            ]
          : [
              [290, 480, 340, -5],
              [790, 520, 340, 4],
              [300, 1020, 340, 3],
              [790, 1050, 340, -4],
            ];
    let out = '';
    list.forEach((s, k) => {
      const [cx, cy, w, a] = spots[k];
      out += polaroid(get(p, s.photo), cx, cy, w, w * 0.85, a, s.name.toLowerCase(), { captionSize: Math.round(w * 0.07), tape: k % 2 === 0 });
      out += text(cx, cy + w * 0.85 / 2 + w * 0.36, 24, stayLine(s).toUpperCase(), { weight: 700, fill: S.accent, anchor: 'middle', spacing: 2 });
    });
    return svg(POST, text(60, 110, 50, 'WHERE WE STAYED', { weight: 700, spacing: 4 }) + slideMark(i, n, W, 90) + out);
  },
  stats(d, _p, i, n) {
    const { width: W, height: H } = POST;
    const rw = 720;
    const rx = (W - rw) / 2;
    const top = 150;
    const list = d.stats.slice(0, 6);
    const bottom = H - 90;
    // Zigzag torn edge at the bottom.
    let zig = `M${rx},${top} L${rx + rw},${top} L${rx + rw},${bottom}`;
    for (let x = rx + rw; x > rx; x -= 30) zig += ` L${x - 15},${bottom + 18} L${x - 30},${bottom}`;
    zig += ' Z';
    const line = (y: number) => `<line x1="${rx + 50}" y1="${y}" x2="${rx + rw - 50}" y2="${y}" stroke="${S.ink}" stroke-width="3" stroke-dasharray="10 8"/>`;
    const total = fit(d.title.toUpperCase(), rw - 100, 34, 2, { weight: 700 });
    let rows = '';
    let y = top + 240 + total.lines.length * total.size * 1.2 + 50;
    for (const s of list) {
      const label = s.label.toUpperCase();
      const dots = '.'.repeat(Math.max(3, Math.floor((rw - 100 - width(label, 34, 700) - width(s.value, 34, 700)) / width('.', 34, 700)) - 1));
      rows += text(rx + 50, y, 34, `${label} ${dots}`, { weight: 700 }) + text(rx + rw - 50, y, 34, s.value, { weight: 700, anchor: 'end' });
      y += 62;
    }
    let bars = '';
    for (let k = 0, x = rx + 120; x < rx + rw - 120; k++) {
      const w = [4, 8, 3, 6, 2, 5][k % 6];
      bars += rect(x, bottom - 140, w, 80, S.ink);
      x += w + [6, 4, 8, 5][k % 4];
    }
    return svg(
      POST,
      slideMark(i, n, W, 80) +
        `<path d="${zig}" fill="${S.frame ?? '#fff'}" transform="rotate(-1.5 ${W / 2} ${H / 2})"/>` +
        `<g transform="rotate(-1.5 ${W / 2} ${H / 2})">` +
        text(W / 2, top + 90, 40, 'GETMETHERE.TRAVEL', { weight: 700, anchor: 'middle', spacing: 3 }) +
        text(W / 2, top + 140, 28, 'TRIP RECEIPT', { anchor: 'middle', fill: S.sub, spacing: 6 }) +
        line(top + 190) +
        total.lines.map((l, k) => text(W / 2, top + 240 + k * total.size * 1.2, total.size, l, { weight: 700, anchor: 'middle' })).join('') +
        rows +
        line(y - 20) +
        text(rx + 50, y + 40, 34, 'TOTAL', { weight: 700 }) +
        text(rx + rw - 50, y + 40, 34, '1 GREAT TRIP', { weight: 700, anchor: 'end', fill: S.accent }) +
        bars +
        text(W / 2, bottom - 30, 22, d.link.toUpperCase(), { anchor: 'middle', fill: S.sub, spacing: 2 }) +
        '</g>',
    );
  },
};

const LOOKS: Record<Exclude<CardStyleId, 'classic'>, LookCards> = { bold, soft, film };

/** The cards for a look, with the style set while each is drawn. Null for Classic (trip-share.ts draws it). */
export function lookCards(style: CardStyle): LookCards | null {
  if (style.id === 'classic') return null;
  const cards = LOOKS[style.id];
  const wrap =
    <A extends unknown[]>(f: (...a: A) => string) =>
    (...a: A) => {
      S = style;
      return f(...a);
    };
  return {
    cover: wrap(cards.cover),
    moments: wrap(cards.moments),
    stays: wrap(cards.stays),
    stats: wrap(cards.stats),
    trip: wrap(cards.trip),
    going: wrap(cards.going),
    countdown: wrap(cards.countdown),
    poll: wrap(cards.poll),
  };
}

