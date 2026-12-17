import { POST, routeLine, STORY, type CardSize, type TripShareData } from '../trip-share';
import {
  barcode,
  blockH,
  block,
  brand,
  fit,
  fromTo,
  get,
  kickerOf,
  LETTERS,
  momentLine,
  names,
  pic,
  placeCode,
  plural,
  rect,
  S,
  slideNo,
  svg,
  text,
  ticketDate,
  type LookCards,
  type Win,
} from './kit';

/**
 * BOARDING PASS: the trip as a ticket. A navy header band, the photo, big route codes with a plane between,
 * the trip as the flight, a grid of fields (date, days, travellers), a perforated tear line and a stub with a
 * barcode. Moments are boarding stubs, stays are luggage tags, the numbers are a flight itinerary.
 */

const NAVY = () => S.ink;
const PAPER = () => S.frame ?? '#fff';

/** A small plane pointing right, centred on cx, cy. */
export function plane(cx: number, cy: number, size: number, fill: string, angle = 0): string {
  const k = size / 24;
  return `<g transform="translate(${cx - 12 * k} ${cy - 12 * k}) rotate(${angle} ${12 * k} ${12 * k}) scale(${k})"><path d="M1.5 13.6 L1.5 10.4 L8.6 10.4 L4.6 2.6 L7.6 2.6 L14.2 10.4 L20 10.4 C23 10.4 23 13.6 20 13.6 L14.2 13.6 L7.6 21.4 L4.6 21.4 L8.6 13.6 Z" fill="${fill}"/></g>`;
}

/** Label over value, the label small and spaced, the value fitted to the column. */
function field(x: number, y: number, w: number, label: string, value: string, size = 40, fill = NAVY()): string {
  const v = fit(value.toUpperCase(), w - 10, size, 1, { weight: 800, min: 20 });
  return text(x, y, 21, label.toUpperCase(), { weight: 700, fill: S.sub, spacing: 3 }) + text(x, y + 14 + v.size, v.size, v.lines[0] ?? '', { weight: 800, fill });
}
const fieldH = 14 + 40 + 16;

/** The perforated tear line across a ticket at y: notches cut from each side and a dashed line. */
function tear(x: number, y: number, w: number, r = 24): string {
  return (
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${S.bg}"/><circle cx="${x + w}" cy="${y}" r="${r}" fill="${S.bg}"/>` +
    `<line x1="${x + r + 14}" y1="${y}" x2="${x + w - r - 14}" y2="${y}" stroke="${S.sub}" stroke-width="3" stroke-dasharray="4 12" stroke-linecap="round"/>`
  );
}

type TicketOpts = {
  header: string;
  photo?: string;
  /** Route codes row; leave out for a big number instead. */
  from?: string;
  to?: string;
  via?: string;
  big?: { value: string; label: string };
  titleLabel: string;
  title: string;
  fields: [string, string][];
  stub: { left: string; right: string; seed: string };
  slide?: { i: number; n: number };
  /** Most the photo may take (story covers keep room for the page around it). */
  maxPhoto?: number;
};

