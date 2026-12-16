/**
 * How the wallet looks: card art, program logos and status colours.
 *
 * Card images are the issuers' own card art, loaded from the issuers' public sites (the same images
 * their "compare cards" pages show), checked December 2026. Logos come from the airline logo CDN used
 * on flight cards, the brands' own sites, or Simple Icons (bundled). Every image has a drawn fallback
 * (a gradient card, or a monogram) so a moved or blocked image never leaves a hole.
 *
 * These are trademarks of their owners, shown only to name the product. Issuers' affiliate and
 * partner programs usually grant explicit permission to use card art; until then, an issuer can ask
 * for an image to be removed, which is a one-line change here.
 */
import { airlineLogoUrl } from './airlines';
import { BUNDLED_LOGOS } from './brand-logos';
import { C, F } from './hotel-brand-logos';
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
  'citi-strata-premier': DARK('#3B5D7E', '#16283A'),
  'chase-freedom-unlimited': DARK('#2C6FD0', '#123E85'),
  'citi-double-cash': DARK('#2B6C8F', '#0F3550'),
  'amex-blue-business-plus': DARK('#2D6FB8', '#0F3A70'),
  'southwest-priority': DARK('#304CB2', '#111E5C'),
  'hilton-honors': DARK('#4E7FAF', '#21486F'),
  'hilton-surpass': DARK('#3E4752', '#15191E'),
  'marriott-boundless': DARK('#5A4F49', '#25201D'),
  'ink-business-preferred': DARK('#2B3E57', '#0F1A28'),
  'ink-business-unlimited': DARK('#3A7FBF', '#1B4D80'),
  'ink-business-cash': DARK('#2F8F7F', '#12544A'),
  'chase-freedom-flex': DARK('#1F5FA8', '#0B2F5E'),
  'amex-business-gold': LIGHT('#E7CF8E', '#B48E3C'),
  'amex-business-platinum': LIGHT('#DADDE1', '#8E949B'),
  'venture-x-business': DARK('#2A2D33', '#0B0C0E'),
  'capital-one-ventureone': DARK('#4C6A8C', '#203348'),
  'delta-gold': LIGHT('#E8D49A', '#B89545'),
  'united-quest': DARK('#1F4F8F', '#0B2449'),
  'southwest-plus': DARK('#3D5FC2', '#1A2E78'),
  'southwest-premier': DARK('#2A3C8F', '#0F1848'),
  'citi-aadvantage-platinum': DARK('#7A8796', '#3A434E'),
  'hilton-business': DARK('#33455A', '#111A24'),
  'marriott-bevy': DARK('#6B5446', '#2D221B'),
  'ihg-premier': DARK('#3F4A55', '#161B20'),
};

export const cardArt = (c: CardProduct): CardArt => CARD_ART[c.id] ?? DARK('#3A3F47', '#16181B');

const AMEX = 'https://icm.aexp-static.com/Internet/Acquisition/US_en/AppContent/OneSite/category/cardarts/';
const CHASE = 'https://creditcards.chase.com/content/dam/jpmc-marketplace/card-art/';
const C1 = 'https://ecm.capitalone.com/WCM/card/products/';
const CITI = 'https://aemapi.citi.com/content/dam/cfs/uspb/usmkt/cards/en/static/images/';

const ALASKA = 'https://resource.alaskaair.net/v3/assets/blt2cefe12c88e9dd91/';

/** The issuer's card art, where we have it. Bilt uses the drawn card for now. */
const CARD_IMAGES: Record<string, string> = {
  'amex-platinum': `${AMEX}platinum-card.png`,
  'amex-gold': `${AMEX}gold-card.png`,
  'delta-reserve': `${AMEX}delta-reserve.png`,
  'delta-platinum': `${AMEX}platinum-delta-skymiles.png`,
  'marriott-brilliant': `${AMEX}marriott-bonvoy-brilliant-card.png`,
  'hilton-aspire': `${AMEX}hilton-honors-aspire.png`,
  'chase-sapphire-reserve': `${CHASE}sapphire_reserve_card_Halo.png`,
  'chase-sapphire-preferred': `${CHASE}sapphire-preferredcard2026.png`,
  'united-explorer': `${CHASE}united_explorer_new_card.png`,
  'united-club-infinite': `${CHASE}united_club_new_infinite_card.png`,
  'world-of-hyatt': `${CHASE}world_of_hyatt_card.png`,
  'alaska-atmos-summit': `${ALASKA}blt1ee99e7e2c1dcf6d/687d6717bbc2d8c939b2a48c/Summit.png?width=640`,
  'capital-one-venture-x': `${C1}venture-x-card-art.png`,
  'capital-one-venture': `${C1}venture_cardart_prim_323x203-1.png`,
  'citi-strata-elite': `${CITI}citi-strata-elite-credit-card/citi-strata-elite-credit-card_306x192.webp`,
  'citi-aadvantage-executive': `${CITI}citi-aadvantage-executive-world-legend-mastercard/citi-aadvantage-executive-world-legend-mastercard_306x192.webp`,
};

