/**
 * What we can tell about a hotel from its name and kind, for the hotels page filters: its brand
 * (loyalty program), its style, and a rough price level.
 *
 * The price level is an estimate from the brand and kind of stay ("Park Hyatt" is $$$$, a hostel is $),
 * not a quoted rate. Independent hotels we can't place are left without one rather than guessed.
 */
import { SAMPLE_HOTEL_DEALS } from './deals';
import { cityKeyOf, placeId, type City, type Place } from './discover';
import { hotelProgramOf } from './wallet';

export const BRANDS: { value: string; label: string }[] = [
  { value: 'hilton', label: 'Hilton' },
  { value: 'marriott', label: 'Marriott' },
  { value: 'hyatt', label: 'Hyatt' },
  { value: 'ihg', label: 'IHG' },
  { value: 'accor', label: 'Accor' },
  { value: 'independent', label: 'Independent' },
];
export const brandOf = (name: string) => hotelProgramOf(name)?.id ?? 'independent';

export type StayStyle = 'Hotel' | 'Luxury' | 'Boutique' | 'Resort' | 'Ryokan' | 'Capsule' | 'Hostel' | 'Camping' | 'Other';
export const STAY_STYLES: StayStyle[] = ['Luxury', 'Boutique', 'Hotel', 'Resort', 'Ryokan', 'Capsule', 'Hostel', 'Camping', 'Other'];

const LUXURY =
  /park hyatt|aman\b|aman |four seasons|ritz|mandarin oriental|peninsula|st\.? regis|hoshinoya|waldorf|conrad|rosewood|edition|bulgari|shangri|raffles|belmond|six senses|capella|langham|savoy|claridge|fairmont|oberoi|taj |one&only|banyan tree|janu|andaz|w hotel|^w /i;
const UPSCALE =
  /hyatt regency|grand hyatt|marriott|westin|sheraton|intercontinental|hilton|sofitel|kimpton|le m[ée]ridien|renaissance|pullman|swiss[oô]tel|okura|imperial|prince|cerulean|hotel del|palace|grand /i;
const MIDRANGE = /holiday inn|hampton|courtyard|ibis styles|novotel|mercure|moxy|citizenm|aloft|hyatt place|hyatt house|gracery|tokyu|dormy|sotetsu|premier inn|travelodge|best western|motel|inn\b/i;
const BUDGET = /ibis\b|nine hours|capsule|hostel|backpackers|generator|a&o|meininger|campsite|camping|kampground|koa\b/i;
const BOUTIQUE = /boutique|design|loft|house\b|kimpton|ace hotel|citizenm|hoxton|the [a-z]+ hotel|trunk|k5|wired/i;
const RESORT = /resort|spa|lodge|island|beach|disney/i;
const RYOKAN = /ryokan|onsen|\binn\b.*(kyoto|hakone)|hoshinoya|kai |yado/i;

export function stayStyle(p: Pick<Place, 'title' | 'subtype'>): StayStyle {
  const n = p.title;
  if (p.subtype === 'hostel') return 'Hostel';
  if (p.subtype === 'camping') return 'Camping';
  if (/capsule|nine hours/i.test(n)) return 'Capsule';
  if (RYOKAN.test(n)) return 'Ryokan';
  if (LUXURY.test(n)) return 'Luxury';
  if (RESORT.test(n)) return 'Resort';
  if (BOUTIQUE.test(n)) return 'Boutique';
  if (p.subtype === 'hotel') return 'Hotel';
  return 'Other';
}

/** 1 ($) to 4 ($$$$), or undefined when we can't tell. */
export function priceLevel(p: Pick<Place, 'title' | 'subtype'>): number | undefined {
  const n = p.title;
  if (p.subtype === 'hostel' || p.subtype === 'camping' || BUDGET.test(n)) return 1;
  if (LUXURY.test(n) || /hoshinoya|ryokan/i.test(n)) return 4;
  if (UPSCALE.test(n) || RESORT.test(n)) return 3;
  if (MIDRANGE.test(n)) return 2;
  return undefined;
}

export const priceLabel = (level: number) => '$'.repeat(level);
export const PRICE_LEVELS = [
  { value: 1, label: '$', hint: 'Hostels, capsules, campsites, budget chains' },
  { value: 2, label: '$$', hint: 'Mid-range chains and simple hotels' },
  { value: 3, label: '$$$', hint: 'Upscale chains and resorts' },
  { value: 4, label: '$$$$', hint: 'Luxury hotels and ryokan' },
];

/**
 * Every hotel for a city's stays page, each once: where travellers stayed (from their trips), then our
 * picks from Discover → Hotels that no traveller has stayed at yet. A hotel is the same place whichever
 * list it came from (same key, same place page), so nothing gets a second page.
 */
export function cityStays(city: Pick<City, 'key' | 'stays'>): (Place & { pick?: string })[] {
  const out: (Place & { pick?: string })[] = city.stays.map((p) => ({ ...p }));
  for (const d of SAMPLE_HOTEL_DEALS) {
    if (cityKeyOf(d.city) !== city.key) continue;
    const key = placeId(d.name);
    const known = out.find((p) => p.key === key);
    if (known) {
      known.pick = d.note ?? 'Our pick';
      continue;
    }
    out.push({ key, title: d.name, cityKey: city.key, location: d.city, category: 'stay', subtype: 'hotel', trips: [], tips: [], dayTrip: false, pick: d.note ?? 'Our pick' });
  }
  return out;
}
