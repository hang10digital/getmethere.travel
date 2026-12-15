import { airportByCode, loungeDetails, loungeRules, type Lounge } from './lounges';
import { ALLIANCE_NAMES, NETWORK_NAMES, type Alliance, type Network } from './wallet';

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ');

/** Everything a lounge can be found by: name, airport code/name/city/country, kind, networks and the cards that get you in. */
function haystack(l: Lounge): string {
  const a = airportByCode(l.airport);
  return fold(
    [
      l.name,
      l.airport,
      l.terminal,
      a?.name,
      a?.city,
      a?.country,
      ...(a?.aliases ?? []),
      loungeDetails(l).kindLabel,
      ...(l.networks ?? []).map((n) => NETWORK_NAMES[n]),
      ...loungeRules(l),
    ]
      .filter(Boolean)
      .join(' '),
  );
}

/** Every typed word must appear somewhere ("amex jfk", "tokyo first"). An empty search matches all. */
export function matchesLoungeSearch(l: Lounge, query: string): boolean {
  const words = fold(query).split(' ').filter(Boolean);
  if (!words.length) return true;
  const h = ` ${haystack(l)} `;
  return words.every((w) => (w.length <= 3 ? h.includes(` ${w}`) : h.includes(w)));
}

/**
 * The Access filter's options: "Ones I can use" (from the wallet), each lounge network or club, alliance
 * status, or a premium ticket. Values are 'mine', a Network, `status:<alliance>` or 'ticket'.
 */
export type LoungeAccessFilter = 'mine' | Network | `status:${Alliance}` | 'ticket';

const NETWORK_ORDER: Network[] = ['priority-pass', 'centurion', 'chase-sapphire', 'capital-one', 'united-club', 'sky-club', 'admirals-club', 'alaska-lounge'];

/** The Access options that at least one lounge in `lounges` has, in a steady order. */
export function accessOptions(lounges: Lounge[], withWallet: boolean): { value: LoungeAccessFilter; label: string; hint?: string }[] {
  const count = (f: LoungeAccessFilter) => lounges.filter((l) => matchesAccess(l, f, false)).length;
  const opts: { value: LoungeAccessFilter; label: string }[] = [
    ...NETWORK_ORDER.map((n) => ({ value: n, label: NETWORK_NAMES[n] })),
    ...(['star', 'oneworld', 'skyteam'] as Alliance[]).map((a) => ({ value: `status:${a}` as const, label: `${ALLIANCE_NAMES[a]} status` })),
    { value: 'ticket', label: 'Business or first class ticket' },
  ];
  return [
    ...(withWallet ? [{ value: 'mine' as const, label: 'Ones I can use', hint: 'From your wallet' }] : []),
    ...opts.map((o) => ({ ...o, n: count(o.value) })).filter((o) => o.n > 0).map((o) => ({ value: o.value, label: o.label, hint: `${o.n}` })),
  ];
}

/** Whether a lounge lets you in this way. `yours`: the wallet gets you in. */
export function matchesAccess(l: Lounge, f: LoungeAccessFilter, yours: boolean): boolean {
  if (f === 'mine') return yours;
  if (f === 'ticket') return !!l.ticket;
  if (f.startsWith('status:')) return l.status?.alliance === f.slice(7);
  return !!l.networks?.includes(f as Network);
}

/** The Type filter: the lounge's kind as cards say it (Card lounge, Airline club, Premium cabin lounge…). */
export const loungeType = (l: Lounge) => loungeDetails(l).kindLabel;

/** Type options in a sensible order, with a hint saying what each is. */
const TYPE_HINTS: Record<string, string> = {
  'Card lounge': 'Amex, Chase, Capital One',
  'Airline club': 'Membership clubs',
  'Airline lounge': 'Business class & status',
  'Premium cabin lounge': 'First & flagship',
  'Independent lounge': 'Priority Pass & day passes',
};
export function typeOptions(lounges: Lounge[]): { value: string; label: string; hint?: string }[] {
  const have = new Set(lounges.map(loungeType));
  return Object.keys(TYPE_HINTS)
    .filter((t) => have.has(t))
    .map((t) => ({ value: t, label: t, hint: TYPE_HINTS[t] }));
}
