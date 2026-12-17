import { POST, STORY, type CardSize, type TripShareData } from '../trip-share';
import {
  barcode,
  block,
  blockH,
  fade,
  fit,
  get,
  kickerOf,
  LETTERS,
  monthYear,
  names,
  pic,
  plural,
  rect,
  S,
  svg,
  svgClear,
  text,
  width,
  type LookCards,
  type Screen,
} from './kit';

/**
 * MAGAZINE: a glossy travel magazine. The cover is the photo full bleed with a huge serif masthead, an issue
 * line, cover lines down the left for each stop, the trip as the cover story at the bottom and a barcode.
 * Inside pages are white: a contents page (moments), a feature (stays), "by the numbers", readers' choice.
 */

const PAGE = '#FAF8F4';
const INK = '#141414';
const RED = () => S.accent;
const sans = () => S.font2 ?? 'Helvetica, Arial, sans-serif';

/** Small spaced sans capitals. */
const caps = (x: number, y: number, size: number, body: string, fill: string, anchor?: 'start' | 'middle' | 'end', weight = 700) =>
  text(x, y, size, body.toUpperCase(), { font: sans(), weight, fill, spacing: size * 0.18, anchor });

/** The masthead: "getmethere" set huge across the top, ".travel" tucked under its end. */
function masthead(W: number, y: number, ink: string, size = 210): { svg: string; bottom: number } {
  const m = fit('getmethere', W - 100, size, 1, { weight: 700, min: 60 });
  const w = width('getmethere', m.size, 700);
  const x = (W - w) / 2;
  return {
    svg: text(x, y + m.size * 0.74, m.size, 'getmethere', { weight: 700, fill: ink, spacing: -m.size * 0.01 }) + caps(x + w, y + m.size * 0.74 + 36, 26, '.travel', RED(), 'end', 800),
    bottom: y + m.size * 0.74 + 36,
  };
}

type CoverOpts = { photo?: string; issue: string; lines: { kicker: string; title: string }[]; kicker: string; title: string; deck: string; badge?: string; big?: string };
/** A whole cover. Returns everything over the photo separately (for video). */
function cover(size: CardSize, o: CoverOpts): Screen {
  const { width: W, height: H } = size;
  const tall = H > W * 1.5;
  const pad = tall ? 64 : 52;
  const mh = masthead(W, tall ? 70 : 44, '#fff', tall ? 230 : 190);
  let over = fade(0, 0, W, mh.bottom + 160, '#000', 0, 0.55) + mh.svg;
  over += `<line x1="${pad}" y1="${mh.bottom + 28}" x2="${W - pad}" y2="${mh.bottom + 28}" stroke="#fff" stroke-opacity="0.6" stroke-width="2"/>`;
  over += caps(pad, mh.bottom + 66, tall ? 24 : 20, o.issue, '#fff');
  // The cover story at the bottom, measured first so everything above fits; clear of the barcode box.
  const bw = tall ? 190 : 160;
  const bh = tall ? 120 : 100;
  const t = fit(o.title, W - pad * 2 - bw - 30, tall ? 124 : 96, 3, { weight: 700, min: 40 });
  const dk = fit(o.deck, W - pad * 2 - bw - 30, tall ? 34 : 28, 2, { weight: 400, italic: true, min: 20 });
  const bottomH = (tall ? 30 : 26) + 22 + blockH(t, 1.02) + 26 + blockH(dk, 1.25);
  const by = H - pad - bottomH;
  over = fade(0, by - 360, W, H - by + 360, '#000', 0.82) + over;
  over += caps(pad, by + (tall ? 26 : 22), tall ? 30 : 26, o.kicker, RED(), undefined, 800);
  over += block(t, pad, by + (tall ? 30 : 26) + 22, { weight: 700, fill: '#fff', lh: 1.02 }).svg;
  over += block(dk, pad, by + (tall ? 30 : 26) + 22 + blockH(t, 1.02) + 26, { weight: 400, italic: true, fill: '#fff', lh: 1.25 }).svg;
  // Cover lines down the left, between the issue line and the story.
  const top = mh.bottom + (tall ? 150 : 110);
  const room = by - 60 - top;
  const per = tall ? 150 : 118;
  const lines = o.lines.slice(0, Math.max(0, Math.floor(room / per)));
  const colW = W * 0.46;
  lines.forEach((l, k) => {
    const y = top + k * per;
    const tt = fit(l.title, colW, tall ? 58 : 46, 1, { weight: 700, min: 26 });
    over += caps(pad, y + 22, tall ? 22 : 18, l.kicker, RED(), undefined, 800);
    over += text(pad, y + 30 + tt.size * 0.9, tt.size, tt.lines[0] ?? '', { weight: 700, fill: '#fff' });
  });
  if (o.big) {
    const b = fit(o.big, W * 0.5, tall ? 420 : 320, 1, { weight: 700 });
    over += text(W - pad, top + b.size * 0.78, b.size, b.lines[0] ?? '', { weight: 700, fill: '#fff', anchor: 'end' });
  }
  if (o.badge) {
    const r = tall ? 108 : 88;
    const cx = W - pad - r;
    const cy = mh.bottom + (tall ? 130 : 110) + r + (o.big ? (tall ? 360 : 260) : 0);
    const bf = fit(o.badge.toUpperCase(), r * 1.5, tall ? 34 : 28, 2, { weight: 800, font: sans(), min: 14 });
    over += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${RED()}"/>` + block(bf, cx, cy - blockH(bf, 1.05) / 2, { anchor: 'middle', weight: 800, fill: '#fff', font: sans(), lh: 1.05 }).svg;
  }
  // Barcode box bottom right.
  const bx = W - pad - bw;
  const bY = H - pad - bh;
  over += rect(bx, bY, bw, bh, '#fff') + barcode(bx + 14, bY + 12, bw - 28, bh - 46, o.title, INK) + text(bx + 14, bY + bh - 12, 18, 'FREE TO PLAN', { font: sans(), weight: 700, fill: INK, spacing: 2 });
  const photo = pic(o.photo, 0, 0, W, H);
  return { under: svg(size, photo + over, '#111'), win: { x: 0, y: 0, w: W, h: H }, over: svgClear(size, over) };
}

