/**
 * Hotel brand pages: which hotel group a hotel belongs to, from its name, and what we know about
 * the group (hotel-brand-data.ts). Bundled data only, so a visit costs nothing.
 */
import { airlineHref, airlineInfo } from './airline-guide';
import { BRAND_LOGOS, GROUP_COLORS, GROUP_LOGOS } from './hotel-brand-logos';
import { HOTEL_BRANDS, type HotelBrandRow } from './hotel-brand-data';
import { programById, type Program } from './wallet';

export type HotelBrand = HotelBrandRow & { programInfo?: Program };

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const byId = new Map<string, HotelBrand>(HOTEL_BRANDS.map((b) => [b.id, { ...b, programInfo: b.program ? programById(b.program) : undefined }]));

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
