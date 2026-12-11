/**
 * How the wallet looks: card art, program marks and status colours.
 *
 * Card art is drawn in code (a gradient in roughly the card's colour, the issuer, the card's name and a
 * chip), not copied from issuers' images, so there's nothing to license and no third-party images to
 * hotlink. Airlines use the same airline logo CDN as flight cards; hotels and memberships get a simple
 * monogram in a brand-ish colour.
 */
import { airlineLogoUrl } from './airlines';
import type { CardProduct, Membership, Program } from './wallet';

export type CardArt = { colors: [string, string]; ink: 'light' | 'dark' };

const DARK = (a: string, b: string): CardArt => ({ colors: [a, b], ink: 'light' });
const LIGHT = (a: string, b: string): CardArt => ({ colors: [a, b], ink: 'dark' });

const CARD_ART: Record<string, CardArt> = {
  'amex-platinum': LIGHT('#F2F3F5', '#AEB2B9'),
  'amex-gold': LIGHT('#F0D28E', '#B98A36'),
  'chase-sapphire-reserve': DARK('#22375E', '#0A1426'),
  'chase-sapphire-preferred': DARK('#3569B3', '#183E78'),
  'capital-one-venture-x': DARK('#34373F', '#111215'),
  'capital-one-venture': DARK('#45557A', '#1F2943'),
  'citi-strata-elite': DARK('#2E4255', '#0E1822'),
  'citi-aadvantage-executive': DARK('#53585F', '#1C1F23'),
  'united-club-infinite': DARK('#123468', '#06152F'),
  'united-explorer': DARK('#3479C4', '#1A4C88'),
  'delta-reserve': DARK('#45484E', '#151719'),
  'delta-platinum': LIGHT('#E3E6EA', '#9BA1A9'),
  'alaska-atmos-summit': DARK('#164B70', '#05202F'),
  bilt: DARK('#262626', '#000000'),
  'marriott-brilliant': DARK('#4A3A35', '#191312'),
  'hilton-aspire': DARK('#2A5C8C', '#0E2A47'),
  'world-of-hyatt': LIGHT('#F1EDE5', '#C8BFAE'),
};

export const cardArt = (c: CardProduct): CardArt => CARD_ART[c.id] ?? DARK('#3A3F47', '#16181B');

/** A program's or membership's mark: an airline logo (with a monogram if it fails to load) or a monogram. */
export type Mark = { logo?: string; text: string; color: string };

const HOTEL_MARKS: Record<string, Omit<Mark, 'logo'>> = {
  marriott: { text: 'M', color: '#2B2B2B' },
  hilton: { text: 'H', color: '#104C97' },
  hyatt: { text: 'Hy', color: '#1C3F75' },
  ihg: { text: 'IHG', color: '#2E6B3A' },
  accor: { text: 'A', color: '#1E1852' },
};

/** A few of each hotel program's best-known brands, for the tile's second line. */
export const HOTEL_BRANDS: Record<string, string> = {
  marriott: 'Ritz-Carlton, St. Regis, W, Westin',
  hilton: 'Waldorf Astoria, Conrad, Hilton',
  hyatt: 'Park Hyatt, Andaz, Alila',
  ihg: 'InterContinental, Kimpton, Six Senses',
  accor: 'Raffles, Fairmont, Sofitel',
};

const AIRLINE_COLORS: Record<string, string> = {
  UA: '#0B2A5B', DL: '#9B1631', AA: '#36495A', AS: '#01426A', WN: '#304CB2', B6: '#0033A0', BA: '#075AAA',
  QF: '#E0001B', JL: '#CC0000', NH: '#13448F', LH: '#05164D', TP: '#00A15E', AC: '#D22630', AF: '#002157',
  VS: '#B5121B',
};

const airlineMark = (code: string): Mark => ({ logo: airlineLogoUrl(code), text: code, color: AIRLINE_COLORS[code] ?? '#3A3F47' });

export function programMark(p: Program): Mark {
  if (p.airline) return airlineMark(p.airline);
  return HOTEL_MARKS[p.id] ?? { text: p.name[0], color: '#3A3F47' };
}

const MEMBERSHIP_MARKS: Record<string, Mark> = {
  'priority-pass': { text: 'PP', color: '#5C1A33' },
  'united-club': airlineMark('UA'),
  'sky-club': airlineMark('DL'),
  'admirals-club': airlineMark('AA'),
  'alaska-lounge': airlineMark('AS'),
  'tsa-precheck': { text: '✓', color: '#1C7C54' },
  'global-entry': { text: 'GE', color: '#1F3A68' },
  clear: { text: 'C', color: '#2A63F6' },
};

export const membershipMark = (m: Membership): Mark => MEMBERSHIP_MARKS[m.id] ?? { text: m.name[0], color: '#3A3F47' };

/** A status badge's look: a metal or gem gradient and the ink that reads on it. */
export type Metal = { colors: [string, string]; ink: string };

const METALS = {
  bronze: { colors: ['#E3B58A', '#9C6A3F'], ink: '#2A1A0C' },
  silver: { colors: ['#F1F2F4', '#AEB3BA'], ink: '#24272B' },
  gold: { colors: ['#F5DC97', '#C29536'], ink: '#2E2108' },
  platinum: { colors: ['#DCE2EA', '#7F8B9B'], ink: '#1B2129' },
  titanium: { colors: ['#9AA1AA', '#4E545C'], ink: '#FFFFFF' },
  black: { colors: ['#3A3A3E', '#0B0B0C'], ink: '#E9D28F' },
  ruby: { colors: ['#D8455C', '#8E1328'], ink: '#FFFFFF' },
  sapphire: { colors: ['#4C7FE0', '#183C8E'], ink: '#FFFFFF' },
  emerald: { colors: ['#2FAE72', '#0B5D37'], ink: '#FFFFFF' },
} satisfies Record<string, Metal>;

/** The look of a tier: by its name where it says (Gold, Ruby), the top tier in black, else by rank. */
export function tierMetal(tiers: string[], tier: string): Metal {
  const t = tier.toLowerCase();
  for (const k of ['bronze', 'silver', 'gold', 'ruby', 'sapphire', 'emerald'] as const) if (t.includes(k)) return METALS[k];
  const i = tiers.indexOf(tier);
  if (tiers.length >= 3 && i === tiers.length - 1) return METALS.black;
  if (t.includes('platinum')) return METALS.platinum;
  if (t.includes('titanium')) return METALS.titanium;
  if (t.includes('diamond')) return METALS.black;
  const f = tiers.length > 1 ? Math.max(0, i) / (tiers.length - 1) : 0;
  return f < 0.34 ? METALS.silver : f < 0.67 ? METALS.gold : METALS.platinum;
}

/** Alliance levels: Star Alliance Silver/Gold, oneworld Ruby/Sapphire/Emerald, SkyTeam Elite/Elite Plus. */
export function allianceMetal(level: string): Metal {
  if (/elite plus/i.test(level)) return METALS.gold;
  if (/skyteam elite/i.test(level)) return METALS.silver;
  return tierMetal([], level);
}
