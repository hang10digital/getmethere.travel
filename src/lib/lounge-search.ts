import { airportByCode, loungeDetails, loungeKind, loungeRules, type Lounge } from './lounges';
import { NETWORK_NAMES } from './wallet';

/** The quick picks under the Lounges search box. */
export type LoungeChip = 'all' | 'mine' | 'card' | 'pp' | 'airline' | 'premium';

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

/** Whether a lounge fits a quick pick. `yours`: the wallet gets you in. */
export function matchesLoungeChip(l: Lounge, chip: LoungeChip, yours: boolean): boolean {
  const kind = loungeKind(l);
  switch (chip) {
    case 'all':
      return true;
    case 'mine':
      return yours;
    case 'card':
      return kind === 'centurion' || kind === 'chase' || kind === 'capital-one';
    case 'pp':
      return !!l.networks?.includes('priority-pass');
    case 'airline':
      return kind === 'airline-club';
    case 'premium':
      return kind === 'premium' || kind === 'business';
  }
}
