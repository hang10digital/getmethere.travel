import type { Href } from 'expo-router';

import { citySlug, slug } from './discover';
import type { CityArea } from './areas';

// Links to neighbourhood and guide pages, in a small module so pages that only link there don't pull in
// the area and guide components (and their data) with their first download.

export const areaHref = (a: Pick<CityArea, 'cityKey' | 'key'>) => `/places/${citySlug(a.cityKey)}/areas/${a.key}` as const;
export const areasHref = (cityKey: string) => `/places/${citySlug(cityKey)}/areas` as const;
/** An area's own View all pages: /places/<city>/areas/<area>/stays, /see-and-do, /eat-and-drink, /trips. */
export type AreaPage = 'stays' | 'see-and-do' | 'eat-and-drink' | 'trips';
export const areaPageHref = (a: Pick<CityArea, 'cityKey' | 'key'>, page: AreaPage) => `${areaHref(a)}/${page}` as Href;

/** /places/san-diego/guide or /places/san-diego/areas/little-italy/guide. */
export const guideHref = (cityKey: string, areaKey?: string) =>
  (areaKey ? `${areaHref({ cityKey, key: areaKey })}/guide` : `/places/${slug(cityKey)}/guide`) as Href;

/** An airport's page. Here so links don't load the airport guide (airport-guide.ts re-exports it). */
export const airportHref = (code: string) => `/airports/${code.toUpperCase()}` as const;
