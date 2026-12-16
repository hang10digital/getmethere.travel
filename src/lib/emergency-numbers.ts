/**
 * Emergency phone numbers by country (ISO code), for the emergency numbers tool (/resources/tools/emergency),
 * the printed itinerary, the trip's country essentials and Ask AI.
 *
 * Source: Wikipedia, "List of emergency telephone numbers", read twice on 16 December 2026, and checked
 * against Wikidata (emergency phone number, P2852). Countries where the two disagreed, or the table was
 * unclear, are left out rather than guessed: a country that isn't listed simply isn't shown.
 *
 * `all` is the one number that reaches police, fire and ambulance. Where services have their own numbers
 * they're listed too. `note` holds things like "112 also works from mobiles".
 * No React here: the API (Ask AI) imports it too.
 */
export type EmergencyNumbers = { all?: string; police?: string; ambulance?: string; fire?: string; note?: string };

export const EMERGENCY_SOURCE = { name: 'Wikipedia: List of emergency telephone numbers, checked against Wikidata', url: 'https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers', checked: '16 December 2026' };

type Row = [all: string, police?: string, ambulance?: string, fire?: string, note?: string];

const FRENCH: Row = ['112', '17', '15', '18'];

const ROWS: Record<string, Row> = {
  // ── Europe ──
  AT: ['112', '133', '144', '122'],
  BE: ['112', '101'],
  BG: ['112', '166', '150', '160'],
  HR: ['112', '192', '194', '193'],
  CY: ['112', '199'],
  CZ: ['112', '158', '155', '150'],
  DK: ['112', '', '', '', 'Non-emergency police: 114.'],
  EE: ['112'],
  FI: ['112', '', '', '', 'Medical helpline: 116 117.'],
  FR: FRENCH,
  DE: ['112', '110', '', '', '112 is fire and ambulance (and reaches police too); 110 is police. Medical on-call: 116 117.'],
  GR: ['112', '100', '166', '199'],
  HU: ['112', '107', '104', '105'],
  IE: ['112 or 999'],
  IT: ['112'],
  LV: ['112', '110', '113'],
  LT: ['112'],
  LU: ['112', '113'],
  MT: ['112'],
  NL: ['112', '', '', '', 'Non-emergency police: 0900 8844.'],
  PL: ['112', '997', '999', '998'],
  PT: ['112'],
  RO: ['112'],
  SK: ['112', '158', '155', '150'],
  SI: ['112', '113', '', '', '112 is fire and ambulance; 113 is police.'],
  ES: ['112'],
  SE: ['112', '', '', '', 'Non-emergency police: 114 14.'],
  IS: ['112'],
  NO: ['', '112', '113', '110'],
  CH: ['', '117', '144', '118', '112 also works.'],
  LI: ['112', '117', '144', '118'],
  MC: ['112', '17', '', '18'],
  SM: ['112', '113', '118', '115'],
  VA: ['112'],
  GB: ['999 or 112', '', '', '', 'Non-emergency police: 101. Non-emergency medical (England, Scotland, Wales): 111.'],
  GI: ['112 or 999'],
  TR: ['112'],
  RS: ['112', '192', '194', '193'],
  ME: ['112', '122', '124', '123'],
  MK: ['112', '192', '194', '193'],
  AL: ['', '129', '127', '128'],
  BA: ['', '122', '124', '123'],
  XK: ['', '192', '194', '193'],
  MD: ['112'],
  UA: ['112', '102', '103', '101'],
  BY: ['', '102', '103', '101'],
  RU: ['112', '102', '103', '101'],
  GE: ['112'],
  AM: ['112 or 911', '102', '103', '101'],
  AZ: ['112', '102', '103', '101'],
  FO: ['112'],
  GL: ['112'],
  // ── Americas ──
  US: ['911', '', '', '', 'Suicide and crisis line: 988.'],
  CA: ['911', '', '', '', 'Suicide and crisis line: 988.'],
  MX: ['911'],
  PR: ['911'],
  VI: ['911'],
  AR: ['911', '101', '107', '100'],
  BO: ['911', '110', '118', '119'],
  BR: ['', '190', '192', '193', '112 and 911 forward to 190 (police).'],
  CL: ['', '133', '131', '132', '112 and 911 forward to 133 (police).'],
  CO: ['123'],
  EC: ['911'],
  PE: ['911', '105', '106', '116'],
  PY: ['911'],
  UY: ['911'],
  VE: ['911'],
  CR: ['911'],
  PA: ['911'],
  HN: ['911'],
  SV: ['911'],
  BZ: ['911'],
  NI: ['', '118', '128', '115'],
  DO: ['911'],
  CU: ['', '106', '104', '105'],
  JM: ['', '119', '110', '110'],
  BS: ['911 or 919'],
  BB: ['', '211', '511', '311'],
  TT: ['', '999', '811', '990'],
  HT: ['', '114', '116', '115'],
  AW: ['911'],
  CW: ['911'],
  KY: ['911'],
  BM: ['911'],
  AG: ['911 or 999'],
  KN: ['911'],
  LC: ['911 or 999'],
  GD: ['911'],
  DM: ['999'],
  VG: ['911 or 999'],
  TC: ['911'],
  GP: FRENCH,
  MQ: FRENCH,
  GF: FRENCH,
  // ── Asia and the Middle East ──
  JP: ['', '110', '119', '119'],
  KR: ['', '112', '119', '119'],
  CN: ['', '110', '120', '119'],
  TW: ['', '110', '119', '119'],
  HK: ['999'],
  MO: ['999'],
  SG: ['', '999', '995', '995'],
  MY: ['999', '', '', '', '112 also works from mobiles.'],
  TH: ['', '191', '1669', '199'],
  VN: ['', '113', '115', '114'],
  KH: ['', '117', '119', '118'],
  LA: ['', '191', '195', '190'],
  ID: ['112', '110', '118 or 119', '113'],
  PH: ['911'],
  IN: ['112', '100', '108', '101'],
  NP: ['', '100', '102', '101'],
  PK: ['', '15', '1122', '16'],
  BD: ['999'],
  KZ: ['112', '102', '103', '101'],
  KG: ['112'],
  MN: ['105', '102', '103', '101'],
  AE: ['', '999', '998', '997'],
  SA: ['911'],
  QA: ['999'],
  KW: ['112'],
  BH: ['999'],
  OM: ['9999'],
  JO: ['911'],
  IL: ['', '100', '101', '102'],
  // ── Africa ──
  EG: ['', '122', '123', '180', 'Tourist police: 126.'],
  MA: ['', '19', '15', '15', '112 works from mobiles.'],
  TN: ['', '197', '190', '198'],
  KE: ['999 or 112'],
  TZ: ['112'],
  RW: ['112'],
  GH: ['112'],
  NG: ['112'],
  ZA: ['', '10111', '10177', '', '112 works from mobiles.'],
  NA: ['', '10111'],
  BW: ['', '999', '997', '998'],
  ZW: ['999'],
  ET: ['', '991', '907', '939'],
  MU: ['112', '999', '114', '115'],
  SC: ['112 or 999'],
  MG: ['', '117', '124', '118'],
  RE: FRENCH,
  // ── Oceania ──
  AU: ['000', '', '', '', '112 also works from mobiles.'],
  NZ: ['111'],
  FJ: ['911'],
  PF: FRENCH,
  NC: FRENCH,
  WS: ['999'],
  TO: ['911'],
  VU: ['', '111', '112', '113'],
  PG: ['', '112', '111', '110'],
  CK: ['999'],
  GU: ['911'],
  PW: ['911'],
  FM: ['911'],
  MH: ['911'],
};

