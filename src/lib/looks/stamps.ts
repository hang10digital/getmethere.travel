import { esc } from '../share-image';
import { POST, STORY, type CardSize, type TripShareData } from '../trip-share';
import {
  block,
  blockH,
  brand,
  fit,
  get,
  id,
  kickerOf,
  LETTERS,
  monthYear,
  names,
  pic,
  placeCode,
  plural,
  rect,
  S,
  slideNo,
  svg,
  svgClear,
  text,
  ticketDate,
  addDays,
  type LookCards,
  type Win,
} from './kit';

/**
 * PASSPORT: a passport. The carousel opens on the burgundy cover with gold lettering, the trip's photo in the
 * emblem. Inside, the visa pages: every city an inked stamp (rings, boxes, ovals, octagons in different
 * inks, tilted, slightly worn), photos as visa stickers, stays as an entry record, the numbers as stamps.
 */

const COVER = '#5E1830';
const GOLD = '#D9B970';
const INKS = ['#2D5DA1', '#B23A3A', '#2F7D4F', '#6A4C93', '#1F6E8C', '#A0522D', '#B23A3A', '#2D5DA1'];
const mono = () => S.font2 ?? 'monospace';

/** Ink texture: worn edges and patchy ink, shared by every stamp on a card. */
function inkDefs(fid: string): string {
  return `<defs><filter id="${fid}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="9" result="m"/><feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 2.1" result="a"/><feComposite in="d" in2="a" operator="in"/></filter></defs>`;
}

