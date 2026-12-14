import { daysBetween } from './dates';
import { emergencyLabel, emergencyNumbers } from './emergency-numbers';
import { stayNights } from './essentials';
import { airportLabel, clockChangeLabel, dayShiftLabel, formatDuration, journey, stopsLabel, type Segment } from './flight-times';
import { countryByCode } from './countries';
import { itemTime, subtypeOf } from './item-types';
import { loungeDetails, loungeOfItem } from './lounges';
import { formatTime, getPrefs } from './prefs';
import { tripCountries, tripRoute } from './trip-stats';
import { shortName } from './profile';
import type { ItineraryItem, Trip } from './types';

/**
 * The printable itinerary: a standalone HTML document built from the trip's data (not a print of the
 * screen), laid out for paper. A first page with everything you'd need if your phone went missing
 * (flights, stays, confirmation codes, emergency numbers), then the trip day by day, then ideas and
 * ticket images. Black on white with thin rules, so it prints well in greyscale and uses little ink.
 * Times and dates follow the reader's display preferences.
 */

export type PrintOptions = {
  /** Loose ideas that aren't on a day yet. */
  ideas: boolean;
  /** Planners only: what each plan costs, and the total. */
  prices: boolean;
  /** Each plan's notes. */
  notes: boolean;
  /** Emergency numbers for the countries on the route, and lines to fill in by hand. */
  emergency: boolean;
  /** Planners only: ticket and boarding pass photos, one per page at the end. */
  ticketImages: boolean;
};

export type PrintFile = { name: string; image: boolean; url?: string };
/** Street address and phone, looked up for stays (and places) when we can find them. */
export type PrintPlace = { address?: string; phone?: string; website?: string };

export type PrintInput = {
  trip: Trip;
  items: ItineraryItem[];
  /** Everyone on the trip, with a note when they aren't a plain "going" (Maybe, Invited). */
  travellers: { id: string; name: string; note?: string }[];
  options: PrintOptions;
  /** Planners only. */
  prices?: Record<string, string>;
  total?: string | null;
  /** Planners only: the tickets and files on each plan. */
  files?: Record<string, PrintFile[]>;
  places?: Record<string, PrintPlace>;
  /** The site's address, printed small in the footer. */
  link?: string;
  /** Pro planners: their business name, logo and contact, printed in place of our name. */
  brand?: PrintBrand;
};

export type PrintBrand = { name: string; logoUrl?: string; contact: string[] };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const esc = (s: string | null | undefined) =>
  (s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const date = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);
