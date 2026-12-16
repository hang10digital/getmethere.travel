/**
 * Plug types, household voltage and mains frequency for every country, for the plug and voltage checker
 * (/resources/tools/plugs), the country essentials card and Ask AI's country_info.
 *
 * Source: Wikipedia, "Mains electricity by country" (its table is built from the IEC's World Plugs data,
 * which the IEC no longer publishes itself). Fetched and read twice on 16 December 2026; rows checked
 * against Wikidata (electrical plug type P2853, mains voltage P2884) and our older hand-written table.
 * Where they differed we kept the Wikipedia table. The UK and Hong Kong list D and M too, but only for
 * old buildings, so we show G and mention the rest.
 *
 * Each row: plug letters, household voltage (the lower of 230/400-style pairs), frequency in Hz.
 * No React here: the API (Ask AI) imports it too.
 */

export const POWER_SOURCE = { name: 'Wikipedia: Mains electricity by country (IEC World Plugs data)', url: 'https://en.wikipedia.org/wiki/Mains_electricity_by_country', checked: '16 December 2026' };

const ROWS: Record<string, [plugs: string, volts: string, hz: string]> = {
  AD: ['CF', '230', '50'],
  AE: ['G', '230', '50'],
  AF: ['CF', '220', '50'],
  AG: ['AB', '230', '60'],
  AL: ['CF', '230', '50'],
  AM: ['CF', '230', '50'],
  AO: ['CF', '220', '50'],
  AR: ['CI', '220', '50'],
  AT: ['CF', '230', '50'],
  AU: ['I', '230', '50'],
  AW: ['ABF', '127', '60'],
  AZ: ['CF', '220', '50'],
  BA: ['CF', '230', '50'],
  BB: ['AB', '115', '50'],
  BD: ['ACDG', '220', '50'],
  BE: ['CE', '230', '50'],
  BF: ['CE', '220', '50'],
  BG: ['CF', '230', '50'],
  BH: ['G', '230', '50'],
  BI: ['CE', '220', '50'],
  BJ: ['CE', '220', '50'],
  BM: ['AB', '120', '60'],
  BN: ['G', '240', '50'],
  BO: ['ABC', '230', '50'],
  BR: ['CN', '127 or 220', '60'],
  BS: ['AB', '120', '60'],
  BT: ['CDFGM', '230', '50'],
  BW: ['DGM', '230', '50'],
  BY: ['CF', '230', '50'],
  BZ: ['ABG', '110 or 220', '60'],
  CA: ['AB', '120', '60'],
  CD: ['CE', '220', '50'],
  CF: ['CE', '220', '50'],
  CG: ['CE', '230', '50'],
  CH: ['CJ', '230', '50'],
  CI: ['CE', '230', '50'],
  CK: ['I', '240', '50'],
  CL: ['CFL', '220', '50'],
  CM: ['CE', '220', '50'],
  CN: ['AI', '220', '50'],
  CO: ['AB', '120', '60'],
  CR: ['AB', '120', '60'],
  CU: ['ABCL', '110', '60'],
  CV: ['CF', '220', '50'],
  CW: ['ABF', '127', '50'],
  CY: ['G', '240', '50'],
  CZ: ['CE', '230', '50'],
  DE: ['CF', '230', '50'],
  DJ: ['CE', '220', '50'],
  DK: ['CEFK', '230', '50'],
  DM: ['DG', '230', '50'],
  DO: ['ABC', '120', '60'],
  DZ: ['CF', '230', '50'],
  EC: ['AB', '120', '60'],
  EE: ['CF', '230', '50'],
  EG: ['CF', '220', '50'],
  ER: ['CL', '230', '50'],
  ES: ['CF', '230', '50'],
  ET: ['CEFL', '220', '50'],
  FI: ['CF', '230', '50'],
  FJ: ['I', '240', '50'],
  FM: ['AB', '120', '60'],
  FO: ['CEFK', '230', '50'],
  FR: ['CE', '230', '50'],
  GA: ['CE', '220', '50'],
  GB: ['G', '230', '50'],
  GD: ['G', '230', '50'],
  GE: ['CF', '220', '50'],
  GF: ['CE', '220', '50'],
  GH: ['DG', '230', '50'],
  GI: ['CG', '240', '50'],
  GL: ['CEFK', '230', '50'],
  GM: ['G', '230', '50'],
  GN: ['CFK', '220', '50'],
  GP: ['CE', '230', '50'],
  GQ: ['CE', '220', '50'],
  GR: ['CF', '230', '50'],
  GT: ['AB', '120', '60'],
  GU: ['AB', '110', '60'],
  GW: ['CEF', '220', '50'],
  GY: ['ABDG', '240', '60'],
  HK: ['G', '220', '50'],
  HN: ['AB', '120', '60'],
  HR: ['CF', '230', '50'],
  HT: ['AB', '110', '60'],
  HU: ['CF', '230', '50'],
  ID: ['CF', '230', '50'],
  IE: ['G', '230', '50'],
  IL: ['CH', '230', '50'],
  IN: ['CDM', '230', '50'],
  IQ: ['CDG', '230', '50'],
  IR: ['CF', '220', '50'],
  IS: ['CF', '230', '50'],
  IT: ['CFL', '230', '50'],
  JM: ['AB', '110', '50'],
  JO: ['BCDFGJ', '230', '50'],
  JP: ['AB', '100', '50 or 60'],
  KE: ['G', '240', '50'],
  KG: ['CF', '220', '50'],
  KH: ['ACG', '230', '50'],
  KI: ['I', '230', '50'],
  KM: ['CE', '220', '50'],
  KN: ['ABDG', '230', '60'],
  KP: ['CF', '220', '50'],
  KR: ['CF', '220', '60'],
  KW: ['CG', '240', '50'],
  KY: ['AB', '120', '60'],
  KZ: ['CF', '230', '50'],
  LA: ['ABCEF', '230', '50'],
  LB: ['ABCDG', '220', '50'],
  LC: ['ABG', '240', '50'],
  LI: ['CJ', '230', '50'],
  LK: ['DGM', '230', '50'],
  LR: ['AB', '120', '60'],
  LS: ['M', '220', '50'],
  LT: ['CF', '230', '50'],
  LU: ['CF', '230', '50'],
  LV: ['CF', '230', '50'],
  LY: ['CFL', '230', '50'],
  MA: ['CE', '220', '50'],
  MC: ['CE', '230', '50'],
  MD: ['CF', '230', '50'],
  ME: ['CF', '230', '50'],
  MG: ['CE', '220', '50'],
  MK: ['CF', '230', '50'],
  ML: ['CE', '220', '50'],
  MM: ['ACDFGI', '230', '50'],
  MN: ['CEF', '220', '50'],
  MO: ['DGM', '230', '50'],
  MQ: ['CE', '220', '50'],
  MR: ['CEF', '220', '50'],
  MT: ['G', '230', '50'],
  MU: ['CEG', '230', '50'],
  MV: ['DGJKL', '230', '50'],
  MW: ['G', '230', '50'],
  MX: ['AB', '127', '60'],
  MY: ['CGM', '230', '50'],
  MZ: ['CFM', '220', '50'],
  NA: ['DM', '220', '50'],
  NC: ['CF', '220', '50'],
  NE: ['ABCDEF', '220', '50'],
  NG: ['DG', '230', '50'],
  NI: ['AB', '120', '60'],
  NL: ['CF', '230', '50'],
  NO: ['CF', '230', '50'],
  NP: ['CDM', '230', '50'],
  NR: ['I', '240', '50'],
  NZ: ['I', '230', '50'],
  OM: ['G', '240', '50'],
  PA: ['AB', '110', '60'],
  PE: ['ABC', '220', '60'],
  PF: ['ABCEF', '220', '50'],
  PG: ['I', '240', '50'],
  PH: ['ABC', '230', '60'],
  PK: ['CDGM', '230', '50'],
  PL: ['CE', '230', '50'],
  PR: ['AB', '120', '60'],
  PS: ['CH', '230', '50'],
  PT: ['CEF', '230', '50'],
  PW: ['AB', '120', '60'],
  PY: ['ABCN', '220', '50'],
  QA: ['DFGL', '240', '50'],
  RE: ['CE', '220', '50'],
  RO: ['CF', '230', '50'],
  RS: ['CF', '230', '50'],
  RU: ['CF', '230', '50'],
  RW: ['CEG', '230', '50'],
  SA: ['G', '230', '60'],
  SB: ['I', '230', '50'],
  SC: ['G', '240', '50'],
  SD: ['CDFG', '230', '50'],
  SE: ['CF', '230', '50'],
  SG: ['CGM', '230', '50'],
  SI: ['CF', '230', '50'],
  SK: ['CEF', '230', '50'],
  SL: ['DG', '230', '50'],
  SM: ['CFL', '230', '50'],
  SN: ['CDEK', '230', '50'],
  SO: ['CG', '220', '50'],
  SR: ['CF', '127', '60'],
  ST: ['CF', '220', '50'],
  SV: ['AB', '115', '60'],
  SY: ['CEL', '220', '50'],
  SZ: ['M', '230', '50'],
  TD: ['CDEF', '220', '50'],
  TG: ['CE', '220', '50'],
  TH: ['ABCO', '230', '50'],
  TJ: ['CFI', '220', '50'],
  TL: ['CEFI', '220', '50'],
  TM: ['BCF', '220', '50'],
  TN: ['CE', '230', '50'],
  TO: ['I', '230', '50'],
  TR: ['CF', '230', '50'],
  TT: ['AB', '115', '60'],
  TV: ['I', '230', '50'],
  TW: ['AB', '110', '60'],
  TZ: ['DG', '230', '50'],
  UA: ['CF', '230', '50'],
  UG: ['G', '240', '50'],
  US: ['AB', '120', '60'],
  UY: ['CFIL', '230', '50'],
  UZ: ['CEF', '220', '50'],
  VC: ['ABG', '230', '50'],
  VE: ['AB', '120', '60'],
  VG: ['AB', '110', '60'],
  VI: ['AB', '110', '60'],
  VN: ['ABCF', '220', '50'],
  VU: ['I', '230', '50'],
  WS: ['I', '230', '50'],
  XK: ['CF', '230', '50'],
  YE: ['ADG', '240', '50'],
  ZA: ['CMN', '230', '50'],
  ZM: ['CDG', '230', '50'],
  ZW: ['DG', '220', '50'],};

