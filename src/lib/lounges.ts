/**
 * Airport lounges: a curated starter list for the airports our travellers use most, and who gets in.
 * Lounge rules change often (guest policies, visit caps, opening hours), so the app shows these as a
 * guide and always says to check before going. Last reviewed December 2026.
 *
 * Later: a lounge data provider (e.g. LoungeBuddy-style feeds or Priority Pass's partner API) could
 * replace LOUNGES without changing callers.
 */
import { airlineCode } from './airlines';
import { AIRPORTS, BUILT_IN_LOUNGES, L, type Airport, type Lounge } from './lounges-data';
import { placeInfo } from './places';
import { isShown, loungeConfidence } from './data-trust';
import { onContentEdits, type ContentEdits } from './site-content';
import type { ItineraryItem } from './types';
import {
  ALLIANCE_NAMES,
  ALLIANCE_OF,
  allianceStatus,
  CARDS,
  cardLabel,
  levelRank,
  MEMBERSHIPS,
  NETWORK_NAMES,
  passesOf,
  type Alliance,
  type AllianceLevel,
  type CardProduct,
  type Membership,
  type Network,
  type Wallet,
} from './wallet';

export { AIRPORTS, BUILT_IN_LOUNGES, type Airport, type Lounge };

/** What an admin can change about a lounge, as stored in site_content (kind 'lounge', key = lounge id). */
export type LoungeEdit = {
  name?: string;
  terminal?: string;
  where?: string;
  photo_url?: string;
  photo_credit?: string;
  hours?: string;
  about?: string;
  amenities?: string[];
  ticket?: string;
  networks?: Network[];
  /** Taken off the site (kept so it can be brought back). */
  hidden?: boolean;
  /** A lounge that isn't in the built-in list; needs airport, name and terminal. */
  added?: boolean;
  airport?: string;
};

/** A lounge with an admin's changes applied. */
export function withEdit(l: Lounge, e: LoungeEdit | undefined): Lounge {
  if (!e) return l;
  const text = (v: string | undefined) => (v?.trim() ? v.trim() : undefined);
  return {
    ...l,
    name: text(e.name) ?? l.name,
    terminal: text(e.terminal) ?? l.terminal,
    where: text(e.where) ?? l.where,
    whereChecked: !!text(e.where) || l.whereChecked,
    ticket: e.ticket !== undefined ? text(e.ticket) : l.ticket,
    networks: e.networks ?? l.networks,
    photo: e.photo_url ? { url: e.photo_url, credit: text(e.photo_credit) } : l.photo,
    hours: text(e.hours) ?? l.hours,
    about: text(e.about) ?? l.about,
    amenities: e.amenities?.length ? e.amenities : l.amenities,
  };
}

/** Every lounge, built-in and admin-added, with edits applied and whether it's hidden (for the admin list). */
export function allLoungesWithEdits(all: ContentEdits): { lounge: Lounge; edit?: LoungeEdit }[] {
  const edits = all as Record<string, LoungeEdit>;
  const out = BUILT_IN_LOUNGES.map((l) => ({ lounge: withEdit(l, edits[l.id]), edit: edits[l.id] }));
  for (const [id, e] of Object.entries(edits)) {
    if (!e.added || !e.airport || !e.name || BUILT_IN_LOUNGES.some((l) => l.id === id)) continue;
    out.push({ lounge: withEdit({ id, airport: e.airport.toUpperCase(), name: e.name, terminal: e.terminal ?? '' }, e), edit: e });
  }
  return out;
}

/** The lounges shown on the site: built-in plus added, with admins' changes, minus hidden ones. */
export const LOUNGES: Lounge[] = [];
onContentEdits('lounge', (edits) => {
  const next = allLoungesWithEdits(edits)
    .filter((x) => !x.edit?.hidden)
    // Unverified rows (the starter list written without links) and rows the re-check took down stay off the site.
    .filter((x) => !!x.edit?.added || isShown('lounge', x.lounge.id, loungeConfidence(x.lounge)))
    .map((x) => x.lounge);
  LOUNGES.splice(0, LOUNGES.length, ...next);
});

/** A new lounge's id, made the same way as the built-in ones. */
export const newLoungeId = (airport: string, name: string, terminal: string) => L(airport, name, terminal).id;