/** "Apr 2" or "2 Apr" */
const md = (iso: string) => {
  const d = date(iso);
  const m = MONTHS[d.getUTCMonth()].slice(0, 3);
  return getPrefs().dateOrder === 'dm' ? `${d.getUTCDate()} ${m}` : `${m} ${d.getUTCDate()}`;
};
/** "Fri, Apr 2" */
const short = (iso: string) => `${WEEKDAYS[date(iso).getUTCDay()].slice(0, 3)}, ${md(iso)}`;
/** "Friday, April 2, 2027" or "Friday 2 April 2027" */
const long = (iso: string) => {
  const d = date(iso);
  const wd = WEEKDAYS[d.getUTCDay()];
  const m = MONTHS[d.getUTCMonth()];
  return getPrefs().dateOrder === 'dm' ? `${wd} ${d.getUTCDate()} ${m} ${d.getUTCFullYear()}` : `${wd}, ${m} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
};
const t = (time: string | null | undefined) => esc(formatTime(time));
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const byTime = (a: ItineraryItem, b: ItineraryItem) => itemTime(a).localeCompare(itemTime(b));
const typeLabel = (i: ItineraryItem) => (i.category === 'other' && i.subtype === 'other' ? 'Note' : subtypeOf(i.category, i.subtype).label);
const code = (c: string | undefined) => (c ? `<span class="code">${esc(c)}</span>` : '');

function airportLine(s: Segment, end: 'from' | 'to'): string {
  const a = end === 'from' ? s.fromAirport : s.toAirport;
  const place = end === 'from' ? s.from : s.to;
  if (!a) return esc(place);
  const city = a.city && !airportLabel(a).toLowerCase().includes(a.city.toLowerCase()) ? `, ${a.city}` : '';
  return `<b>${esc(a.code)}</b> ${esc(airportLabel(a))}${esc(city)}`;
}

/** Each flight of a journey: airports in full (handy for a taxi), local times, length and connections. */
function travelBlock(item: ItineraryItem): string {
  const j = journey(item);
  if (!j) return '';
  const flight = item.subtype === 'flight';
  const rows = j.segments
    .map((s, i) => {
      const number = [s.airline, s.flightNumber].filter(Boolean).join(' ');
      const shift = dayShiftLabel(s.dayShift);
      const leg = `
        <div class="leg">
          ${j.segments.length > 1 ? `<div class="leg-head">${flight ? 'Flight' : 'Leg'} ${i + 1} of ${j.segments.length}${number ? ` · ${esc(number)}` : ''}${s.minutes ? ` · ${formatDuration(s.minutes)}` : ''}</div>` : ''}
          <table class="legs">
            <tr><td class="lbl">${flight ? 'Departs' : 'Leaves'}</td><td class="when">${t(s.time)}${s.day && s.day !== item.day ? ` <span class="muted">${esc(short(s.day))}</span>` : ''}</td><td>${airportLine(s, 'from')}</td></tr>
            <tr><td class="lbl">Arrives</td><td class="when">${t(s.endTime)}${shift ? ` <sup>${shift}</sup>` : ''}${s.endDay && s.endDay !== item.day ? ` <span class="muted">${esc(short(s.endDay))}</span>` : ''}</td><td>${airportLine(s, 'to')}</td></tr>
          </table>
        </div>`;
      const lay = j.layovers[i];
      const layover = lay
        ? `<div class="layover">Connection${lay.minutes !== null ? ` ${formatDuration(lay.minutes)}` : ''} in ${esc(lay.at?.city ?? lay.place)}${lay.at ? ` (${esc(lay.at.code)})` : ''}${lay.changeAirport ? ' · <b>change airports</b>' : ''}</div>`
        : '';
      return leg + layover;
    })
    .join('');
  const facts = [
    j.minutes && j.segments.length > 1 ? `${formatDuration(j.minutes)} in all` : j.segments.length === 1 && j.minutes ? formatDuration(j.minutes) : '',
    flight ? stopsLabel(j) : '',
    clockChangeLabel(j),
  ].filter(Boolean);
  return rows + (facts.length ? `<div class="muted small">${esc(facts.join(' · '))}</div>` : '');
}

function placeLines(p: PrintPlace | undefined, location: string | undefined, skipLocation = false): string {
  const lines: string[] = [];
  if (p?.address) lines.push(esc(p.address));
  else if (location && !skipLocation) lines.push(esc(location));
  const contact = [p?.phone && `Tel ${esc(p.phone)}`, p?.website && esc(p.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))].filter(Boolean);
  if (contact.length) lines.push(contact.join(' · '));
  return lines.map((l) => `<div>${l}</div>`).join('');
}

function itemBlock(item: ItineraryItem, input: PrintInput, opts: { idea?: boolean } = {}): string {
  const d = item.details;
  const { options } = input;
  const files = input.files?.[item.id] ?? [];
  const price = options.prices ? input.prices?.[item.id] : undefined;
  const who = d.who?.length ? d.who.map((id) => input.travellers.find((p) => p.id === id)).filter((p) => !!p).map((p) => shortName(p!)) : [];
  const place = input.places?.[item.id];
  const body: string[] = [];

  if (item.category === 'travel') {
    body.push(travelBlock(item));
  } else if (item.category === 'stay') {
    const n = stayNights(item);
    const stay = [
      item.time ? `Check in ${t(item.time)}` : 'Check in',
      d.endDay ? `Check out ${esc(short(d.endDay))}${d.endTime ? ` ${t(d.endTime)}` : ''}` : '',
      n ? plural(n, 'night') : '',
    ].filter(Boolean);
    body.push(`<div>${stay.join(' · ')}</div>`);
    body.push(placeLines(place, d.location));
  } else {
    const lounge = loungeOfItem(item);
    if (lounge) {
      const ld = loungeDetails(lounge);
      body.push(`<div>${esc([lounge.airport, lounge.terminal, ld.hours].filter(Boolean).join(' · '))}</div>`);
    }
    if (d.placeName) body.push(`<div>At ${esc(d.placeName)}</div>`);
    if (d.endDay && d.endDay !== item.day) body.push(`<div>Until ${esc(short(d.endDay))}${d.endTime ? ` ${t(d.endTime)}` : ''}</div>`);
    if (!lounge) body.push(placeLines(place, d.location));
  }

  const meta: string[] = [];
  if (d.confirmation) meta.push(`<div class="conf">Confirmation ${code(d.confirmation)}</div>`);
  if (who.length) meta.push(`<div class="small">Just ${esc(who.join(', '))}</div>`);
  if (price) meta.push(`<div class="small">Price ${esc(price)}</div>`);
  if (files.length) meta.push(`<div class="small">On file: ${esc(files.map((f) => f.name).join(', '))}</div>`);
  if (options.notes && d.notes?.trim()) meta.push(`<div class="notes">${esc(d.notes.trim()).replace(/\n/g, '<br>')}</div>`);

  const flightName = item.category === 'travel' && item.subtype === 'flight' && !d.legs?.length ? [d.airline, d.flightNumber].filter(Boolean).join(' ') : '';
  const when = opts.idea ? '' : item.category === 'travel' ? t(item.time) : item.time ? t(item.time) : d.endTime && (!d.endDay || d.endDay === item.day) ? `until ${t(d.endTime)}` : '';
  const end = !opts.idea && item.category !== 'travel' && item.category !== 'stay' && item.time && d.endTime && (!d.endDay || d.endDay === item.day) ? `<div class="muted">to ${t(d.endTime)}</div>` : '';
  return `
    <div class="item">
      <div class="time">${when}${end}</div>
      <div class="body">
        <div class="kind">${esc(typeLabel(item))}${flightName ? ` · ${esc(flightName)}` : ''}</div>
        <div class="title">${esc(item.title)}</div>
        ${body.filter(Boolean).join('')}
        ${meta.join('')}
      </div>
    </div>`;
}

function markerRow(time: string, text: string): string {
  return `<div class="item marker"><div class="time">${time}</div><div class="body">${text}</div></div>`;
}

/** The first page: the trip in brief, and every booking with its code. */
function keyDetails(input: PrintInput, dated: ItineraryItem[]): string {
  const travel = dated.filter((i) => i.category === 'travel');
  const stays = dated.filter((i) => i.category === 'stay');
  const others = dated.filter((i) => (i.category === 'activity' || i.category === 'other') && (i.details.confirmation || input.files?.[i.id]?.length));
  const out: string[] = [];

  if (travel.length) {
    const rows = travel
      .flatMap((item) => {
        const j = journey(item);
        const segs = j?.segments ?? [];
        return segs.map((s, k) => {
          const number = [s.airline, s.flightNumber].filter(Boolean).join(' ') || (item.subtype === 'flight' ? '' : typeLabel(item));
          const from = s.fromAirport?.code ?? s.from;
          const to = s.toAirport?.code ?? s.to;
          const shift = dayShiftLabel(s.dayShift);
          return `<tr>
            <td class="nowrap">${s.day ? esc(short(s.day)) : ''}</td>
            <td>${esc(number)}</td>
            <td class="nowrap"><b>${esc(from)}</b> → <b>${esc(to)}</b></td>
            <td class="nowrap">${t(s.time)}</td>
            <td class="nowrap">${t(s.endTime)}${shift ? ` <sup>${shift}</sup>` : ''}</td>
            <td>${k === 0 ? code(item.details.confirmation) : ''}</td>
          </tr>`;
        });
      })
      .join('');
    out.push(`
      <section class="block">
        <h2>Flights &amp; transport</h2>
        <table class="grid">
          <thead><tr><th>Date</th><th>Flight</th><th>Route</th><th>Departs</th><th>Arrives</th><th>Confirmation</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <p class="muted small">Local times at each airport or station. <sup>+1</sup> lands the next day.</p>
      </section>`);
  }

  if (stays.length) {
    const rows = stays
      .map((s) => {
        const p = input.places?.[s.id];
        const n = stayNights(s);
        return `<tr>
          <td><b>${esc(s.title)}</b><div class="small">${placeLines(p, s.details.location)}</div></td>
          <td class="nowrap">${s.day ? esc(short(s.day)) : ''}${s.time ? `<div class="small">${t(s.time)}</div>` : ''}</td>
          <td class="nowrap">${s.details.endDay ? esc(short(s.details.endDay)) : ''}${s.details.endTime ? `<div class="small">${t(s.details.endTime)}</div>` : ''}</td>
          <td class="num">${n || ''}</td>
          <td>${code(s.details.confirmation)}</td>
        </tr>`;
      })
      .join('');
    out.push(`
      <section class="block">
        <h2>Where you're staying</h2>
        <table class="grid">
          <thead><tr><th>Stay</th><th>Check in</th><th>Check out</th><th class="num">Nights</th><th>Confirmation</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </section>`);
  }

  if (others.length) {
    const rows = others
      .map(
        (i) => `<tr>
          <td class="nowrap">${i.day ? esc(short(i.day)) : ''}${i.time ? `<div class="small">${t(i.time)}</div>` : ''}</td>
          <td><b>${esc(i.title)}</b><div class="small muted">${esc(typeLabel(i))}${i.details.location ? ` · ${esc(i.details.location)}` : ''}</div></td>
          <td>${code(i.details.confirmation)}${input.files?.[i.id]?.length ? `<div class="small">${plural(input.files[i.id].length, 'file')} on file</div>` : ''}</td>
        </tr>`,
      )
      .join('');
    out.push(`
      <section class="block">
        <h2>Other bookings</h2>
        <table class="grid">
          <thead><tr><th>When</th><th>What</th><th>Confirmation</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </section>`);
  }
  return out.join('');
}

function emergencyBlock(input: PrintInput): string {
  const route = tripRoute(input.items);
  const countries = tripCountries(route.filter((s) => !s.home).map((s) => s.name));
  const numbers = countries
    .map((c) => ({ c, n: emergencyNumbers(c), name: countryByCode(c)?.name ?? c }))
    .filter((x) => x.n)
    .map((x) => `<tr><td>${esc(x.name)}</td><td><b>${esc(emergencyLabel(x.n!))}</b></td></tr>`)
    .join('');
  const line = (label: string) => `<div class="fill"><span>${label}</span></div>`;
  return `
    <section class="block emergency">
      <h2>In an emergency</h2>
      ${numbers ? `<table class="plain">${numbers}</table>` : ''}
      <div class="fills">
        ${line('Emergency contact')}
        ${line('Travel insurance and policy number')}
        ${line('Passport numbers')}
        ${line('Bank / card lost or stolen line')}
      </div>
    </section>`;
}

function dayByDay(input: PrintInput, dated: ItineraryItem[]): string {
  const { trip } = input;
  const start = trip.startDate ?? dated.map((i) => i.day!).sort()[0];
  const endCandidates = dated.flatMap((i) => [i.day!, i.details.endDay]).filter((d): d is string => !!d).sort();
  const end = trip.endDate ?? endCandidates[endCandidates.length - 1];
  if (!start || !end) return '';
  const days = daysBetween(start, end);
  return days
    .map((day, index) => {
      const own = dated.filter((i) => i.day === day).sort(byTime);
      const morning: string[] = [];
      const evening: string[] = [];
      for (const i of dated) {
        const e = i.details.endDay;
        if (!i.day || !e || i.day >= day || day > e) continue;
        if (i.category === 'stay') {
          if (day === e) morning.push(markerRow(t(i.details.endTime), `Check out of <b>${esc(i.title)}</b>`));
          else evening.push(markerRow('', `Overnight at <b>${esc(i.title)}</b> <span class="muted">· night ${daysBetween(i.day, day).length} of ${stayNights(i)}</span>`));
        } else if (i.category === 'travel') {
          if (day === e) morning.push(markerRow(t(i.details.endTime), `Arrive ${esc(i.details.to ?? '')} <span class="muted">· ${esc(i.title)}</span>`));
        } else if (day === e) {
          morning.push(markerRow(t(i.details.endTime), `Ends: ${esc(i.title)}`));
        } else {
          morning.push(markerRow('', `Continues: ${esc(i.title)} <span class="muted">· day ${daysBetween(i.day, day).length} of ${daysBetween(i.day, e).length}</span>`));
        }
      }
      const places = [...new Set(own.map((i) => (i.category === 'travel' ? i.details.to : i.details.location)).filter((p): p is string => !!p?.trim()))].slice(0, 3);
      const empty = !own.length && !morning.length && !evening.length;
      return `
        <section class="day">
          <div class="day-head">
            <div class="day-no">Day ${index + 1}</div>
            <div class="day-date">${esc(long(day))}</div>
            ${places.length ? `<div class="day-places">${esc(places.join(' · '))}</div>` : ''}
          </div>
          ${morning.join('')}
          ${own.map((i) => itemBlock(i, input)).join('')}
          ${evening.join('')}
          ${empty ? markerRow('', '<span class="muted">Nothing planned</span>') : ''}
        </section>`;
    })
    .join('');
}

const styles = (foot: string) => `
  @page { @bottom-left { content: "${foot.replace(/["\\<>]/g, '')}"; font: 7.5pt -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #777; } @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 7.5pt -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #777; } }
  @page { size: auto; margin: 16mm 15mm 18mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; color: #111; font: 10pt/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
  .page { max-width: 180mm; margin: 0 auto; }
  h1 { font-size: 24pt; line-height: 1.15; margin: 2mm 0 1.5mm; letter-spacing: -0.01em; }
  h2 { font-size: 9pt; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 2mm; color: #111; }
  .eyebrow { font-size: 8pt; text-transform: uppercase; letter-spacing: 0.12em; color: #555; display: flex; justify-content: space-between; border-bottom: 1.5pt solid #111; padding-bottom: 1.5mm; }
  .sub { font-size: 11pt; margin: 0; }
  .route { margin: 1.5mm 0 0; font-size: 10pt; }
  .people { margin: 1.5mm 0 0; font-size: 9.5pt; color: #333; }
  .block { margin-top: 7mm; break-inside: avoid; }
  table { border-collapse: collapse; width: 100%; }
  .grid th { text-align: left; font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.06em; color: #555; font-weight: 600; border-bottom: 0.75pt solid #111; padding: 1mm 2mm 1mm 0; }
  .grid td { border-bottom: 0.5pt solid #ccc; padding: 1.6mm 2mm 1.6mm 0; vertical-align: top; }
  .grid tr { break-inside: avoid; }
  .plain td { padding: 0.8mm 4mm 0.8mm 0; }
  .num { text-align: right; }
  .nowrap { white-space: nowrap; }
  .code { font-family: "SF Mono", Menlo, Consolas, "Courier New", monospace; font-weight: 700; letter-spacing: 0.06em; font-size: 10pt; }
  .muted { color: #666; }
  .small { font-size: 8.5pt; }
  sup { font-size: 7pt; }
  .fills { margin-top: 3mm; display: grid; grid-template-columns: 1fr 1fr; column-gap: 8mm; }
  .fill { border-bottom: 0.5pt solid #999; height: 10mm; display: flex; align-items: flex-start; }
  .fill span { font-size: 7.5pt; color: #666; padding-top: 0.6mm; }
  .section-title { break-before: page; border-bottom: 1.5pt solid #111; padding-bottom: 1.5mm; margin: 0 0 4mm; font-size: 16pt; }
  .section-title.flow { break-before: auto; margin-top: 8mm; }
  .day { margin-bottom: 5mm; }
  .day-head { display: flex; align-items: baseline; gap: 3mm; flex-wrap: wrap; border-bottom: 0.75pt solid #111; padding-bottom: 1mm; margin-bottom: 1mm; break-after: avoid; }
  .day-no { font-weight: 800; font-size: 11pt; }
  .day-date { font-size: 11pt; }
  .day-places { margin-left: auto; font-size: 8.5pt; color: #555; }
  .item { display: grid; grid-template-columns: 22mm 1fr; gap: 3mm; padding: 2mm 0; border-bottom: 0.5pt solid #ddd; break-inside: avoid; }
  .item:last-child { border-bottom: 0; }
  .item.marker { padding: 1.2mm 0; font-size: 9pt; }
  .time { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .time .muted { font-weight: 400; }
  .kind { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.07em; color: #555; }
  .title { font-weight: 700; font-size: 10.5pt; }
  .leg { margin-top: 1mm; }
  .leg-head { font-size: 8.5pt; color: #444; }
  .legs td { padding: 0.3mm 3mm 0.3mm 0; vertical-align: top; }
  .legs .lbl { color: #666; width: 15mm; font-size: 8.5pt; }
  .legs .when { width: 26mm; font-weight: 700; white-space: nowrap; }
  .layover { margin: 1mm 0 0 0; padding-left: 2mm; border-left: 1.5pt solid #bbb; font-size: 8.5pt; }
  .conf { margin-top: 1mm; }
  .notes { margin-top: 1mm; font-size: 9pt; color: #333; border-left: 1.5pt solid #ddd; padding-left: 2mm; }
  .ticket { text-align: center; }
  .ticket ~ .ticket { break-before: page; }
  .ticket img { max-width: 100%; max-height: 225mm; object-fit: contain; }
  .ticket .cap { font-size: 9pt; margin-bottom: 3mm; text-align: left; }
  .brand { display: flex; align-items: center; gap: 4mm; margin-bottom: 4mm; }
  .brand img { max-height: 16mm; max-width: 45mm; object-fit: contain; }
  .brand b { display: block; font-size: 13pt; }
  .brand span { display: block; font-size: 8.5pt; color: #555; margin-top: 0.5mm; }
  footer { margin-top: 8mm; font-size: 7.5pt; color: #777; border-top: 0.5pt solid #ccc; padding-top: 1.5mm; }
  @media screen { body { padding: 12mm; background: #f2f2f2; } .page { background: #fff; padding: 14mm; box-shadow: 0 1px 6px rgba(0,0,0,0.12); } }
`;

/** The whole printable document, ready for the browser's print dialog or expo-print. */
export function tripPrintHtml(input: PrintInput): string {
  const { trip, items, options } = input;
  const dated = items.filter((i) => i.day);
  const ideas = items.filter((i) => !i.day);
  const route = tripRoute(items);
  const routeText = route.map((s) => `${s.name}${s.nights && !s.home ? ` (${plural(s.nights, 'night')})` : ''}`).join(' → ');
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate).length : 0;
  const nights = route.filter((s) => !s.home).reduce((n, s) => n + s.nights, 0);
  const dates =
    trip.startDate && trip.endDate
      ? `${esc(long(trip.startDate))} to ${esc(long(trip.endDate))}${days ? ` · ${plural(days, 'day')}` : ''}${nights ? `, ${plural(nights, 'night')}` : ''}`
      : '';
  const travellers = input.travellers.map((p) => `${esc(p.name)}${p.note ? ` <span class="muted">(${esc(p.note)})</span>` : ''}`).join(', ');
  const now = new Date();
  const printed = `${md(now.toISOString())}, ${now.getFullYear()} ${formatTime(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`)}`;
  const tickets = options.ticketImages
    ? items
        .filter((i) => input.files?.[i.id]?.some((f) => f.image && f.url))
        .sort((a, b) => `${a.day ?? '9999'}${itemTime(a)}`.localeCompare(`${b.day ?? '9999'}${itemTime(b)}`))
        .flatMap((i) =>
          input.files![i.id]
            .filter((f) => f.image && f.url)
            .map(
              (f) => `
          <section class="ticket">
            <div class="cap"><b>${esc(i.title)}</b>${i.day ? ` · ${esc(short(i.day))}` : ''}${i.details.confirmation ? ` · Confirmation ${code(i.details.confirmation)}` : ''}<div class="muted small">${esc(f.name)}</div></div>
            <img src="${esc(f.url)}" alt="${esc(f.name)}">
          </section>`,
            ),
        )
    : [];
  const pdfsOnly = options.ticketImages && input.files && Object.values(input.files).some((list) => list.some((f) => !f.image));

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(trip.title)} · Itinerary</title>
<style>${styles(`${trip.title} · Itinerary`)}</style>
</head>
<body>
<div class="page">
  ${
    input.brand
      ? `<div class="brand">${input.brand.logoUrl ? `<img src="${esc(input.brand.logoUrl)}" alt="">` : ''}<div><b>${esc(input.brand.name)}</b>${
          input.brand.contact.length ? `<span>${input.brand.contact.map(esc).join(' · ')}</span>` : ''
        }</div></div>`
      : ''
  }
  <div class="eyebrow"><span>Trip itinerary</span><span>${input.brand ? `Prepared by ${esc(input.brand.name)}` : 'getmethere.travel'}</span></div>
  <h1>${esc(trip.title)}</h1>
  ${dates ? `<p class="sub">${dates}</p>` : ''}
  ${route.length > 1 ? `<p class="route">${esc(routeText)}</p>` : ''}
  ${travellers ? `<p class="people"><b>Travellers</b> ${travellers}</p>` : ''}
  ${options.prices && input.total ? `<p class="people"><b>Priced so far</b> ${esc(input.total)}</p>` : ''}

  ${keyDetails(input, dated)}
  ${options.emergency ? emergencyBlock(input) : ''}

  ${dated.length ? `<h2 class="section-title">Day by day</h2>${dayByDay(input, dated)}` : ''}

  ${options.ideas && ideas.length ? `<h2 class="section-title flow">Ideas, not on a day yet</h2>${ideas.map((i) => itemBlock(i, input, { idea: true })).join('')}` : ''}

  ${tickets.length ? `<h2 class="section-title">Tickets</h2>${pdfsOnly ? '<p class="muted small">PDF tickets aren\'t included here: print them from the trip on their own.</p>' : ''}${tickets.join('')}` : ''}

  <footer>${input.brand ? `${esc(input.brand.name)}${input.brand.contact.length ? ` · ${input.brand.contact.map(esc).join(' · ')}` : ''} · ` : ''}Printed ${esc(printed)}${input.link && !input.brand ? ` · ${esc(input.link)}` : ''} · Times are local. Check with your airline or hotel for last-minute changes.</footer>
</div>
</body>
</html>`;
}
