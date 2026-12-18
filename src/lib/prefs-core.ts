/**
 * The pure half of display preferences (prefs.ts): types, locale defaults, the current choice and the formatters.
 * No React Native, no AsyncStorage, so API functions (api/*) and pure modules like dates.ts and trip-check.ts can
 * import it. On the server it simply uses the defaults. prefs.ts stores choices on the device and calls setCurrent.
 */
/**
 * Display preferences: how times, dates, distances and money are shown. Defaults come from the browser's
 * locale, so signed-out visitors get what they expect. Signed-in people can change them in their profile
 * (stored in profiles.preferences, see preferences.sql); the choice is also cached on this device.
 */
export type TimeFormat = '12h' | '24h';
export type DateOrder = 'md' | 'dm';
export type DistanceUnit = 'mi' | 'km';
export type ItineraryViewPref = 'photos' | 'day' | 'cards' | 'list' | 'calendar' | 'map';
export const ITINERARY_VIEW_PREFS: ItineraryViewPref[] = ['photos', 'day', 'cards', 'list', 'calendar', 'map'];
export type Prefs = { timeFormat: TimeFormat; dateOrder: DateOrder; distance: DistanceUnit; currency: string; itineraryView: ItineraryViewPref };

export const PREFS_KEY = 'getmethere-prefs';

const locale = () => {
  try {
    if (typeof navigator !== 'undefined' && navigator.language) return navigator.language;
    return Intl.DateTimeFormat().resolvedOptions().locale || 'en-US';
  } catch {
    return 'en-US';
  }
};
const region = (loc: string) => {
  try {
    return new Intl.Locale(loc).maximize().region ?? '';
  } catch {
    return /-([A-Za-z]{2})$/.exec(loc)?.[1].toUpperCase() ?? '';
  }
};

const EURO = 'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' ');
const CURRENCY_BY_REGION: Record<string, string> = {
  US: 'USD', GB: 'GBP', CA: 'CAD', AU: 'AUD', NZ: 'NZD', JP: 'JPY', MX: 'MXN', CH: 'CHF', IN: 'INR', KR: 'KRW',
};

/** What this browser or phone is set to. */
export function localeDefaults(loc = locale()): Prefs {
  let timeFormat: TimeFormat = '12h';
  let dateOrder: DateOrder = 'md';
  try {
    const opts = new Intl.DateTimeFormat(loc, { hour: 'numeric' }).resolvedOptions();
    timeFormat = opts.hourCycle === 'h23' || opts.hourCycle === 'h24' || opts.hour12 === false ? '24h' : '12h';
    const parts = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'numeric' }).formatToParts(new Date(2000, 10, 25));
    dateOrder = parts.findIndex((p) => p.type === 'day') < parts.findIndex((p) => p.type === 'month') ? 'dm' : 'md';
  } catch {}
  const r = region(loc);
  const miles = ['US', 'GB', 'LR', 'MM'].includes(r) || (!r && /^en(-|$)/i.test(loc) && loc.toLowerCase() === 'en');
  return { timeFormat, dateOrder, distance: miles ? 'mi' : 'km', itineraryView: 'photos', currency: CURRENCY_BY_REGION[r] ?? (EURO.includes(r) ? 'EUR' : 'USD') };
}

export const DEFAULT_PREFS: Prefs = localeDefaults();

export function cleanPrefs(raw: unknown): Partial<Prefs> {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Partial<Prefs> = {};
  if (p.timeFormat === '12h' || p.timeFormat === '24h') out.timeFormat = p.timeFormat;
  if (p.dateOrder === 'md' || p.dateOrder === 'dm') out.dateOrder = p.dateOrder;
  if (p.distance === 'mi' || p.distance === 'km') out.distance = p.distance;
  if (ITINERARY_VIEW_PREFS.includes(p.itineraryView as ItineraryViewPref)) out.itineraryView = p.itineraryView as ItineraryViewPref;
  if (typeof p.currency === 'string' && /^[A-Z]{3}$/.test(p.currency)) out.currency = p.currency;
  return out;
}

let chosen: Partial<Prefs> = {};
if (typeof localStorage !== 'undefined') {
  try {
    chosen = cleanPrefs(JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}'));
  } catch {}
}
let current: Prefs = { ...DEFAULT_PREFS, ...chosen };

export const getPrefs = () => current;
/** What the person has chosen themselves (the rest follows the locale). */
export const getChosenPrefs = () => chosen;
/** Used by prefs.ts when the choice changes. */
export function setCurrentPrefs(next: Partial<Prefs>) {
  chosen = next;
  current = { ...DEFAULT_PREFS, ...next };
}

// ---------- Formatters ----------

/** "14:30" → "2:30 PM" or "14:30", following the time format. Anything that isn't a time is returned as is. */
export function formatTime(t: string | null | undefined): string {
  if (!t) return '';
  const m = /^(\d{1,2}):(\d{2})/.exec(t);
  if (!m || current.timeFormat === '24h') return m ? `${m[1].padStart(2, '0')}:${m[2]}` : t;
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Kilometres as "1,240 miles" parts, or km, following the distance unit. */
export function formatDistanceValue(km: number): { value: string; unit: string } {
  const miles = current.distance === 'mi';
  const n = miles ? km * 0.621371 : km;
  const rounded = n >= 1000 ? Math.round(n / 100) * 100 : n >= 100 ? Math.round(n / 10) * 10 : Math.round(n);
  return { value: rounded.toLocaleString('en-US'), unit: miles ? 'miles' : 'km' };
}

/** "About 42 km" or "About 26 miles" */
export function formatShortDistance(km: number): string {
  const d = formatDistanceValue(km);
  return `${d.value} ${d.unit}`;
}
