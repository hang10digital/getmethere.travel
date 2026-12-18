/**
 * Facts behind "Accessible travel" (/how-to/accessible-travel) and its notice check: how far ahead you must ask
 * for help (US 14 CFR 382.27, EU passenger rights), and how often US airlines mishandle wheelchairs (DOT Air Travel
 * Consumer Report). Read on the pages in the article's sources on ACCESS_READ; recheck in the weekly slot (the DOT
 * report comes out monthly; the wheelchair rule's paused parts are due back April 30, 2027).
 */

export const ACCESS_READ = '2026-12-18';

export type NoticeRule = {
  id: string;
  label: string;
  /** What the rule says, short. */
  text: string;
  /** Hours of notice the airline (or operator) may ask for; 0 = none may be required. */
  hours: number;
  where: 'US flights' | 'EU';
};

/** US: 14 CFR 382.27 (airlines may only ask for notice for these); EU: Your Europe passenger rights page. */
export const NOTICE_RULES: NoticeRule[] = [
  { id: 'us-help', where: 'US flights', label: 'Wheelchair help through the airport and onto the plane', hours: 0, text: 'No notice can be required for help that isn’t on the rule’s short list. Asking ahead still helps the airline have staff and a chair ready.' },
  { id: 'us-oxygen', where: 'US flights', label: 'Airline-supplied oxygen', hours: 48, text: '48 hours on domestic flights, 72 hours on international ones, and the airline doesn’t have to offer it.' },
  { id: 'us-poc', where: 'US flights', label: 'Using your own ventilator, respirator, CPAP or portable oxygen concentrator', hours: 48, text: 'Up to 48 hours, and check-in up to an hour before the usual time.' },
  { id: 'us-dog', where: 'US flights', label: 'Service dog in the cabin', hours: 48, text: 'If you book more than 48 hours ahead, the airline can ask for the DOT forms up to 48 hours before the flight; otherwise at the gate.' },
  { id: 'us-power-chair', where: 'US flights', label: 'Electric wheelchair on a plane with fewer than 60 seats', hours: 48, text: 'Up to 48 hours. Packing an assistive device’s battery as hazardous material can need 48 hours too.' },
  { id: 'us-group', where: 'US flights', label: 'A group of 10 or more travellers with disabilities', hours: 48, text: 'Up to 48 hours.' },
  { id: 'us-onboard-chair', where: 'US flights', label: 'On-board wheelchair on a 60+ seat plane with no accessible toilet', hours: 48, text: 'Up to 48 hours.' },
  { id: 'eu-air', where: 'EU', label: 'Any help on a flight in the EU', hours: 48, text: 'Tell the airline, ticket seller or tour operator at least 48 hours before. Help is free, as are 2 pieces of mobility equipment.' },
  { id: 'eu-ship', where: 'EU', label: 'Help on a ship or ferry', hours: 48, text: 'At least 48 hours before.' },
  { id: 'eu-bus', where: 'EU', label: 'Help on a bus or coach trip of 250 km or more', hours: 36, text: 'At least 36 hours before; be at the meeting point up to an hour before departure.' },
  { id: 'eu-rail', where: 'EU', label: 'Help on a train', hours: 24, text: '24 hours (36 in some countries); be at the meeting point up to an hour before, or 30 minutes if you weren’t given a time.' },
];

/** DOT Air Travel Consumer Report, August 2026 (January–June 2026), marketing carrier networks. */
export const WHEELCHAIRS_MISHANDLED = {
  period: 'January to June 2026',
  report: { label: 'DOT Air Travel Consumer Report, August 2026', url: 'https://www.transportation.gov/sites/dot.gov/files/2026-08/August%202026%20ATCR.pdf' },
  total: { carried: 427_880, mishandled: 4_554, per100: 1.06 },
  rows: [
    { code: 'DL', name: 'Delta', carried: 68_781, mishandled: 251, per100: 0.36 },
    { code: 'G4', name: 'Allegiant', carried: 15_833, mishandled: 102, per100: 0.64 },
    { code: 'UA', name: 'United', carried: 69_966, mishandled: 789, per100: 1.13 },
    { code: 'WN', name: 'Southwest', carried: 119_264, mishandled: 1_398, per100: 1.17 },
    { code: 'AA', name: 'American', carried: 77_535, mishandled: 964, per100: 1.24 },
    { code: 'NK', name: 'Spirit', carried: 6_301, mishandled: 79, per100: 1.25 },
    { code: 'AS', name: 'Alaska', carried: 29_559, mishandled: 381, per100: 1.29 },
    { code: 'B6', name: 'JetBlue', carried: 16_286, mishandled: 222, per100: 1.36 },
    { code: 'F9', name: 'Frontier', carried: 24_355, mishandled: 368, per100: 1.51 },
  ],
};

export const noticeText = () =>
  NOTICE_RULES.map((r) => `${r.where}, ${r.label}: ${r.hours ? `up to ${r.hours} hours' notice` : 'no notice can be required'}. ${r.text}`).join('\n');
