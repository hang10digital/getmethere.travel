/**
 * Entry rules for US passport holders visiting for tourism, hand-checked December 2026 (ENTRY_CHECKED) against
 * the State Department country pages, the countries' own e-visa/ETA sites and recent official announcements.
 * A guide, not a promise: every view links to the official source and says to check before booking. Rules that
 * are about to change say so in `note`. Recheck in the weekly slot (project memory travel-howtos.md).
 */

export const ENTRY_CHECKED = 'December 2026';
export const ENTRY_PASSPORT = 'US';
/** The day the rules carrying `source` were re-read on their State Department pages. */
export const ENTRY_READ = '2026-12-18';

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
  /** The State Department country page the rule was read on. */
  source?: { label: string; url: string };
  /** A dated write-up for a fact the official page doesn't print. */
  also?: { label: string; url: string };
  /** ISO day the rule was read on `source`. */
  read?: string;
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
  IE: { kind: 'free', stay: '90 days', source: { label: 'State Department: Ireland country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Ireland.html' }, read: ENTRY_READ },
  CY: { kind: 'free', stay: '90 days', note: 'Your passport must be valid for 3 months after you leave, with 2 blank pages.', source: { label: 'State Department: Cyprus country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Cyprus.html' }, read: ENTRY_READ },
  AL: { kind: 'free', stay: '1 year', source: { label: 'State Department: Albania country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Albania.html' }, read: ENTRY_READ },
  ME: { kind: 'free', stay: '90 days in any 180', note: 'Register your stay within 24 hours (hotels do it for you; in a private rental you do it yourself).', source: { label: 'State Department: Montenegro country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Montenegro.html' }, read: ENTRY_READ },
  RS: { kind: 'free', stay: '90 days', source: { label: 'State Department: Serbia country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Serbia.html' }, read: ENTRY_READ },
  BA: { kind: 'free', stay: '90 days in any 180', note: 'Register with the local police within 48 hours (hotels usually do it for you). Your passport must be valid 3 months after you leave.', source: { label: 'State Department: Bosnia and Herzegovina country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/BosniaandHerzegovina.html' }, read: ENTRY_READ },
  MK: { kind: 'free', stay: '90 days', note: 'Register with the police within 48 hours (hotels usually do it for you). Your passport must be valid for 3 months after you leave.', source: { label: 'State Department: North Macedonia country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Macedonia.html' }, read: ENTRY_READ },
  GE: { kind: 'free', stay: '1 year', note: 'Since January 1, 2026 you need health and accident insurance for the whole stay, covering at least 30,000 GEL.', source: { label: 'State Department: Georgia country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Georgia.html' }, read: ENTRY_READ },
  TR: { kind: 'free', stay: '90 days', note: 'Your passport needs 6 months left when you arrive.', source: { label: 'State Department: Turkey country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Turkey.html' }, read: ENTRY_READ },
  RU: { kind: 'visa', note: 'You must get a visa before you travel. The State Department says do not travel (Level 4).', source: { label: 'State Department: Russia country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/RussianFederation.html' }, read: ENTRY_READ },
  UA: { kind: 'free', stay: '90 days in any 180', note: 'The State Department says do not travel (Level 4) because of the war. Entry needs health insurance and proof of funds.', source: { label: 'State Department: Ukraine country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Ukraine.html' }, read: ENTRY_READ },
  CA: { kind: 'free', stay: 'Up to 180 days', note: 'Your passport must be valid when you arrive.', source: { label: 'State Department: Canada country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Canada.html' }, read: ENTRY_READ },
  MX: { kind: 'free', stay: 'Up to 180 days', note: 'The officer decides how many days you get. Flying in, you get a digital tourist permit (FMMD) at the airport. A passport card isn’t accepted for flights.', source: { label: 'State Department: Mexico country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Mexico.html' }, read: ENTRY_READ },
  CU: { kind: 'visa', note: 'A visa is needed, and the D’Viajeros form must be filled in within 7 days before you travel. US law bans travel for tourism: trips must fit one of 12 authorized categories.', source: { label: 'State Department: Cuba country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Cuba.html' }, read: ENTRY_READ },
  DO: { kind: 'free', stay: '30 days (extendable)', note: 'Fill in the free e-Ticket form before you fly in and out.', link: { label: 'Dominican e-Ticket', url: 'https://eticket.migracion.gob.do/' } },
  JM: { kind: 'free', stay: '90 days', note: 'Fill in the electronic C5 immigration and customs card before you travel.', source: { label: 'State Department: Jamaica country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Jamaica.html' }, read: ENTRY_READ },
  BS: { kind: 'free', stay: '1 month', note: 'Bring a return or onward ticket, and a passport with 2 blank pages.', source: { label: 'State Department: Bahamas country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Bahamas.html' }, read: ENTRY_READ },
  BB: { kind: 'free', stay: '6 months', note: 'Bring proof of onward travel.', source: { label: 'State Department: Barbados country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Barbados.html' }, read: ENTRY_READ },
  BZ: { kind: 'free', stay: '30 days', note: 'Bring an onward ticket. Staying longer costs $100 a month at an immigration office, up to 6 months. The immigration form can be filled in online ahead.', source: { label: 'State Department: Belize country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Belize.html' }, read: ENTRY_READ },
  CR: { kind: 'free', stay: 'Up to 180 days', note: 'The officer decides how many days you get. Bring a return or onward ticket.', source: { label: 'State Department: Costa Rica country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/CostaRica.html' }, read: ENTRY_READ },
  PA: { kind: 'free', stay: 'Up to 180 days', note: 'Bring a return or onward ticket (strictly checked) and at least $500 or proof of funds. Your passport must be valid for 3 months after you arrive.', source: { label: 'State Department: Panama country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Panama.html' }, read: ENTRY_READ },
  GT: { kind: 'free', stay: '90 days', note: 'Fill in the electronic immigration and customs declaration before you enter and leave.', source: { label: 'State Department: Guatemala country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Guatemala.html' }, read: ENTRY_READ },
  AW: { kind: 'free', stay: '30 days', note: 'Fill in the online ED card before you fly and pay the $20 Sustainability Fee. Bring a return or onward ticket.', source: { label: 'State Department: Aruba country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Aruba.html' }, read: ENTRY_READ },
  CW: { kind: 'free', stay: '180 days', note: 'Fill in the online ED card before you fly, and bring a return or onward ticket.', source: { label: 'State Department: Curaçao country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Curacao.html' }, read: ENTRY_READ },
  BR: { kind: 'evisa', note: 'Brazil brought back visas for US citizens on April 10, 2025: apply online and get approved before you travel. The e-visa costs $80.90 and lasts 10 years, with multiple entries.', source: { label: 'State Department: Brazil country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Brazil.html' }, also: { label: 'One Mile at a Time: Brazil e-visa for Americans (10 Apr 2025)', url: 'https://onemileatatime.com/news/brazil-visa-americans/' }, read: ENTRY_READ },
  AR: { kind: 'free', stay: '90 days', source: { label: 'State Department: Argentina country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Argentina.html' }, read: ENTRY_READ },
  CL: { kind: 'free', stay: '90 days', note: 'You get a Tourist Card on arrival; keep it to hand back when you leave. One 90-day extension costs $100.', source: { label: 'State Department: Chile country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Chile.html' }, read: ENTRY_READ },
  PE: { kind: 'free', stay: '90 days', note: 'Your passport must be valid for 6 months after you arrive.', source: { label: 'State Department: Peru country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Peru.html' }, read: ENTRY_READ },
  CO: { kind: 'free', stay: '90 days (180 days a calendar year in total)', note: 'Fill in the free Check-MIG form online in the 72 hours before your flight in and out.', source: { label: 'State Department: Colombia country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Colombia.html' }, read: ENTRY_READ },
  EC: { kind: 'free', stay: '90 days in any 12 months', note: 'Your passport must be valid for 6 months after you arrive.', source: { label: 'State Department: Ecuador country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Ecuador.html' }, read: ENTRY_READ },
  UY: { kind: 'free', stay: '90 days', note: 'Your passport needs 6 months left when you arrive.', source: { label: 'State Department: Uruguay country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Uruguay.html' }, read: ENTRY_READ },
  BO: { kind: 'free', stay: '90 days a year', note: 'Bolivia no longer needs a visa from US tourists. Your passport must be valid for 6 months after you arrive.', source: { label: 'State Department: Bolivia country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Bolivia.html' }, read: ENTRY_READ },
  JP: { kind: 'free', stay: '90 days', note: 'Visit Japan Web speeds up immigration and customs. A JESTA permit is planned for around 2028.', link: { label: 'Visit Japan Web', url: 'https://www.vjw.digital.go.jp/' } },
  KR: { kind: 'free', stay: '90 days', note: 'No K-ETA needed until December 31, 2027 (Korea extended the exemption in November 2026). Fill in Korea’s free e-Arrival Card (e-arrivalcard.go.kr) within 3 days before you land.', link: { label: 'K-ETA', url: 'https://www.k-eta.go.kr/' } },
  CN: { kind: 'visa', note: 'Visa needed for most trips. Visa-free transit is allowed for a short stay in designated cities, and Hainan allows 30 days visa-free if you fly in directly or come through Hong Kong or Macau.', source: { label: 'State Department: China country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/China.html' }, read: ENTRY_READ },
  HK: { kind: 'free', stay: '90 days', note: 'Your passport must be valid for 1 month after you plan to leave.', source: { label: 'State Department: Hong Kong country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/HongKong.html' }, read: ENTRY_READ },
  MO: { kind: 'free', stay: '30 days', note: 'Your passport must be valid for 90 days after you plan to leave.', source: { label: 'State Department: Macau country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Macau.html' }, read: ENTRY_READ },
  TW: { kind: 'free', stay: '90 days', note: 'Fill in the online Taiwan Arrival Card up to 3 days before you travel.', source: { label: 'State Department: Taiwan country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Taiwan.html' }, read: ENTRY_READ },
  TH: { kind: 'free', stay: '30 days (since 15 Sep 2026; one 30-day extension at an immigration office)', note: 'Fill in the free Thailand Digital Arrival Card (TDAC) within 3 days of arriving.', link: { label: 'Thailand Digital Arrival Card', url: 'https://tdac.immigration.go.th/' } },
  VN: { kind: 'evisa', stay: 'Up to 90 days', note: 'Apply only on the official site; many look-alike sites charge more.', link: { label: 'Vietnam e-visa', url: 'https://evisa.gov.vn/' } },
  KH: { kind: 'arrival', stay: '1 month', note: 'Get the e-visa online up to 7 days ahead (the government recommends it) or on arrival, and send the free e-Arrival form within 7 days before you land. Your passport needs 6 months left and a blank page.', source: { label: 'State Department: Cambodia country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Cambodia.html' }, read: ENTRY_READ },
  LA: { kind: 'arrival', note: 'Visa on arrival at major entry points, or an e-visa ahead from the official site. Your passport needs 6 months left and 2 blank pages.', source: { label: 'State Department: Laos country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Laos.html' }, read: ENTRY_READ },
  MY: { kind: 'free', stay: '90 days', note: 'Fill in the free Malaysia Digital Arrival Card (MDAC) before you travel. Your passport needs 6 months left when you arrive.', source: { label: 'State Department: Malaysia country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Malaysia.html' }, read: ENTRY_READ },
  SG: { kind: 'free', stay: '90 days', note: 'Fill in the free SG Arrival Card within 3 days of arriving.', link: { label: 'SG Arrival Card', url: 'https://eservices.ica.gov.sg/sgarrivalcard/' } },
  ID: { kind: 'arrival', stay: '30 days (extendable once)', note: 'Buy the e-visa on arrival (e-VOA) online before you fly, or at the airport. Bali also charges a tourist levy.', link: { label: 'Indonesia e-visa', url: 'https://evisa.imigrasi.go.id/' } },
  PH: { kind: 'free', stay: '30 days', note: 'Register on eTravel within 3 days of arriving.', link: { label: 'Philippines eTravel', url: 'https://etravel.gov.ph/' } },
  IN: { kind: 'evisa', stay: 'Up to 90 days a visit', note: 'Apply on the official site only.', link: { label: 'India e-visa', url: 'https://indianvisaonline.gov.in/evisa/' } },
  LK: { kind: 'eta', stay: '30 days', note: 'The ETA is free for US citizens (since May 2026) but must be applied for before you fly.', link: { label: 'Sri Lanka ETA', url: 'https://www.eta.gov.lk/' } },
  NP: { kind: 'arrival', stay: '15, 30 or 90 days', note: 'A visa on arrival costs about $30 for 15 days, $50 for 30 or $125 for 90, paid in US dollars; by land, bring cash. It can take a few hours at the airport. Your passport needs 6 months left.', source: { label: 'State Department: Nepal country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Nepal.html' }, read: ENTRY_READ },
  MV: { kind: 'free', stay: '30 days', note: 'A free visa on arrival. Send the Traveller Declaration on the official IMUGA site within 96 hours before you fly (look-alike sites are scams). Your passport needs 6 months left.', source: { label: 'State Department: Maldives country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Maldives.html' }, read: ENTRY_READ },
  AE: { kind: 'free', stay: '90 days in any 180', note: 'A non-renewable visa is stamped on arrival, so there’s nothing to apply for ahead. Your passport must be valid for 6 months after you arrive.', source: { label: 'State Department: United Arab Emirates country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/UnitedArabEmirates.html' }, read: ENTRY_READ },
  QA: { kind: 'arrival', stay: '90 days', note: 'A visa is issued on arrival, valid for 90 days. Bring a return or onward ticket and a passport with 6 months left.', source: { label: 'State Department: Qatar country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Qatar.html' }, read: ENTRY_READ },
  SA: { kind: 'evisa', stay: '90 days', note: 'Apply for the tourist e-visa before you fly, or get a visa on arrival for a fee. No more than 180 days in any 12 months. Your passport needs 6 months left and 2 blank pages.', link: { label: 'Saudi tourist e-visa', url: 'https://visa.visitsaudi.com/' }, source: { label: 'State Department: Saudi Arabia country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/SaudiArabia.html' }, read: ENTRY_READ },
  OM: { kind: 'arrival', note: 'A tourist visa is needed: apply on the Royal Oman Police e-visa site before you go, or get one on arrival. Bring an onward or return ticket and a passport with 6 months left.', source: { label: 'State Department: Oman country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Oman.html' }, read: ENTRY_READ },
  JO: { kind: 'arrival', stay: '30 days', note: 'A visa on arrival costs 40 JOD for one entry; the Jordan Pass, bought online ahead, includes the visa fee and entry to many sites. Your passport must be valid for 6 months after you arrive.', source: { label: 'State Department: Jordan country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Jordan.html' }, read: ENTRY_READ },
  IL: { kind: 'eta', stay: '90 days', note: 'Apply for an ETA-IL before you fly.', link: { label: 'Israel ETA-IL', url: 'https://israel-entry.piba.gov.il/' } },
  EG: { kind: 'arrival', stay: '30 days', note: 'Visa on arrival, or an e-visa ahead on the official site.', link: { label: 'Egypt e-visa', url: 'https://visa2egypt.gov.eg/' } },
  MA: { kind: 'free', stay: '90 days', note: 'Your passport must have 6 months left when you arrive.', source: { label: 'State Department: Morocco country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Morocco.html' }, read: ENTRY_READ },
  TN: { kind: 'free', stay: '90 days', note: 'Your passport needs 6 months left when you arrive.', source: { label: 'State Department: Tunisia country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Tunisia.html' }, read: ENTRY_READ },
  ZA: { kind: 'free', stay: 'Under 90 days', note: 'You need 2 blank passport pages side by side, and your passport must be valid 30 days after you leave.', source: { label: 'State Department: South Africa country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/SouthAfrica.html' }, read: ENTRY_READ },
  KE: { kind: 'eta', stay: '90 days', note: 'Kenya replaced visas with an online eTA.', link: { label: 'Kenya eTA', url: 'https://www.etakenya.go.ke/' } },
  TZ: { kind: 'evisa', stay: '90 days', link: { label: 'Tanzania e-visa', url: 'https://visa.immigration.go.tz/' } },
  RW: { kind: 'arrival', stay: '30 days', note: 'A 30-day visa on arrival costs $50 (single entry) or $70 (multiple). Cards work at Kigali airport but not at some land borders, so bring US dollars. Your passport needs 6 months left.', source: { label: 'State Department: Rwanda country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Rwanda.html' }, read: ENTRY_READ },
  AU: { kind: 'eta', stay: '3 months a visit', note: 'Apply in the Australian ETA app (a small service fee); it lasts 12 months, up to 3 months a visit.', link: { label: 'Australian ETA', url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/electronic-travel-authority-601' } },
  NZ: { kind: 'eta', stay: '3 months', note: 'NZeTA plus the International Visitor Levy (NZD 100), paid together.', link: { label: 'NZeTA', url: 'https://www.immigration.govt.nz/new-zealand-visas/visas/visa/nzeta' } },
  FJ: { kind: 'free', stay: '120 days', note: 'Fill in an arrival card. Your passport must be valid for 6 months after you leave, and you may be asked for a return or onward ticket.', source: { label: 'State Department: Fiji country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Fiji.html' }, read: ENTRY_READ },
  PF: { kind: 'free', stay: '90 days', note: 'Your passport must have 6 months left when you arrive.', source: { label: 'State Department: French Polynesia country page', url: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/FrenchPolynesia.html' }, read: ENTRY_READ },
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
