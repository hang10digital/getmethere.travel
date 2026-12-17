import { POST, STORY, type CardSize, type TripShareData } from '../trip-share';
import {
  brand,
  fit,
  get,
  LETTERS,
  names,
  pic,
  plural,
  rect,
  S,
  svg,
  text,
  ticketDate,
  type LookCards,
  type Screen,
} from './kit';
import { plane } from './pass';

/**
 * DEPARTURES: a split-flap departures board. Every word is set one letter per flap (dark tiles with a hinge
 * line across the middle), headers in yellow, the trip's stops as rows of times, places and remarks, the
 * photo in a frame like a station screen. In the video each screen drops open like a flap.
 */

const TILE = '#1E2024';
const TILE_TOP = '#26292E';
const LED = () => S.accent;

/** One row of flaps: `n` tiles holding `body` (padded with blanks). */
function flaps(body: string, x: number, y: number, n: number, tw: number, th: number, o: { ink?: string; bg?: string; gap?: number } = {}): string {
  const gap = o.gap ?? Math.max(3, Math.round(tw * 0.1));
  const chars = [...body.toUpperCase()];
  const size = th * 0.66;
  let out = '';
  for (let k = 0; k < n; k++) {
    const cx = x + k * (tw + gap);
    const c = chars[k] ?? ' ';
    const r = Math.max(2, tw * 0.1);
    out += rect(cx, y, tw, th, o.bg ?? TILE, `rx="${r}"`) + rect(cx, y, tw, th / 2, o.bg ? o.bg : TILE_TOP, `rx="${r}"`);
    if (c.trim()) out += text(cx + tw / 2, y + th / 2 + size * 0.36, size, c, { anchor: 'middle', weight: 800, fill: o.ink ?? S.ink });
    out += rect(cx, y + th / 2 - 1, tw, 2, '#000', 'fill-opacity="0.7"');
  }
  return out;
}
/** Width of n flaps. */
const flapsW = (n: number, tw: number, gap = Math.max(3, Math.round(tw * 0.1))) => n * tw + (n - 1) * gap;

/**
 * Words broken into rows of flaps that fit `w`: the biggest flap size (down to `min`) that fits in `max`
 * rows. A word longer than a row is split; anything left at the smallest size ends with "…".
 */
function flapLines(body: string, w: number, maxTw: number, max: number, min = 26): { rows: string[]; tw: number; th: number; cols: number } {
  const words = body.toUpperCase().split(/\s+/).filter(Boolean);
  const wrap = (cols: number) => {
    const rows: string[] = [];
    let cur = '';
    for (let word of words) {
      while (word.length > cols) {
        if (cur) rows.push(cur);
        rows.push(word.slice(0, cols));
        word = word.slice(cols);
        cur = '';
      }
      const next = cur ? `${cur} ${word}` : word;
      if (next.length <= cols) cur = next;
      else {
        rows.push(cur);
        cur = word;
      }
    }
    if (cur) rows.push(cur);
    return rows;
  };
  for (let tw = maxTw; tw >= min; tw -= 2) {
    const gap = Math.max(3, Math.round(tw * 0.1));
    const cols = Math.floor((w + gap) / (tw + gap));
    const rows = wrap(cols);
    if (rows.length <= max) return { rows, tw, th: Math.round(tw * 1.4), cols };
  }
  const gap = Math.max(3, Math.round(min * 0.1));
  const cols = Math.floor((w + gap) / (min + gap));
  const rows = wrap(cols);
  const kept = rows.slice(0, max);
  if (rows.length > max) kept[max - 1] = `${kept[max - 1].slice(0, cols - 1)}…`;
  return { rows: kept, tw: min, th: Math.round(min * 1.4), cols };
}
function drawFlapLines(f: ReturnType<typeof flapLines>, x: number, y: number, o: { ink?: string; center?: number } = {}): { svg: string; h: number } {
  let out = '';
  f.rows.forEach((r, k) => {
    // Every row as wide as the board (blank flaps after the words), like a real board.
    out += flaps(r, x, y + k * (f.th + 10), f.cols, f.tw, f.th, { ink: o.ink });
  });
  return { svg: out, h: f.rows.length * (f.th + 10) - 10 };
}

/** The yellow header strip: a plane, the board's name, the brand on the right. */
function header(W: number, y: number, title: string, right = ''): string {
  const h = 92;
  return (
    rect(48, y, W - 96, h, LED(), 'rx="10"') +
    plane(100, y + h / 2, 44, S.onAccent, -30) +
    text(140, y + h / 2 + 16, 44, title.toUpperCase(), { weight: 800, fill: S.onAccent, spacing: 6 }) +
    (right ? text(W - 76, y + h / 2 + 12, 30, right.toUpperCase(), { weight: 800, fill: S.onAccent, anchor: 'end', spacing: 2 }) : brand(W - 76, y + h / 2 + 11, 28, { anchor: 'end', ink: S.onAccent, accent: '#7a5a00' }))
  );
}

