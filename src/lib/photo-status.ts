/**
 * Photo status, separate from content status (Mark, 18 Dec 2026): does a record's page show a photo of that
 * very thing (its own airport, plane, hotel, country), or a stock picture of its kind? Admin → Data health
 * shows "with own photo / total" per kind. Pure and server-safe: build-ledger counts these into data-done.ts.
 * Lounges and places get their photos from the database, so the admin page counts those itself.
 */
import { airlinePhoto } from './airline-guide';
import { airportPhoto } from './airport-guide';
import { countryCover } from './country-cover';
import type { DataKind } from './data-trust';
import { HOTEL_BRANDS } from './hotel-brand-data';
import { GROUP_GUIDES } from './hotel-group-guide';
import { brandPhoto } from './hotel-sub-brand-guide';

/** True or false for kinds whose page has a photo slot; undefined where photos don't apply (how-tos, news…). */
export function hasOwnPhoto(kind: DataKind, key: string): boolean | undefined {
  if (kind === 'airline') return !!airlinePhoto(key);
  if (kind === 'airport') return !!airportPhoto(key);
  if (kind === 'country') return !!countryCover(key);
  if (kind === 'hotel-brand') return !!GROUP_GUIDES[key]?.hero;
  if (kind === 'hotel-sub-brand') {
    const group = HOTEL_BRANDS.find((b) => b.brands.includes(key));
    return !!(group && brandPhoto(group.id, key));
  }
  return undefined;
}
