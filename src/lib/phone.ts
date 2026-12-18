/**
 * Phone numbers for planners, clients and businesses. On its own so the many places that import pro.ts (the
 * account menu is on every page) don't pull in libphonenumber's ~30 KB of country data.
 */
import { type CountryCode, getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js';

// ---- Phone numbers ------------------------------------------------------------------------------------
// Saved as +<country code><number> ("+18052596005"). Older numbers typed without a code are read as US.

/** "+18052596005" → "+1 (805) 259-6005"; "+442079460958" → "+44 20 7946 0958". */
export function formatPhone(raw: string | undefined, fallback: CountryCode = 'US'): string | undefined {
  const s = raw?.trim();
  if (!s) return undefined;
  const p = parsePhoneNumberFromString(s, fallback);
  if (!p) return s;
  return p.countryCallingCode === '1' ? `+1 ${p.formatNational()}` : p.formatInternational();
}

/** tel: link that works from anywhere. */
export function phoneHref(raw: string | undefined, fallback: CountryCode = 'US'): string | undefined {
  const s = raw?.trim();
  if (!s) return undefined;
  const p = parsePhoneNumberFromString(s, fallback);
  return `tel:${p?.number ?? s.replace(/[^\d+]/g, '')}`;
}

/** Splits a saved number into the editor's country and the rest, as people write it at home. */
export function splitPhone(raw: string | undefined, fallback: CountryCode = 'US'): { country: CountryCode; national: string } {
  const p = raw?.trim() ? parsePhoneNumberFromString(raw.trim(), fallback) : undefined;
  return p ? { country: (p.country ?? fallback) as CountryCode, national: p.formatNational() } : { country: fallback, national: raw?.trim() ?? '' };
}

/** The editor's country + number → "+18052596005". Throws a readable error when it can't be a phone number. */
export function joinPhone(country: CountryCode, national: string): string | undefined {
  const s = national.trim();
  if (!s) return undefined;
  const p = parsePhoneNumberFromString(s, country);
  if (!p || !p.isPossible()) throw new Error(`That phone number doesn't look right for +${getCountryCallingCode(country)}.`);
  return p.number;
}

export const callingCode = (c: CountryCode) => getCountryCallingCode(c);
