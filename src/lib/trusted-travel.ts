/**
 * US fast-lane programs, read on TTP_READ: PreCheck fees from TSA's own pages (tsa.gov/precheck and /precheck/renew),
 * Global Entry, NEXUS and SENTRI fees from CBP's fee notice (since 1 October 2024), CLEAR+ from The Points Guy
 * (July 2026) and clearme.com, Mobile Passport Control from its App Store listing (seller: CBP).
 * Behind "PreCheck, Global Entry, CLEAR and NEXUS" and its program picker (components/trusted-pick.tsx).
 */

export const TTP_READ = '2026-12-18';

export type TtpId = 'precheck' | 'global-entry' | 'nexus' | 'sentri' | 'clear' | 'mpc';

export type TtpProgram = {
  id: TtpId;
  name: string;
  /** What it costs to join, as printed. */
  cost: string;
  /** Cost over five years at the highest price listed, for the chart and the picker. */
  fiveYears: number;
  lasts: string;
  skips: string;
  precheck: boolean;
};

export const TTP_PROGRAMS: TtpProgram[] = [
  { id: 'precheck', name: 'TSA PreCheck', cost: '$77.95–85 to join, $68.95–78 to renew', fiveYears: 85, lasts: '5 years', skips: 'The regular security line: laptop and liquids stay in your bag, belt and light jacket stay on', precheck: true },
  { id: 'global-entry', name: 'Global Entry', cost: '$120', fiveYears: 120, lasts: '5 years', skips: 'The passport line coming home to the US, plus PreCheck', precheck: true },
  { id: 'nexus', name: 'NEXUS', cost: '$120', fiveYears: 120, lasts: '5 years', skips: 'US–Canada border lanes, fast security at many Canadian airports, Global Entry kiosks', precheck: true },
  { id: 'sentri', name: 'SENTRI', cost: '$120', fiveYears: 120, lasts: '5 years', skips: 'Dedicated lanes at US land and sea crossings, Global Entry kiosks for US citizens', precheck: true },
  { id: 'clear', name: 'CLEAR+', cost: '$219 a year', fiveYears: 219 * 5, lasts: '1 year', skips: 'The ID check line before security (not the screening itself)', precheck: false },
  { id: 'mpc', name: 'Mobile Passport Control', cost: 'Free', fiveYears: 0, lasts: 'Each trip', skips: 'A shorter passport line at supported US airports, using the app', precheck: false },
];

export const ttpProgram = (id: TtpId) => TTP_PROGRAMS.find((p) => p.id === id) as TtpProgram;

export type TtpAnswers = { abroad: boolean; border: 'none' | 'canada' | 'mexico'; card: boolean };

export type TtpPick = { id: TtpId; why: string; cost: string };

/** The one program to get first for a traveller, from three answers. Plain rules, written out in the article too. */
export function pickTtp(a: TtpAnswers): TtpPick {
  if (a.border === 'canada') {
    return { id: 'nexus', why: 'NEXUS covers the US–Canada border lanes and comes with Global Entry kiosks and PreCheck, for the same $120. The interview is with both a US and a Canadian officer.', cost: '$120 for 5 years' };
  }
  if (a.border === 'mexico') {
    return { id: 'sentri', why: 'SENTRI is the one that gets you through the US–Mexico land crossings. US citizen members can also use Global Entry kiosks and add their PASS ID for PreCheck.', cost: '$120 for 5 years' };
  }
  if (a.card) {
    return { id: 'global-entry', why: 'Your card’s credit covers either one, so take Global Entry: it includes PreCheck and also gets you through the passport line coming home.', cost: '$0 after your card’s credit' };
  }
  if (a.abroad) {
    return { id: 'global-entry', why: 'For about $35–42 more than PreCheck you also skip the passport line every time you fly home, and PreCheck comes with it.', cost: '$120 for 5 years' };
  }
  return { id: 'precheck', why: 'If you never leave the US, PreCheck is all you’ll use. Mobile Passport Control is free if a trip abroad comes up.', cost: '$77.95–85 for 5 years' };
}