const coverLines = (d: TripShareData) => {
  const days = d.route.filter((s) => !s.home);
  return d.cities.map((c) => {
    const s = days.find((r) => r.name.split(',')[0].trim() === c);
    return { kicker: s?.nights ? plural(s.nights, 'night') : 'Inside', title: c };
  });
};
const issue = (d: TripShareData) => ['The trip issue', monthYear(d.start), d.days ? plural(d.days, 'day') : ''].filter(Boolean).join(' · ');

/** An inside page's header: red rule, small section name, page number. */
function pageHead(W: number, section: string, title: string, i: number, n: number): { svg: string; bottom: number } {
  const t = fit(title, W - 140, 104, 2, { weight: 700, min: 50 });
  return {
    svg:
      rect(70, 70, W - 140, 6, RED()) +
      caps(70, 118, 22, section, RED(), undefined, 800) +
      caps(W - 70, 118, 22, `getmethere · ${i + 1}`, '#777', 'end') +
      block(t, 70, 150, { weight: 700, fill: INK, lh: 1.02 }).svg,
    bottom: 150 + blockH(t, 1.02),
  };
}

export const magazine: LookCards = {
  trip(d, p, next) {
    return cover(STORY, { photo: get(p, d.cover), issue: issue(d), lines: coverLines(d), kicker: next ? 'Coming soon' : 'Cover story', title: d.title, deck: [d.when, kickerOf(d)].filter(Boolean).join(' · ') }).under;
  },
  cover(d, p, n) {
    return cover(POST, { photo: get(p, d.cover), issue: `${issue(d)} · 1/${n}`, lines: coverLines(d), kicker: 'Cover story', title: d.title, deck: [d.when, kickerOf(d)].filter(Boolean).join(' · ') }).under;
  },
  going(d, where, p) {
    return cover(STORY, {
      photo: get(p, d.cover),
      issue: issue(d),
      lines: coverLines(d),
      kicker: 'Exclusive',
      title: `We're going to ${where}!`,
      deck: [d.when, d.faces.length ? `With ${names(d.faces)}` : ''].filter(Boolean).join(' · '),
      badge: 'Just booked',
    }).under;
  },
  countdown(d, where, left, p) {
    return cover(STORY, {
      photo: get(p, d.cover),
      issue: issue(d),
      lines: [],
      kicker: left === 0 ? 'Out today' : 'Coming soon',
      title: left === 0 ? `We're off to ${where}` : `${left === 1 ? 'Day' : 'Days'} until ${where}`,
      deck: d.when || kickerOf(d),
      big: left === 0 ? 'Now' : String(left),
    }).under;
  },
  poll(question, options, voteAt, p) {
    const { width: W, height: H } = STORY;
    const opts = options.slice(0, 4);
    const h0 = pageHead(W, "Readers' choice", question, 0, 1);
    let out = h0.svg;
    const top = h0.bottom + 60;
    const foot = 220;
    const two = opts.length <= 2;
    const cols = two ? 1 : 2;
    const rows = Math.ceil(opts.length / cols);
    const gap = 40;
    const cw = (W - 140 - gap * (cols - 1)) / cols;
    const ch = (H - foot - top - gap * (rows - 1)) / rows;
    opts.forEach((o, k) => {
      const x = 70 + (k % cols) * (cw + gap);
      const y = top + Math.floor(k / cols) * (ch + gap);
      const t = fit(o.title, cw - 90, two ? 64 : 44, 2, { weight: 700, min: 24 });
      const capH = blockH(t, 1.05) + (o.sub ? 44 : 0) + 30;
      out += pic(get(p, o.photo), x, y, cw, ch - capH);
      out += text(x, y + ch - capH + 30 + t.size * 0.8, t.size * 1.1, LETTERS[k], { weight: 700, fill: RED(), italic: true });
      out += block(t, x + 70, y + ch - capH + 30, { weight: 700, fill: INK, lh: 1.05 }).svg;
      if (o.sub) out += text(x + 70, y + ch - 8, 28, o.sub, { italic: true, fill: '#666' });
    });
    const v = fit(voteAt, W - 140, 46, 1, { weight: 700, min: 22 });
    out += rect(70, H - foot + 50, W - 140, 2, INK) + caps(70, H - foot + 100, 22, 'Cast your vote', RED(), undefined, 800) + text(70, H - foot + 160, v.size, v.lines[0] ?? '', { weight: 700, fill: INK });
    return svg(STORY, out, PAGE);
  },
  moments(d, p, i, n) {
    const { width: W, height: H } = POST;
    const h0 = pageHead(W, 'Inside this issue', 'Contents', i, n);
    const picks = d.moments.slice(0, 5);
    const top = h0.bottom + 40;
    const rowH = Math.min(230, (H - 60 - top) / Math.max(1, picks.length));
    let out = h0.svg;
    picks.forEach((m, k) => {
      const y = top + k * rowH;
      const ph = rowH - 30;
      const pw = ph * 1.3;
      out += `<line x1="70" y1="${y}" x2="${W - 70}" y2="${y}" stroke="${INK}" stroke-opacity="0.18" stroke-width="2"/>`;
      out += text(70, y + 15 + Math.min(96, ph * 0.7), Math.min(96, ph * 0.7), String(m.day).padStart(2, '0'), { weight: 700, fill: RED() });
      const tw = W - 70 - pw - 40 - 230;
      const t = fit(m.title, tw, Math.min(50, ph * 0.3), 2, { weight: 700, min: 22 });
      const th = blockH(t, 1.05) + 36;
      out += block(t, 230, y + 15 + (ph - th) / 2, { weight: 700, fill: INK, lh: 1.05 }).svg;
      out += caps(230, y + 15 + (ph - th) / 2 + th, 18, `Day ${m.day}${m.town ? ` · ${m.town}` : ''}`, '#777');
      out += pic(get(p, m.photo), W - 70 - pw, y + 15, pw, ph);
    });
    return svg(POST, out, PAGE);
  },
  stays(d, p, i, n) {
    const { width: W, height: H } = POST;
    const h0 = pageHead(W, 'The feature', 'Where we stayed', i, n);
    const list = d.stays.slice(0, 4);
    const top = h0.bottom + 40;
    const ph = Math.round((H - top) * 0.46);
    let out = h0.svg + pic(get(p, list[0]?.photo), 70, top, W - 140, ph);
    if (list[0]) out += rect(70, top + ph - 56, Math.min(W - 140, width(list[0].name, 24, 400, 0, true) + 60), 56, PAGE) + text(100, top + ph - 18, 24, list[0].name, { italic: true, fill: INK });
    const cols = Math.min(2, list.length) || 1;
    const cw = (W - 140 - 50 * (cols - 1)) / cols;
    const ty = top + ph + 50;
    list.forEach((s, k) => {
      const x = 70 + (k % cols) * (cw + 50);
      const rowsH = (H - 60 - ty) / Math.ceil(list.length / cols);
      const y = ty + Math.floor(k / cols) * rowsH;
      const t = fit(s.name, cw - 80, 40, 2, { weight: 700, min: 20 });
      out += text(x, y + 56, 64, String(k + 1), { weight: 700, fill: RED() });
      out += block(t, x + 70, y + 12, { weight: 700, fill: INK, lh: 1.05 }).svg;
      out += text(x + 70, y + 12 + blockH(t, 1.05) + 34, 26, [s.town, s.nights ? plural(s.nights, 'night') : ''].filter(Boolean).join(', '), { italic: true, fill: '#666' });
    });
    return svg(POST, out, PAGE);
  },
  stats(d, _p, i, n) {
    const { width: W, height: H } = POST;
    const h0 = pageHead(W, 'Data', 'By the numbers', i, n);
    const list = d.stats.slice(0, 6);
    const top = h0.bottom + 40;
    const rows = Math.ceil(list.length / 2);
    const rowH = (H - 110 - top) / Math.max(1, rows);
    const cw = (W - 140 - 60) / 2;
    let out = h0.svg;
    list.forEach((s, k) => {
      const x = 70 + (k % 2) * (cw + 60);
      const y = top + Math.floor(k / 2) * rowH;
      out += `<line x1="${x}" y1="${y}" x2="${x + cw}" y2="${y}" stroke="${INK}" stroke-width="3"/>`;
      const v = fit(s.value, cw, Math.min(170, rowH * 0.66), 1, { weight: 700 });
      out += text(x, y + 20 + v.size * 0.8, v.size, v.lines[0] ?? '', { weight: 700, fill: RED() });
      out += text(x, y + 20 + v.size * 0.8 + 46, 34, s.label, { italic: true, fill: INK });
    });
    out += caps(70, H - 60, 20, d.link, '#777');
    return svg(POST, out, PAGE);
  },
  video: {
    enter: 'wipe',
    intro(v, p) {
      const d = v.data;
      return { ...cover(STORY, { photo: get(p, d.cover), issue: issue(d), lines: coverLines(d), kicker: v.kicker || 'Cover story', title: v.title, deck: v.when || kickerOf(d) }), photo: d.cover ?? undefined };
    },
    shot(s, n, total, p) {
      const c = cover(STORY, { photo: get(p, s.photo), issue: `Page ${n + 2} of ${total + 2}`, lines: [], kicker: s.caption || 'Inside', title: s.title, deck: '' });
      return { ...c, photo: s.photo };
    },
    end(v) {
      const { width: W, height: H } = STORY;
      const mh = masthead(W, 120, INK);
      const t = fit(v.endLine, W - 140, 120, 3, { weight: 700, min: 50 });
      const g = fit(`Plan a trip like ${v.title}`, W - 140, 40, 3, { weight: 400, italic: true, min: 24 });
      const groupH = blockH(t, 1.02) + 40 + blockH(g, 1.2);
      const y = (H - groupH) / 2;
      return {
        under: svg(
          STORY,
          mh.svg +
            rect(70, mh.bottom + 30, W - 140, 6, RED()) +
            caps(70, y - 40, 26, 'Next issue', RED(), undefined, 800) +
            block(t, 70, y, { weight: 700, fill: INK, lh: 1.02 }).svg +
            block(g, 70, y + blockH(t, 1.02) + 40, { weight: 400, italic: true, fill: '#555', lh: 1.2 }).svg +
            rect(70, H - 260, W - 140, 2, INK) +
            caps(70, H - 200, 26, 'Free on', '#777') +
            text(70, H - 130, 60, 'getmethere.travel', { weight: 700, fill: INK }),
          PAGE,
        ),
      };
    },
  },
};
