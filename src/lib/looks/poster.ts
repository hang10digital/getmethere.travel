import { POST, STORY, type CardSize, type TripShareData } from '../trip-share';
import {
  block,
  blockH,
  fit,
  get,
  id,
  LETTERS,
  monthYear,
  names,
  pic,
  plural,
  rect,
  svg,
  text,
  tripPhotos,
  width,
  type LookCards,
} from './kit';

/**
 * RETRO POSTER: a 1950s railway travel poster. Photos are screen-printed down to four flat colours (navy,
 * teal, orange, cream), the place name is set in big geometric capitals that fill the width, on a solid
 * colour block, with a cream border and a "line" credit along the bottom. Moments are a poster series,
 * stays are round luggage labels, the numbers are stacked colour bands.
 */

const NAVY = '#1D3557';
const TEAL = '#2A7F7F';
const ORANGE = '#E07A3F';
const MUSTARD = '#E9B44C';
const CREAM = '#F2E2C2';
const BLOCKS = [ORANGE, TEAL, MUSTARD, NAVY];
const hex = (h: string) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3));

/** The screen-print filter: photo to grey, more contrast, then four flat inks by brightness. */
function printDefs(fid: string): string {
  const tones = [NAVY, TEAL, ORANGE, CREAM].map(hex);
  const ch = (k: number) => tones.map((t) => t[k]).join(' ');
  return `<defs><filter id="${fid}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0"/><feComponentTransfer><feFuncR type="linear" slope="1.35" intercept="-0.12"/><feFuncG type="linear" slope="1.35" intercept="-0.12"/><feFuncB type="linear" slope="1.35" intercept="-0.12"/></feComponentTransfer><feComponentTransfer><feFuncR type="discrete" tableValues="${ch(0)}"/><feFuncG type="discrete" tableValues="${ch(1)}"/><feFuncB type="discrete" tableValues="${ch(2)}"/></feComponentTransfer></filter></defs>`;
}

