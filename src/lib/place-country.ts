import { countryByName } from './countries';
import { placeOf } from './geo';
import { placeInfo } from './places';
import './geo-now';

/** The ISO code of the country a typed place is in, if we know it. */
export function countryCodeOf(place: string): string | undefined {
  const name = placeOf(place)?.country ?? placeInfo(place).country;
  return name ? countryByName(name)?.code : undefined;
}

/** The countries those places are in, as ISO codes, in trip order. */
export function tripCountries(places: string[]): string[] {
  const codes: string[] = [];
  for (const p of places) {
    const code = countryCodeOf(p);
    if (code && !codes.includes(code)) codes.push(code);
  }
  return codes;
}