/** A whole boarding pass filling the card. Returns the SVG and where its photo is (for video). */
function ticket(size: CardSize, o: TicketOpts): { svg: string; win: Win } {
  const { width: W, height: H } = size;
  const tall = H > W * 1.5;
  const m = tall ? 56 : 44;
  const x = m;
  const w = W - m * 2;
  const top = tall ? 72 : 44;
  const bottom = H - (tall ? 72 : 44);
  const pad = tall ? 52 : 44;
  const hb = tall ? 100 : 84;
  // Measure everything under the photo first.
  const codeSize = tall ? 150 : 124;
  const codes = !!o.big || !!o.from;
  const codesH = !codes ? -(tall ? 44 : 30) : o.big ? (tall ? 270 : 220) : 21 + 18 + codeSize * 0.78 + 20 + 30 + 10;
  const t = fit(o.title.toUpperCase(), w - pad * 2, tall ? 80 : 66, 3, { weight: 800, min: 34 });
  const titleH = 21 + 22 + blockH(t, 1.06);
  const rows = Math.ceil(o.fields.length / 3);
  const fieldsH = rows ? rows * (fieldH + 26) : -(tall ? 44 : 30);
  const stubH = tall ? 250 : 170;
  const gaps = tall ? 44 * 4 : 30 * 4;
  const below = codesH + titleH + fieldsH + stubH + gaps;
  const ph = Math.max(tall ? 360 : 220, Math.min(o.maxPhoto ?? 9999, bottom - top - hb - below));
  // Ticket height follows its contents; centred on the card.
  const th = hb + ph + below;
  const y0 = Math.round(top + Math.max(0, (bottom - top - th) / 2));
  let out = rect(x + 10, y0 + 16, w, th, '#000', `fill-opacity="0.12" rx="28"`);
  out += rect(x, y0, w, th, PAPER(), 'rx="28"');
  // Header band (rounded at the top only).
  out += `<path d="M${x} ${y0 + hb} L${x} ${y0 + 28} Q${x} ${y0} ${x + 28} ${y0} L${x + w - 28} ${y0} Q${x + w} ${y0} ${x + w} ${y0 + 28} L${x + w} ${y0 + hb} Z" fill="${NAVY()}"/>`;
  out += plane(x + pad + 16, y0 + hb / 2, tall ? 40 : 34, S.accent, -20);
  out += text(x + pad + 52, y0 + hb / 2 + 11, tall ? 30 : 26, o.header.toUpperCase(), { weight: 800, fill: '#fff', spacing: 4 });
  out += brand(x + w - pad, y0 + hb / 2 + 10, tall ? 28 : 24, { anchor: 'end', ink: '#fff', accent: '#ff8a98' });
  const win: Win = { x, y: y0 + hb, w, h: ph };
  out += pic(o.photo, x, y0 + hb, w, ph);
  if (o.slide) out += rect(x + w - 150, y0 + hb + 24, 120, 50, NAVY(), 'rx="25" fill-opacity="0.85"') + text(x + w - 90, y0 + hb + 58, 24, `${o.slide.i + 1} / ${o.slide.n}`, { anchor: 'middle', weight: 800, fill: '#fff', spacing: 2 });
  let y = y0 + hb + ph + (tall ? 44 : 30);
  if (!codes) {
    // No route row (a photo stop in the reel).
  } else if (o.big) {
    const b = fit(o.big.value, w - pad * 2, tall ? 230 : 180, 1, { weight: 800 });
    out += text(x + pad, y + b.size * 0.8, b.size, b.lines[0], { weight: 800, fill: S.accent });
    out += text(x + pad, y + codesH - 14, tall ? 34 : 30, o.big.label.toUpperCase(), { weight: 800, spacing: 4 });
  } else {
    const fc = placeCode(o.from ?? '');
    const tc = placeCode(o.to ?? '');
    const cw = (w - pad * 2) / 2;
    out += text(x + pad, y + 21, 21, 'FROM', { weight: 700, fill: S.sub, spacing: 3 });
    out += text(x + w - pad, y + 21, 21, 'TO', { weight: 700, fill: S.sub, spacing: 3, anchor: 'end' });
    const cy = y + 39 + codeSize * 0.78;
    out += text(x + pad, cy, codeSize, fc, { weight: 800 });
    out += text(x + w - pad, cy, codeSize, tc, { weight: 800, anchor: 'end' });
    out += `<line x1="${x + w / 2 - 110}" y1="${cy - codeSize * 0.36}" x2="${x + w / 2 + 110}" y2="${cy - codeSize * 0.36}" stroke="${S.sub}" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>`;
    out += `<circle cx="${x + w / 2}" cy="${cy - codeSize * 0.36}" r="${tall ? 40 : 34}" fill="${S.accent}"/>` + plane(x + w / 2, cy - codeSize * 0.36, tall ? 44 : 38, '#fff');
    const fn = fit(o.from ?? '', cw - 20, 28, 1, { weight: 600, min: 18 });
    const tn = fit(o.to ?? '', cw - 20, 28, 1, { weight: 600, min: 18 });
    out += text(x + pad, cy + 44, fn.size, fn.lines[0] ?? '', { weight: 600, fill: S.sub });
    out += text(x + w - pad, cy + 44, tn.size, tn.lines[0] ?? '', { weight: 600, fill: S.sub, anchor: 'end' });
    if (o.via) {
      const v = fit(o.via, w - pad * 2 - 2 * 260, 22, 1, { weight: 700, min: 14 });
      out += text(x + w / 2, cy + 44, v.size, v.lines[0] ?? '', { weight: 700, fill: S.accent, anchor: 'middle', spacing: 1 });
    }
  }
  y += codesH + (tall ? 44 : 30);
  out += text(x + pad, y + 21, 21, o.titleLabel.toUpperCase(), { weight: 700, fill: S.sub, spacing: 3 });
  out += block(t, x + pad, y + 43, { weight: 800, lh: 1.06 }).svg;
  y += titleH + (tall ? 44 : 30);
  const colW = (w - pad * 2) / 3;
  o.fields.forEach(([label, value], k) => {
    out += field(x + pad + (k % 3) * colW, y + Math.floor(k / 3) * (fieldH + 26) + 21, colW, label, value, tall ? 40 : 34);
  });
  y += fieldsH + (tall ? 22 : 15);
  out += tear(x, y, w);
  // Stub: barcode on the left, the brand and link on the right.
  const sy = y + (tall ? 40 : 26);
  const sh = stubH - (tall ? 70 : 46);
  out += barcode(x + pad, sy, w * 0.42, sh - 34, o.stub.seed);
  out += text(x + pad, sy + sh, 18, o.stub.seed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 18).padEnd(18, '0'), { font: S.font2, fill: S.sub, spacing: 4 });
  const rx = x + w - pad;
  const l = fit(o.stub.left, w * 0.45, tall ? 34 : 28, 2, { weight: 800, min: 20 });
  out += block(l, rx, sy, { weight: 800, anchor: 'end' }).svg;
  out += text(rx, sy + sh, tall ? 24 : 20, o.stub.right, { anchor: 'end', fill: S.sub, weight: 600 });
  return { svg: out, win };
}

