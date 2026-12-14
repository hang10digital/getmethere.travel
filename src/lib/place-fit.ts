import type { Category } from './types';

/**
 * Which search results fit the kind of plan being added, so a hotel search never offers a doctor's
 * office. Google's suggestions carry place types (free with the suggestion); our own places carry a
 * category. Suggestions without types are kept: we can't tell, and the person can still pick.
 */
const LODGING = new Set([
  'lodging', 'hotel', 'motel', 'hostel', 'resort_hotel', 'inn', 'bed_and_breakfast', 'guest_house', 'extended_stay_hotel',
  'farmstay', 'private_guest_room', 'cottage', 'japanese_inn', 'budget_japanese_inn', 'ski_resort',
]);
const CAMPING = new Set(['campground', 'rv_park', 'camping_cabin', 'park', 'national_park', 'state_park', 'hiking_area']);
/** An address or a town: where a rental, a friend's place or a campsite without a listing is. */
const ADDRESS = new Set(['street_address', 'premise', 'subpremise', 'route', 'geocode', 'locality', 'neighborhood', 'sublocality', 'postal_code']);
/** Never a plan, whatever is typed. */
const NOT_A_PLAN = new Set([
  'doctor', 'dentist', 'dental_clinic', 'medical_clinic', 'medical_lab', 'hospital', 'general_hospital', 'physiotherapist',
  'chiropractor', 'pharmacy', 'drugstore', 'veterinary_care', 'insurance_agency', 'lawyer', 'accounting', 'real_estate_agency',
  'tax_preparation_service', 'car_repair', 'car_dealer', 'funeral_home', 'plumber', 'electrician', 'locksmith',
]);

export type PlanKind = { category: Category; subtype?: string };

/** Does a Google suggestion with these types fit the plan? */
export function googleFits(kind: PlanKind | undefined, types: string[] | undefined): boolean {
  if (!kind || !types?.length) return true;
  if (types.some((t) => NOT_A_PLAN.has(t))) return false;
  if (kind.category !== 'stay') return true;
  const lodging = types.some((t) => LODGING.has(t));
  if (kind.subtype === 'hotel' || kind.subtype === 'hostel') return lodging;
  if (kind.subtype === 'camping') return lodging || types.some((t) => CAMPING.has(t) || ADDRESS.has(t));
  // Rentals and "other" stays are often a street address.
  return lodging || types.some((t) => ADDRESS.has(t));
}

/** Words a stay search box asks for, by kind: "Search hotels near Mammoth Lakes". */
export function searchHint(kind: PlanKind, near?: string): { label: string; placeholder: string } {
  const town = near?.split(',')[0].trim();
  const at = town ? ` near ${town}` : '';
  if (kind.category === 'stay') {
    const what =
      kind.subtype === 'hotel'
        ? ['Hotel', 'hotels']
        : kind.subtype === 'hostel'
          ? ['Hostel', 'hostels']
          : kind.subtype === 'rental'
            ? ['Rental', 'rentals or type an address']
            : kind.subtype === 'camping'
              ? ['Campsite', 'campgrounds']
              : ['Where you’re staying', 'places to stay'];
    return { label: what[0], placeholder: `Search ${what[1]}${at}` };
  }
  return { label: 'Place or plan', placeholder: `Search places${at}, or type a plan` };
}

/** First words of a name: "Kaname Inn" starts words "kaname", "inn". Typed "name" doesn't match it. */
export function startsAWord(name: string, slugTyped: string, slugName: string): boolean {
  if (!slugTyped) return true;
  return slugName.startsWith(slugTyped) || slugName.includes(`-${slugTyped}`) || name.toLowerCase().startsWith(slugTyped.replace(/-/g, ' '));
}