/** Old-building plugs, shown as a note. */
const OLDER: Record<string, string> = { GB: 'D and M in some old buildings', HK: 'D and M in some old buildings' };

export type Power = {
  /** ["C", "F"] */
  plugs: string[];
  /** "230" or "127 or 220" */
  volts: string;
  /** "50" or "50 or 60" */
  hz: string;
  older?: string;
};

export function powerFor(code: string | undefined | null): Power | null {
  const r = code ? ROWS[code.toUpperCase()] : undefined;
  if (!r) return null;
  return { plugs: r[0].split(''), volts: r[1], hz: r[2], older: OLDER[code!.toUpperCase()] };
}

/** "C, F" */
export const plugsLabel = (p: Power) => p.plugs.join(', ');
/** "230 V / 50 Hz" */
export const powerLabel = (p: Power) => `${p.volts} V / ${p.hz} Hz`;

/** What each plug looks like, in a few words. */
export const PLUG_TYPES: Record<string, { looks: string; where: string }> = {
  A: { looks: 'Two flat pins', where: 'North America, Japan' },
  B: { looks: 'Two flat pins and a round earth pin', where: 'North America' },
  C: { looks: 'Two round pins (Europlug)', where: 'Most of Europe, much of Asia and Africa' },
  D: { looks: 'Three big round pins in a triangle', where: 'India, parts of Africa' },
  E: { looks: 'Two round pins, earth pin in the socket', where: 'France, Belgium, Poland' },
  F: { looks: 'Two round pins, earth clips on the sides (Schuko)', where: 'Germany and most of Europe' },
  G: { looks: 'Three flat rectangular pins', where: 'UK, Ireland, Singapore, the Gulf' },
  H: { looks: 'Three pins in a V', where: 'Israel' },
  I: { looks: 'Two angled flat pins, often with an earth pin', where: 'Australia, New Zealand, China' },
  J: { looks: 'Three round pins (Swiss)', where: 'Switzerland, Liechtenstein' },
  K: { looks: 'Two round pins and a half-round earth pin', where: 'Denmark, Greenland' },
  L: { looks: 'Three round pins in a row', where: 'Italy, Chile' },
  M: { looks: 'Three large round pins (15 A)', where: 'South Africa, Lesotho, Eswatini' },
  N: { looks: 'Two round pins and an earth pin, in a recessed socket', where: 'Brazil, South Africa' },
  O: { looks: 'Two round pins and an earth pin (Thai)', where: 'Thailand' },
};

