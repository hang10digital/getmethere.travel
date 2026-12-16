import { COUNTRIES, countryByName } from './countries';

/**
 * Names and levels for US State Department travel advisories (no React, so the server can use it too):
 * State Department names ("Bahamas, The", "Burma (Myanmar)") matched to our ISO codes.
 */
export type AdvisoryLevel = 1 | 2 | 3 | 4;
export type Advisory = { code: string; level: AdvisoryLevel; url: string; updated?: string };

export const LEVELS: Record<AdvisoryLevel, { label: string; short: string; color: string }> = {
  1: { label: 'Level 1: Exercise normal precautions', short: 'Normal precautions', color: '#1f9d55' },
  2: { label: 'Level 2: Exercise increased caution', short: 'Increased caution', color: '#c9a400' },
  3: { label: 'Level 3: Reconsider travel', short: 'Reconsider travel', color: '#e07a1f' },
  4: { label: 'Level 4: Do not travel', short: 'Do not travel', color: '#cc2f2f' },
};

export const ADVISORY_SOURCE = 'https://travel.state.gov/content/travel/en/traveladvisories/traveladvisories.html';

const ALIASES: Record<string, string> = {
  'bahamas, the': 'BS',
  'the bahamas': 'BS',
  'gambia, the': 'GM',
  'the gambia': 'GM',
  burma: 'MM',
  'burma (myanmar)': 'MM',
  "cote d'ivoire": 'CI',
  'côte d’ivoire': 'CI',
  'cote d ivoire': 'CI',
  'czech republic': 'CZ',
  turkey: 'TR',
  'türkiye': 'TR',
  'turkiye': 'TR',
  'republic of korea': 'KR',
  'korea, south': 'KR',
  'south korea': 'KR',
  'north korea': 'KP',
  "democratic people's republic of korea": 'KP',
  'democratic republic of the congo': 'CD',
  'republic of the congo': 'CG',
  'mainland china': 'CN',
  china: 'CN',
  'hong kong': 'HK',
  macau: 'MO',
  'cabo verde': 'CV',
  eswatini: 'SZ',
  'timor-leste': 'TL',
  'north macedonia': 'MK',
  'the netherlands': 'NL',
  'united kingdom': 'GB',
  'united arab emirates': 'AE',
  'israel, the west bank and gaza': 'IL',
  'saint vincent and the grenadines': 'VC',
  'st. vincent and the grenadines': 'VC',
  'st. lucia': 'LC',
  'st. kitts and nevis': 'KN',
  'sao tome and principe': 'ST',
  'são tomé and príncipe': 'ST',
  'vatican city': 'VA',
  'holy see': 'VA',
  'kyrgyz republic': 'KG',
  'slovak republic': 'SK',
};

export function codeForAdvisoryName(raw: string): string | null {
  const name = raw.trim().toLowerCase();
  if (ALIASES[name]) return ALIASES[name];
  const direct = countryByName(raw);
  if (direct) return direct.code;
  const inside = /\(([^)]+)\)/.exec(raw)?.[1];
  const before = raw.replace(/\(.*?\)/g, '').trim();
  for (const n of [inside, before]) {
    if (!n) continue;
    const k = n.trim().toLowerCase();
    if (ALIASES[k]) return ALIASES[k];
    const c = countryByName(n);
    if (c) return c.code;
  }
  const loose = COUNTRIES.find((c) => c.name.toLowerCase() === before.toLowerCase().replace(/^the /, ''));
  return loose?.code ?? null;
}

