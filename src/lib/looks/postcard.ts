import { esc } from '../share-image';
import { POST, routeLine, STORY, type TripShareData } from '../trip-share';
import {
  block,
  blockH,
  brand,
  fade,
  fit,
  get,
  id,
  kickerOf,
  LETTERS,
  momentLine,
  names,
  pic,
  plural,
  rect,
  S,
  slideNo,
  stayLine,
  svg,
  svgClear,
  text,
  ticketDate,
  tripPhotos,

  type LookCards,
  type Win,
} from './kit';

/**
 * POSTCARD: picture postcards on a cream desk. The front is the photo in a white border with "Greetings from"
 * in handwriting over the place; the back has a handwritten note, a stamp (another photo, with perforated
 * edges), a round postmark carrying the dates and a few address lines. Moments are stamps, stays are an
 * airmail envelope.
 */

const PAPER = () => S.frame ?? '#fff';
const RED = '#C8303B';
const hand = () => S.font2 ?? 'cursive';

/** Handwriting fitted to a width (the hand font, regular weight). */
const handFit = (body: string, w: number, size: number, max: number, min = Math.round(size * 0.55)) => fit(body, w, size, max, { weight: 400, font: hand(), min });

/** A stamp with perforated edges: white paper with bites out of every side, the photo inset. */
function stamp(src: string | undefined, x: number, y: number, w: number, h: number, angle = 0, label = ''): string {
  const r = Math.max(6, Math.round(w * 0.035));
  const step = r * 2.6;
  let holes = '';
  for (let k = x + step / 2; k < x + w; k += step) holes += `<circle cx="${k}" cy="${y}" r="${r}"/><circle cx="${k}" cy="${y + h}" r="${r}"/>`;
  for (let k = y + step / 2; k < y + h; k += step) holes += `<circle cx="${x}" cy="${k}" r="${r}"/><circle cx="${x + w}" cy="${k}" r="${r}"/>`;
  const mid = id('m');
  const inset = Math.round(w * 0.09);
  return (
    `<g transform="rotate(${angle} ${x + w / 2} ${y + h / 2})">` +
    `<defs><mask id="${mid}"><rect x="${x - r}" y="${y - r}" width="${w + r * 2}" height="${h + r * 2}" fill="#fff"/><g fill="#000">${holes}</g></mask></defs>` +
    `<g mask="url(#${mid})">${rect(x + 4, y + 6, w, h, '#000', 'fill-opacity="0.12"')}${rect(x, y, w, h, PAPER())}</g>` +
    pic(src, x + inset, y + inset, w - inset * 2, h - inset * 2) +
    (label ? text(x + w - inset - 8, y + inset + Math.max(16, w * 0.1) + 4, Math.max(16, w * 0.1), label, { weight: 700, fill: '#fff', anchor: 'end', extra: 'stroke="#000" stroke-opacity="0.25" stroke-width="1"' }) : '') +
    `</g>`
  );
}

