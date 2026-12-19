/**
 * Live hotel prices for the stays in an AI draft (and the trip assistant's suggested stays), from Stay22's
 * Direct Travel API (api/hotel-search.ts). Each hotel stay with dates is searched in its town for those
 * nights; when the hotel the AI named is in the answer, the plan gets its cheapest total for the stay and
 * the booking link. A named hotel that isn't in the answer isn't called sold out: Stay22 may simply not list
 * it, so the reply only says it couldn't be priced.
 *
 * Stay22's API costs us nothing per call (bookings earn commission), so this isn't metered. Without
 * STAY22_API_KEY nothing happens.
 */
import type { DraftItem } from './_ai';
import { fetchStay22, stay22Ready } from './hotel-search';

/** Most stays priced per draft, so a long trip doesn't hold the answer up. */
const MAX_STAYS = 6;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const norm = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\b(the|hotel|hotels|resort|and|&|by|a)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** The hotel the plan names, among Stay22's results: one name inside the other, at least two words or 6 letters. */
function sameHotel(a: string, b: string) {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  const short = x.length <= y.length ? x : y;
  const long = short === x ? y : x;
  return (short.length >= 6 || short.includes(' ')) && long.includes(short);
}

/**
 * Adds stayPrice to each priced hotel stay. Returns a line for the chat reply, e.g. "Hotel prices are
 * today's: Trunk Hotel $412 for 2 nights. I couldn't price Hotel X for those dates, so check it."
 */
export async function fillStayPrices(items: DraftItem[], adults: number): Promise<string> {
  if (!stay22Ready()) return '';
  const stays = items
    .filter((i) => i.category === 'stay' && i.subtype === 'hotel' && DAY.test(i.day) && DAY.test(i.endDay) && i.endDay > i.day && (i.location || '').trim())
    .slice(0, MAX_STAYS);
  const priced: string[] = [];
  const missed: string[] = [];
  await Promise.all(
    stays.map(async (item) => {
      const name = item.placeName || item.title;
      const answer = await fetchStay22(item.location.split(',')[0].trim(), item.day, item.endDay, Math.min(Math.max(1, adults), 8), 1);
      const hit = answer?.hotels.find((h) => sameHotel(h.name, name) && h.total);
      if (!answer) return;
      if (!hit || !hit.total) {
        missed.push(name);
        return;
      }
      const nights = Math.round((Date.parse(item.endDay) - Date.parse(item.day)) / 864e5);
      item.stayPrice = { total: Math.round(hit.total), currency: answer.currency, nights, link: hit.url || hit.offers[0]?.link || '', checkedAt: new Date().toISOString() };
      const money = `${answer.currency === 'USD' ? '$' : `${answer.currency} `}${Math.round(hit.total).toLocaleString('en-US')}`;
      priced.push(`${name} ${money} for ${nights} night${nights === 1 ? '' : 's'}`);
    }),
  );
  const lines: string[] = [];
  if (priced.length) lines.push(`Hotel prices are today's: ${priced.join('; ')}.`);
  if (missed.length) lines.push(`I couldn't price ${missed.slice(0, 3).join(', ')} for those dates, so check availability before you count on ${missed.length === 1 ? 'it' : 'them'}.`);
  return lines.join(' ');
}