/** Capitals stacked so each line fills the width (balanced lines, a lone short word never on its own). */
function stack(body: string, w: number, maxLines: number, maxSize: number, minSize = 40): { rows: { t: string; size: number }[]; h: number } {
  const t = body.toUpperCase();
  const words = t.split(/\s+/).filter(Boolean);
  let best: string[] = [t];
  for (let k = 1; k <= Math.min(maxLines, words.length); k++) {
    const target = t.length / k;
    const out: string[] = [];
    let cur = '';
    for (const word of words) {
      if (cur && (cur + ' ' + word).length > target + 2 && out.length < k - 1) {
        out.push(cur);
        cur = word;
      } else cur = cur ? `${cur} ${word}` : word;
    }
    out.push(cur);
    if (k > 1 && out.some((l) => l.length <= 2)) continue;
    best = out;
    // Stop once every line can be at least two-thirds of the biggest size.
    if (out.every((l) => (w / width(l, 100, 800, 0)) * 100 >= maxSize * 0.66)) break;
  }
  const rows = best.map((l) => ({ t: l, size: Math.max(minSize, Math.min(maxSize, Math.floor((w / Math.max(1, width(l, 100, 800, 1))) * 100))) }));
  // Still too wide at the smallest size: let the line fit by squeezing.
  const h = rows.reduce((s, r) => s + r.size * 0.88, 0) + (rows.length - 1) * 8;
  return { rows, h };
}
function drawStack(s: ReturnType<typeof stack>, x: number, top: number, w: number, fill: string, anchor: 'start' | 'middle' = 'start'): string {
  let y = top;
  let out = '';
  for (const r of s.rows) {
    y += r.size * 0.8;
    const tw = width(r.t, r.size, 800, r.size * 0.01);
    const squeeze = tw > w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : '';
    out += `<text x="${anchor === 'middle' ? x + w / 2 : x}" y="${y}" font-size="${r.size}" font-weight="800" fill="${fill}"${anchor === 'middle' ? ' text-anchor="middle"' : ''} letter-spacing="${r.size * 0.01}"${squeeze}>${r.t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
    y += r.size * 0.08 + 8;
  }
  return out;
}

/** The "railway line" credit strip along the bottom. */
function foot(size: CardSize, words: string, h: number, color = NAVY): string {
  const { width: W, height: H } = size;
  const m = 34;
  const f = fit(words.toUpperCase(), W - m * 2 - 80, h * 0.34, 1, { weight: 800, spacing: 6, min: 14 });
  return rect(m, H - m - h, W - m * 2, h, color) + text(W / 2, H - m - h / 2 + f.size * 0.36, f.size, f.lines[0] ?? '', { anchor: 'middle', weight: 800, fill: CREAM, spacing: 6 });
}

type PosterOpts = { photo?: string; kicker: string; big: string; sub: string; credit: string; color?: string; maxLines?: number };
/** A whole poster: cream border, printed photo on top, the place in big type on a colour block, credit strip. */
function posterArt(size: CardSize, o: PosterOpts): string {
  const { width: W, height: H } = size;
  const tall = H > W * 1.5;
  const m = 34;
  const pad = tall ? 64 : 52;
  const fid = id('pr');
  const footH = tall ? 96 : 80;
  const color = o.color ?? ORANGE;
  const ink = color === NAVY || color === TEAL ? CREAM : NAVY;
  const big = stack(o.big, W - m * 2 - pad * 2, o.maxLines ?? 3, tall ? 230 : 180, tall ? 56 : 46);
  const k = fit(o.kicker.toUpperCase(), W - m * 2 - pad * 2, tall ? 40 : 34, 1, { weight: 800, spacing: 10, min: 18 });
  const s = fit(o.sub.toUpperCase(), W - m * 2 - pad * 2, tall ? 34 : 28, 2, { weight: 700, spacing: 4, min: 16 });
  const blockHt = pad * 0.8 + k.size + 24 + big.h + 30 + blockH(s, 1.2) + pad * 0.8;
  const photoH = H - m * 2 - footH - blockHt;
  const by = m + photoH;
  let out = printDefs(fid) + rect(0, 0, W, H, CREAM);
  out += o.photo ? pic(o.photo, m, m, W - m * 2, photoH, { filter: fid }) : rect(m, m, W - m * 2, photoH, TEAL);
  // A setting sun peeking over the colour block.
  out += `<circle cx="${W - m - pad - 70}" cy="${by}" r="70" fill="${color === MUSTARD ? ORANGE : MUSTARD}"/>`;
  out += rect(m, by, W - m * 2, blockHt, color);
  let y = by + pad * 0.8;
  out += text(m + pad, y + k.size * 0.8, k.size, k.lines[0] ?? '', { weight: 800, fill: ink, spacing: 10 });
  y += k.size + 24;
  out += drawStack(big, m + pad, y, W - m * 2 - pad * 2, ink);
  y += big.h + 30;
  out += block(s, m + pad, y, { weight: 700, fill: ink, spacing: 4, lh: 1.2 }).svg;
  out += foot(size, o.credit, footH);
  return out;
}

const sub = (d: TripShareData) => [d.days ? plural(d.days, 'day') : '', d.cities.length > 1 ? plural(d.cities.length, 'city', 'cities') : '', monthYear(d.start) || d.when].filter(Boolean).join(' · ');
const credit = 'getmethere.travel · the trip planner';

/** A heading in a colour bar across the top. */
function bar(W: number, title: string, color: string, i: number, n: number): { svg: string; bottom: number } {
  const t = fit(title.toUpperCase(), W - 68 - 100 - 120, 64, 1, { weight: 800, spacing: 3 });
  const h = blockH(t) + 60;
  return { svg: rect(34, 34, W - 68, h, color) + block(t, 84, 34 + 30, { weight: 800, fill: CREAM, spacing: 3 }).svg + text(W - 84, 34 + h / 2 + 12, 32, `${i + 1}/${n}`, { anchor: 'end', weight: 800, fill: CREAM }), bottom: 34 + h };
}

export const poster: LookCards = {
  trip(d, p, next) {
    return svg(STORY, posterArt(STORY, { photo: get(p, d.cover), kicker: next ? 'Coming soon' : 'Visit', big: d.title, sub: sub(d), credit }), CREAM);
  },
  cover(d, p, n) {
    return svg(POST, posterArt(POST, { photo: get(p, d.cover), kicker: `Visit · 1/${n}`, big: d.title, sub: sub(d), credit }), CREAM);
  },
  going(d, where, p) {
    const who = d.faces.length ? `${names(d.faces)} are going` : 'Bags packed';
    return svg(STORY, posterArt(STORY, { photo: get(p, d.cover), kicker: "We're going to", big: `${where}!`, sub: [d.when, d.days ? plural(d.days, 'day') : ''].filter(Boolean).join(' · '), credit: who, color: TEAL, maxLines: 2 }), CREAM);
  },
  countdown(d, where, left, p) {
    const { width: W, height: H } = STORY;
    const m = 34;
    const fid = id('pr');
    const num = left === 0 ? 'NOW' : String(left);
    const sunR = 330;
    const cy = 120 + sunR + 60;
    let rays = '';
    for (let a = -90; a <= 90; a += 12) {
      const r1 = (a * Math.PI) / 180;
      rays += `<path d="M${W / 2} ${cy} L${W / 2 + Math.sin(r1 - 0.06) * 1400} ${cy - Math.cos(r1 - 0.06) * 1400} L${W / 2 + Math.sin(r1 + 0.06) * 1400} ${cy - Math.cos(r1 + 0.06) * 1400} Z" fill="${MUSTARD}" fill-opacity="0.55"/>`;
    }
    const n = fit(num, sunR * 1.5, 340, 1, { weight: 800 });
    const label = left === 0 ? "WE'RE OFF TO" : left === 1 ? 'DAY UNTIL' : 'DAYS UNTIL';
    const place = stack(where, W - m * 2 - 120, 2, 190, 60);
    const bandTop = cy + sunR + 60;
    const bandH = 50 + 40 + 24 + place.h + 50;
    const photoTop = bandTop + bandH;
    const clip = id('k');
    return svg(
      STORY,
      printDefs(fid) +
        `<defs><clipPath id="${clip}"><rect x="${m}" y="${m}" width="${W - m * 2}" height="${bandTop - m}"/></clipPath></defs>` +
        rect(m, m, W - m * 2, bandTop - m, ORANGE) +
        `<g clip-path="url(#${clip})">${rays}</g>` +
        `<circle cx="${W / 2}" cy="${cy}" r="${sunR}" fill="${CREAM}"/>` +
        block(n, W / 2, cy - blockH(n) / 2, { anchor: 'middle', weight: 800, fill: NAVY }).svg +
        rect(m, bandTop, W - m * 2, bandH, NAVY) +
        text(W / 2, bandTop + 50 + 30, 40, label, { anchor: 'middle', weight: 800, fill: MUSTARD, spacing: 10 }) +
        drawStack(place, m + 60, bandTop + 50 + 40 + 24, W - m * 2 - 120, CREAM, 'middle') +
        pic(get(p, d.cover), m, photoTop, W - m * 2, H - m - 96 - photoTop, { filter: fid }) +
        foot(STORY, d.when || credit, 96, TEAL),
      CREAM,
    );
  },
  poll(question, options, voteAt, p) {
    const { width: W, height: H } = STORY;
    const m = 34;
    const fid = id('pr');
    const opts = options.slice(0, 4);
    const q = stack(question, W - m * 2 - 120, 3, 120, 50);
    const headH = 60 + 40 + 24 + q.h + 50;
    let out = printDefs(fid) + rect(m, m, W - m * 2, headH, NAVY);
    out += text(m + 60, m + 60 + 30, 36, 'HELP US PICK', { weight: 800, fill: MUSTARD, spacing: 10 });
    out += drawStack(q, m + 60, m + 60 + 40 + 24, W - m * 2 - 120, CREAM);
    const top = m + headH;
    const bottom = H - m - 150;
    const two = opts.length <= 2;
    const cols = two ? opts.length : 2;
    const rows = two ? 1 : 2;
    const cw = (W - m * 2) / cols;
    const ch = (bottom - top) / rows;
    opts.forEach((o, k) => {
      const x = m + (k % cols) * cw;
      const y = top + Math.floor(k / cols) * ch;
      const color = BLOCKS[k % BLOCKS.length];
      const ink = color === NAVY || color === TEAL ? CREAM : NAVY;
      const t = stack(o.title, cw - 70, 3, two ? 120 : 80, 30);
      const bandH = 30 + t.h + (o.sub ? 50 : 0) + 34;
      out += pic(get(p, o.photo), x, y, cw, ch - bandH, { filter: fid });
      out += rect(x, y + ch - bandH, cw, bandH, color);
      out += drawStack(t, x + 35, y + ch - bandH + 30, cw - 70, ink);
      if (o.sub) out += text(x + 35, y + ch - 34, 28, o.sub.toUpperCase(), { weight: 700, fill: ink, spacing: 4 });
      out += `<circle cx="${x + 80}" cy="${y + 80}" r="52" fill="${CREAM}"/>` + text(x + 80, y + 102, 60, LETTERS[k], { anchor: 'middle', weight: 800, fill: NAVY });
    });
    const v = fit(voteAt.toUpperCase(), W - m * 2 - 120, 40, 1, { weight: 800, min: 18 });
    out += rect(m, H - m - 150, W - m * 2, 150, ORANGE) + text(W / 2, H - m - 96, 26, 'VOTE AT', { anchor: 'middle', weight: 800, fill: NAVY, spacing: 10 }) + text(W / 2, H - m - 40, v.size, v.lines[0] ?? '', { anchor: 'middle', weight: 800, fill: NAVY });
    return svg(STORY, out, CREAM);
  },
  moments(d, p, i, n) {
    const { width: W, height: H } = POST;
    const fid = id('pr');
    const h0 = bar(W, 'Best moments', NAVY, i, n);
    const picks = d.moments.slice(0, 4);
    const cols = picks.length <= 1 ? 1 : 2;
    const rows = Math.ceil(picks.length / cols) || 1;
    const top = h0.bottom + 24;
    const gap = 24;
    const cw = (W - 68 - gap * (cols - 1)) / cols;
    const ch = (H - 34 - top - gap * (rows - 1)) / rows;
    let out = printDefs(fid) + h0.svg;
    picks.forEach((m, k) => {
      const tw = k === picks.length - 1 && k % cols === 0 ? W - 68 : cw;
      const x = 34 + (k % cols) * (cw + gap);
      const y = top + Math.floor(k / cols) * (ch + gap);
      const color = BLOCKS[k % 3];
      const ink = color === TEAL ? CREAM : NAVY;
      const t = stack(m.town ?? m.title, tw - 50, 1, 70, 28);
      const sm = fit(m.title.toUpperCase(), tw - 50, 22, 1, { weight: 700, spacing: 2, min: 14 });
      const bandH = 24 + 30 + t.h + 14 + sm.size + 22;
      out += pic(get(p, m.photo), x, y, tw, ch - bandH, { filter: fid });
      out += rect(x, y + ch - bandH, tw, bandH, color);
      out += text(x + 25, y + ch - bandH + 24 + 22, 22, `DAY ${m.day}`, { weight: 800, fill: ink, spacing: 6 });
      out += drawStack(t, x + 25, y + ch - bandH + 54, tw - 50, ink);
      out += text(x + 25, y + ch - 22, sm.size, sm.lines[0] ?? '', { weight: 700, fill: ink, spacing: 2 });
    });
    return svg(POST, out, CREAM);
  },
  stays(d, p, i, n) {
    const { width: W, height: H } = POST;
    const fid = id('pr');
    const h0 = bar(W, 'Where we stayed', TEAL, i, n);
    const list = d.stays.slice(0, 4);
    const top = h0.bottom + 30;
    const spots =
      list.length <= 1
        ? [[W / 2, (top + H) / 2, 380]]
        : list.length === 2
          ? [[W / 2 - 230, top + 300, 250], [W / 2 + 230, H - 330, 250]]
          : list.length === 3
            ? [[W / 2 - 250, top + 250, 220], [W / 2 + 250, top + 360, 220], [W / 2 - 60, H - 260, 220]]
            : [[W / 2 - 250, top + 240, 205], [W / 2 + 250, top + 280, 205], [W / 2 - 250, H - 250, 205], [W / 2 + 250, H - 220, 205]];
    let out = printDefs(fid) + h0.svg;
    list.forEach((s, k) => {
      const [cx, cy, r] = spots[k];
      const color = BLOCKS[k % BLOCKS.length];
      const ink = color === NAVY || color === TEAL ? CREAM : NAVY;
      const cid = id('c');
      const nm = fit(s.name.toUpperCase(), r * 1.9, 40, 2, { weight: 800, min: 16 });
      const bh = blockH(nm, 1.05) + 30;
      out +=
        `<g transform="rotate(${[-8, 6, 4, -5][k]} ${cx} ${cy})">` +
        `<circle cx="${cx}" cy="${cy}" r="${r + 18}" fill="${color}"/><circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="${CREAM}"/>` +
        (get(p, s.photo) ? `<defs><clipPath id="${cid}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs><image href="${get(p, s.photo)}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${cid})" filter="url(#${fid})"/>` : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${TEAL}"/>`) +
        rect(cx - r - 40, cy - bh / 2, r * 2 + 80, bh, color) +
        block(nm, cx, cy - bh / 2 + 15, { anchor: 'middle', weight: 800, fill: ink, lh: 1.05 }).svg +
        text(cx, cy + r * 0.62, 24, (s.town ?? '').toUpperCase(), { anchor: 'middle', weight: 800, fill: CREAM, spacing: 6, extra: `stroke="${NAVY}" stroke-width="5" paint-order="stroke"` }) +
        (s.nights ? text(cx, cy - r * 0.5, 24, plural(s.nights, 'night').toUpperCase(), { anchor: 'middle', weight: 800, fill: CREAM, spacing: 6, extra: `stroke="${NAVY}" stroke-width="5" paint-order="stroke"` }) : '') +
        `</g>`;
    });
    return svg(POST, out, CREAM);
  },
  stats(d, _p, i, n) {
    const { width: W, height: H } = POST;
    const h0 = bar(W, 'The trip in numbers', NAVY, i, n);
    const list = d.stats.slice(0, 5);
    const top = h0.bottom;
    const bh = (H - 34 - 80 - top) / Math.max(1, list.length);
    let out = h0.svg;
    list.forEach((s, k) => {
      const y = top + k * bh;
      const color = [ORANGE, MUSTARD, TEAL, CREAM, ORANGE][k];
      const ink = color === TEAL ? CREAM : NAVY;
      out += rect(34, y, W - 68, bh, color);
      const v = fit(s.value, 400, bh * 0.9, 1, { weight: 800 });
      out += text(84, y + bh / 2 + v.size * 0.36, v.size, v.lines[0] ?? '', { weight: 800, fill: ink });
      out += text(W - 84, y + bh / 2 + 16, Math.min(56, bh * 0.36), s.label.toUpperCase(), { anchor: 'end', weight: 800, fill: ink, spacing: 6 });
    });
    out += foot(POST, d.link, 80);
    return svg(POST, out, CREAM);
  },
  video: {
    enter: 'wipe',
    intro(v, p) {
      const d = v.data;
      return { under: svg(STORY, posterArt(STORY, { photo: get(p, d.cover), kicker: v.kicker || 'Visit', big: v.title, sub: v.when || sub(d), credit }), CREAM) };
    },
    shot(s, n, total, p) {
      const place = s.caption.split('·').pop()?.trim() || s.title;
      return { under: svg(STORY, posterArt(STORY, { photo: get(p, s.photo), kicker: s.caption.split('·')[0]?.trim() || `${n + 1} of ${total}`, big: place, sub: s.title, credit, color: BLOCKS[(n + 1) % BLOCKS.length], maxLines: 2 }), CREAM) };
    },
    end(v, p) {
      const d = v.data;
      const photos = tripPhotos(d);
      return { under: svg(STORY, posterArt(STORY, { photo: get(p, photos[1] ?? photos[0]), kicker: v.endLine, big: 'Plan yours', sub: v.title, credit: 'free on getmethere.travel', color: NAVY, maxLines: 2 }), CREAM) };
    },
  },
};
