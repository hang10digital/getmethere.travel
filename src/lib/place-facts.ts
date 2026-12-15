/**
 * What a place page (and the place pop-up on a trip) says about a place in a few lines: its booking
 * box and its quick facts. Shared so the two never disagree.
 */
import { Accent } from '@/constants/theme';
import type { LineIconName } from '@/components/line-icon';
import { timeLabel, type Place } from './discover';
import { placeTickets, stayBooking } from './place-booking';
import type { PlaceInfo } from './place-info';
import { formatTime } from './prefs';
import { PRICE_LEVELS, priceLabel, priceLevel } from './stays';
import { COST_OPTIONS, guessCost } from './thing-filters';
import type { Category } from './types';

type Osm = PlaceInfo['osm'];
type Google = PlaceInfo['google'];

export type Book = { title: string; button: string; url: string; note: string; short: string };

/** What the booking box offers: a hotel search (with dates once picked) or a real ticket page. */
export function bookingFor(p: { name: string; town?: string; category?: Category; subtype: string; placeKey: string; checkIn?: string; checkOut?: string }): Book | null {
  const { name, town, category, subtype, placeKey } = p;
  const tickets = category === 'activity' ? placeTickets({ placeKey }) : null;
  const stayLink =
    category === 'stay' ? stayBooking({ name, where: town, placeKey, subtype, checkIn: p.checkIn || undefined, checkOut: p.checkOut || undefined }) : null;
  return stayLink
    ? {
        title: 'Prices and availability',
        button: stayLink.label,
        url: stayLink.url,
        note:
          stayLink.kind === 'hotel'
            ? "Finds this hotel on Booking.com, Expedia or Hotels.com. If they don't list it, you'll see hotels nearby instead."
            : `Hotels and rentals around ${town || name} on Booking.com, Expedia and more.`,
        short: stayLink.kind === 'hotel' ? 'Booking.com, Expedia and more' : `Stays around ${town || name}`,
      }
    : tickets
      ? {
          title: 'Tickets',
          button: tickets.label,
          url: tickets.url,
          note: tickets.title ? `${tickets.title}, on Tiqets.` : 'Opens the ticket page on Tiqets.',
          short: 'On Tiqets',
        }
      : null;
}

export type QuickFact = { icon: LineIconName; label: string; value: string; strong?: string };
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * The card's quick facts, only those we really know: hours (open now when known), cost (what travellers
 * paid, else a guess from the kind of place, said so), how long travellers give it, and the months they go.
 */
export function quickFacts(o: { category?: Category; name: string; subtype: string; g: Google; osm: Osm; place: Place | null; costBand?: number }): QuickFact[] {
  const out: QuickFact[] = [];
  const { g, osm } = o;
  if (o.category !== 'stay') {
    const hours = !g?.hours?.length && osm?.hours ? osm.hours.replace(/\b(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})\b/g, (_m, a, b) => `${formatTime(a)} – ${formatTime(b)}`).replace(/;\s*/g, ' · ') : '';
    if (g?.openNow !== undefined) out.push({ icon: 'clock', label: 'Hours', value: g.openNow ? 'Open now' : 'Closed now', strong: g.openNow ? Accent : '#D93F3F' });
    else if (hours) out.push({ icon: 'clock', label: 'Hours', value: hours });
  }
  if (o.category === 'stay') {
    const level = priceLevel({ title: o.name, subtype: o.subtype });
    if (level) out.push({ icon: 'wallet', label: 'Price guide', value: `${priceLabel(level)} · ${PRICE_LEVELS[level - 1].hint.toLowerCase()}` });
  } else {
    const known = o.costBand !== undefined && o.costBand >= 0 && o.costBand <= 3;
    const band = known ? o.costBand : guessCost({ title: o.name, subtype: o.subtype });
    if (band !== undefined) {
      const opt = COST_OPTIONS[band];
      out.push({ icon: 'wallet', label: known ? 'Cost (what travellers paid)' : 'Cost (rough guide)', value: band === 0 ? 'Free' : `${opt.label} · ${opt.hint.toLowerCase()} a person` });
    }
    const time = timeLabel(o.place?.timeOfDay);
    if (time) out.push({ icon: 'sun', label: 'Time needed', value: time });
  }
  // The months travellers went, once a few trips say: the busiest ones, in calendar order.
  const counts = new Array(12).fill(0) as number[];
  for (const t of o.place?.trips ?? []) {
    const m = t.startDate ? Number(t.startDate.slice(5, 7)) - 1 : -1;
    if (m >= 0 && m < 12) counts[m]++;
  }
  const dated = counts.reduce((a, b) => a + b, 0);
  if (dated >= 2) {
    const top = Math.max(...counts);
    const months = counts.map((c, m) => (c >= Math.max(1, top / 2) ? m : -1)).filter((m) => m >= 0);
    if (months.length <= 4) out.push({ icon: 'calendar', label: 'When travellers go', value: joinWords(months.map((m) => MONTH_NAMES[m])) });
  }
  return out;
}

/** "a, b and c" */
export function joinWords(words: string[]): string {
  return words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
