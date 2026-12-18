import { emergencyLabel, emergencyNumbers } from './emergency-numbers';
import { plugsLabel, powerFor, powerLabel } from './power-data';

/**
 * Country essentials for the trip page: plugs and voltage, tipping, which side of the road, emergency numbers
 * and where to check entry rules. Plugs and emergency numbers come from sourced tables (power-data.ts,
 * emergency-numbers.ts); the rest is hand-written (no paid visa data); each line is a
 * guide, not a promise, and the card says to double-check entry rules with the official sources it links to.
 */
export type Essentials = {
  /** Plug types, e.g. "C, F". */
  plugs?: string;
  /** "230 V / 50 Hz". */
  power?: string;
  tipping: string;
  /** True when traffic drives on the left. */
  left?: boolean;
  emergency?: string;
};

/** Plugs and power come from the sourced table in power-data.ts (Wikipedia / IEC, checked December 2026). */
const POWER = (code: string): Pick<Essentials, 'plugs' | 'power'> | undefined => {
  const p = powerFor(code);
  return p ? { plugs: plugsLabel(p), power: powerLabel(p) } : undefined;
};

const LEFT = new Set('GB IE MT CY AU NZ JP IN TH ID MY SG HK LK NP KE TZ UG ZA MZ BS JM MV'.split(' '));

/**
 * Tipping lines. US, CA, MX, GB, IE, FR, DE, AT, IT, ES, SE, NO, DK, IS, TR, JP, KR, CN, IN, AU, NZ and AE were
 * re-read on December 18, 2026 against Wikipedia's list of tipping customs by country (JP: japan.travel; GB:
 * gov.uk). The rest are older hand-written lines.
 */
const TIPS: Record<string, string> = {
  US: 'Tip 15–20% of the bill before tax at sit-down restaurants (10–15% at buffets). Tips are also usual for taxis, hotel staff, spas and salons. Check large-party bills for a service charge.',
  CA: '15–18% is usual when food is served. Tipping is less widespread than in the US beyond restaurants.',
  MX: '10–15% at mid-range and upscale restaurants; small cafés don’t expect it. A tip added to the bill without your OK is illegal. Taxi drivers aren’t usually tipped.',
  GB: 'Optional. Many restaurants, especially in London, add a service charge (often 12.5%); it only counts if shown before you order. All tips and service charges must go to staff.',
  IE: 'Optional: some people tip in restaurants. Card tips must reach staff in full.',
  FR: 'Service is included in menu prices by law. Round up small bills, up to 5% for great service.',
  DE: 'Round up, and tell the server the total you want to pay (“stimmt so”).',
  AT: 'Round up, or 5–10% in restaurants. Round up taxi fares.',
  NL: 'Round up or add 5–10%.',
  IT: 'Tips are uncommon. Most restaurants list a cover or service charge (coperto, servizio) on the menu.',
  ES: 'Not required. Leave small change at bars; more is expected at upscale restaurants.',
  PT: '5–10% for good service.',
  GR: 'Round up or leave about 10%.',
  CH: 'Service is included. Rounding up is polite.',
  SE: 'Not expected. Small change or rounding up rewards great service.',
  NO: 'Not expected. Small change or rounding up (5–15%) for great service.',
  DK: 'Service is included by law. Tipping isn’t expected.',
  FI: 'Service is included. Rounding up is plenty.',
  IS: 'Not customary and never expected.',
  TR: 'Optional: 5–10% in restaurants, usually by leaving the change. Taxi passengers may round up.',
  JP: 'Not customary in restaurants, bars, taxis or hotels. A private guide may accept a tip, discreetly in an envelope.',
  KR: 'Not customary. High-end hotels and restaurants include a 10–15% service charge.',
  CN: 'Traditionally no tipping. Hotels used to tourists, tour guides and their drivers accept tips.',
  TW: 'Not expected; a 10% service charge is often added.',
  HK: 'A 10% service charge is usually on the bill. Round up for taxis.',
  SG: 'Not expected. A 10% service charge is usually already on the bill.',
  TH: 'Not required. Round up or leave 20–50 baht, and about 10% at upscale places.',
  VN: 'Not required but appreciated: 5–10% in restaurants for good service.',
  ID: 'Often 5–10% service is already added. Otherwise leave small change.',
  PH: '10% if no service charge was added.',
  IN: 'Not the norm, but appreciated: round up or 5–10%.',
  AU: 'Not expected or required. Rounding up is common.',
  NZ: 'Not a tradition; tips are for service well beyond what you expected.',
  AE: 'Optional but common in restaurants and hotels. Higher-end places often add a service charge.',
  EG: '10–15% in restaurants, plus small tips (baksheesh) for small services.',
  MA: '10% in restaurants; small change for small services.',
  ZA: '10–15% in restaurants.',
  KE: '10% in restaurants unless service is included. Safari guides and drivers expect a tip.',
  TZ: '10% in restaurants unless service is included. Safari guides and drivers expect a tip.',
  BR: 'A 10% service charge is usually on the bill.',
  AR: 'About 10% in restaurants.',
  CL: 'A 10% tip is usually suggested on the bill.',
  PE: 'About 10% in restaurants; round up elsewhere.',
  CO: 'A 10% tip is often added; you can decline.',
  CR: '10% is usually included. Extra is optional.',
  IL: '10–15% in restaurants (often not included).',
};

/** Countries we have a written tipping line for (the rest fall back to "customs vary"). */
export const TIPPING_CODES = Object.keys(TIPS);

/**
 * The usual extra restaurant tip in %, on top of the bill as printed (0 where service is included, already added
 * or not expected). Matches the tipping lines above; countries not listed count as 0.
 */
const USUAL_TIP: Record<string, number> = { US: 18, CA: 15, MX: 10, DE: 5, AT: 5, NL: 5, PT: 5, GR: 10, TR: 5, VN: 5, PH: 10, IN: 5, EG: 10, MA: 10, ZA: 10, KE: 10, TZ: 10, AR: 10, CL: 10, PE: 10, IL: 10 };
export const usualTip = (code: string) => USUAL_TIP[code.toUpperCase()] ?? 0;

const FALLBACK_TIP = 'Customs vary. Check whether a service charge is already on the bill, and ask at your hotel.';

/** Everything we know about a country (ISO code), or null when we have nothing worth showing. */
export function essentialsFor(code: string): Essentials | null {
  const c = code.toUpperCase();
  const power = POWER(c);
  const emergency = emergencyNumbers(c);
  if (!power && !TIPS[c] && !emergency) return null;
  return {
    plugs: power?.plugs,
    power: power?.power,
    tipping: TIPS[c] ?? FALLBACK_TIP,
    left: LEFT.has(c) || undefined,
    emergency: emergency ? emergencyLabel(emergency) : undefined,
  };
}

/** Where to check entry rules: official and industry sources, never a visa lookup of our own. */
export const ENTRY_LINKS = [
  { label: 'Entry rules (IATA Travel Centre)', href: 'https://www.iatatravelcentre.com/' },
  { label: 'US State Department country pages', href: 'https://travel.state.gov/content/travel/en/international-travel.html' },
  { label: 'UK government travel advice', href: 'https://www.gov.uk/foreign-travel-advice' },
];