/**
 * Which socket types a plug goes into without an adapter. A Europlug (C) is made to fit most round-pin
 * sockets; E and F plugs are usually made as one hybrid that fits both.
 */
const FITS: Record<string, string> = { A: 'AB', B: 'B', C: 'CEFHJKLN', D: 'D', E: 'EF', F: 'EF', G: 'G', H: 'H', I: 'I', J: 'J', K: 'K', L: 'L', M: 'M', N: 'N', O: 'O' };

export type PlugVerdict = 'fits' | 'some' | 'adapter';

/** Will plugs from `home` go into sockets at `dest`? 'some' = only some sockets there take them. */
export function plugVerdict(home: Power, dest: Power): PlugVerdict {
  const fitsType = (socket: string) => home.plugs.some((p) => (FITS[p] ?? p).includes(socket));
  const ok = dest.plugs.filter(fitsType);
  if (!ok.length) return 'adapter';
  return ok.length === dest.plugs.length ? 'fits' : 'some';
}

const low = (p: Power) => Math.min(...p.volts.split(' or ').map(Number));
const high = (p: Power) => Math.max(...p.volts.split(' or ').map(Number));

/** 'same' (within the usual ±10%), 'higher' (e.g. 120 → 230), 'lower' (230 → 120). */
export function voltageVerdict(home: Power, dest: Power): 'same' | 'higher' | 'lower' {
  if (high(dest) > high(home) * 1.25) return 'higher';
  if (low(dest) < low(home) * 0.8) return 'lower';
  return 'same';
}
