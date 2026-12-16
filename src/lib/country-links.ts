/**
 * Links to country pages, with no React or database imports so API code (Ask AI, the sitemap) can use them.
 */
import { COUNTRIES, countryByCode, countryByName } from './countries';
import { slug } from './slug';

/** "japan", "united-kingdom", "cote-d-ivoire". */
export const countrySlug = (code: string) => slug(countryByCode(code)?.name ?? code);

export const countryHref = (code: string) => `/countries/${countrySlug(code)}` as const;
export const countryGuideHref = (code: string) => `/countries/${countrySlug(code)}/guide` as const;

/** The guide key for a country's long-form guide (guides.ts / site_content kind 'guide'). */
export const countryGuideKey = (code: string) => `country:${code.toUpperCase()}`;

const BY_SLUG = new Map(COUNTRIES.map((c) => [slug(c.name), c]));
BY_SLUG.set('usa', countryByCode('US')!);
BY_SLUG.set('uk', countryByCode('GB')!);

/** The country a link names: its slug, or a two-letter code (old /resources/countries/jp links). */
export function countryFromParam(raw: string | undefined) {
  let p = raw ?? '';
  try {
    p = decodeURIComponent(p);
  } catch {}
  p = p.toLowerCase();
  return BY_SLUG.get(p) ?? (p.length === 2 ? countryByCode(p) : undefined) ?? countryByName(p);
}
