/**
 * Hotel brand pages: which hotel group a hotel belongs to, from its name, and what we know about
 * the group (hotel-brand-data.ts). Bundled data only, so a visit costs nothing.
 */
import { airlineHref, airlineInfo } from './airline-guide';
import { BRAND_LOGOS, GROUP_COLORS, GROUP_LOGOS } from './hotel-brand-logos';
import { HOTEL_BRANDS, type HotelBrandRow } from './hotel-brand-data';
import { SUB_BRAND_SOURCES, SUB_BRANDS, SUB_BRANDS_READ, type BrandKind } from './hotel-sub-brand-data';
import { isShown, readConfidence, withAddedSource } from './data-trust';
import { groupFull } from './hotel-group-guide-full';
import type { Confidence } from './source-tiers';
import { programById, type Program } from './wallet';

export type HotelBrand = HotelBrandRow & { programInfo?: Program };

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * How sure we are of a group's written summary (data-trust.ts): groups with a full guide were checked against
 * their own pages (no link saved yet), so sourced; the rest were written without sources, so their summary
 * hides until the weekly re-check sources it. Names, brands and match words always stay.
 */
export const hotelBrandConfidence = (id: string): Confidence => withAddedSource('hotel-brand', id, groupFull(id) ? 'sourced' : 'unverified');
/** Brand summaries (W Hotels, Hampton…) were written without sources: unverified until re-checked. */
/** Its summary's sources (the group's own brand page first), or none when the summary is still unverified. */
export const subBrandSources = (name: string): string[] => SUB_BRAND_SOURCES[name] ?? [];
export const subBrandConfidence = (name: string): Confidence =>
  withAddedSource('hotel-sub-brand', name, readConfidence(subBrandSources(name).map((url) => ({ url })), SUB_BRANDS_READ));

const byId = new Map<string, HotelBrand>(
  HOTEL_BRANDS.map((b) => [
    b.id,
    {
      ...b,
      summary: isShown('hotel-brand', b.id, hotelBrandConfidence(b.id)) ? b.summary : '',
      programInfo: b.program ? programById(b.program) : undefined,
    },
  ]),
);

export const hotelBrands = (): HotelBrand[] => [...byId.values()];

export const hotelBrandById = (id: string | undefined | null): HotelBrand | null => (id ? (byId.get(id.toLowerCase()) ?? null) : null);

/** The hotel group a hotel name belongs to ("Park Hyatt Tokyo" → Hyatt), if any. */
export function hotelBrandOf(name: string | undefined | null): HotelBrand | null {
  const n = fold(name ?? '');
  if (!n) return null;
  for (const b of byId.values()) if (b.match.some((re) => re.test(n))) return b;
  return null;
}

export const hotelBrandHref = (id: string) => `/hotel-brands/${id}` as const;

/** The brand for a wallet hotel program id ("marriott" → Marriott). */
export const brandOfProgram = (programId: string): HotelBrand | null => hotelBrands().find((b) => b.program === programId) ?? null;

/** Words to look for in hotel names when asking the database: the plain brand names, lower case. */
export function searchWords(b: HotelBrand): string[] {
  if (b.search) return b.search;
  const words = new Set<string>();
  for (const re of b.match) {
    const src = re.source
      .replace(/\(\?![^)]*\)/g, '')
      .replace(/\{\d+,?\d*\}/g, '')
      .replace(/^\^|\\b|[()]/g, '')
      .replace(/\\\./g, '.');
    for (const part of src.split('|')) {
      const w = part.replace(/\[[^\]]*\]/g, '%').replace(/[?*+]/g, '').trim();
      if (w.length >= 3) words.add(w);
    }
  }
  return [...words];
}

/** The airline or hotel brand page for a wallet program, when there is one. */
export function programPage(p: Program): { href: string; name: string } | null {
  if (p.kind === 'airline' && p.airline) {
    const a = airlineInfo(p.airline);
    return a ? { href: airlineHref(a.code), name: a.name } : null;
  }
  const b = brandOfProgram(p.id);
  return b ? { href: hotelBrandHref(b.id), name: b.name } : null;
}