export function emergencyNumbers(code: string): EmergencyNumbers | undefined {
  const r = ROWS[code.toUpperCase()];
  if (!r) return undefined;
  const [all, police, ambulance, fire, note] = r;
  const out: EmergencyNumbers = {};
  if (all) out.all = all;
  // A service number that is the same as the all-in-one number adds nothing.
  if (police && police !== all) out.police = police;
  if (ambulance && ambulance !== all) out.ambulance = ambulance;
  if (fire && fire !== all) out.fire = fire;
  if (note) out.note = note;
  return out;
}

/** Every country code we have numbers for. */
export const EMERGENCY_CODES = Object.keys(ROWS);

/** "112", "Police 110 · Ambulance and fire 119", or "112 (Police 133 · Ambulance 144 · Fire 122)". */
export function emergencyLabel(n: EmergencyNumbers): string {
  const parts: string[] = [];
  if (n.police) parts.push(`Police ${n.police}`);
  if (n.ambulance && n.ambulance === n.fire) parts.push(`Ambulance and fire ${n.ambulance}`);
  else {
    if (n.ambulance) parts.push(`Ambulance ${n.ambulance}`);
    if (n.fire) parts.push(`Fire ${n.fire}`);
  }
  if (n.all) return parts.length ? `${n.all} (${parts.join(' · ')})` : n.all;
  return parts.join(' · ');
}