/** A round postmark: two rings, words around the top and bottom, the date in the middle, wavy cancel lines. */
function postmark(cx: number, cy: number, r: number, top: string, middle: string, bottom: string, waves = true): string {
  const ink = S.ink;
  const tp = id('p');
  const bp = id('p');
  const ring = (rr: number, w: number) => `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="${ink}" stroke-width="${w}"/>`;
  const fs = r * 0.2;
  const t = esc(top.toUpperCase().slice(0, 18));
  const b = esc(bottom.toUpperCase().slice(0, 18));
  const m = fit(middle.toUpperCase(), r * 1.5, r * 0.3, 1, { weight: 700, min: r * 0.16 });
  let lines = '';
  if (waves) {
    for (let k = -2; k <= 2; k++) {
      const y = cy + k * r * 0.26;
      let d = `M${cx + r * 1.08} ${y}`;
      for (let s = 0; s < 6; s++) d += ` q${r * 0.2} ${s % 2 ? r * 0.12 : -r * 0.12} ${r * 0.4} 0`;
      lines += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${Math.max(2, r * 0.035)}"/>`;
    }
  }
  return (
    `<g opacity="0.72">` +
    `<defs><path id="${tp}" d="M${cx - r * 0.74} ${cy} A${r * 0.74} ${r * 0.74} 0 0 1 ${cx + r * 0.74} ${cy}"/><path id="${bp}" d="M${cx - r * 0.86} ${cy} A${r * 0.86} ${r * 0.86} 0 0 0 ${cx + r * 0.86} ${cy}"/></defs>` +
    ring(r, Math.max(3, r * 0.05)) +
    ring(r * 0.62, Math.max(2, r * 0.03)) +
    `<text font-size="${fs}" font-weight="700" fill="${ink}" letter-spacing="${fs * 0.15}"><textPath href="#${tp}" startOffset="50%" text-anchor="middle">${t}</textPath></text>` +
    `<text font-size="${fs}" font-weight="700" fill="${ink}" letter-spacing="${fs * 0.15}"><textPath href="#${bp}" startOffset="50%" text-anchor="middle">${b}</textPath></text>` +
    text(cx, cy + m.size * 0.36, m.size, m.lines[0] ?? '', { weight: 700, fill: ink, anchor: 'middle' }) +
    lines +
    `</g>`
  );
}

/** Red, white and blue airmail stripes around a box. */
function airmail(x: number, y: number, w: number, h: number, band = 18): string {
  const pid = id('a');
  const mid = id('m');
  return (
    `<defs><pattern id="${pid}" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="15" height="60" fill="${RED}"/><rect x="15" width="15" height="60" fill="${PAPER()}"/><rect x="30" width="15" height="60" fill="${S.accent}"/><rect x="45" width="15" height="60" fill="${PAPER()}"/></pattern>` +
    `<mask id="${mid}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/><rect x="${x + band}" y="${y + band}" width="${w - band * 2}" height="${h - band * 2}" fill="#000"/></mask></defs>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${pid})" mask="url(#${mid})"/>`
  );
}

type Front = { under: string; over: string; win: Win };
/** The picture side: white border, photo, and "Greetings from" + the place in white over a dark fade. */
function front(src: string | undefined, x: number, y: number, w: number, h: number, angle: number, kicker: string, title: string, o: { titleMax?: number; size?: number } = {}): Front {
  const b = Math.round(w * 0.028);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pw = w - b * 2;
  const ph = h - b * 2;
  const t = fit(title, pw - 90, o.size ?? Math.round(w * 0.105), o.titleMax ?? 2, { weight: 700 });
  const k = kicker ? handFit(kicker, pw - 90, Math.round(w * 0.055), 1) : null;
  const textH = blockH(t, 1.04) + (k ? k.size * 1.25 : 0);
  const fadeH = Math.min(ph, textH + 200);
  const ty = y + b + ph - 44 - blockH(t, 1.04);
  const overlay =
    fade(x + b, y + b + ph - fadeH, pw, fadeH, '#000', 0.66) +
    (k ? text(x + b + 44, ty - k.size * 0.42, k.size, k.lines[0] ?? '', { font: hand(), fill: '#fff' }) : '') +
    block(t, x + b + 44, ty, { weight: 700, fill: '#fff', lh: 1.04 }).svg;
  const g = (body: string) => `<g transform="rotate(${angle} ${cx} ${cy})">${body}</g>`;
  return {
    under: g(rect(x + 8, y + 14, w, h, '#000', 'fill-opacity="0.16"') + rect(x, y, w, h, PAPER()) + pic(src, x + b, y + b, pw, ph) + overlay),
    over: g(overlay),
    win: { x: x + b, y: y + b, w: pw, h: ph, rot: angle },
  };
}

