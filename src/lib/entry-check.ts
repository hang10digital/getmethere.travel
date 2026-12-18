import { countryByCode } from './countries';
import { ENTRY_MATRIX, ENTRY_MATRIX_CODES, ENTRY_MATRIX_DATE } from './entry-matrix';
import { ENTRY_CHECKED, ENTRY_KINDS, entryFor, type EntryKind, type EntryRule } from './entry-rules';

/**
 * Entry rules for any passport (Mark, 2026-12-16: a private nationality on your account, used for visa and entry
 * notices on trips abroad, the visa checker, country pages and Ask AI).
 *
 * US passports use our hand-checked rules first (entry-rules.ts). Everything else comes from the Passport Index
 * data (entry-matrix.ts, rebuilt with scripts/entry-matrix/build.mjs). Dual citizens get the easiest way in of
 * their passports. A guide, not a promise: every view says where to confirm.
 *
 * No React here: the API (Ask AI, the daily entry check) imports it too.
 */

/** Every passport we have rules for: the countries you can pick as a nationality. */
export const PASSPORT_CODES = ENTRY_MATRIX_CODES;

/** The most nationalities one person can save (dual and triple citizens, with room to spare). */
export const MAX_NATIONALITIES = 4;

/** Places that follow another country's entry rules (US territories). */
const SAME_AS: Record<string, string> = { PR: 'US', VI: 'US', GU: 'US' };
const asCountry = (code: string) => SAME_AS[code.toUpperCase()] ?? code.toUpperCase();

const INDEX = new Map(ENTRY_MATRIX_CODES.map((c, i) => [c, i]));
const ROWS = new Map<string, string[]>();
const KIND: Record<string, EntryKind> = { f: 'free', a: 'arrival', t: 'eta', e: 'evisa', v: 'visa', x: 'closed' };

/** Where the official word is for passports we haven't checked by hand. */
export const IATA_SOURCE = { label: 'IATA Travel Centre (any passport)', url: 'https://www.iatatravelcentre.com/' };

export type EntryAnswer = {
  /** 'home': it's one of your own countries. */
  kind: EntryKind | 'home';
  /** The passport this answer is for (ISO code). */
  passport: string;
  /** Where you're going (ISO code). */
  dest: string;
  rule?: EntryRule;
  /** checked: hand-checked by us (US passports). index: Passport Index data. */
  source: 'checked' | 'index' | 'home';
};

function matrixRule(passport: string, dest: string): EntryRule | null {
  const i = INDEX.get(dest);
  if (i === undefined) return null;
  let row = ROWS.get(passport);
  if (!row) {
    const raw = ENTRY_MATRIX[passport];
    if (!raw) return null;
    row = raw.split(' ');
    ROWS.set(passport, row);
  }
  const token = row[i];
  if (!token || token === '-') return null;
  const kind = KIND[token[0]];
  if (!kind) return null;
  const days = Number(token.slice(1));
  return { kind, stay: days > 0 ? `${days} days` : undefined };
}

/** The rule for one passport going to one country, or null when we don't know it (some territories). */
export function entryRule(passport: string, dest: string): EntryAnswer | null {
  const p = passport.toUpperCase();
  const d = asCountry(dest);
  if (!p || !d) return null;
  if (p === d) return { kind: 'home', passport: p, dest: dest.toUpperCase(), source: 'home' };
  if (p === 'US') {
    const checked = entryFor(dest);
    if (checked) return { kind: checked.kind, passport: p, dest: dest.toUpperCase(), rule: checked, source: 'checked' };
  }
  const rule = matrixRule(p, d);
  return rule ? { kind: rule.kind, passport: p, dest: dest.toUpperCase(), rule, source: 'index' } : null;
}

/** Easiest first: home, no visa, visa on arrival, online permit, e-visa, visa, no entry. */
const EASE: Record<EntryAnswer['kind'], number> = { home: 0, free: 1, arrival: 2, eta: 3, evisa: 4, visa: 5, closed: 6 };

/** For dual citizens: the easiest way in among your passports (ties go to the first one you listed). */
export function bestEntry(passports: string[], dest: string): EntryAnswer | null {
  let best: EntryAnswer | null = null;
  for (const p of passports) {
    const a = entryRule(p, dest);
    if (a && (!best || EASE[a.kind] < EASE[best.kind])) best = a;
  }
  return best;
}

/** Something to do before you fly (or you can't go). Visa-free and visa on arrival don't count. */
export const needsAction = (kind: EntryAnswer['kind']) => kind === 'eta' || kind === 'evisa' || kind === 'visa' || kind === 'closed';

/** One short line, e.g. "Visa-free · 90 days", "E-visa", "Your country". */
export function entryShort(a: EntryAnswer): string {
  if (a.kind === 'home') return 'Your country';
  return `${ENTRY_KINDS[a.kind].short}${a.rule?.stay ? ` · ${a.rule.stay}` : ''}`;
}