export const cardImage = (c: CardProduct): string | undefined => CARD_IMAGES[c.id];

/**
 * A program's or membership's mark: a logo image (with a monogram if it fails to load) or a monogram.
 * `wide` marks are wordmarks (HYATT, Alaska, CLEAR…) that get a wider plate so they stay readable.
 */
export type Mark = { logo?: string; text: string; color: string; wide?: boolean; square?: boolean };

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

/** Airlines whose logo-CDN mark is too small to read in a tile; their own wordmark instead. */
const AIRLINE_WORDMARKS: Record<string, string> = {
  AS: C('6/67/Alaska_Airlines_Logo.svg'),
};

export const airlineMark = (code: string): Mark =>
  AIRLINE_WORDMARKS[code]
    ? { logo: AIRLINE_WORDMARKS[code], text: code, color: AIRLINE_COLORS[code] ?? '#3A3F47', wide: true }
    : { logo: airlineLogoUrl(code), text: code, color: AIRLINE_COLORS[code] ?? '#3A3F47' };

const HOTEL_LOGOS: Record<string, string> = {
  marriott: BUNDLED_LOGOS.marriott,
  hilton: C('8/8a/Hilton_Worldwide_logo.svg'),
  hyatt: C('9/91/Hyatt_Logo.svg'),
  ihg: F('ihg.com'),
  accor: 'https://all.accor.com/a/content/dam/all/global-marketing/brand-identity/logos/all-accor/blue/vertical/Logo%20ALL%20ACCOR_BLUE_Vertical_RGB.svg',
};

export function programMark(p: Program): Mark {
  if (p.airline) return airlineMark(p.airline);
  const m = HOTEL_MARKS[p.id] ?? { text: p.name[0], color: '#3A3F47' };
  return { ...m, logo: HOTEL_LOGOS[p.id], wide: p.id === 'hilton' || p.id === 'hyatt' };
}

const MEMBERSHIP_MARKS: Record<string, Mark> = {
  'priority-pass': { logo: C('7/77/Priority_Pass_logo.svg'), text: 'PP', color: '#5C1A33', wide: true },
  'united-club': airlineMark('UA'),
  'sky-club': airlineMark('DL'),
  'admirals-club': airlineMark('AA'),
  'alaska-lounge': airlineMark('AS'),
  'tsa-precheck': { logo: C('a/ab/TSA_PreCheck_Logo_2020.svg'), text: '✓', color: '#1C7C54', wide: true },
  'global-entry': { logo: C('e/ef/Global_Entry_Logo_Negative.svg'), text: 'GE', color: '#1F3A68', wide: true },
  clear: { logo: C('5/56/Clear_Secure_logo.png'), text: 'C', color: '#2A63F6', wide: true },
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

const CURRENCY_MARKS: Record<string, Mark> = {
  'amex-mr': { logo: C('f/fa/American_Express_logo_%282018%29.svg'), text: 'MR', color: '#006FCF' },
  'chase-ur': { logo: F('chase.com'), text: 'UR', color: '#117ACA' },
  'capital-one-miles': { logo: F('capitalone.com'), text: 'C1', color: '#004977' },
  'citi-ty': { logo: F('citi.com'), text: 'TY', color: '#056DAE' },
  'bilt-points': { logo: F('bilt.com'), text: 'B', color: '#111111' },
};

export const currencyMark = (id: string): Mark => CURRENCY_MARKS[id] ?? { text: id[0].toUpperCase(), color: '#3A3F47' };
