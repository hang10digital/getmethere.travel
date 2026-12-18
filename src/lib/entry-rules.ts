/**
 * Entry rules for US passport holders visiting for tourism, hand-checked December 2026 (ENTRY_CHECKED) against
 * the State Department country pages, the countries' own e-visa/ETA sites and recent official announcements.
 * A guide, not a promise: every view links to the official source and says to check before booking. Rules that
 * are about to change say so in `note`. Recheck in the weekly slot (project memory travel-howtos.md).
 */

export const ENTRY_CHECKED = 'December 2026';
export const ENTRY_PASSPORT = 'US';

export type EntryKind = 'free' | 'eta' | 'evisa' | 'arrival' | 'visa' | 'closed';

export const ENTRY_KINDS: Record<EntryKind, { label: string; short: string; tone: 'good' | 'ok' | 'warn' }> = {
  free: { label: 'No visa needed', short: 'Visa-free', tone: 'good' },
  eta: { label: 'Online travel permit (ETA) before you fly', short: 'Travel permit', tone: 'ok' },
  evisa: { label: 'E-visa online before you fly', short: 'E-visa', tone: 'ok' },
  arrival: { label: 'Visa on arrival (or e-visa ahead)', short: 'On arrival', tone: 'ok' },
  visa: { label: 'Visa from an embassy needed', short: 'Visa needed', tone: 'warn' },
  closed: { label: 'Not letting visitors in on this passport right now', short: 'No entry', tone: 'warn' },
};

export type EntryRule = {
  kind: EntryKind;
  /** How long you may stay, e.g. "90 days in any 180". */
  stay?: string;
  /** One or two plain sentences: forms, fees worth knowing, changes coming. */
  note?: string;
  /** The official site to apply or check. */
  link?: { label: string; url: string };
};

const SCHENGEN = 'AT BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH MC SM VA'.split(' ');
const schengen: EntryRule = {
  kind: 'free',
  stay: '90 days in any 180 (Schengen area)',
  note: 'Fingerprints and a photo are taken at the border (EES, live since April 2026). ETIAS, a €20 online permit, hasn’t started yet.',
  link: { label: 'EU travel: Entry/Exit System', url: 'https://travel-europe.europa.eu/ees_en' },
};