const norm = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** The airports for a typed place: "SAN", "San Diego", "Tokyo" (both airports), "London Heathrow". */
export function airportsFor(place: string | undefined): Airport[] {
  if (!place?.trim()) return [];
  const byCode = airportByCode(place.trim());
  if (byCode) return [byCode];
  const words = ` ${norm(place).replace(/[^a-z0-9]+/g, ' ')} `;
  // "Los Angeles (LAX)": a capitalised code inside the text.
  const code = AIRPORTS.find((a) => new RegExp(`\\b${a.code}\\b`).test(place));
  if (code) return [code];
  return AIRPORTS.filter((a) => a.aliases.some((al) => words.includes(` ${al} `)));
}

export const loungeById = (id: string) => LOUNGES.find((l) => l.id === id);

export type LoungeKind = 'centurion' | 'chase' | 'capital-one' | 'independent' | 'airline-club' | 'premium' | 'business';

/** What sort of lounge it is, worked out from who gets in. */
export function loungeKind(l: Lounge): LoungeKind {
  const n = l.networks ?? [];
  if (n.includes('centurion')) return 'centurion';
  if (n.includes('chase-sapphire')) return 'chase';
  if (n.includes('capital-one')) return 'capital-one';
  if (n.length && n.every((x) => x === 'priority-pass')) return 'independent';
  if (n.length) return 'airline-club';
  if (/^(first|polaris|delta one|flagship|virgin atlantic upper|suites|la premi)/i.test(l.ticket ?? '') || /first|private room|concorde|la premi/i.test(l.name)) return 'premium';
  return 'business';
}

export type LoungeDetails = {
  kindLabel: string;
  about: string;
  hours: string;
  amenities: string[];
  /** Typical guest policy for this kind of lounge. */
  guests: string;
  /** When to go, or how to avoid a wait. */
  tip: string;
};

/**
 * Description, usual hours and amenities. These are typical for the kind of lounge, not checked for
 * each one, so the page labels hours as approximate. Replace with per-lounge data from a lounge feed later.
 */
const BY_KIND: Record<LoungeKind, LoungeDetails> = {
  centurion: {
    kindLabel: 'Card lounge',
    about: "American Express's own lounges: chef-led hot food, a full cocktail bar, a coffee bar and quiet corners to work before your flight.",
    hours: 'Usually about 5 AM to 11 PM',
    amenities: ['Hot food', 'Cocktail bar', 'Coffee bar', 'Wi-Fi', 'Work spaces', 'Restrooms'],
    guests: 'Platinum cardholders can bring guests only after spending enough on the card each year; otherwise a guest pays a fee.',
    tip: "Get there early at busy times: when it's full, there's a digital waitlist at the door.",
  },
  chase: {
    kindLabel: 'Card lounge',
    about: "Chase's Sapphire Lounges, run with The Club: made-to-order dining, a bar with local cocktails and wellness rooms to reset between flights.",
    hours: 'Usually about 5 AM to 10 PM',
    amenities: ['Made-to-order food', 'Bar', 'Wellness rooms', 'Wi-Fi', 'Work spaces'],
    guests: 'Sapphire Reserve gets you in with two guests; more guests or a Priority Pass visit may cost extra.',
    tip: 'Quietest early in the morning; afternoons fill up quickly.',
  },
  'capital-one': {
    kindLabel: 'Card lounge',
    about: "Capital One's lounges: grab-and-go local food, a full bar, relaxation rooms and showers, designed for a quick, calm stop.",
    hours: 'Usually about 5 AM to 11 PM',
    amenities: ['Grab-and-go food', 'Bar', 'Showers', 'Relaxation rooms', 'Wi-Fi'],
    guests: 'Venture X cardholders can bring guests; the free-guest rules have tightened, so check your card terms.',
    tip: "It's built for short stops, so it's worth it even with only half an hour before boarding.",
  },
  independent: {
    kindLabel: 'Independent lounge',
    about: 'An independent lounge open to Priority Pass members and day-pass buyers: snacks, drinks and a quieter place to wait than the gate.',
    hours: 'Usually from first flights to early evening',
    amenities: ['Snacks', 'Drinks', 'Wi-Fi', 'Charging', 'Seating'],
    guests: "Priority Pass guests usually pay a fee. Some lounges limit Priority Pass entry when they're busy.",
    tip: "Day passes are often sold at the door or online when there's space.",
  },
  'airline-club': {
    kindLabel: 'Airline club',
    about: "The airline's members club: snacks, coffee, a bar (premium drinks cost extra) and agents who can help if your flight changes.",
    hours: 'Usually about 5 AM to 10 PM',
    amenities: ['Snacks', 'Bar', 'Coffee', 'Wi-Fi', 'Help desk'],
    guests: 'Members can usually bring up to two guests or their immediate family when flying the same airline.',
    tip: 'Agents at the desk can rebook you during delays, often faster than the gate line.',
  },
  premium: {
    kindLabel: 'Premium cabin lounge',
    about: 'A top-tier lounge for business and first class passengers: sit-down dining, Champagne, showers and quiet rooms before a long flight.',
    hours: 'Opens around the airline’s long-haul departures',
    amenities: ['Sit-down dining', 'Champagne', 'Showers', 'Quiet rooms', 'Wi-Fi'],
    guests: 'Usually just you, on the day of your premium cabin flight. Some airlines allow one guest for top elites.',
    tip: "Arrive early enough for a proper meal: it's the best food you'll get before the flight.",
  },
  business: {
    kindLabel: 'Airline lounge',
    about: 'A business class lounge with hot and cold food, drinks and space to work or rest before your flight.',
    hours: 'Opens around the airline’s departures',
    amenities: ['Hot food', 'Drinks', 'Wi-Fi', 'Work spaces', 'Showers at some'],
    guests: 'Usually one guest for top-tier status holders; business class passengers come alone.',
    tip: "Ask about showers when you check in; there's sometimes a short wait list.",
  },
};

