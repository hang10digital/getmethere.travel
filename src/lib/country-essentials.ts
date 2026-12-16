import { emergencyLabel, emergencyNumbers } from './emergency-numbers';

/**
 * Country essentials for the trip page: plugs and voltage, tipping, which side of the road, emergency numbers
 * and where to check entry rules. Hand-written common-knowledge facts (no paid visa data); each line is a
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

const group = (codes: string, plugs: string, power: string): Record<string, Pick<Essentials, 'plugs' | 'power'>> =>
  Object.fromEntries(codes.split(' ').map((c) => [c, { plugs, power }]));

const POWER: Record<string, Pick<Essentials, 'plugs' | 'power'>> = {
  ...group('US CA', 'A, B', '120 V / 60 Hz'),
  ...group('MX', 'A, B', '127 V / 60 Hz'),
  ...group('CR PA DO GT NI BS PR EC', 'A, B', '120 V / 60 Hz'),
  ...group('JM CO', 'A, B', '110 V / 60 Hz'),
  ...group('SV', 'A, B', '115 V / 60 Hz'),
  JP: { plugs: 'A, B', power: '100 V / 50–60 Hz' },
  TW: { plugs: 'A, B', power: '110 V / 60 Hz' },
  ...group('GB IE MT CY SG MY HK', 'G', '230 V / 50 Hz'),
  KE: { plugs: 'G', power: '240 V / 50 Hz' },
  QA: { plugs: 'D, G', power: '240 V / 50 Hz' },
  ...group('AU NZ', 'I', '230 V / 50 Hz'),
  AR: { plugs: 'C, I', power: '220 V / 50 Hz' },
  CN: { plugs: 'A, C, I', power: '220 V / 50 Hz' },
  ...group('DE AT NL ES PT SE FI NO GR LU EE LV LT SK SI HR BG RO HU RS TR IS RU UA', 'C, F', '230 V / 50 Hz'),
  ...group('BE FR PL CZ', 'C, E', '230 V / 50 Hz'),
  IT: { plugs: 'C, F, L', power: '230 V / 50 Hz' },
  CH: { plugs: 'C, J', power: '230 V / 50 Hz' },
  DK: { plugs: 'C, E, F, K', power: '230 V / 50 Hz' },
  TH: { plugs: 'A, B, C, F, O', power: '230 V / 50 Hz' },
  VN: { plugs: 'A, C, D', power: '220 V / 50 Hz' },
  KR: { plugs: 'C, F', power: '220 V / 60 Hz' },
  ID: { plugs: 'C, F', power: '230 V / 50 Hz' },
  PH: { plugs: 'A, B, C', power: '220 V / 60 Hz' },
  IN: { plugs: 'C, D, M', power: '230 V / 50 Hz' },
  LK: { plugs: 'D, G, M', power: '230 V / 50 Hz' },
  NP: { plugs: 'C, D, M', power: '230 V / 50 Hz' },
  KH: { plugs: 'A, C, G', power: '230 V / 50 Hz' },
  LA: { plugs: 'A, B, C, E, F', power: '230 V / 50 Hz' },
  MV: { plugs: 'D, G, J, K, L', power: '230 V / 50 Hz' },
  AE: { plugs: 'C, D, G', power: '220–230 V / 50 Hz' },
  IL: { plugs: 'C, H', power: '230 V / 50 Hz' },
  JO: { plugs: 'C, D, F, G, J', power: '230 V / 50 Hz' },
  EG: { plugs: 'C, F', power: '220 V / 50 Hz' },
  MA: { plugs: 'C, E', power: '220 V / 50 Hz' },
  TN: { plugs: 'C, E', power: '230 V / 50 Hz' },
  ZA: { plugs: 'C, D, M, N', power: '230 V / 50 Hz' },
  TZ: { plugs: 'D, G', power: '230 V / 50 Hz' },
  BR: { plugs: 'C, N', power: '127 or 220 V / 60 Hz' },
  CL: { plugs: 'C, L', power: '220 V / 50 Hz' },
  PE: { plugs: 'A, B, C', power: '220 V / 60 Hz' },
  UY: { plugs: 'C, F, L', power: '230 V / 50 Hz' },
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
  const power = POWER[c];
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
