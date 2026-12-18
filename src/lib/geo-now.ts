/**
 * Import this (for its side effect) in any file that looks places up while a page draws: it brings the place
 * list (airports-data.ts) in with the page, so geo.ts lookups work from the first render. Async code can
 * await loadGeo() instead and keep the list off pages that never need it.
 */
import { AIRPORTS, COUNTRY_NAMES, REGIONS } from './airports-data';
import { setGeoData } from './geo';

setGeoData({ AIRPORTS, COUNTRY_NAMES, REGIONS });