/** The writing side: note on the left, stamp + postmark + address lines on the right. */
function back(x: number, y: number, w: number, h: number, angle: number, note: string, o: { stampSrc?: string; mark: [string, string, string]; to: string[]; noteSize?: number }): string {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pad = Math.round(w * 0.05);
  const split = x + w * 0.56;
  const sw = Math.round(w * 0.17);
  const sh = Math.round(sw * 1.2);
  const n = handFit(note, split - x - pad * 2, o.noteSize ?? Math.round(w * 0.05), Math.max(2, Math.floor((h - pad * 2) / ((o.noteSize ?? w * 0.05) * 1.25))), 20);
  const noteH = blockH(n, 1.25);
  let out = rect(x + 8, y + 14, w, h, '#000', 'fill-opacity="0.14"') + rect(x, y, w, h, PAPER());
  out += `<line x1="${split}" y1="${y + pad}" x2="${split}" y2="${y + h - pad}" stroke="${S.sub}" stroke-opacity="0.5" stroke-width="2"/>`;
  out += text(split + 14, y + pad + 14, Math.round(w * 0.018), 'POST CARD', { weight: 700, fill: S.sub, spacing: 4 });
  out += block(n, x + pad, y + Math.max(pad, (h - noteH) / 2), { font: hand(), weight: 400, lh: 1.25 }).svg;
  out += stamp(o.stampSrc, x + w - pad - sw, y + pad, sw, sh, 2);
  out += postmark(x + w - pad - sw - sw * 0.25, y + pad + sh * 0.72, sw * 0.52, o.mark[0], o.mark[1], o.mark[2]);
  const lineTop = y + pad + sh + Math.round(h * 0.12);
  const gap = Math.min(Math.round(h * 0.13), (y + h - pad - lineTop) / 3);
  for (let k = 0; k < 3; k++) {
    const ly = lineTop + gap * (k + 1);
    out += `<line x1="${split + 30}" y1="${ly}" x2="${x + w - pad}" y2="${ly}" stroke="${S.sub}" stroke-opacity="0.5" stroke-width="2"/>`;
    const line = o.to[k];
    if (line) {
      const f = handFit(line, x + w - pad - split - 40, Math.round(w * 0.042), 1, 16);
      out += text(split + 34, ly - 12, f.size, f.lines[0] ?? '', { font: hand(), fill: S.accent });
    }
  }
  return `<g transform="rotate(${angle} ${cx} ${cy})">${out}</g>`;
}

const markOf = (d: TripShareData): [string, string, string] => [d.cities[0] ?? 'Par avion', ticketDate(d.start) || 'Wish you were here', d.cities.length > 1 ? `${d.cities.length} cities` : 'getmethere'];
const tripNote = (d: TripShareData, next: boolean) => {
  const list = routeLine(d.cities, 4).replace(/ → /g, ', ');
  const when = d.when ? ` ${d.when}.` : '';
  return next ? `Counting down! ${d.days ? `${d.days} days of ` : ''}${list || d.title}.${when} Wish you were coming! x` : `Having the best time! ${d.days ? `${d.days} days, ` : ''}${list || d.title}.${when} Wish you were here! x`;
};
const homeLines = (d: TripShareData) => ['Everyone back home', d.link.replace('…', ''), ''];

/** A small serif heading with a handwritten line under it, centred. Returns where it ends. */
function heading(W: number, title: string, sub: string, i?: number, n?: number): { svg: string; bottom: number } {
  const t = fit(title, W - 220, 74, 1, { weight: 700 });
  const s = handFit(sub, W - 220, 40, 1);
  let out = block(t, W / 2, 78, { anchor: 'middle', weight: 700 }).svg + text(W / 2, 78 + blockH(t) + s.size + 4, s.size, s.lines[0] ?? '', { font: hand(), fill: S.accent, anchor: 'middle' });
  if (i !== undefined && n !== undefined) out += slideNo(i, n, W - 50, 60);
  return { svg: out, bottom: 78 + blockH(t) + s.size * 1.4 + 4 };
}

