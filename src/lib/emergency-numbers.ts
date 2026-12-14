/**
 * Emergency phone numbers by country (ISO code), for the printed itinerary. Only well-established numbers;
 * a country that isn't listed simply isn't shown. One number = police, fire and ambulance all on it.
 */
export type EmergencyNumbers = { all?: string; police?: string; ambulance?: string };

const EU_112 = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS NO CH LI MC SM VA AD TR IN ID';
const NA_911 = 'US CA MX PR VI PH CR DO PA AR GU';

const TABLE: Record<string, EmergencyNumbers> = {
  GB: { all: '999 or 112' },
  AU: { all: '000 (112 from mobiles)' },
  NZ: { all: '111' },
  JP: { police: '110', ambulance: '119' },
  CN: { police: '110', ambulance: '120' },
  TW: { police: '110', ambulance: '119' },
  KR: { police: '112', ambulance: '119' },
  HK: { all: '999' },
  MO: { all: '999' },
  SG: { police: '999', ambulance: '995' },
  MY: { all: '999' },
  TH: { police: '191', ambulance: '1669' },
  VN: { police: '113', ambulance: '115' },
  AE: { police: '999', ambulance: '998' },
  IL: { police: '100', ambulance: '101' },
  ZA: { police: '10111', ambulance: '10177 (112 from mobiles)' },
  BR: { police: '190', ambulance: '192' },
};
for (const code of EU_112.split(' ')) TABLE[code] ??= { all: '112' };
for (const code of NA_911.split(' ')) TABLE[code] ??= { all: '911' };

export const emergencyNumbers = (code: string): EmergencyNumbers | undefined => TABLE[code.toUpperCase()];

/** "112", or "Police 110 · Ambulance 119" */
export function emergencyLabel(n: EmergencyNumbers): string {
  if (n.all) return n.all;
  return [n.police && `Police ${n.police}`, n.ambulance && `Ambulance ${n.ambulance}`].filter(Boolean).join(' · ');
}