const tripFields = (d: TripShareData): [string, string][] => {
  const f: [string, string][] = [];
  f.push(['Date', ticketDate(d.start) || d.when || 'Soon']);
  if (d.days) f.push(['Days', String(d.days)]);
  f.push([d.cities.length === 1 ? 'City' : 'Cities', String(d.cities.length || 1)]);
  if (d.faces.length) f.push(['Travellers', d.faces.length === 1 ? names(d.faces) : `${d.faces[0].name.split(' ')[0]} +${d.faces.length - 1}`]);
  f.push(['Gate', 'GMT']);
  f.push(['Seat', 'Window']);
  return f.slice(0, 6);
};
const via = (d: TripShareData) => {
  const v = fromTo(d).via;
  return v.length ? `VIA ${routeLine(v, 3).toUpperCase().replace(/ → /g, ' · ')}` : '';
};
const stub = (d: TripShareData, left: string) => ({ left, right: d.link.replace('…', ''), seed: d.tripId || d.title });

/** A boarding stub: photo on the left, tear line, words on the right. */
function stubRow(src: string | undefined, x: number, y: number, w: number, h: number, kicker: string, title: string, code: string): string {
  const pw = Math.round(h * 1.15);
  let out = rect(x + 6, y + 10, w, h, '#000', 'fill-opacity="0.1" rx="20"') + rect(x, y, w, h, PAPER(), 'rx="20"');
  out += pic(src, x, y, pw, h, { r: 20 }) + rect(x + pw - 20, y, 20, h, PAPER()) + pic(src, x, y, pw - 10, h, { r: 20 });
  // A tear line down between the photo and the words.
  out += `<circle cx="${x + pw}" cy="${y}" r="16" fill="${S.bg}"/><circle cx="${x + pw}" cy="${y + h}" r="16" fill="${S.bg}"/>`;
  out += `<line x1="${x + pw}" y1="${y + 24}" x2="${x + pw}" y2="${y + h - 24}" stroke="${S.sub}" stroke-width="3" stroke-dasharray="3 10" stroke-linecap="round"/>`;
  const tx = x + pw + 34;
  const tw = w - pw - 34 - 30 - 110;
  const t = fit(title.toUpperCase(), tw, 38, 2, { weight: 800, min: 22 });
  const k = fit(kicker.toUpperCase(), tw, 21, 1, { weight: 700, min: 14 });
  const th = 21 + 14 + blockH(t, 1.06);
  const ty = y + (h - th) / 2;
  out += text(tx, ty + 21, k.size, k.lines[0] ?? '', { weight: 700, fill: S.accent, spacing: 3 });
  out += block(t, tx, ty + 35, { weight: 800, lh: 1.06 }).svg;
  out += text(x + w - 30, y + h / 2 + 18, 50, code, { weight: 800, anchor: 'end', fill: S.panel });
  return out;
}