export const loungeDetails = (l: Lounge): LoungeDetails => {
  const d = BY_KIND[loungeKind(l)];
  return { ...d, about: l.about ?? d.about, hours: l.hours ?? d.hours, amenities: l.amenities ?? d.amenities };
};

/** Whether the hours are the lounge's own (set by an admin) rather than typical for its kind. */
export const hasOwnHours = (l: Lounge) => !!l.hours;

export const airportByCode = (code: string) => AIRPORTS.find((a) => a.code === code.toUpperCase());
export const loungesAt = (code: string) => LOUNGES.filter((l) => l.airport === code.toUpperCase());

/** What we know about the flight you're taking out of the airport. Unknown parts are treated generously. */
export type FlightContext = { airline?: string | null; international?: boolean };

export type LoungeAccess = {
  /** Why you're in, e.g. "Priority Pass via Chase Sapphire Reserve". Undefined if the wallet doesn't get you in. */
  yours?: string;
  /** A condition on your access, e.g. "when flying Delta". */
  condition?: string;
  /** Who gets in, in general: "Priority Pass, Chase Sapphire Reserve · Star Alliance Gold on international trips". */
  rules: string;
};

const airlineName = (code: string) => ({ DL: 'Delta', UA: 'United', AA: 'American', AS: 'Alaska' })[code] ?? code;

/** Who gets in, one line per way in. */
export function loungeRules(l: Lounge): string[] {
  const parts: string[] = [];
  for (const n of l.networks ?? []) {
    if (n === 'priority-pass') {
      parts.push('Priority Pass');
      continue;
    }
    const club = MEMBERSHIPS.some((m) => m.perks.some((p) => p.network === n)) ? [`${NETWORK_NAMES[n]} members`] : [];
    const cards = CARDS.filter((c) => c.perks.some((p) => p.network === n)).map(
      (c) => `${cardLabel(c)}${c.perks.find((p) => p.network === n)?.onlyAirline ? ` (flying ${airlineName(c.perks.find((p) => p.network === n)!.onlyAirline!)})` : ''}`,
    );
    parts.push([...club, ...cards].join(', ') || NETWORK_NAMES[n]);
  }
  if (l.status) parts.push(`${l.status.min}${l.status.international ? ' on international trips' : ''}`);
  if (l.ticket) parts.push(l.ticket);
  return parts;
}

/** One way into a lounge, for the lounge page's "Who gets in" list. */
export type LoungeWay =
  | { kind: 'network'; network: Network; membership?: Membership; cards: { card: CardProduct; onlyAirline?: string }[] }
  | { kind: 'status'; alliance: Alliance; min: AllianceLevel; international?: boolean }
  | { kind: 'ticket'; text: string };

