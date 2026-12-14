/**
 * Your travel documents: text only, never scans or uploads (Mark, 2026-12-14).
 * Stored encrypted and private to you (travel-documents.sql): never on your profile, never copied with
 * a trip, not visible to admins. Saving needs a paid plan (DOCS_PLANS); reading and deleting never do.
 */

export type Passport = {
  /** ISO country code of the passport, "US". */
  country: string;
  /** YYYY-MM-DD */
  expires?: string;
  /** Optional: many people only want the expiry reminder. */
  number?: string;
};

export type TrustedTravellerKind = 'tsa-precheck' | 'global-entry' | 'nexus' | 'sentri';
export const TRUSTED_TRAVELLER: { id: TrustedTravellerKind; label: string }[] = [
  { id: 'global-entry', label: 'Global Entry' },
  { id: 'tsa-precheck', label: 'TSA PreCheck' },
  { id: 'nexus', label: 'NEXUS' },
  { id: 'sentri', label: 'SENTRI' },
];

export type SeatPref = 'window' | 'aisle' | 'any';
export const SEAT_PREFS: { value: SeatPref; label: string }[] = [
  { value: 'window', label: 'Window' },
  { value: 'aisle', label: 'Aisle' },
  { value: 'any', label: 'No preference' },
];

/** The common airline special meal codes, in words. */
export const MEALS = [
  'Vegetarian',
  'Vegan',
  'Gluten free',
  'Kosher',
  'Halal (Muslim)',
  'Hindu',
  'Diabetic',
  'Low lactose',
  'Child',
] as const;

export type TravelDocs = {
  passports: Passport[];
  /** Known Traveler Number (TSA PreCheck, Global Entry, NEXUS, SENTRI all give one). */
  ktn?: string;
  ktnKind?: TrustedTravellerKind;
  ktnExpires?: string;
  redress?: string;
  seat?: SeatPref;
  meal?: string;
  /** Member numbers by wallet program or membership id ("united", "priority-pass"). */
  members: Record<string, string>;
  updatedAt?: string;
};

export const EMPTY_DOCS: TravelDocs = { passports: [], members: {} };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Numbers are letters, digits, spaces and dashes; nothing else is kept. */
const cleanNumber = (s: unknown, max = 30) =>
  typeof s === 'string' ? s.replace(/[^A-Za-z0-9 -]/g, '').trim().slice(0, max) || undefined : undefined;
const cleanDate = (s: unknown) => (typeof s === 'string' && DATE.test(s) ? s : undefined);

/** Keeps only the fields and shapes we know, so nothing odd is ever stored. */
export function cleanDocs(raw: unknown): TravelDocs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const passports = (Array.isArray(r.passports) ? r.passports : [])
    .slice(0, 4)
    .map((p) => {
      const o = (p ?? {}) as Record<string, unknown>;
      const country = typeof o.country === 'string' && /^[A-Za-z]{2}$/.test(o.country) ? o.country.toUpperCase() : '';
      return { country, expires: cleanDate(o.expires), number: cleanNumber(o.number, 20) };
    })
    .filter((p) => p.country);
  const members: Record<string, string> = {};
  const m = (r.members && typeof r.members === 'object' ? r.members : {}) as Record<string, unknown>;
  for (const [id, v] of Object.entries(m).slice(0, 60)) {
    const n = cleanNumber(v);
    if (n && /^[a-z0-9-]{1,40}$/.test(id)) members[id] = n;
  }
  const kind = TRUSTED_TRAVELLER.some((t) => t.id === r.ktnKind) ? (r.ktnKind as TrustedTravellerKind) : undefined;
  const seat = SEAT_PREFS.some((s) => s.value === r.seat) ? (r.seat as SeatPref) : undefined;
  const meal = typeof r.meal === 'string' && (MEALS as readonly string[]).includes(r.meal) ? r.meal : undefined;
  return {
    passports,
    ktn: cleanNumber(r.ktn, 20),
    ktnKind: kind,
    ktnExpires: cleanDate(r.ktnExpires),
    redress: cleanNumber(r.redress, 20),
    seat,
    meal,
    members,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : undefined,
  };
}

/** "•••• 4821": the last four only. Short values are fully hidden. */
export function maskNumber(n: string): string {
  const s = n.replace(/\s/g, '');
  return s.length <= 4 ? '••••' : `•••• ${s.slice(-4)}`;
}

export function hasAnyDocs(d: TravelDocs): boolean {
  return d.passports.length > 0 || !!d.ktn || !!d.redress || !!d.seat || !!d.meal || Object.keys(d.members).length > 0;
}

/** "2027-03-31" + 6 months → "2027-09-30" (clamped to the month's last day). */
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

/** How long a passport should still be valid after you get home. Many countries ask for 6 months. */
export const PASSPORT_BUFFER_MONTHS = 6;

export type PassportWarning = {
  /** 'expired': runs out before the trip ends. 'short': less than 6 months left after it. */
  level: 'expired' | 'short';
  passport: Passport;
  /** Last day the passport needs to be valid to. */
  needUntil: string;
};

/**
 * Does this trip need a passport you don't have enough time left on?
 * Only for trips abroad (a destination country none of your passports is from). If any of your
 * passports is good until 6 months after the trip ends, there is nothing to say.
 */
export function passportWarning(docs: TravelDocs, tripEnd: string | null | undefined, tripCountries: string[]): PassportWarning | null {
  if (!tripEnd || !docs.passports.length || !tripCountries.length) return null;
  const own = new Set(docs.passports.map((p) => p.country));
  if (tripCountries.every((c) => own.has(c))) return null;
  const dated = docs.passports.filter((p) => p.expires);
  if (!dated.length) return null;
  const needUntil = addMonths(tripEnd, PASSPORT_BUFFER_MONTHS);
  if (dated.some((p) => p.expires! >= needUntil)) return null;
  const best = [...dated].sort((a, b) => b.expires!.localeCompare(a.expires!))[0];
  return { level: best.expires! < tripEnd ? 'expired' : 'short', passport: best, needUntil };
}

/** Passport expiry status for the documents page. */
export function expiryStatus(expires: string | undefined, today: string): { text: string; tone: 'ok' | 'soon' | 'expired' } | null {
  if (!expires) return null;
  if (expires < today) return { text: 'Expired', tone: 'expired' };
  if (expires < addMonths(today, PASSPORT_BUFFER_MONTHS)) return { text: 'Less than 6 months left', tone: 'soon' };
  if (expires < addMonths(today, 12)) return { text: 'Under a year left: renew before long trips', tone: 'soon' };
  return { text: 'Valid', tone: 'ok' };
}