/** The page: pale paper with fine wavy security lines and a small heading. */
function page(size: CardSize, heading = 'Visas'): string {
  const { width: W, height: H } = size;
  let waves = '';
  for (let y = 40; y < H; y += 46) {
    let d = `M0 ${y}`;
    for (let x = 0; x < W; x += 120) d += ` q30 -16 60 0 t60 0`;
    waves += `<path d="${d}" fill="none" stroke="${S.ink}" stroke-opacity="0.05" stroke-width="2"/>`;
  }
  const rid = id('r');
  return (
    waves +
    `<defs><radialGradient id="${rid}" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#fff" stop-opacity="0.35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>${rect(0, 0, W, H, `url(#${rid})`)}` +
    text(W / 2, 64, 22, `${heading.toUpperCase()} · VISAS · VISADOS`, { anchor: 'middle', weight: 700, fill: S.sub, spacing: 6 }) +
    brand(W / 2, H - 34, 22, { anchor: 'middle', ink: S.sub, accent: S.accent })
  );
}

type Shape = 'ring' | 'box' | 'oval' | 'octagon';
const SHAPES: Shape[] = ['ring', 'box', 'oval', 'octagon', 'box', 'ring', 'octagon', 'oval'];

/** One inked stamp: a shape with a double edge, a small line above, the big words, a small line below. */
function inkStamp(cx: number, cy: number, size: number, shape: Shape, color: string, angle: number, top: string, big: string, bottom: string, fid: string): string {
  const w = shape === 'ring' ? size : shape === 'oval' ? size * 1.35 : size * 1.25;
  const h = shape === 'ring' ? size : shape === 'oval' ? size * 0.85 : size * 0.78;
  const sw = Math.max(3, size * 0.022);
  let edge = '';
  if (shape === 'ring') edge = `<circle cx="${cx}" cy="${cy}" r="${w / 2}" fill="none" stroke="${color}" stroke-width="${sw * 1.6}"/><circle cx="${cx}" cy="${cy}" r="${w / 2 - sw * 3.2}" fill="none" stroke="${color}" stroke-width="${sw}"/>`;
  else if (shape === 'oval') edge = `<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}" fill="none" stroke="${color}" stroke-width="${sw * 1.6}"/><ellipse cx="${cx}" cy="${cy}" rx="${w / 2 - sw * 3.2}" ry="${h / 2 - sw * 3.2}" fill="none" stroke="${color}" stroke-width="${sw}"/>`;
  else if (shape === 'box') edge = `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="${size * 0.06}" fill="none" stroke="${color}" stroke-width="${sw * 1.6}"/><rect x="${cx - w / 2 + sw * 3.2}" y="${cy - h / 2 + sw * 3.2}" width="${w - sw * 6.4}" height="${h - sw * 6.4}" rx="${size * 0.03}" fill="none" stroke="${color}" stroke-width="${sw}"/>`;
  else {
    const oct = (rx: number, ry: number) => {
      const c = 0.32;
      const pts = [
        [-rx * (1 - c), -ry], [rx * (1 - c), -ry], [rx, -ry * (1 - c)], [rx, ry * (1 - c)], [rx * (1 - c), ry], [-rx * (1 - c), ry], [-rx, ry * (1 - c)], [-rx, -ry * (1 - c)],
      ];
      return pts.map(([x, y]) => `${cx + x},${cy + y}`).join(' ');
    };
    edge = `<polygon points="${oct(w / 2, h / 2)}" fill="none" stroke="${color}" stroke-width="${sw * 1.6}"/><polygon points="${oct(w / 2 - sw * 3.2, h / 2 - sw * 3.2)}" fill="none" stroke="${color}" stroke-width="${sw}"/>`;
  }
  const inner = (shape === 'ring' ? w * 0.68 : w * 0.78) - sw * 6;
  const b = fit(big.toUpperCase(), inner, size * 0.22, 2, { weight: 800, min: size * 0.08 });
  const smallSize = size * 0.075;
  const bh = blockH(b, 1.0);
  const groupH = smallSize * 1.6 + bh + smallSize * 1.6;
  const gy = cy - groupH / 2;
  return (
    `<g transform="rotate(${angle} ${cx} ${cy})" filter="url(#${fid})" opacity="0.86">` +
    edge +
    text(cx, gy + smallSize, smallSize, top.toUpperCase(), { anchor: 'middle', weight: 700, fill: color, spacing: smallSize * 0.25, font: mono() }) +
    block(b, cx, gy + smallSize * 1.6, { anchor: 'middle', weight: 800, fill: color, lh: 1.0 }).svg +
    text(cx, gy + smallSize * 1.6 + bh + smallSize * 1.35, smallSize, bottom.toUpperCase(), { anchor: 'middle', weight: 700, fill: color, spacing: smallSize * 0.2, font: mono() }) +
    (shape !== 'box' ? `<line x1="${cx - inner * 0.35}" y1="${gy + smallSize * 1.45}" x2="${cx + inner * 0.35}" y2="${gy + smallSize * 1.45}" stroke="${color}" stroke-width="${sw * 0.7}"/>` : '') +
    `</g>`
  );
}

/** Spots for n stamps in a box, a little scattered (the same trip always lands the same way). */
function scatter(n: number, x: number, y: number, w: number, h: number): { cx: number; cy: number; a: number; s: number }[] {
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 6 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const cw = w / cols;
  const rh = h / rows;
  const size = Math.min(cw * 0.78, rh * 0.95, 430);
  const out = [];
  for (let k = 0; k < n; k++) {
    const r = Math.floor(k / cols);
    const c = k % cols;
    const jx = (((k * 37) % 11) - 5) * cw * 0.02;
    const jy = (((k * 53) % 9) - 4) * rh * 0.025;
    // An odd one out at the end sits in the middle of its row.
    const lastAlone = r === rows - 1 && n % cols !== 0;
    const left = lastAlone ? x + (w - (n % cols) * cw) / 2 : x;
    out.push({ cx: left + c * cw + cw / 2 + jx, cy: y + r * rh + rh / 2 + jy, a: [-12, 9, -5, 14, -9, 6, 11, -14][k % 8], s: size });
  }
  return out;
}

/** The stamps for a trip's cities, with the day each was reached. */
function cityStamps(d: TripShareData, x: number, y: number, w: number, h: number, fid: string, max = 8): string {
  const list = d.cities.slice(0, max);
  const spots = scatter(list.length, x, y, w, h);
  const days = d.route.filter((s) => !s.home);
  return list
    .map((c, k) => {
      const day = days.find((s) => s.name.split(',')[0].trim() === c)?.day;
      const when = ticketDate(day ?? (d.start ? addDays(d.start, 0) : null)) || monthYear(d.start) || 'Arrived';
      const { cx, cy, a, s } = spots[k];
      return inkStamp(cx, cy, s, SHAPES[k % SHAPES.length], INKS[k % INKS.length], a, k === 0 ? `Entry · ${placeCode(c)}` : `Arrived · ${placeCode(c)}`, c, when, fid);
    })
    .join('');
}

/** A visa sticker: soft security gradient, a photo, words, and the machine-readable lines at the bottom. */
function visa(src: string | undefined, x: number, y: number, w: number, h: number, kicker: string, title: string, lines: [string, string][], angle = 0): { svg: string; win: Win } {
  const gid = id('v');
  const pad = Math.round(w * 0.045);
  const ph = h - pad * 2 - 70;
  const pw = Math.min(Math.round(ph * 0.82), Math.round(w * 0.42));
  const tx = x + pad + pw + pad;
  const tw = x + w - pad - tx;
  const k = fit(kicker.toUpperCase(), tw, 22, 1, { weight: 700, min: 14 });
  const t = fit(title.toUpperCase(), tw, Math.min(76, h * 0.16), 3, { weight: 800, min: 26 });
  let fields = '';
  const fy = y + pad + 30 + blockH(t, 1.02) + 34;
  const room = Math.max(0, Math.floor((y + h - pad - 70 - fy) / 74));
  lines.slice(0, room).forEach(([label, value], i) => {
    const v = fit(value.toUpperCase(), tw, 34, 1, { weight: 800, min: 18 });
    fields += text(tx, fy + i * 74, 18, label.toUpperCase(), { weight: 700, fill: S.sub, spacing: 3 }) + text(tx, fy + i * 74 + 40, v.size, v.lines[0] ?? '', { weight: 800 });
  });
  const mrz = `V<${placeCode(title)}${title.toUpperCase().replace(/[^A-Z]+/g, '<')}`.padEnd(60, '<').slice(0, 44);
  const m = fit(mrz, w - pad * 2, 26, 1, { weight: 400, font: mono(), min: 12 });
  const cx = x + w / 2;
  const cy = y + h / 2;
  return {
    svg:
      `<g transform="rotate(${angle} ${cx} ${cy})">` +
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EAF3EC"/><stop offset="0.5" stop-color="#F7EEF2"/><stop offset="1" stop-color="#E9EEF7"/></linearGradient></defs>` +
      rect(x + 6, y + 10, w, h, '#000', 'fill-opacity="0.12" rx="14"') +
      rect(x, y, w, h, `url(#${gid})`, `rx="14" stroke="${S.panel}" stroke-width="2"`) +
      pic(src, x + pad, y + pad, pw, ph, { r: 6 }) +
      text(tx, y + pad + 20, k.size, k.lines[0] ?? '', { weight: 700, fill: S.accent, spacing: 4 }) +
      block(t, tx, y + pad + 34, { weight: 800, lh: 1.02 }).svg +
      fields +
      text(x + pad, y + h - pad - 6, m.size, m.lines[0] ?? '', { font: mono(), fill: S.ink, opacity: 0.8 }) +
      `</g>`,
    win: { x: x + pad, y: y + pad, w: pw, h: ph, r: 6, rot: 0 },
  };
}

/** The burgundy cover with gold words and the trip photo in the round emblem. */
function cover(size: CardSize, d: TripShareData, src: string | undefined, kicker: string, title: string, slide?: { i: number; n: number }): { svg: string; win: Win } {
  const { width: W, height: H } = size;
  const tall = H > W * 1.5;
  const r = tall ? 300 : 230;
  const t = fit(title.toUpperCase(), W - 220, tall ? 92 : 76, 3, { weight: 800, spacing: 4, min: 36 });
  const k = fit(kicker.toUpperCase(), W - 220, tall ? 30 : 26, 1, { weight: 700, spacing: 8, min: 16 });
  const groupH = 60 + 70 + r * 2 + 80 + blockH(t, 1.08) + 40 + k.size + 120;
  const top = Math.max(60, (H - groupH) / 2);
  const cy = top + 130 + r;
  const cid = id('c');
  let out = rect(0, 0, W, H, COVER);
  // A faint grain and the gold frame.
  out += rect(36, 36, W - 72, H - 72, 'none', `stroke="${GOLD}" stroke-opacity="0.45" stroke-width="3" rx="10"`);
  out += text(W / 2, top + 50, tall ? 48 : 40, 'PASSPORT', { anchor: 'middle', weight: 800, fill: GOLD, spacing: 18 });
  out += text(W / 2, top + 98, tall ? 22 : 18, 'PASSEPORT · PASAPORTE', { anchor: 'middle', weight: 700, fill: GOLD, spacing: 8, opacity: 0.8 });
  out += `<circle cx="${W / 2}" cy="${cy}" r="${r + 22}" fill="none" stroke="${GOLD}" stroke-width="6"/><circle cx="${W / 2}" cy="${cy}" r="${r + 8}" fill="none" stroke="${GOLD}" stroke-width="2"/>`;
  for (let a = 0; a < 360; a += 15) {
    const rad = (a * Math.PI) / 180;
    out += `<circle cx="${W / 2 + Math.cos(rad) * (r + 40)}" cy="${cy + Math.sin(rad) * (r + 40)}" r="5" fill="${GOLD}"/>`;
  }
  out += src
    ? `<defs><clipPath id="${cid}"><circle cx="${W / 2}" cy="${cy}" r="${r}"/></clipPath></defs><image href="${src}" x="${W / 2 - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${cid})"/>`
    : `<circle cx="${W / 2}" cy="${cy}" r="${r}" fill="#4a1226"/>`;
  const ty = cy + r + 80;
  out += block(t, W / 2, ty, { anchor: 'middle', weight: 800, fill: GOLD, spacing: 4, lh: 1.08 }).svg;
  out += text(W / 2, ty + blockH(t, 1.08) + 40 + k.size * 0.8, k.size, k.lines[0] ?? '', { anchor: 'middle', weight: 700, fill: GOLD, spacing: 8, opacity: 0.85 });
  // Chip mark and the brand at the bottom.
  const by = H - (tall ? 150 : 110);
  out += `<rect x="${W / 2 - 34}" y="${by - 22}" width="68" height="44" rx="10" fill="none" stroke="${GOLD}" stroke-width="3"/><circle cx="${W / 2}" cy="${by}" r="10" fill="none" stroke="${GOLD}" stroke-width="3"/>`;
  out += brand(W / 2, by + 70, tall ? 28 : 24, { anchor: 'middle', ink: GOLD, accent: '#F3DFA8' });
  if (slide) out += slideNo(slide.i, slide.n, W - 70, 96, { fill: GOLD });
  void d;
  return { svg: out, win: { x: W / 2 - r, y: cy - r, w: r * 2, h: r * 2, round: true } };
}

const tripLines = (d: TripShareData): [string, string][] => [
  ['Valid', d.when || 'Any time'],
  ['Duration', d.days ? plural(d.days, 'day') : 'A while'],
  ['Holders', d.faces.length ? names(d.faces) : 'Us'],
];

export const stamps: LookCards = {
  trip(d, p, next) {
    const { width: W, height: H } = STORY;
    const fid = id('ink');
    const v = visa(get(p, d.cover), 60, 110, W - 120, 640, next ? 'Visa · Next trip' : 'Visa · Trip', d.title, tripLines(d), -1.5);
    return svg(STORY, inkDefs(fid) + page(STORY, 'Page 1') + v.svg + cityStamps(d, 60, 790, W - 120, H - 790 - 90, fid));
  },
  cover(d, p, n) {
    return svg(POST, cover(POST, d, get(p, d.cover), kickerOf(d) || d.when, d.title, { i: 0, n }).svg, COVER);
  },
  going(d, where, p) {
    const { width: W, height: H } = STORY;
    const fid = id('ink');
    const faces = d.faces.slice(0, 5);
    const v = visa(get(p, d.cover), 60, 260, W - 120, 760, 'Visa granted · Going to', where, tripLines(d), 1.2);
    let row = '';
    const fs = 150;
    const fw = faces.length * (fs + 30) - 30;
    faces.forEach((f, k) => {
      const x = W / 2 - fw / 2 + k * (fs + 30);
      const y = H - 420;
      row += rect(x - 8, y - 8, fs + 16, fs * 1.25 + 16, '#fff') + (get(p, f.photo) ? pic(get(p, f.photo), x, y, fs, fs * 1.25) : rect(x, y, fs, fs * 1.25, S.panel) + text(x + fs / 2, y + fs * 0.8, 80, f.name.charAt(0).toUpperCase(), { anchor: 'middle', weight: 800, fill: S.sub }));
      row += text(x + fs / 2, y + fs * 1.25 + 50, 26, f.name.split(' ')[0].toUpperCase(), { anchor: 'middle', weight: 800, spacing: 2 });
    });
    const head = fit("We're going!", W - 120, 110, 1, { weight: 800 });
    return svg(
      STORY,
      inkDefs(fid) +
        page(STORY, 'Page 2') +
        block(head, W / 2, 110, { anchor: 'middle', weight: 800 }).svg +
        v.svg +
        inkStamp(W - 250, 960, 380, 'box', INKS[1], -12, `Entry · ${placeCode(where)}`, 'Approved', ticketDate(d.start) || 'Soon', fid) +
        row,
    );
  },
  countdown(d, where, left, p) {
    const { width: W, height: H } = STORY;
    const fid = id('ink');
    const big = left === 0 ? 'Today' : String(left);
    const v = visa(get(p, d.cover), 60, 1150, W - 120, 560, 'Visa · Valid from', where, [['Departs', ticketDate(d.start) || d.when || 'Soon']], -1.5);
    const s = 760;
    return svg(
      STORY,
      inkDefs(fid) +
        page(STORY, 'Page 3') +
        `<g filter="url(#${fid})" opacity="0.9" transform="rotate(-8 ${W / 2} 600)">` +
        `<circle cx="${W / 2}" cy="600" r="${s / 2}" fill="none" stroke="${S.accent}" stroke-width="14"/><circle cx="${W / 2}" cy="600" r="${s / 2 - 34}" fill="none" stroke="${S.accent}" stroke-width="5"/>` +
        text(W / 2, 440, 40, 'DEPARTS IN', { anchor: 'middle', weight: 800, fill: S.accent, spacing: 10 }) +
        block(fit(big, s * 0.7, 300, 1, { weight: 800 }), W / 2, 470, { anchor: 'middle', weight: 800, fill: S.accent }).svg +
        text(W / 2, 830, 44, left === 1 ? 'DAY' : left === 0 ? "WE'RE OFF" : 'DAYS', { anchor: 'middle', weight: 800, fill: S.accent, spacing: 12 }) +
        `</g>` +
        v.svg +
        text(W / 2, H - 110, 26, routeCaps(d), { anchor: 'middle', weight: 700, fill: S.sub, spacing: 3 }),
    );
  },
  poll(question, options, voteAt, p) {
    const { width: W, height: H } = STORY;
    const fid = id('ink');
    const opts = options.slice(0, 4);
    const q = fit(question.toUpperCase(), W - 140, 78, 3, { weight: 800, min: 38 });
    let out = inkDefs(fid) + page(STORY, 'Help us pick');
    out += text(70, 150, 26, 'WHICH STAMP NEXT?', { weight: 800, fill: S.accent, spacing: 6 });
    out += block(q, 70, 180, { weight: 800, lh: 1.04 }).svg;
    const top = 180 + blockH(q, 1.04) + 50;
    const foot = 260;
    const gap = 34;
    const h = Math.min(400, (H - foot - top - gap * (opts.length - 1)) / opts.length);
    const used = opts.length * h + gap * (opts.length - 1);
    opts.forEach((o, k) => {
      const y = top + (H - foot - top - used) / 2 + k * (h + gap);
      out += visa(get(p, o.photo), 70, y, W - 140, h, `Option ${LETTERS[k]}${o.sub ? ` · ${o.sub}` : ''}`, o.title, [], k % 2 ? 1 : -1).svg;
    });
    const v = fit(voteAt.toUpperCase(), W - 300, 40, 1, { weight: 800, min: 20 });
    out += `<g filter="url(#${fid})" opacity="0.9" transform="rotate(-3 ${W / 2} ${H - 150})">` + rect(110, H - 230, W - 220, 150, 'none', `stroke="${S.accent}" stroke-width="8" rx="16"`) + text(W / 2, H - 180, 26, 'VOTE AT', { anchor: 'middle', weight: 800, fill: S.accent, spacing: 8 }) + text(W / 2, H - 120, v.size, v.lines[0] ?? '', { anchor: 'middle', weight: 800, fill: S.accent }) + `</g>`;
    return svg(STORY, out);
  },
  moments(d, p, i, n) {
    const { width: W, height: H } = POST;
    const fid = id('ink');
    const picks = d.moments.slice(0, 4);
    const spots = scatter(picks.length, 50, 130, W - 100, H - 130 - 90);
    let out = inkDefs(fid) + page(POST, 'Best moments') + slideNo(i, n, W - 50, 64);
    picks.forEach((m, k) => {
      const { cx, cy, a } = spots[k];
      const r = Math.min(spots[k].s, 470) * 0.5;
      const color = INKS[k % INKS.length];
      const cid = id('c');
      const tp = id('p');
      const bp = id('p');
      const tr = r * 0.88;
      out +=
        `<g transform="rotate(${a * 0.5} ${cx} ${cy})">` +
        (get(p, m.photo) ? `<defs><clipPath id="${cid}"><circle cx="${cx}" cy="${cy}" r="${r * 0.72}"/></clipPath></defs><image href="${get(p, m.photo)}" x="${cx - r * 0.72}" y="${cy - r * 0.72}" width="${r * 1.44}" height="${r * 1.44}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${cid})"/>` : `<circle cx="${cx}" cy="${cy}" r="${r * 0.72}" fill="${S.panel}"/>`) +
        `<g filter="url(#${fid})" opacity="0.88"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="7"/><circle cx="${cx}" cy="${cy}" r="${r * 0.76}" fill="none" stroke="${color}" stroke-width="4"/>` +
        `<defs><path id="${tp}" d="M${cx - tr} ${cy} A${tr} ${tr} 0 0 1 ${cx + tr} ${cy}"/><path id="${bp}" d="M${cx - r * 0.95} ${cy} A${r * 0.95} ${r * 0.95} 0 0 0 ${cx + r * 0.95} ${cy}"/></defs>` +
        `<text font-size="${r * 0.13}" font-weight="800" fill="${color}" letter-spacing="${r * 0.02}"><textPath href="#${tp}" startOffset="50%" text-anchor="middle">${esc(`DAY ${m.day}${m.town ? ` · ${m.town.toUpperCase()}` : ''}`.slice(0, 26))}</textPath></text>` +
        `<text font-size="${r * 0.1}" font-weight="700" fill="${color}" letter-spacing="${r * 0.015}"><textPath href="#${bp}" startOffset="50%" text-anchor="middle">${esc(m.title.toUpperCase().slice(0, 30))}</textPath></text></g>` +
        `</g>`;
    });
    return svg(POST, out);
  },
  stays(d, p, i, n) {
    const { width: W, height: H } = POST;
    const fid = id('ink');
    const list = d.stays.slice(0, 5);
    const x = 60;
    const w = W - 120;
    const head = fit('Entry record', w, 70, 1, { weight: 800 });
    let out = inkDefs(fid) + page(POST, 'Where we stayed') + slideNo(i, n, W - 50, 64);
    out += block(head, x, 110, { weight: 800 }).svg;
    const top = 110 + blockH(head) + 40;
    out += text(x, top, 20, 'ARRIVED', { weight: 700, fill: S.sub, spacing: 3 }) + text(x + 300, top, 20, 'STAYED AT', { weight: 700, fill: S.sub, spacing: 3 });
    const rowH = Math.min(220, (H - 100 - top - 20) / Math.max(1, list.length));
    list.forEach((s, k) => {
      const y = top + 20 + k * rowH;
      out += `<line x1="${x}" y1="${y}" x2="${x + w}" y2="${y}" stroke="${S.ink}" stroke-opacity="0.3" stroke-width="2"/>`;
      const ph = rowH - 40;
      out += pic(get(p, s.photo), x, y + 20, ph * 1.2, ph, { r: 6 });
      const tx = x + 300;
      const nm = fit(s.name.toUpperCase(), w - 300 - 220, Math.min(44, rowH * 0.24), 2, { weight: 800, min: 20 });
      const ln = fit(((s.town ?? '') + (s.nights ? ` · ${plural(s.nights, 'night')}` : '')).toUpperCase(), w - 300 - 220, 22, 1, { weight: 700, min: 14 });
      const th = blockH(nm, 1.04) + 14 + ln.size;
      out += block(nm, tx, y + (rowH - th) / 2, { weight: 800, lh: 1.04 }).svg;
      out += text(tx, y + (rowH - th) / 2 + blockH(nm, 1.04) + 14 + ln.size * 0.8, ln.size, ln.lines[0] ?? '', { weight: 700, fill: S.sub, spacing: 2, font: mono() });
      out += inkStamp(x + w - 100, y + rowH / 2, Math.min(170, rowH * 0.8), k % 2 ? 'ring' : 'box', INKS[(k + 2) % INKS.length], k % 2 ? 10 : -8, s.nights ? `${s.nights} N` : 'Stay', 'Admitted', placeCode(s.town ?? s.name), fid);
    });
    return svg(POST, out);
  },
  stats(d, _p, i, n) {
    const { width: W, height: H } = POST;
    const fid = id('ink');
    const list = d.stats.slice(0, 6);
    const head = fit('The trip in numbers', W - 120, 66, 1, { weight: 800 });
    let out = inkDefs(fid) + page(POST, 'Numbers') + slideNo(i, n, W - 50, 64) + block(head, 60, 110, { weight: 800 }).svg;
    const top = 110 + blockH(head) + 20;
    const spots = scatter(list.length, 50, top, W - 100, H - top - 80);
    list.forEach((s, k) => {
      const { cx, cy, a } = spots[k];
      out += inkStamp(cx, cy, Math.min(spots[k].s, 360), SHAPES[(k + 1) % SHAPES.length], INKS[k % INKS.length], a, d.cities[0] ? placeCode(d.cities[0]) : 'Trip', s.value, s.label, fid);
    });
    return svg(POST, out);
  },
  video: {
    enter: 'stamp',
    intro(v, p) {
      const d = v.data;
      const c = cover(STORY, d, get(p, d.cover), v.kicker || kickerOf(d), v.title);
      return { under: svg(STORY, c.svg, COVER), win: c.win, photo: d.cover ?? undefined };
    },
    shot(s, n, _total, p) {
      const { width: W } = STORY;
      const fid = id('ink');
      const vs = visa(get(p, s.photo), 60, 200, W - 120, 1150, s.caption || 'Visa', s.title, [], n % 2 ? 1.2 : -1.2);
      // Photo window runs the full sticker height on video: words sit beside it.
      const stampSvg = inkDefs(fid) + inkStamp(W - 260, 1360, 360, SHAPES[n % SHAPES.length], INKS[n % INKS.length], n % 2 ? 12 : -10, 'Entry', s.caption.split('·').pop()?.trim() || 'Arrived', `No. ${n + 1}`, fid);
      return { under: svg(STORY, page(STORY, `Page ${n + 2}`) + vs.svg + stampSvg), win: { ...vs.win, rot: n % 2 ? 1.2 : -1.2, x: vs.win.x, y: vs.win.y }, photo: s.photo, over: svgClear(STORY, stampSvg) };
    },
    end(v) {
      const { width: W, height: H } = STORY;
      const fid = id('ink');
      const t = fit(v.title.toUpperCase(), W - 340, 64, 1, { weight: 800, min: 26 });
      return {
        under: svg(
          STORY,
          inkDefs(fid) +
            page(STORY, 'Last page') +
            inkStamp(W / 2 - 60, H / 2 - 360, 600, 'ring', INKS[0], -10, 'Exit', v.endLine, monthYear(v.data.start) || 'Trip', fid) +
            `<g filter="url(#${fid})" opacity="0.9" transform="rotate(6 ${W / 2} ${H / 2 + 330})">` +
            rect(120, H / 2 + 160, W - 240, 340, 'none', `stroke="${S.accent}" stroke-width="10" rx="18"`) +
            text(W / 2, H / 2 + 240, 30, 'PLAN A TRIP LIKE', { anchor: 'middle', weight: 800, fill: S.accent, spacing: 8 }) +
            block(t, W / 2, H / 2 + 270, { anchor: 'middle', weight: 800, fill: S.accent }).svg +
            text(W / 2, H / 2 + 470, 40, 'GETMETHERE.TRAVEL', { anchor: 'middle', weight: 800, fill: S.accent, spacing: 4 }) +
            `</g>`,
        ),
      };
    },
  },
};

const routeCaps = (d: TripShareData) => d.cities.slice(0, 4).map(placeCode).join(' · ');