const RULES: Record<string, EntryRule> = {
  ...Object.fromEntries(SCHENGEN.map((c) => [c, schengen])),
  GB: { kind: 'eta', stay: '6 months', note: 'Apply for a UK ETA (£20) online or in the UK ETA app before you fly; usually approved within minutes.', link: { label: 'Apply for a UK ETA', url: 'https://www.gov.uk/eta' } },
  IE: { kind: 'free', stay: '90 days' },
  CY: { kind: 'free', stay: '90 days in any 180' },
  AL: { kind: 'free', stay: '1 year' },
  ME: { kind: 'free', stay: '90 days' },
  RS: { kind: 'free', stay: '90 days in any 180' },
  BA: { kind: 'free', stay: '90 days in any 180' },
  MK: { kind: 'free', stay: '90 days in any 180' },
  GE: { kind: 'free', stay: '1 year' },
  TR: { kind: 'free', stay: '90 days in any 180' },
  RU: { kind: 'visa', note: 'Visa and invitation letter needed. The State Department says do not travel (Level 4).' },
  UA: { kind: 'free', stay: '90 days in any 180', note: 'The State Department says do not travel (Level 4) because of the war.' },
  CA: { kind: 'free', stay: 'Up to 6 months', note: 'US citizens and US green card holders don’t need a Canadian eTA. Your passport must be valid when you arrive.' },
  MX: { kind: 'free', stay: 'Up to 180 days', note: 'The officer decides how many days you get. The tourist card (FMM) is now mostly digital or in your fare.' },
  CU: { kind: 'visa', note: 'A Cuban tourist card plus the D’Viajeros form. US law limits travel to 12 approved categories; tourism isn’t one.' },
  DO: { kind: 'free', stay: '30 days (extendable)', note: 'Fill in the free e-Ticket form before you fly in and out.', link: { label: 'Dominican e-Ticket', url: 'https://eticket.migracion.gob.do/' } },
  JM: { kind: 'free', stay: '90 days' },
  BS: { kind: 'free', stay: '90 days' },
  BB: { kind: 'free', stay: '6 months' },
  BZ: { kind: 'free', stay: '30 days' },
  CR: { kind: 'free', stay: 'Up to 180 days', note: 'Bring proof of onward travel.' },
  PA: { kind: 'free', stay: '180 days' },
  GT: { kind: 'free', stay: '90 days (shared with Honduras, El Salvador, Nicaragua)' },
  AW: { kind: 'free', stay: '30 days', note: 'Fill in the online ED card before you fly.' },
  CW: { kind: 'free', stay: '30 days', note: 'Fill in the online immigration card before you fly.' },
  BR: { kind: 'evisa', stay: '90 days', note: 'Brazil brought back visas for US citizens in April 2025. The e-visa lasts 10 years.' },
  AR: { kind: 'free', stay: '90 days' },
  CL: { kind: 'free', stay: '90 days' },
  PE: { kind: 'free', stay: 'Up to 183 days' },
  CO: { kind: 'free', stay: '90 days', note: 'Fill in the free Check-MIG form within 72 hours of flying.' },
  EC: { kind: 'free', stay: '90 days' },
  UY: { kind: 'free', stay: '90 days' },
  BO: { kind: 'arrival', stay: '30 days', note: 'US citizens need a visa: get it on arrival or from a consulate.' },
  JP: { kind: 'free', stay: '90 days', note: 'Visit Japan Web speeds up immigration and customs. A JESTA permit is planned for around 2028.', link: { label: 'Visit Japan Web', url: 'https://www.vjw.digital.go.jp/' } },
  KR: { kind: 'free', stay: '90 days', note: 'No K-ETA needed until December 31, 2027 (Korea extended the exemption in November 2026). Fill in Korea’s free e-Arrival Card (e-arrivalcard.go.kr) within 3 days before you land.', link: { label: 'K-ETA', url: 'https://www.k-eta.go.kr/' } },
  CN: { kind: 'visa', note: 'Visa needed for most trips. Visa-free transit for up to 240 hours on the way to a third country, through many ports.' },
  HK: { kind: 'free', stay: '90 days' },
  MO: { kind: 'free', stay: '30 days' },
  TW: { kind: 'free', stay: '90 days' },
  TH: { kind: 'free', stay: '30 days (since 15 Sep 2026; one 30-day extension at an immigration office)', note: 'Fill in the free Thailand Digital Arrival Card (TDAC) within 3 days of arriving.', link: { label: 'Thailand Digital Arrival Card', url: 'https://tdac.immigration.go.th/' } },
  VN: { kind: 'evisa', stay: 'Up to 90 days', note: 'Apply only on the official site; many look-alike sites charge more.', link: { label: 'Vietnam e-visa', url: 'https://evisa.gov.vn/' } },
  KH: { kind: 'arrival', stay: '30 days', note: 'Visa on arrival or e-visa ahead.' },
  LA: { kind: 'arrival', stay: '30 days', note: 'Visa on arrival at main entry points, or e-visa ahead.' },
  MY: { kind: 'free', stay: '90 days', note: 'Fill in the free Malaysia Digital Arrival Card (MDAC) within 3 days of arriving.' },
  SG: { kind: 'free', stay: '90 days', note: 'Fill in the free SG Arrival Card within 3 days of arriving.', link: { label: 'SG Arrival Card', url: 'https://eservices.ica.gov.sg/sgarrivalcard/' } },
  ID: { kind: 'arrival', stay: '30 days (extendable once)', note: 'Buy the e-visa on arrival (e-VOA) online before you fly, or at the airport. Bali also charges a tourist levy.', link: { label: 'Indonesia e-visa', url: 'https://evisa.imigrasi.go.id/' } },
  PH: { kind: 'free', stay: '30 days', note: 'Register on eTravel within 3 days of arriving.', link: { label: 'Philippines eTravel', url: 'https://etravel.gov.ph/' } },
  IN: { kind: 'evisa', stay: 'Up to 90 days a visit', note: 'Apply on the official site only.', link: { label: 'India e-visa', url: 'https://indianvisaonline.gov.in/evisa/' } },
  LK: { kind: 'eta', stay: '30 days', note: 'The ETA is free for US citizens (since May 2026) but must be applied for before you fly.', link: { label: 'Sri Lanka ETA', url: 'https://www.eta.gov.lk/' } },
  NP: { kind: 'arrival', stay: '15, 30 or 90 days', note: 'Visa on arrival, paid in cash or by card.' },
  MV: { kind: 'free', stay: '30 days', note: 'A free 30-day visa on arrival. Fill in the IMUGA form within 96 hours of flying.' },
  AE: { kind: 'free', stay: '30 days', note: 'Free visa stamped on arrival.' },
  QA: { kind: 'free', stay: '30 days' },
  SA: { kind: 'evisa', stay: '90 days', link: { label: 'Saudi tourist e-visa', url: 'https://visa.visitsaudi.com/' } },
  OM: { kind: 'free', stay: '14 days' },
  JO: { kind: 'arrival', stay: '30 days', note: 'The Jordan Pass includes the visa fee and entry to Petra.' },
  IL: { kind: 'eta', stay: '90 days', note: 'Apply for an ETA-IL before you fly.', link: { label: 'Israel ETA-IL', url: 'https://israel-entry.piba.gov.il/' } },
  EG: { kind: 'arrival', stay: '30 days', note: 'Visa on arrival, or an e-visa ahead on the official site.', link: { label: 'Egypt e-visa', url: 'https://visa2egypt.gov.eg/' } },
  MA: { kind: 'free', stay: '90 days' },
  TN: { kind: 'free', stay: '4 months' },
  ZA: { kind: 'free', stay: '90 days', note: 'You need two blank passport pages.' },
  KE: { kind: 'eta', stay: '90 days', note: 'Kenya replaced visas with an online eTA.', link: { label: 'Kenya eTA', url: 'https://www.etakenya.go.ke/' } },
  TZ: { kind: 'evisa', stay: '90 days', link: { label: 'Tanzania e-visa', url: 'https://visa.immigration.go.tz/' } },
  RW: { kind: 'arrival', stay: '30 days' },
  AU: { kind: 'eta', stay: '3 months a visit', note: 'Apply in the Australian ETA app (a small service fee); it lasts 12 months, up to 3 months a visit.', link: { label: 'Australian ETA', url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/electronic-travel-authority-601' } },
  NZ: { kind: 'eta', stay: '3 months', note: 'NZeTA plus the International Visitor Levy (NZD 100), paid together.', link: { label: 'NZeTA', url: 'https://www.immigration.govt.nz/new-zealand-visas/visas/visa/nzeta' } },
  FJ: { kind: 'free', stay: '4 months' },
  PF: { kind: 'free', stay: '90 days' },
};

/** Entry rule for a US passport holder visiting `code` (ISO), or null when we haven't checked that country. */
export const entryFor = (code: string): EntryRule | null => RULES[code.toUpperCase()] ?? null;

/** Every country we've checked. */
export const ENTRY_CODES = Object.keys(RULES);

/** Official places to check anything we don't cover (or another passport). */
export const ENTRY_SOURCES = [
  { label: 'US State Department country pages', url: 'https://travel.state.gov/content/travel/en/international-travel.html' },
  { label: 'IATA Travel Centre (any passport)', url: 'https://www.iatatravelcentre.com/' },
  { label: 'UK government travel advice', url: 'https://www.gov.uk/foreign-travel-advice' },
];