export const postcard: LookCards = {
  trip(d, p, next) {
    const { width: W, height: H } = STORY;
    const photos = tripPhotos(d);
    const w = 960;
    const fh = 760;
    const bh = 600;
    const gap = 70;
    const top = 150 + Math.max(0, (H - 150 - 80 - (fh + gap + bh)) / 2);
    const f = front(get(p, photos[0]), (W - w) / 2, top, w, fh, -2.5, next ? 'Next stop:' : 'Greetings from', d.cities.length === 1 ? d.cities[0] : d.title);
    return svg(
      STORY,
      brand(W / 2, 96, 32, { anchor: 'middle' }) +
        f.under +
        back((W - w) / 2, top + fh + gap, w, bh, 1.5, tripNote(d, next), { stampSrc: get(p, photos[1] ?? photos[0]), mark: markOf(d), to: homeLines(d) }),
    );
  },
  cover(d, p, n) {
    const { width: W, height: H } = POST;
    const w = 980;
    const below = handFit([kickerOf(d), d.when].filter(Boolean).join(' · ') || routeLine(d.cities), W - 160, 46, 2);
    const belowH = blockH(below, 1.2);
    const fh = Math.min(900, H - 80 - 60 - belowH - 50);
    const top = Math.max(60, (H - (fh + 50 + belowH)) / 2);
    const f = front(get(p, d.cover), (W - w) / 2, top, w, fh, -1.5, 'Greetings from', d.cities.length === 1 ? d.cities[0] : d.title, { titleMax: 3 });
    const sw = 150;
    return svg(
      POST,
      f.under +
        stamp(get(p, d.moments[0]?.photo ?? d.cover), W - 60 - sw, top - 20, sw, sw * 1.2, 6) +
        postmark(W - 60 - sw - 30, top + sw * 0.9, 84, markOf(d)[0], markOf(d)[1], markOf(d)[2], false) +
        block(below, W / 2, top + fh + 50, { font: hand(), weight: 400, anchor: 'middle', lh: 1.2 }).svg +
        brand(60, H - 30, 24) +
        slideNo(0, n, W - 50, H - 30),
    );
  },
  going(d, where, p) {
    const { width: W, height: H } = STORY;
    const w = 960;
    const fh = 860;
    const bh = 560;
    const gap = 70;
    const top = 150 + Math.max(0, (H - 150 - 60 - (fh + gap + bh)) / 2);
    const f = front(get(p, d.cover), (W - w) / 2, top, w, fh, -2, "We're going to", `${where}!`, { titleMax: 2 });
    const who = d.faces.length ? `Love, ${names(d.faces)}` : 'Love, us';
    const note = `Bags nearly packed!${d.when ? ` ${d.when}.` : ''}${d.days ? ` ${plural(d.days, 'day')} of ${routeLine(d.cities, 3).replace(/ → /g, ', ')}.` : ''} ${who}`;
    return svg(STORY, brand(W / 2, 96, 32, { anchor: 'middle' }) + f.under + back((W - w) / 2, top + fh + gap, w, bh, 1.5, note, { stampSrc: get(p, d.moments[0]?.photo ?? d.cover), mark: markOf(d), to: homeLines(d) }));
  },
  countdown(d, where, left, p) {
    const { width: W, height: H } = STORY;
    const w = 960;
    const num = left === 0 ? 'Today!' : String(left);
    const label = left === 0 ? `we're off to ${where}` : `${left === 1 ? 'day' : 'days'} until ${where}!`;
    const n = fit(num, w - 200, left === 0 ? 220 : 380, 1, { weight: 400, font: hand() });
    const l = handFit(label, w - 160, 76, 2);
    const fh = 620;
    const bh = 140 + blockH(n) + 30 + blockH(l, 1.15) + 140;
    const gap = 70;
    const top = 150 + Math.max(0, (H - 150 - 60 - (fh + gap + bh)) / 2);
    const f = front(get(p, d.cover), (W - w) / 2, top, w, fh, -2, 'Soon:', where, { titleMax: 1 });
    const by = top + fh + gap;
    const sw = 150;
    const card =
      rect((W - w) / 2 + 8, by + 14, w, bh, '#000', 'fill-opacity="0.14"') +
      rect((W - w) / 2, by, w, bh, PAPER()) +
      block(n, W / 2, by + 140, { font: hand(), weight: 400, anchor: 'middle', fill: S.accent }).svg +
      block(l, W / 2, by + 140 + blockH(n) + 30, { font: hand(), weight: 400, anchor: 'middle', lh: 1.15 }).svg +
      stamp(get(p, d.moments[0]?.photo ?? d.cover), (W + w) / 2 - 50 - sw, by - 40, sw, sw * 1.2, 5) +
      postmark((W - w) / 2 + 150, by + 20, 90, where, ticketDate(d.start) || 'Soon', 'getmethere', false);
    return svg(STORY, brand(W / 2, 96, 32, { anchor: 'middle' }) + f.under + `<g transform="rotate(1.2 ${W / 2} ${by + bh / 2})">${card}</g>`);
  },
  poll(question, options, voteAt, p) {
    const { width: W, height: H } = STORY;
    const opts = options.slice(0, 4);
    const q = fit(question, W - 140, 80, 3, { weight: 700 });
    const k = handFit('Help us pick! Which postcard do we send?', W - 140, 44, 1);
    let out = brand(W / 2, 90, 30, { anchor: 'middle' });
    out += text(W / 2, 190, k.size, k.lines[0] ?? '', { font: hand(), fill: S.accent, anchor: 'middle' });
    out += block(q, W / 2, 220, { anchor: 'middle', weight: 700, lh: 1.06 }).svg;
    const top = 220 + blockH(q, 1.06) + 60;
    const foot = 230;
    const area = H - foot - top;
    if (opts.length <= 2) {
      const h = Math.min(640, (area - 60) / Math.max(1, opts.length));
      const used = opts.length * h + 60 * (opts.length - 1);
      opts.forEach((o, i) => {
        const y = top + (area - used) / 2 + i * (h + 60);
        out += front(get(p, o.photo), 80, y, W - 160, h, i ? 2 : -2, o.sub ?? '', o.title, { size: 80 }).under;
        out += `<circle cx="${i ? W - 110 : 110}" cy="${y + 20}" r="54" fill="${S.accent}"/>` + text(i ? W - 110 : 110, y + 42, 60, LETTERS[i], { weight: 700, fill: '#fff', anchor: 'middle' });
      });
    } else {
      const cw = (W - 160 - 40) / 2;
      const ch = Math.min(560, (area - 50) / 2);
      opts.forEach((o, i) => {
        const x = 80 + (i % 2) * (cw + 40);
        const y = top + (area - ch * 2 - 50) / 2 + Math.floor(i / 2) * (ch + 50);
        out += front(get(p, o.photo), x, y, cw, ch, i % 2 ? 2 : -2, '', o.title, { size: 52, titleMax: 3 }).under;
        out += `<circle cx="${x + 40}" cy="${y + 30}" r="42" fill="${S.accent}"/>` + text(x + 40, y + 48, 48, LETTERS[i], { weight: 700, fill: '#fff', anchor: 'middle' });
      });
    }
    const v = fit(voteAt, W - 260, 44, 1, { weight: 700, min: 24 });
    out += rect(78, H - foot + 34, W - 140, 170, '#000', 'fill-opacity="0.12"') + rect(70, H - foot + 20, W - 140, 170, PAPER()) + airmail(70, H - foot + 20, W - 140, 170, 14);
    const lab = handFit('Vote at', 300, 42, 1);
    out += text(120, H - foot + 88, lab.size, lab.lines[0] ?? '', { font: hand(), fill: S.accent });
    out += text(120, H - foot + 150, v.size, v.lines[0] ?? '', { weight: 700 });
    return svg(STORY, out);
  },
  moments(d, p, i, n) {
    const { width: W, height: H } = POST;
    const h0 = heading(W, 'Best moments', 'a stamp for every day worth keeping', i, n);
    const picks = d.moments.slice(0, 4);
    const cols = picks.length <= 1 ? 1 : 2;
    const rows = Math.ceil(picks.length / cols) || 1;
    const capH = 110;
    const top = h0.bottom + 40;
    const cw = cols === 1 ? 520 : 400;
    const ch = Math.min(cw * 1.15, (H - top - 40 - rows * capH - 30 * (rows - 1)) / rows);
    const sw = Math.min(cw, ch / 1.15);
    const gx = cols === 1 ? 0 : (W - cols * sw) / 3;
    let out = h0.svg;
    picks.forEach((m, k) => {
      const x = cols === 1 ? (W - sw) / 2 : gx + (k % 2) * (sw + gx);
      const y = top + Math.floor(k / cols) * (sw * 1.15 + capH + 30);
      out += stamp(get(p, m.photo), x, y, sw, sw * 1.15, k % 2 ? 2.5 : -2.5, `D${m.day}`);
      const c = handFit(momentLine(m), sw, 34, 1);
      const t = fit(m.title, sw, 30, 1, { weight: 700, min: 18 });
      out += text(x + sw / 2, y + sw * 1.15 + 46, c.size, c.lines[0] ?? '', { font: hand(), fill: S.accent, anchor: 'middle' });
      out += text(x + sw / 2, y + sw * 1.15 + 88, t.size, t.lines[0] ?? '', { weight: 700, anchor: 'middle' });
    });
    return svg(POST, out);
  },
  stays(d, p, i, n) {
    const { width: W, height: H } = POST;
    const list = d.stays.slice(0, 5);
    const x = 60;
    const w = W - 120;
    const y = 120;
    const h = H - 200;
    let out = rect(x + 8, y + 14, w, h, '#000', 'fill-opacity="0.14"') + rect(x, y, w, h, PAPER()) + airmail(x, y, w, h, 22);
    out += slideNo(i, n, W - 60, 80);
    out += text(x + 70, y + 110, 30, 'PAR AVION · BY AIR MAIL', { weight: 700, fill: S.accent, spacing: 3, font: `Arial, sans-serif` });
    const sw = 120;
    list.slice(0, 3).forEach((s, k) => {
      out += stamp(get(p, s.photo), x + w - 70 - sw - k * (sw + 18), y + 60, sw, sw * 1.2, k % 2 ? -3 : 3);
    });
    out += postmark(x + w - 70 - sw * 2.2, y + 60 + sw * 1.1, 76, d.cities[0] ?? 'Par avion', ticketDate(d.start) || 'Stayed', `${list.length} ${list.length === 1 ? 'stay' : 'stays'}`, false);
    const t = fit('Where we stayed', w - 140, 64, 1, { weight: 700 });
    const ty = y + 60 + sw * 1.2 + 70;
    out += block(t, x + 70, ty, { weight: 700 }).svg;
    const rowTop = ty + blockH(t) + 30;
    const rowH = Math.min(150, (y + h - 60 - rowTop) / Math.max(1, list.length));
    list.forEach((s, k) => {
      const ry = rowTop + k * rowH;
      const nm = handFit(s.name, w - 160, Math.min(52, rowH * 0.42), 1, 22);
      const ln = fit(stayLine(s), w - 160, Math.min(30, rowH * 0.22), 1, { weight: 400, italic: true, min: 16 });
      out += text(x + 70, ry + nm.size, nm.size, nm.lines[0] ?? '', { font: hand() });
      out += text(x + 70, ry + nm.size + ln.size * 1.5, ln.size, ln.lines[0] ?? '', { italic: true, fill: S.sub });
      out += `<line x1="${x + 70}" y1="${ry + rowH - 14}" x2="${x + w - 70}" y2="${ry + rowH - 14}" stroke="${S.sub}" stroke-opacity="0.35" stroke-width="2"/>`;
    });
    return svg(POST, out + brand(W / 2, H - 34, 26, { anchor: 'middle' }));
  },
  stats(d, p, i, n) {
    const { width: W, height: H } = POST;
    const list = d.stats.slice(0, 5);
    const x = 60;
    const w = W - 120;
    const y = 110;
    const h = H - 190;
    const pad = 60;
    const sw = 150;
    let out = rect(x + 8, y + 14, w, h, '#000', 'fill-opacity="0.14"') + rect(x, y, w, h, PAPER());
    out += slideNo(i, n, W - 60, 74);
    out += stamp(get(p, d.cover), x + w - pad - sw, y + pad, sw, sw * 1.2, 3);
    out += postmark(x + w - pad - sw - 40, y + pad + sw, 80, d.cities[0] ?? 'Par avion', ticketDate(d.start) || 'Trip', 'in numbers');
    const dear = handFit('Dear everyone,', w - pad * 2 - sw - 120, 54, 1);
    out += text(x + pad, y + pad + dear.size, dear.size, dear.lines[0] ?? '', { font: hand() });
    const top = y + pad + sw * 1.2 + 60;
    const rowH = Math.min(150, (y + h - 150 - top) / Math.max(1, list.length));
    list.forEach((s, k) => {
      const ry = top + k * rowH;
      const v = fit(s.value, 260, rowH * 0.8, 1, { weight: 400, font: hand() });
      out += text(x + pad + 240, ry + rowH * 0.72, v.size, v.lines[0] ?? '', { font: hand(), fill: S.accent, anchor: 'end' });
      out += text(x + pad + 280, ry + rowH * 0.66, rowH * 0.36, s.label, { font: hand() });
    });
    const sign = handFit('Wish you were here! x', w - pad * 2, 50, 1);
    out += text(x + w - pad, y + h - pad, sign.size, sign.lines[0] ?? '', { font: hand(), anchor: 'end' });
    return svg(POST, out + brand(W / 2, H - 30, 24, { anchor: 'middle' }));
  },
  video: {
    enter: 'drop',
    intro(v, p) {
      const { width: W, height: H } = STORY;
      const d = v.data;
      const w = 960;
      const fh = 1000;
      const below = handFit([v.kicker, v.when].filter(Boolean).join(' · '), W - 160, 54, 2);
      const top = Math.max(150, (H - fh - 60 - blockH(below, 1.2)) / 2);
      const f = front(get(p, d.cover), (W - w) / 2, top, w, fh, -2, 'Greetings from', v.title, { titleMax: 3 });
      const rest = block(below, W / 2, top + fh + 60, { font: hand(), weight: 400, anchor: 'middle', lh: 1.2 }).svg + brand(W / 2, 110, 32, { anchor: 'middle' });
      return { under: svg(STORY, f.under + rest), win: f.win, photo: d.cover ?? undefined, over: svgClear(STORY, f.over) };
    },
    shot(s, n, _total, p) {
      const { width: W, height: H } = STORY;
      const w = 960;
      const fh = 1240;
      const cap = s.caption ? handFit(s.caption, W - 160, 58, 1) : null;
      const top = Math.max(150, (H - fh - (cap ? 120 : 0)) / 2);
      const angle = n % 2 ? 2 : -2;
      const f = front(get(p, s.photo), (W - w) / 2, top, w, fh, angle, '', s.title, { titleMax: 3 });
      const rest = cap ? text(W / 2, top + fh + 100, cap.size, cap.lines[0] ?? '', { font: hand(), fill: S.accent, anchor: 'middle' }) : '';
      return { under: svg(STORY, f.under + rest), win: f.win, photo: s.photo, over: svgClear(STORY, f.over) };
    },
    end(v, p) {
      const { width: W, height: H } = STORY;
      const d = v.data;
      const w = 980;
      const h = 880;
      const note = /plan/i.test(v.endLine) ? `${v.endLine}, free, at getmethere.travel! x` : `${v.endLine} Plan a trip like this, free, at getmethere.travel x`;
      return {
        under: svg(STORY, brand(W / 2, 110, 32, { anchor: 'middle' }) + back((W - w) / 2, (H - h) / 2, w, h, -1.5, note, { stampSrc: get(p, d.cover), mark: markOf(d), to: ['You!', 'getmethere.travel', ''], noteSize: 68 })),
      };
    },
  },
};