/** A luggage tag lying on its side: notched end with hole and string on the left, wide photo, then name and nights. */
function sideTag(src: string | undefined, x: number, y: number, w: number, h: number, angle: number, name: string, line: string): string {
  const pw = Math.round(Math.min((h - 40) * 1.5, w * 0.48));
  const px = x + 84;
  const tx = px + pw + 34;
  const tw = x + w - 30 - tx;
  const t = fit(name.toUpperCase(), tw, 40, 3, { weight: 800, min: 22 });
  const l = fit(line.toUpperCase(), tw, 24, 1, { weight: 700, min: 14 });
  const textH = blockH(t, 1.06) + 18 + l.size;
  const ty = y + (h - textH) / 2;
  const cy = y + h / 2;
  const body = `M${x + 60} ${y} L${x + w - 22} ${y} Q${x + w} ${y} ${x + w} ${y + 22} L${x + w} ${y + h - 22} Q${x + w} ${y + h} ${x + w - 22} ${y + h} L${x + 60} ${y + h} L${x} ${y + h - 56} L${x} ${y + 56} Z`;
  return (
    `<g transform="rotate(${angle} ${x + w / 2} ${cy})">` +
    `<path d="M${x + 38} ${cy} C${x - 10} ${cy - 40} ${x - 40} ${cy + 50} ${x - 80} ${cy + 20}" fill="none" stroke="${S.accent}" stroke-width="5"/>` +
    `<path d="${body}" fill="${PAPER()}" stroke="${S.panel}" stroke-width="2"/>` +
    `<circle cx="${x + 38}" cy="${cy}" r="15" fill="${S.bg}" stroke="${S.ink}" stroke-width="4"/>` +
    pic(src, px, y + 20, pw, h - 40, { r: 12 }) +
    block(t, tx, ty, { weight: 800, lh: 1.06 }).svg +
    text(tx, ty + blockH(t, 1.06) + 18 + l.size * 0.8, l.size, l.lines[0] ?? '', { weight: 700, fill: S.accent, spacing: 2 }) +
    `</g>`
  );
}

/** Words at the top of the plain slides: a small red kicker over a big navy heading. */
function head(W: number, kicker: string, title: string, i?: number, n?: number): { svg: string; bottom: number } {
  const t = fit(title.toUpperCase(), W - 112 - 160, 72, 1, { weight: 800 });
  let out = plane(74, 84, 36, S.accent, -20) + text(104, 96, 26, kicker.toUpperCase(), { weight: 800, fill: S.accent, spacing: 4 });
  out += block(t, 56, 128, { weight: 800 }).svg;
  if (i !== undefined && n !== undefined) out += slideNo(i, n, W - 56, 96);
  return { svg: out, bottom: 128 + blockH(t) };
}

