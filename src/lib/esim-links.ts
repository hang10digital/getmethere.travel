/**
 * eSIM sellers we're partners with (Travelpayouts: Airalo, Saily, Yesim, GigSky, Drimsim), with a link to each
 * one's page for a country. Shown on country pages (Practical), the trip's country essentials and the eSIM how-to.
 * Links go through /api/go (hosts in api/go.ts BRANDS).
 *
 * Page addresses checked December 2026 on each site: airalo.com/japan-esim, saily.com/esim-japan/,
 * yesim.app/country/japan/, drimsim.com/en/country/germany. GigSky has no country pages, so it opens its eSIM page.
 * Holafly and Nomad are in the price comparison (esim-prices.ts) but we don't earn from them, so no links here.
 */
import { countryByCode } from './countries';

export type EsimLink = { id: string; name: string; url: string; note: string };

/** Names that don't turn straight into the sellers' address words. */
const SLUG: Record<string, string> = { CZ: 'czech-republic', BA: 'bosnia-and-herzegovina' };
/** Places where we don't guess a country page: the seller's main page instead. */
const NO_PAGE = new Set(['AQ', 'KP', 'VA', 'CD', 'CI', 'ST', 'RE', 'CW', 'TL', 'XK', 'GP', 'MQ', 'GF']);

const slugOf = (code: string): string | null => {
  const c = code.toUpperCase();
  if (NO_PAGE.has(c)) return null;
  if (SLUG[c]) return SLUG[c];
  const name = countryByCode(c)?.name;
  if (!name) return null;
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
};

/** The partner eSIM links for a country, best known first. Without a code: each seller's main page. */
export function esimLinks(code?: string | null): EsimLink[] {
  const s = code ? slugOf(code) : null;
  return [
    { id: 'airalo', name: 'Airalo', url: s ? `https://www.airalo.com/${s}-esim` : 'https://www.airalo.com/', note: 'Country and regional plans' },
    { id: 'saily', name: 'Saily', url: s ? `https://saily.com/esim-${s}/` : 'https://saily.com/', note: 'Ad and tracker blocking built in' },
    { id: 'yesim', name: 'Yesim', url: s ? `https://yesim.app/country/${s}/` : 'https://yesim.app/', note: 'Hotspot allowed' },
    { id: 'gigsky', name: 'GigSky', url: 'https://www.gigsky.com/', note: 'Free 100 MB to try' },
    {
      id: 'drimsim',
      name: 'Drimsim',
      url: s ? `https://drimsim.com/en/country/${code?.toUpperCase() === 'MK' ? 'macedonia' : s}` : 'https://drimsim.com/en/rates',
      note: 'Pay as you go, one SIM for every country',
    },
  ];
}
