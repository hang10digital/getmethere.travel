import { countryByCode } from './countries';

/**
 * Do you need an International Driving Permit (IDP) to drive in a country on a licence from somewhere else?
 * Hand-checked December 2026 (IDP_CHECKED) against State Department country pages, AAA and the AA's guidance.
 * For a foreign licence on a short visit. A guide, not a promise: every view says to check with the rental
 * company and the official source. Recheck in the weekly slot.
 *
 * No React here: the API (daily check) imports it too.
 */

export const IDP_CHECKED = 'December 2026';

export type IdpNeed = 'required' | 'recommended' | 'not-valid';

type IdpRule = { need: IdpNeed; note: string };

const REQUIRED = (note = 'Required by law with a foreign licence. Rental desks don’t always ask; the police and insurers do.'): IdpRule => ({ need: 'required', note });
const ADVISED = (note = 'Not always checked, but strongly advised: some rental firms and police ask for one.'): IdpRule => ({ need: 'recommended', note });

const RULES: Record<string, IdpRule> = {
  JP: REQUIRED('Required. Japan only accepts the 1949-convention IDP (the kind the US, UK, Canada and Australia issue). Licences from France, Germany, Switzerland, Belgium, Monaco, Slovenia and Taiwan need an official Japanese translation instead.'),
  KR: REQUIRED(),
  IT: REQUIRED(),
  ES: REQUIRED(),
  GR: REQUIRED(),
  AT: REQUIRED(),
  HU: REQUIRED(),
  PL: REQUIRED('Required with a licence from outside the EU. Get it before you go: it can’t be issued in Poland.'),
  SI: REQUIRED(),
  AL: REQUIRED(),
  TH: REQUIRED('Required. Without it, rental insurance may not pay out, and police checks are common.'),
  MY: REQUIRED('Required with most foreign licences. Get it before you go: it can’t be issued in Malaysia.'),
  ID: REQUIRED('Required. Scooter riders also need a motorcycle category on it.'),
  IN: REQUIRED(),
  IQ: REQUIRED(),
  HR: ADVISED(),
  CZ: ADVISED(),
  PT: ADVISED(),
  RO: ADVISED(),
  BG: ADVISED(),
  CY: ADVISED(),
  BR: ADVISED(),
  AR: ADVISED(),
  EG: ADVISED(),
  TW: ADVISED('Accepted with many foreign licences for 30 days; some, like the US, need it for any stay. Check with your rental company.'),
  CN: { need: 'not-valid', note: 'China doesn’t accept foreign licences or IDPs. Visitors need a temporary Chinese driving permit, or a car with a driver.' },
  VN: { need: 'not-valid', note: 'Vietnam only accepts the 1968-convention IDP, which the US doesn’t issue. Most visitors hire a driver; riding a scooter without a valid licence can void your travel insurance.' },
};

const EU_EEA = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH'.split(' '));

export type IdpAnswer = { dest: string; licence: string; need: IdpNeed; note: string };

/** What a licence from `licence` needs to drive in `dest`, or null when nothing extra is needed (or we don't know). */
export function idpFor(licence: string, dest: string): IdpAnswer | null {
  const l = licence.toUpperCase();
  const d = dest.toUpperCase();
  if (!l || l === d) return null;
  // EU/EEA licences (and the UK's, for short visits) work across the EU/EEA.
  if (EU_EEA.has(d) && (EU_EEA.has(l) || l === 'GB')) return null;
  const rule = RULES[d];
  return rule ? { dest: d, licence: l, ...rule } : null;
}

export const IDP_LINKS = [
  { label: 'US: get an IDP from AAA', url: 'https://www.aaa.com/vacation/idpf.html' },
  { label: 'UK: IDPs at the Post Office', url: 'https://www.gov.uk/driving-abroad/international-driving-permit' },
];

/** One line for a notice or Ask AI. */
export function idpLine(a: IdpAnswer): string {
  const name = countryByCode(a.dest)?.name ?? a.dest;
  const from = countryByCode(a.licence)?.name ?? a.licence;
  const head = a.need === 'required' ? `${name}: you need an International Driving Permit` : a.need === 'recommended' ? `${name}: an International Driving Permit is advised` : `${name}: your licence isn’t valid there`;
  return `${head} (licence from ${from}). ${a.note}`;
}