export const pass: LookCards = {
  trip(d, p, next) {
    const { from, to } = fromTo(d);
    return svg(
      STORY,
      ticket(STORY, {
        header: next ? 'Boarding pass · Next trip' : 'Boarding pass',
        photo: get(p, d.cover),
        from,
        to,
        via: via(d),
        titleLabel: 'Trip',
        title: d.title,
        fields: tripFields(d),
        stub: stub(d, next ? 'See you on board' : 'Plan a trip like this'),
      }).svg,
    );
  },
  cover(d, p, n) {
    const { from, to } = fromTo(d);
    return svg(
      POST,
      ticket(POST, {
        header: 'Boarding pass',
        photo: get(p, d.cover),
        from,
        to,
        via: via(d),
        titleLabel: 'Trip',
        title: d.title,
        fields: tripFields(d).slice(0, 3),
        stub: stub(d, kickerOf(d) || 'Our trip'),
        slide: { i: 0, n },
      }).svg,
    );
  },
  going(d, where, p) {
    const { from, to } = fromTo(d);
    const who = d.faces.length ? names(d.faces) : 'Us';
    return svg(
      STORY,
      ticket(STORY, {
        header: 'Now boarding',
        photo: get(p, d.cover),
        from,
        to,
        via: via(d),
        titleLabel: "We're going to",
        title: `${where}!`,
        fields: [['Passengers', who], ['Date', ticketDate(d.start) || d.when || 'Soon'], ['Days', d.days ? String(d.days) : '—']],
        stub: stub(d, 'Bags packed soon'),
      }).svg,
    );
  },
  countdown(d, where, left, p) {
    return svg(
      STORY,
      ticket(STORY, {
        header: 'Boarding soon',
        photo: get(p, d.cover),
        big: { value: left === 0 ? 'TODAY' : String(left), label: left === 0 ? "We're off" : left === 1 ? 'Day to go' : 'Days to go' },
        titleLabel: 'Until',
        title: where,
        fields: [['Departs', ticketDate(d.start) || d.when || 'Soon'], ['Days', d.days ? String(d.days) : '—'], ['Stops', String(d.cities.length || 1)]],
        stub: stub(d, 'Counting down'),
      }).svg,
    );
  },
  poll(question, options, voteAt, p) {
    const { width: W, height: H } = STORY;
    const opts = options.slice(0, 4);
    const q = fit(question.toUpperCase(), W - 112, 76, 3, { weight: 800, min: 40 });
    let out = brand(56, 100, 30) + plane(W - 80, 90, 40, S.accent, -20);
    out += text(56, 196, 26, 'HELP US PICK · CHOOSE YOUR GATE', { weight: 800, fill: S.accent, spacing: 4 });
    out += block(q, 56, 226, { weight: 800, lh: 1.06 }).svg;
    const top = 226 + blockH(q, 1.06) + 50;
    const foot = 220;
    const gap = 30;
    const h = Math.min(330, (H - foot - top - gap * (opts.length - 1)) / opts.length);
    const used = opts.length * h + gap * (opts.length - 1);
    const y0 = top + (H - foot - top - used) / 2;
    opts.forEach((o, k) => {
      out += stubRow(get(p, o.photo), 56, y0 + k * (h + gap), W - 112, h, o.sub ? `Gate ${LETTERS[k]} · ${o.sub}` : `Gate ${LETTERS[k]}`, o.title, LETTERS[k]);
    });
    // Footer as a ticket strip.
    out += rect(56, H - foot + 30, W - 112, 150, NAVY(), 'rx="24"');
    out += text(96, H - foot + 92, 22, 'VOTE AT', { weight: 800, fill: S.accent, spacing: 4 });
    const v = fit(voteAt, W - 112 - 80, 44, 1, { weight: 800, min: 24 });
    out += text(96, H - foot + 146, v.size, v.lines[0] ?? '', { weight: 800, fill: '#fff' });
    return svg(STORY, out);
  },
  moments(d, p, i, n) {
    const { width: W, height: H } = POST;
    const h0 = head(W, 'Boarding stubs', 'Best moments', i, n);
    const picks = d.moments.slice(0, 4);
    const top = h0.bottom + 40;
    const gap = 24;
    const h = Math.min(240, (H - 50 - top - gap * (picks.length - 1)) / Math.max(1, picks.length));
    let out = h0.svg;
    picks.forEach((m, k) => {
      out += stubRow(get(p, m.photo), 56, top + k * (h + gap), W - 112, h, momentLine(m), m.title, `D${String(m.day).padStart(2, '0')}`);
    });
    return svg(POST, out);
  },
  stays(d, p, i, n) {
    const { width: W, height: H } = POST;
    const h0 = head(W, 'Baggage claim', 'Where we stayed', i, n);
    const list = d.stays.slice(0, 4);
    // Tags lie sideways, one under the other, so every photo is a wide landscape crop.
    const gap = 34;
    const room = H - h0.bottom - 70 - 50;
    const rowH = Math.min(330, (room - gap * (list.length - 1)) / Math.max(1, list.length));
    const top = h0.bottom + 70 + (room - rowH * list.length - gap * (list.length - 1)) / 2;
    let out = h0.svg;
    list.forEach((s, k) => {
      out += sideTag(get(p, s.photo), 96, top + k * (rowH + gap), W - 96 - 56, rowH, k % 2 ? 1.2 : -1.2, s.name, [s.town, s.nights ? plural(s.nights, 'night') : ''].filter(Boolean).join(' · '));
    });
    return svg(POST, out);
  },
  stats(d, _p, i, n) {
    const { width: W, height: H } = POST;
    const h0 = head(W, 'Flight itinerary', 'The trip in numbers', i, n);
    let out = h0.svg;
    // The route as a column of codes with a line down them.
    const stops = d.cities.slice(0, 6);
    const top = h0.bottom + 60;
    const colX = 120;
    const rowH = Math.min(120, (H - 120 - top) / Math.max(1, stops.length));
    if (stops.length > 1) out += `<line x1="${colX}" y1="${top + 20}" x2="${colX}" y2="${top + (stops.length - 1) * rowH + 20}" stroke="${S.sub}" stroke-width="4" stroke-dasharray="4 10" stroke-linecap="round"/>`;
    stops.forEach((c, k) => {
      const y = top + k * rowH;
      out += `<circle cx="${colX}" cy="${y + 20}" r="16" fill="${k === 0 || k === stops.length - 1 ? S.accent : PAPER()}" stroke="${S.accent}" stroke-width="5"/>`;
      out += text(colX + 44, y + 38, 52, placeCode(c), { weight: 800 });
      const nm = fit(c, 300, 26, 1, { weight: 600, min: 16 });
      out += text(colX + 190, y + 32, nm.size, nm.lines[0] ?? '', { weight: 600, fill: S.sub });
    });
    // Numbers on a ticket card on the right.
    const list = d.stats.slice(0, 5);
    const cx = W / 2 + 40;
    const cw = W - 56 - cx;
    const ch = list.length * 140 + 60;
    const cy = top - 10;
    out += rect(cx + 8, cy + 12, cw, ch, '#000', 'fill-opacity="0.1" rx="24"') + rect(cx, cy, cw, ch, PAPER(), 'rx="24"');
    list.forEach((s, k) => {
      const y = cy + 40 + k * 140;
      if (k) out += `<line x1="${cx + 34}" y1="${y - 14}" x2="${cx + cw - 34}" y2="${y - 14}" stroke="${S.panel}" stroke-width="2"/>`;
      out += text(cx + 34, y + 21, 21, s.label.toUpperCase(), { weight: 700, fill: S.sub, spacing: 3 });
      out += text(cx + 34, y + 100, 76, s.value, { weight: 800, fill: k === 0 ? S.accent : S.ink });
    });
    out += barcode(56, H - 90, 360, 44, d.tripId || d.title) + text(W - 56, H - 56, 24, d.link, { anchor: 'end', fill: S.sub, weight: 600 });
    return svg(POST, out);
  },
  video: {
    enter: 'rise',
    intro(v, p) {
      const d = v.data;
      const { from, to } = fromTo(d);
      const t = ticket(STORY, {
        header: 'Boarding pass',
        photo: get(p, d.cover),
        from,
        to,
        via: via(d),
        titleLabel: v.kicker || 'Trip',
        title: v.title,
        fields: tripFields(d).slice(0, 3),
        stub: stub(d, kickerOf(d) || 'Our trip'),
      });
      return { under: svg(STORY, t.svg), win: t.win, photo: d.cover ?? undefined };
    },
    shot(s, n, total, p) {
      const t = ticket(STORY, {
        header: `Boarding pass · ${n + 1} of ${total}`,
        photo: get(p, s.photo),
        big: undefined,
        from: undefined,
        to: undefined,
        titleLabel: s.caption || 'Stop',
        title: s.title,
        fields: [],
        stub: { left: s.caption || 'Next stop', right: 'getmethere.travel', seed: s.title },
      });
      return { under: svg(STORY, t.svg), win: t.win, photo: s.photo };
    },
    end(v, p) {
      const d = v.data;
      const t = ticket(STORY, {
        header: 'Final call',
        photo: get(p, d.cover),
        big: { value: 'Your turn', label: v.endLine },
        titleLabel: 'Trip',
        title: v.title,
        fields: [['Plan it on', 'getmethere.travel'], ['Price', 'Free']] as [string, string][],
        stub: { left: 'Plan a trip like this', right: 'getmethere.travel', seed: d.tripId || d.title },
        maxPhoto: 360,
      });
      return { under: svg(STORY, t.svg) };
    },
  },
};