/** Who gets in, as structured rows: each membership network with the cards that include it, then status, then ticket. */
export function loungeWays(l: Lounge): LoungeWay[] {
  const ways: LoungeWay[] = (l.networks ?? []).map((network) => ({
    kind: 'network' as const,
    network,
    membership: MEMBERSHIPS.find((m) => m.perks.some((p) => p.network === network)),
    cards: CARDS.flatMap((card) => {
      const perk = card.perks.find((p) => p.network === network);
      return perk ? [{ card, onlyAirline: perk.onlyAirline }] : [];
    }),
  }));
  if (l.status) ways.push({ kind: 'status', ...l.status });
  if (l.ticket) ways.push({ kind: 'ticket', text: l.ticket });
  return ways;
}

export { airlineName };

const rulesText = (l: Lounge) => loungeRules(l).join(' · ');

/** Average star rating and how many people rated. */
export function ratingSummary(reviews: { rating: number }[]): { average: number; count: number } | null {
  if (!reviews.length) return null;
  return { average: reviews.reduce((s, r) => s + r.rating, 0) / reviews.length, count: reviews.length };
}

/** Whether the wallet gets you into this lounge, and how. */
export function accessTo(l: Lounge, wallet: Wallet | null, flight: FlightContext = {}): LoungeAccess {
  const rules = rulesText(l);
  if (!wallet) return { rules };
  const flying = flight.airline ?? undefined;

  // Networks first: they don't depend on the airline (except Sky Club-style perks).
  const passes = passesOf(wallet).filter((p) => l.networks?.includes(p.network));
  const free = passes.find((p) => !p.onlyAirline);
  if (free) return { yours: free.network === 'priority-pass' && free.via !== 'Priority Pass' ? `Priority Pass via ${free.via}` : free.via, rules };
  const tied = passes.find((p) => p.onlyAirline);
  if (tied) {
    if (!flying || flying === tied.onlyAirline) {
      return { yours: tied.via, condition: flying ? undefined : `when flying ${airlineName(tied.onlyAirline!)}`, rules };
    }
  }

  // Then alliance status, which needs a flight on that alliance (and usually an international trip).
  if (l.status) {
    const mine = allianceStatus(wallet)[l.status.alliance];
    if (mine && levelRank(mine.level) >= levelRank(l.status.min)) {
      const onAlliance = !flying || ALLIANCE_OF[flying] === l.status.alliance;
      const intlOk = !l.status.international || flight.international !== false;
      if (onAlliance && intlOk) {
        const conds = [
          !flying ? `on ${ALLIANCE_NAMES[l.status.alliance]} flights` : '',
          l.status.international && flight.international === undefined ? 'international trips' : '',
        ].filter(Boolean);
        return { yours: mine.via, condition: conds.length ? conds.join(', ') : undefined, rules };
      }
    }
  }
  return { rules };
}

export type AirportLounges = { airport: Airport; lounges: { lounge: Lounge; access: LoungeAccess }[] };

/** Lounges at the airport, yours first. */
export function loungesFor(code: string, wallet: Wallet | null, flight: FlightContext = {}): AirportLounges | null {
  const airport = airportByCode(code);
  if (!airport) return null;
  const lounges = loungesAt(code)
    .map((lounge) => ({ lounge, access: accessTo(lounge, wallet, flight) }))
    .sort((a, b) => Number(!!b.access.yours) - Number(!!a.access.yours));
  return { airport, lounges };
}

/** The departure airport and flight context of a flight item, for its lounge list. */
export function flightLounges(item: ItineraryItem): { from?: Airport; to?: Airport; flight: FlightContext } | null {
  if (item.category !== 'travel' || item.subtype !== 'flight') return null;
  const from = airportsFor(item.details.from)[0];
  const to = airportsFor(item.details.to)[0];
  const fromCountry = from?.country ?? placeInfo(item.details.from ?? '').country;
  const toCountry = to?.country ?? placeInfo(item.details.to ?? '').country;
  const international = fromCountry && toCountry ? fromCountry !== toCountry : undefined;
  return { from, to, flight: { airline: airlineCode(item), international } };
}

/** The lounge a trip item was added from ("Add to trip" on a lounge page), with any admin edits. */
export const loungeOfItem = (item: ItineraryItem): Lounge | undefined => {
  const id = item.details.loungeId;
  if (!id) return undefined;
  return loungeById(id) ?? BUILT_IN_LOUNGES.find((l) => l.id === id);
};