/** Column labels in LED yellow. */
const colLabel = (x: number, y: number, body: string, anchor?: 'start' | 'end') => text(x, y, 20, body.toUpperCase(), { weight: 800, fill: LED(), spacing: 4, anchor });

/** The trip's stops as board rows: day, place (flaps), remark in yellow. */
function stopRows(d: TripShareData, x: number, y: number, w: number, max: number, tw = 34): { svg: string; h: number } {
  const stops = d.route.filter((s) => !s.home).slice(0, max);
  const list = stops.length ? stops : d.cities.slice(0, max).map((c) => ({ name: c, nights: 0, day: undefined as string | undefined }));
  const th = Math.round(tw * 1.4);
  const gap = Math.max(3, Math.round(tw * 0.1));
  const dayCols = 3;
  const remarkW = 190;
  const placeX = x + flapsW(dayCols, tw) + 30;
  const cols = Math.floor((x + w - remarkW - 20 - placeX + gap) / (tw + gap));
  let out = colLabel(x, y, 'Day') + colLabel(placeX, y, 'Destination') + colLabel(x + w, y, 'Remarks', 'end');
  list.forEach((s, k) => {
    const ry = y + 22 + k * (th + 14);
    const day = s.day && d.start ? Math.round((Date.parse(s.day) - Date.parse(d.start)) / 86400000) + 1 : k + 1;
    const name = s.name.split(',')[0].trim().toUpperCase();
    out += flaps(`D${String(day).padStart(2, '0')}`, x, ry, dayCols, tw, th);
    out += flaps(name.length > cols ? `${name.slice(0, cols - 1)}.` : name, placeX, ry, cols, tw, th);
    const remark = s.nights ? plural(s.nights, 'night') : k === 0 ? 'Boarding' : 'On time';
    out += text(x + w, ry + th / 2 + 10, 26, remark.toUpperCase(), { weight: 800, fill: LED(), anchor: 'end', spacing: 2 });
  });
  return { svg: out, h: 22 + list.length * (th + 14) };
}

type BoardOpts = { head: string; right?: string; photo?: string; label: string; title: string; maxRows?: number; rows?: (y: number) => { svg: string; h: number }; rowsH?: number; foot?: string };
/** A board filling the card: header, photo screen (takes the room left), the title in flaps, then rows. */
function board(size: CardSize, o: BoardOpts): Screen {
  const { width: W, height: H } = size;
  const tall = H > W * 1.5;
  const x = 48;
  const w = W - 96;
  const top = tall ? 70 : 40;
  const t = flapLines(o.title, w, tall ? 70 : 58, o.maxRows ?? 3);
  const titleH = t.rows.length * (t.th + 10) - 10;
  const footH = o.foot ? 60 : 0;
  const rowsH = o.rowsH ?? 0;
  const gaps = tall ? 50 : 30;
  const photoTop = top + 92 + gaps;
  const photoH = H - (tall ? 70 : 40) - footH - rowsH - (rowsH ? gaps : 0) - titleH - 40 - 26 - gaps - photoTop;
  let out = header(W, top, o.head, o.right);
  const win = { x, y: photoTop, w, h: Math.max(120, photoH), r: 14 };
  out += pic(o.photo, win.x, win.y, win.w, win.h, { r: 14 }) + rect(win.x, win.y, win.w, win.h, 'none', `rx="14" stroke="#2c2f35" stroke-width="6"`);
  let y = photoTop + win.h + gaps;
  out += colLabel(x, y + 18, o.label);
  y += 40;
  out += drawFlapLines(t, x, y).svg;
  y += titleH + gaps;
  if (o.rows) out += o.rows(y).svg;
  if (o.foot) out += text(W / 2, H - (tall ? 70 : 40), 26, o.foot.toUpperCase(), { anchor: 'middle', weight: 800, fill: S.sub, spacing: 4 });
  return { under: svg(size, out), win };
}

const stopsH = (n: number, tw = 34) => 22 + n * (Math.round(tw * 1.4) + 14);

