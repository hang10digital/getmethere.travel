import { POST, STORY, type CardSize, type TripShareData } from '../trip-share';
import {
  block,
  blockH,
  brand,
  fit,
  get,
  LETTERS,
  pic,
  plural,
  rect,
  routePoints,
  spanOf,
  S,
  svg,
  text,
  ticketDate,
  width,
  type LookCards,
} from './kit';

/**
 * MINIMAL MAP: a plain off-white page, the route as one thin orange line through small dots with tiny
 * labels, a medium-weight title and lots of space. Photos, where a card needs them, are small and square
 * with hairline captions. No textures, no tilt.
 */

const HAIR = () => `stroke="${S.ink}" stroke-opacity="0.14" stroke-width="2"`;

/** Small spaced capitals (labels). */
const label = (x: number, y: number, body: string, o: { anchor?: 'start' | 'middle' | 'end'; fill?: string; size?: number } = {}) =>
  text(x, y, o.size ?? 20, body.toUpperCase(), { weight: 600, fill: o.fill ?? S.sub, spacing: (o.size ?? 20) * 0.18, anchor: o.anchor });

/** The route drawn in a box: a thin line through dots, home as a hollow dot, numbered names beside each. */
function routeMap(d: TripShareData, box: { x: number; y: number; w: number; h: number }, o: { only?: string[]; labelSize?: number } = {}): string {
  let names = o.only ?? (d.route.length ? d.route.map((s) => s.name.split(',')[0].trim()) : d.cities);
  // Home across the world from a few nearby cities would squash them into one dot: show just the trip.
  const homeOf = d.route.find((s) => s.home)?.name.split(',')[0].trim();
  const away = names.filter((n) => n !== homeOf);
  if (homeOf && away.length >= 2 && spanOf(away, d.at) < spanOf(names, d.at) * 0.15) names = away;
  // Home at the end again needs no second dot: close the loop to the first.
  const loop = names.length > 2 && names[0] === names[names.length - 1];
  const list = loop ? names.slice(0, -1) : names;
  const pts = routePoints(list, { x: box.x + 60, y: box.y + 40, w: box.w - 120, h: box.h - 80 }, d.at);
  if (!pts) return '';
  const homeName = d.route.find((s) => s.home)?.name.split(',')[0].trim();
  const path = [...pts, ...(loop ? [pts[0]] : [])];
  let out = '';
  if (path.length > 1) {
    let dStr = `M${path[0].x} ${path[0].y}`;
    for (let k = 1; k < path.length; k++) {
      const a = path[k - 1];
      const b = path[k];
      const mx = (a.x + b.x) / 2 - (b.y - a.y) * 0.18;
      const my = (a.y + b.y) / 2 + (b.x - a.x) * 0.18;
      dStr += ` Q${mx} ${my} ${b.x} ${b.y}`;
    }
    out += `<path d="${dStr}" fill="none" stroke="${S.accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  const size = o.labelSize ?? 22;
  // Labels go beside their dot where they hit nothing: right, left, above, below, then further out.
  const boxes: { x: number; y: number; w: number; h: number }[] = pts.map((p) => ({ x: p.x - 12, y: p.y - 12, w: 24, h: 24 }));
  const hits = (r: { x: number; y: number; w: number; h: number }) =>
    r.x < box.x - 40 || r.x + r.w > box.x + box.w + 40 || boxes.some((q) => r.x < q.x + q.w && q.x < r.x + r.w && r.y < q.y + q.h && q.y < r.y + r.h);
  let n = 0;
  pts.forEach((p) => {
    const home = p.name === homeName;
    if (!home) n++;
    out += home
      ? `<circle cx="${p.x}" cy="${p.y}" r="9" fill="${S.bg}" stroke="${S.ink}" stroke-width="4"/>`
      : `<circle cx="${p.x}" cy="${p.y}" r="9" fill="${S.ink}"/>`;
  });
  n = 0;
  pts.forEach((p) => {
    const home = p.name === homeName;
    if (!home) n++;
    const tag = `${home ? 'Home' : String(n).padStart(2, '0')}  ${p.name}`;
    const f = fit(tag.toUpperCase(), 360, size, 1, { weight: 600, spacing: size * 0.12, min: 14 });
    const w = f.lines[0] ? width(f.lines[0], f.size, 600, f.size * 0.12) : 0;
    const h = f.size * 1.2;
    const tries: { x: number; y: number }[] = [];
    for (const out of [0, 1, 2, 3]) {
      const dy = out * h;
      tries.push({ x: p.x + 20, y: p.y - h / 2 + dy }, { x: p.x - 20 - w, y: p.y - h / 2 + dy }, { x: p.x - w / 2, y: p.y - 22 - h - dy }, { x: p.x - w / 2, y: p.y + 22 + dy }, { x: p.x + 20, y: p.y - h / 2 - dy }, { x: p.x - 20 - w, y: p.y - h / 2 - dy });
    }
    const at = tries.find((t) => !hits({ x: t.x, y: t.y, w, h })) ?? tries[0];
    boxes.push({ x: at.x - 4, y: at.y - 2, w: w + 8, h: h + 4 });
    out += text(Math.round(at.x), at.y + h * 0.78, f.size, f.lines[0] ?? '', { weight: 600, fill: home ? S.sub : S.ink, spacing: f.size * 0.12 });
  });
  return out;
}

/** The header every minimal card shares: brand left, a small label right, a hairline. */
function top(W: number, right: string): string {
  return brand(72, 96, 24, { weight: 600 }) + label(W - 72, 96, right, { anchor: 'end' }) + `<line x1="72" y1="124" x2="${W - 72}" y2="124" ${HAIR()}/>`;
}
/** Numbers in a row at the bottom, small. */
function statRow(stats: TripShareData['stats'], x: number, y: number, w: number, max = 4): string {
  const list = stats.slice(0, max);
  const cw = w / Math.max(1, list.length);
  return list.map((s, k) => text(x + k * cw, y, 54, s.value, { weight: 500 }) + label(x + k * cw, y + 40, s.label)).join('');
}

/** A trip map card: title block at the top (measured), the map filling the middle, numbers at the bottom. */
function mapCard(size: CardSize, d: TripShareData, kicker: string, title: string, o: { only?: string[] } = {}): string {
  const { width: W, height: H } = size;
  const tall = H > W * 1.5;
  const t = fit(title, W - 144, tall ? 84 : 70, 3, { weight: 600, min: 36 });
  const ty = tall ? 220 : 190;
  const titleEnd = ty + 30 + blockH(t, 1.08);
  const when = d.when ? text(72, titleEnd + 40, tall ? 30 : 26, d.when, { fill: S.sub }) : '';
  const mapTop = titleEnd + (d.when ? 90 : 50);
  const mapBottom = H - (tall ? 250 : 190);
  return (
    top(W, kicker) +
    label(72, ty, d.cities.length > 1 ? `${d.cities.length} stops` : 'Trip', { fill: S.accent }) +
    block(t, 72, ty + 30, { weight: 600, lh: 1.08 }).svg +
    when +
    routeMap(d, { x: 72, y: mapTop, w: W - 144, h: mapBottom - mapTop }, o) +
    `<line x1="72" y1="${mapBottom + 30}" x2="${W - 72}" y2="${mapBottom + 30}" ${HAIR()}/>` +
    statRow(d.stats, 72, mapBottom + 110, W - 144)
  );
}

export const minimal: LookCards = {
  trip(d, _p, next) {
    return svg(STORY, mapCard(STORY, d, next ? 'Next trip' : 'Trip', d.title));
  },
  cover(d, _p, n) {
    return svg(POST, mapCard(POST, d, `1 / ${n}`, d.title));
  },
  going(d, where, p) {
    const { width: W, height: H } = STORY;
    const t = fit(`We're going to ${where}.`, W - 144, 96, 3, { weight: 600, min: 40 });
    const ty = 240;
    const end = ty + blockH(t, 1.08);
    const home = d.route.find((s) => s.home)?.name.split(',')[0].trim();
    const faces = d.faces.slice(0, 6);
    let row = '';
    faces.forEach((f, k) => {
      const x = 72 + k * 110;
      const src = get(p, f.photo);
      row += src ? pic(src, x, H - 300, 88, 88, { r: 44 }) : `<circle cx="${x + 44}" cy="${H - 256}" r="44" fill="${S.panel}"/>` + text(x + 44, H - 242, 38, f.name.charAt(0).toUpperCase(), { anchor: 'middle', weight: 600 });
    });
    return svg(
      STORY,
      top(W, 'Announcement') +
        block(t, 72, ty, { weight: 600, lh: 1.08 }).svg +
        (d.when ? text(72, end + 60, 32, d.when, { fill: S.sub }) : '') +
        routeMap(d, { x: 72, y: end + 140, w: W - 144, h: H - 420 - (end + 140) }, { only: home ? [home, ...d.cities.slice(0, 6)] : d.cities.slice(0, 6) }) +
        `<line x1="72" y1="${H - 350}" x2="${W - 72}" y2="${H - 350}" ${HAIR()}/>` +
        row +
        label(72, H - 150, faces.length ? faces.map((f) => f.name.split(' ')[0]).join(' · ') : plural(d.days || 1, 'day')),
    );
  },
  countdown(d, where, left, _p) {
    const { width: W, height: H } = STORY;
    const num = left === 0 ? '0' : String(left);
    const n = fit(num, W - 144, 520, 1, { weight: 300 });
    const l = fit(`${left === 1 ? 'day' : 'days'} until ${where}`, W - 144, 64, 2, { weight: 600 });
    const groupH = blockH(n, 1) + 30 + blockH(l, 1.1);
    const y = 260;
    return svg(
      STORY,
      top(W, 'Countdown') +
        block(n, 60, y, { weight: 300, fill: S.accent }).svg +
        block(l, 72, y + blockH(n, 1) + 30, { weight: 600, lh: 1.1 }).svg +
        (d.when ? text(72, y + groupH + 60, 30, d.when, { fill: S.sub }) : '') +
        routeMap(d, { x: 72, y: y + groupH + 140, w: W - 144, h: H - 200 - (y + groupH + 140) }) +
        label(72, H - 100, ticketDate(d.start) || 'Soon'),
    );
  },
  poll(question, options, voteAt, p) {
    const { width: W, height: H } = STORY;
    const opts = options.slice(0, 4);
    const q = fit(question, W - 144, 76, 3, { weight: 600, min: 36 });
    let out = top(W, 'Help us pick') + block(q, 72, 220, { weight: 600, lh: 1.08 }).svg;
    const start = 220 + blockH(q, 1.08) + 80;
    const foot = 230;
    const rowH = Math.min(300, (H - foot - start) / opts.length);
    const y0 = start + (H - foot - start - rowH * opts.length) / 2;
    opts.forEach((o, k) => {
      const y = y0 + k * rowH;
      const ph = rowH - 50;
      out += `<line x1="72" y1="${y}" x2="${W - 72}" y2="${y}" ${HAIR()}/>`;
      out += label(72, y + 25 + ph / 2 + 8, LETTERS[k], { size: 28, fill: S.accent });
      out += pic(get(p, o.photo), 140, y + 25, ph, ph, { r: 8 });
      const t = fit(o.title, W - 140 - ph - 40 - 72, 46, 2, { weight: 600, min: 24 });
      const th = blockH(t, 1.1) + (o.sub ? 40 : 0);
      out += block(t, 140 + ph + 40, y + 25 + (ph - th) / 2, { weight: 600, lh: 1.1 }).svg;
      if (o.sub) out += label(140 + ph + 40, y + 25 + (ph - th) / 2 + th - 4, o.sub);
    });
    out += `<line x1="72" y1="${y0 + opts.length * rowH}" x2="${W - 72}" y2="${y0 + opts.length * rowH}" ${HAIR()}/>`;
    const v = fit(voteAt, W - 144, 40, 1, { weight: 600, min: 20 });
    out += label(72, H - 150, 'Vote at') + text(72, H - 96, v.size, v.lines[0] ?? '', { weight: 600, fill: S.accent });
    return svg(STORY, out);
  },
  moments(d, p, i, n) {
    const { width: W, height: H } = POST;
    const picks = d.moments.slice(0, 4);
    const cols = picks.length <= 1 ? 1 : 2;
    const rows = Math.ceil(picks.length / cols) || 1;
    const t0 = 200;
    let out = top(W, `${i + 1} / ${n}`) + text(72, t0, 54, 'Best moments', { weight: 600 });
    const startY = t0 + 50;
    const gap = 40;
    const capH = 80;
    const cw = (W - 144 - gap * (cols - 1)) / cols;
    const ch = Math.min(cw, (H - 60 - startY - rows * capH - gap * (rows - 1)) / rows);
    picks.forEach((m, k) => {
      const x = 72 + (k % cols) * (cw + gap);
      const y = startY + Math.floor(k / cols) * (ch + capH + gap);
      out += pic(get(p, m.photo), x, y, cw, ch, { r: 6 });
      const t = fit(m.title, cw - 70, 26, 1, { weight: 600, min: 16 });
      out += label(x, y + ch + 36, String(m.day).padStart(2, '0'), { fill: S.accent }) + text(x + 60, y + ch + 36, t.size, t.lines[0] ?? '', { weight: 600 });
      if (m.town) out += label(x + 60, y + ch + 66, m.town, { size: 16 });
    });
    return svg(POST, out);
  },
  stays(d, p, i, n) {
    const { width: W, height: H } = POST;
    const list = d.stays.slice(0, 5);
    let out = top(W, `${i + 1} / ${n}`) + text(72, 200, 54, 'Where we stayed', { weight: 600 });
    const start = 260;
    const rowH = Math.min(220, (H - 60 - start) / Math.max(1, list.length));
    list.forEach((s, k) => {
      const y = start + k * rowH;
      const ph = rowH - 40;
      out += `<line x1="72" y1="${y}" x2="${W - 72}" y2="${y}" ${HAIR()}/>`;
      out += pic(get(p, s.photo), 72, y + 20, ph, ph, { r: 6 });
      const t = fit(s.name, W - 144 - ph - 40 - 140, 38, 2, { weight: 600, min: 20 });
      const th = blockH(t, 1.1) + 36;
      out += block(t, 72 + ph + 40, y + 20 + (ph - th) / 2, { weight: 600, lh: 1.1 }).svg;
      out += label(72 + ph + 40, y + 20 + (ph - th) / 2 + th, s.town ?? '');
      out += text(W - 72, y + rowH / 2 + 18, 50, s.nights ? String(s.nights) : '–', { anchor: 'end', weight: 300, fill: S.accent });
      out += label(W - 72, y + rowH / 2 + 50, s.nights === 1 ? 'night' : 'nights', { anchor: 'end', size: 14 });
    });
    return svg(POST, out);
  },
  stats(d, _p, i, n) {
    const { width: W, height: H } = POST;
    const list = d.stats.slice(0, 6);
    let out = top(W, `${i + 1} / ${n}`) + text(72, 200, 54, 'In numbers', { weight: 600 });
    const start = 260;
    const rows = Math.ceil(list.length / 2);
    const rowH = (H - 140 - start) / Math.max(1, rows);
    const cw = (W - 144) / 2;
    list.forEach((s, k) => {
      const x = 72 + (k % 2) * cw;
      const y = start + Math.floor(k / 2) * rowH;
      out += `<line x1="${x}" y1="${y}" x2="${x + cw - 30}" y2="${y}" ${HAIR()}/>`;
      out += text(x, y + rowH * 0.62, Math.min(150, rowH * 0.6), s.value, { weight: 300, fill: k === 0 ? S.accent : S.ink });
      out += label(x, y + rowH * 0.62 + 44, s.label);
    });
    out += label(72, H - 70, d.link);
    return svg(POST, out);
  },
  video: {
    enter: 'fade',
    intro(v) {
      return { under: svg(STORY, mapCard(STORY, v.data, v.kicker || 'Trip', v.title)) };
    },
    shot(s, n, total, p) {
      const { width: W, height: H } = STORY;
      const t = fit(s.title, W - 144, 64, 2, { weight: 600, min: 30 });
      const ph = H - 200 - 220 - blockH(t, 1.1) - 60;
      const win = { x: 72, y: 200, w: W - 144, h: ph, r: 8 };
      const body =
        top(W, `${String(n + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`) +
        pic(get(p, s.photo), win.x, win.y, win.w, win.h, { r: 8 }) +
        label(72, 200 + ph + 70, s.caption, { fill: S.accent }) +
        block(t, 72, 200 + ph + 100, { weight: 600, lh: 1.1 }).svg;
      return { under: svg(STORY, body), win, photo: s.photo };
    },
    end(v) {
      const { width: W, height: H } = STORY;
      const t = fit(v.endLine, W - 144, 96, 3, { weight: 600, min: 40 });
      const g = fit(v.title, W - 144, 36, 2, { weight: 400, min: 22 });
      const groupH = blockH(t, 1.08) + 40 + blockH(g, 1.2) + 120 + 60;
      const y = (H - groupH) / 2;
      return {
        under: svg(
          STORY,
          top(W, 'Fin') +
            block(t, 72, y, { weight: 600, lh: 1.08 }).svg +
            block(g, 72, y + blockH(t, 1.08) + 40, { weight: 400, fill: S.sub, lh: 1.2 }).svg +
            rect(72, y + groupH - 60, 80, 5, S.accent) +
            text(72, y + groupH + 40, 44, 'getmethere.travel', { weight: 600 }) +
            label(72, y + groupH + 90, 'Plan a trip like this, free'),
        ),
      };
    },
  },
};
