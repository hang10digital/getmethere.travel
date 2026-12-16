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

const TIPS: Record<string, string> = {
  US: 'Tip 18–22% in restaurants, $1–2 a drink at bars, a few dollars a night for housekeeping and 15–20% for taxis.',
  CA: 'Tip 15–20% in restaurants and for taxis; a dollar or two a drink at bars.',
  MX: '10–15% in restaurants (check for a service charge); small cash tips for bag handlers and housekeeping.',
  GB: '10–12.5% in restaurants, unless a service charge is already on the bill. Not expected in pubs; round up for taxis.',
  IE: '10–15% in restaurants for good service. Not expected in pubs.',
  FR: 'Service is included by law. Leave a few euros for great service.',
  DE: 'Round up or add 5–10%, and tell the server the total you want to pay.',
  AT: 'Round up or add 5–10%.',
  NL: 'Round up or add 5–10%.',
  IT: 'A cover charge (coperto) may be on the bill. Extra is optional: a few euros for good service.',
  ES: 'Not expected. Round up or leave a few euros for great service.',
  PT: '5–10% for good service.',
  GR: 'Round up or leave about 10%.',
  CH: 'Service is included. Rounding up is polite.',
  SE: 'Service is included. Rounding up is plenty.',
  NO: 'Service is included. Rounding up is plenty.',
  DK: 'Service is included. Rounding up is plenty.',
  FI: 'Service is included. Rounding up is plenty.',
  IS: 'Service is included. Tipping isn’t expected.',
  TR: '5–10% in restaurants; round up for taxis.',
  JP: 'Not expected, and it can cause confusion. Service is excellent without it.',
  KR: 'Not expected.',
  CN: 'Not expected in most places. Tour guides and drivers appreciate a tip.',
  TW: 'Not expected; a 10% service charge is often added.',
  HK: 'A 10% service charge is usually on the bill. Round up for taxis.',
  SG: 'Not expected. A 10% service charge is usually already on the bill.',
  TH: 'Not required. Round up or leave 20–50 baht, and about 10% at upscale places.',
  VN: 'Not required but appreciated: 5–10% in restaurants for good service.',
  ID: 'Often 5–10% service is already added. Otherwise leave small change.',
  PH: '10% if no service charge was added.',
  IN: '10% in restaurants if no service charge was added. Round up for taxis.',
  AU: 'Not expected. 10% for great service at a nice restaurant.',
  NZ: 'Not expected.',
  AE: '10–15% unless service is already added.',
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
const USUAL_TIP: Record<string, number> = { US: 18, CA: 15, MX: 10, GB: 10, IE: 10, DE: 5, AT: 5, NL: 5, PT: 5, GR: 10, TR: 5, VN: 5, PH: 10, IN: 10, AE: 10, EG: 10, MA: 10, ZA: 10, KE: 10, TZ: 10, AR: 10, CL: 10, PE: 10, IL: 10 };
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