/** The group's logo and colour, for BrandLogo. */
export const groupLogo = (b: HotelBrand) => ({ uri: GROUP_LOGOS[b.id], color: GROUP_COLORS[b.id] });

/** One of the group's brands' logos (falls back to the group's colour for a monogram). */
export const brandLogo = (b: HotelBrand, brand: string) => ({ uri: BRAND_LOGOS[brand], color: GROUP_COLORS[b.id] });

/* ---------- Brands inside a group (W Hotels in Marriott, Hampton in Hilton…) ---------- */

export type SubBrand = {
  group: HotelBrand;
  name: string;
  slug: string;
  kind: BrandKind;
  summary: string;
  re: RegExp;
  /** The group's own name ("Hilton"): tried last, after the group's other brands. */
  fallback: boolean;
};

export const brandSlug = (name: string) =>
  fold(name)
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const subByGroup = new Map<string, SubBrand[]>();
for (const g of byId.values()) {
  const list: SubBrand[] = [];
  for (const name of g.brands) {
    const row = SUB_BRANDS[name];
    if (!row) continue;
    const [kind, rawSummary, match, fallback] = row;
    const summary = isShown('hotel-sub-brand', name, subBrandConfidence(name)) ? rawSummary : '';
    list.push({ group: g, name, slug: brandSlug(name), kind, summary, re: new RegExp(`(?<![a-z0-9])(?:${match})(?![a-z0-9])`), fallback: !!fallback });
  }
  // Only groups with more than one brand get brand pages; the rest are their brand.
  if (list.length > 1) subByGroup.set(g.id, [...list.filter((b) => !b.fallback), ...list.filter((b) => b.fallback)]);
}

/** The group's brands that have their own page, in the group's own order. */
export const subBrandsOf = (g: HotelBrand): SubBrand[] => {
  const list = subByGroup.get(g.id) ?? [];
  return g.brands.map((n) => list.find((b) => b.name === n)).filter((b): b is SubBrand => !!b);
};

export const subBrandBySlug = (g: HotelBrand | null, slug: string | undefined | null): SubBrand | null =>
  g && slug ? ((subByGroup.get(g.id) ?? []).find((b) => b.slug === slug.toLowerCase()) ?? null) : null;

/** The brand a hotel belongs to, inside its group ("W Barcelona" → W Hotels), if we know it. */
export function subBrandOf(name: string | undefined | null, group?: HotelBrand | null): SubBrand | null {
  const g = group ?? hotelBrandOf(name);
  if (!g) return null;
  const n = fold(name ?? '');
  return (subByGroup.get(g.id) ?? []).find((b) => b.re.test(n)) ?? null;
}

export const subBrandHref = (b: SubBrand) => `/hotel-brands/${b.group.id}/${b.slug}` as const;

/** Words to ask the database for this brand's hotels: its own name words, plain. */
export function subBrandWords(b: SubBrand): string[] {
  const src = b.re.source
    .replace(/^\(\?<!\[a-z0-9\]\)\(\?:/, '')
    .replace(/\)\(\?!\[a-z0-9\]\)$/, '')
    .replace(/\(\?<?![^)]*\)/g, '')
    .replace(/\\\./g, '.');
  const words = new Set<string>();
  for (const part of src.split('|')) {
    const w = part.replace(/^\^/, '').replace(/\[[^\]]*\][*+?]?/g, '').replace(/\([^)]*\)/g, '').replace(/[?*+()]/g, '').trim();
    if (w.length >= 2) words.add(w);
  }
  return [...words];
}

/** The brand's logo, or for the group's own-name brand the group logo. */
export const subBrandLogo = (b: SubBrand) => ({
  uri: BRAND_LOGOS[b.name] ?? (b.fallback ? GROUP_LOGOS[b.group.id] : undefined),
  color: GROUP_COLORS[b.group.id],
});