/** What to do about it, in plain words. */
export function entryTodo(a: EntryAnswer): string {
  switch (a.kind) {
    case 'home':
      return 'It’s your own country.';
    case 'free':
      return `No visa needed for a holiday${a.rule?.stay ? `: stay up to ${a.rule.stay}` : ''}.`;
    case 'arrival':
      return `Visa on arrival${a.rule?.stay ? ` for up to ${a.rule.stay}` : ''}. Have the fee ready (cash is safest), or get an e-visa ahead where offered.`;
    case 'eta':
      return 'Apply for an online travel permit (ETA) before you fly. It’s quick, usually approved within minutes to a few days.';
    case 'evisa':
      return 'Apply for an e-visa online before you fly. Allow a week or more, and use the official site only.';
    case 'visa':
      return 'You need a visa from the embassy or consulate before you go. It can take weeks, so start early.';
    case 'closed':
      return 'This country isn’t letting visitors in on this passport right now. Check the official advice before you plan anything.';
  }
}

const readDay = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** "Checked December 2026" for our own US rules, else the Passport Index date. */
export function entrySource(a: EntryAnswer): string {
  if (a.source === 'checked' && a.rule && 'read' in a.rule && a.rule.read) return `Read on the State Department page, ${readDay(a.rule.read)}`;
  return a.source === 'checked' ? `Checked by us, ${ENTRY_CHECKED}` : `Passport Index data, ${ENTRY_MATRIX_DATE}`;
}

/** The official link to act on: our checked link for US passports, else the IATA Travel Centre. */
export function entryLink(a: EntryAnswer): { label: string; url: string } {
  return a.rule?.link ?? (a.rule && 'source' in a.rule ? a.rule.source : undefined) ?? IATA_SOURCE;
}

const nameOf = (code: string) => countryByCode(code)?.name ?? code;
/** "passport from India": reads right for every country (no adjectives to get wrong). */
export const passportName = (code: string) => `passport from ${nameOf(code)}`;

/**
 * The countries on a trip that aren't one of your own, each with your easiest way in. Countries we know
 * nothing about (some territories) are left out.
 */
export function tripEntry(passports: string[], countries: string[]): EntryAnswer[] {
  if (!passports.length) return [];
  const mine = new Set(passports.map(asCountry));
  const out: EntryAnswer[] = [];
  for (const c of countries) {
    if (mine.has(asCountry(c))) continue;
    const a = bestEntry(passports, c);
    if (a && a.kind !== 'home') out.push(a);
  }
  return out;
}

/** Plain text for Ask AI: entry for each of their passports (best first). */
export function entryText(passports: string[], dest: string): string {
  const answers = passports.map((p) => entryRule(p, dest)).filter((a): a is EntryAnswer => !!a).sort((x, y) => EASE[x.kind] - EASE[y.kind]);
  if (!answers.length) return `Entry rules for ${nameOf(dest)}: not in our data; check the IATA Travel Centre or the country's embassy.`;
  return answers
    .map((a) =>
      a.kind === 'home'
        ? `${nameOf(dest)} is their own country (${passportName(a.passport)}).`
        : `With their ${passportName(a.passport)}: ${ENTRY_KINDS[a.kind].label}${a.rule?.stay ? `, stay ${a.rule.stay}` : ''}.${a.rule?.note ? ` ${a.rule.note}` : ''} Official: ${entryLink(a).url} (${entrySource(a)}).`,
    )
    .join(' ');
}

/** Clean a list of codes typed or stored: known passports only, no repeats, at most MAX_NATIONALITIES. */
export function cleanNationalities(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const v of raw) {
    const c = typeof v === 'string' ? v.trim().toUpperCase() : '';
    if (INDEX.has(c) && !out.includes(c)) out.push(c);
  }
  return out.slice(0, MAX_NATIONALITIES);
}

// ── Deadlines and health ─────────────────────────────────────────────────────────────────────────────

/** How long before the trip to apply, to be safe: permits are quick, e-visas take days, embassy visas weeks. */
export const APPLY_LEAD_DAYS: Partial<Record<EntryAnswer['kind'], number>> = { eta: 14, evisa: 30, visa: 60 };

/** The day to apply by for a trip starting `start` (YYYY-MM-DD), or null when nothing needs applying for. */
export function applyBy(a: EntryAnswer, start: string | null | undefined): string | null {
  const lead = APPLY_LEAD_DAYS[a.kind];
  if (!lead || !start || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
  return new Date(Date.parse(`${start}T00:00:00Z`) - lead * 864e5).toISOString().slice(0, 10);
}

/**
 * Countries that want proof of yellow fever vaccination from every arriving traveller (CDC Yellow Book table
 * 4.21.4, last reviewed September 2024; checked December 2026). Many more ask for it if you arrive from a
 * country with yellow fever: see our health entry article.
 */
export const YELLOW_FEVER_ALL = 'AO BJ BF BI CM CF CG CI CD GA GH GN GW ML NE SL SS TG UG BO GF'.split(' ');
export const HEALTH_CHECKED = 'December 2026';

/** The trip's countries that want a yellow fever certificate from everyone. */
export const yellowFeverOn = (countries: string[]) => countries.filter((c) => YELLOW_FEVER_ALL.includes(c.toUpperCase()));