export const flap: LookCards = {
  trip(d, p, next) {
    const n = Math.min(6, Math.max(1, d.route.filter((s) => !s.home).length || d.cities.length));
    return board(STORY, {
      head: 'Departures',
      right: ticketDate(d.start) || '',
      photo: get(p, d.cover),
      label: next ? 'Next trip' : 'Trip',
      title: d.title,
      rowsH: stopsH(n),
      rows: (y) => stopRows(d, 48, y, STORY.width - 96, n),
      foot: d.link.replace('…', ''),
    }).under;
  },
  cover(d, p, nSlides) {
    const n = Math.min(3, Math.max(1, d.cities.length));
    return board(POST, {
      head: 'Departures',
      right: `1/${nSlides}`,
      photo: get(p, d.cover),
      label: [d.when, d.days ? plural(d.days, 'day') : ''].filter(Boolean).join(' · ') || 'Trip',
      title: d.title,
      maxRows: 3,
      rowsH: stopsH(n, 30),
      rows: (y) => stopRows(d, 48, y, POST.width - 96, n, 30),
    }).under;
  },
  going(d, where, p) {
    const W = STORY.width;
    const who = d.faces.length ? names(d.faces) : 'Us';
    return board(STORY, {
      head: 'Now boarding',
      photo: get(p, d.cover),
      label: "We're going to",
      title: `${where}!`,
      maxRows: 2,
      rowsH: 230,
      rows: (y) => {
        const f = flapLines(who, W - 96, 40, 2, 24);
        return {
          svg: colLabel(48, y, 'Passengers') + drawFlapLines(f, 48, y + 22).svg + colLabel(48, y + 22 + f.rows.length * (f.th + 10) + 30, `Departs ${d.when || 'soon'}`),
          h: 230,
        };
      },
    }).under;
  },
  countdown(d, where, left, p) {
    const { width: W, height: H } = STORY;
    const num = left === 0 ? 'GO' : String(left);
    const tw = num.length <= 2 ? 260 : 200;
    const th = Math.round(tw * 1.3);
    const nw = flapsW(num.length, tw, 18);
    const top = 70;
    let out = header(W, top, 'Departures', ticketDate(d.start));
    const y0 = top + 92 + 70;
    out += flaps(num, (W - nw) / 2, y0, num.length, tw, th, { gap: 18 });
    const lab = left === 0 ? "WE'RE OFF" : left === 1 ? 'DAY TO GO' : 'DAYS TO GO';
    const lw = flapsW(lab.length, 50);
    out += flaps(lab, (W - lw) / 2, y0 + th + 40, lab.length, 50, 70, { ink: LED() });
    const y1 = y0 + th + 40 + 70 + 60;
    out += colLabel(48, y1, 'Destination');
    const f = flapLines(where, W - 96, 64, 2);
    const dst = drawFlapLines(f, 48, y1 + 22);
    out += dst.svg;
    const py = y1 + 22 + dst.h + 50;
    out += pic(get(p, d.cover), 48, py, W - 96, H - 120 - py, { r: 14 }) + rect(48, py, W - 96, H - 120 - py, 'none', `rx="14" stroke="#2c2f35" stroke-width="6"`);
    out += text(W / 2, H - 60, 26, (d.when || '').toUpperCase(), { anchor: 'middle', weight: 800, fill: S.sub, spacing: 4 });
    return svg(STORY, out);
  },
  poll(question, options, voteAt, p) {
    const { width: W, height: H } = STORY;
    const opts = options.slice(0, 4);
    let out = header(W, 70, 'Choose destination');
    const q = flapLines(question, W - 96, 50, 4, 26);
    const qd = drawFlapLines(q, 48, 70 + 92 + 60);
    out += colLabel(48, 70 + 92 + 46, 'Help us pick') + qd.svg;
    const top = 70 + 92 + 60 + qd.h + 60;
    const foot = 220;
    const rowH = Math.min(330, (H - foot - top) / opts.length);
    const y0 = top + (H - foot - top - rowH * opts.length) / 2;
    opts.forEach((o, k) => {
      const y = y0 + k * rowH;
      const ph = rowH - 40;
      out += flaps(LETTERS[k], 48, y + (ph - 84) / 2, 1, 60, 84, { ink: S.onAccent, bg: LED() });
      out += pic(get(p, o.photo), 136, y, ph * 1.2, ph, { r: 10 });
      const tx = 136 + ph * 1.2 + 30;
      const f = flapLines(o.title, W - 48 - tx, 36, 2, 20);
      const fh = f.rows.length * (f.th + 10) - 10 + (o.sub ? 44 : 0);
      out += drawFlapLines(f, tx, y + (ph - fh) / 2).svg;
      if (o.sub) out += text(tx, y + (ph - fh) / 2 + fh - 6, 24, o.sub.toUpperCase(), { weight: 800, fill: LED(), spacing: 2 });
    });
    const v = fit(voteAt.toUpperCase(), W - 96, 40, 1, { weight: 800, min: 18 });
    out += colLabel(48, H - 150, 'Vote at') + text(48, H - 96, v.size, v.lines[0] ?? '', { weight: 800, fill: S.ink, spacing: 1 });
    return svg(STORY, out);
  },
  moments(d, p, i, n) {
    const { width: W, height: H } = POST;
    const picks = d.moments.slice(0, 4);
    let out = header(W, 40, 'Arrivals', `${i + 1}/${n}`);
    const top = 40 + 92 + 40;
    const rowH = (H - 40 - top) / Math.max(1, picks.length);
    picks.forEach((m, k) => {
      const y = top + k * rowH;
      const ph = rowH - 26;
      out += pic(get(p, m.photo), 48, y, ph * 1.4, ph, { r: 10 });
      const tx = 48 + ph * 1.4 + 30;
      out += flaps(`D${String(m.day).padStart(2, '0')}`, tx, y + 4, 3, 30, 42);
      if (m.town) out += text(tx + flapsW(3, 30) + 20, y + 36, 24, m.town.toUpperCase(), { weight: 800, fill: LED(), spacing: 2 });
      const f = flapLines(m.title, W - 48 - tx, 30, 2, 16);
      out += drawFlapLines(f, tx, y + 62).svg;
    });
    return svg(POST, out);
  },
  stays(d, p, i, n) {
    const { width: W, height: H } = POST;
    const list = d.stays.slice(0, 4);
    let out = header(W, 40, 'Hotels', `${i + 1}/${n}`);
    const top = 40 + 92 + 40;
    const rowH = (H - 40 - top) / Math.max(1, list.length);
    list.forEach((s, k) => {
      const y = top + k * rowH;
      const ph = rowH - 26;
      out += pic(get(p, s.photo), 48, y, ph * 1.3, ph, { r: 10 });
      const tx = 48 + ph * 1.3 + 30;
      const f = flapLines(s.name, W - 48 - tx, 32, 2, 16);
      out += drawFlapLines(f, tx, y + 6).svg;
      out += text(tx, y + 6 + f.rows.length * (f.th + 10) + 36, 26, [s.town, s.nights ? plural(s.nights, 'night') : ''].filter(Boolean).join(' · ').toUpperCase(), { weight: 800, fill: LED(), spacing: 2 });
    });
    return svg(POST, out);
  },
  stats(d, _p, i, n) {
    const { width: W, height: H } = POST;
    const list = d.stats.slice(0, 5);
    let out = header(W, 40, 'The trip in numbers', `${i + 1}/${n}`);
    const top = 40 + 92 + 50;
    const rowH = (H - 90 - top) / Math.max(1, list.length);
    list.forEach((s, k) => {
      const y = top + k * rowH;
      const th = Math.min(130, rowH - 30);
      const tw = Math.round(th / 1.35);
      out += text(48, y + th / 2 + 14, 40, s.label.toUpperCase(), { weight: 800, fill: LED(), spacing: 4 });
      const cols = Math.max(2, s.value.length);
      out += flaps(s.value.padStart(cols, ' '), W - 48 - flapsW(cols, tw), y, cols, tw, th);
    });
    out += text(48, H - 44, 22, d.link.toUpperCase(), { weight: 800, fill: S.sub, spacing: 2 });
    return svg(POST, out);
  },
  video: {
    enter: 'flip',
    intro(v, p) {
      const d = v.data;
      const n = Math.min(4, Math.max(1, d.route.filter((s) => !s.home).length || d.cities.length));
      return { ...board(STORY, { head: 'Departures', right: ticketDate(d.start), photo: get(p, d.cover), label: v.kicker || 'Trip', title: v.title, rowsH: stopsH(n), rows: (y) => stopRows(d, 48, y, STORY.width - 96, n) }), photo: d.cover ?? undefined };
    },
    shot(s, n, total, p) {
      return { ...board(STORY, { head: 'Now arriving', right: `${n + 1}/${total}`, photo: get(p, s.photo), label: s.caption || 'Stop', title: s.title, maxRows: 2 }), photo: s.photo };
    },
    end(v) {
      const { width: W, height: H } = STORY;
      let out = header(W, 70, 'Final call');
      const a = flapLines(v.endLine, W - 96, 70, 3);
      const b = flapLines('Plan yours on', W - 96, 44, 1);
      const c = flapLines('getmethere.travel', W - 96, 56, 1);
      const hA = a.rows.length * (a.th + 10);
      const total = hA + 80 + b.th + 30 + c.th;
      let y = (H - total) / 2;
      out += drawFlapLines(a, 48, y).svg;
      y += hA + 80;
      out += drawFlapLines(b, 48, y, { ink: LED() }).svg;
      y += b.th + 30;
      out += drawFlapLines(c, 48, y).svg;
      return { under: svg(STORY, out) };
    },
  },
};
