/**
 * The filters on a city's Things to do page, worked out from travellers' trips: what a place costs, who
 * goes (solo, couples, families, groups), when, whether locals pick it, and quick picks like Free or
 * Rainy day. (Day trips out of town have their own page, so they aren't here.) Everything here is a plain function of a Place so the page can filter hundreds at once.
 */
import { cityKeyOf, type Place } from './discover';
import type { Trip, User } from './types';

// ---------- Cost ----------

/** 0 free, 1 $ (under $25 a person), 2 $$ ($25 to $75), 3 $$$ (over $75). */
export type CostBand = 0 | 1 | 2 | 3;
/** A place's cost: from travellers' prices (thing_costs.sql), or a guess from what kind of place it is. */
export type Cost = { band: CostBand; guess: boolean };

export const COST_OPTIONS: { value: CostBand; label: string; hint: string }[] = [
  { value: 0, label: 'Free', hint: 'Nothing to pay' },
  { value: 1, label: '$', hint: 'Under $25' },
  { value: 2, label: '$$', hint: '$25–75' },
  { value: 3, label: '$$$', hint: 'Over $75' },
];

const BIG_TICKET = /\b(zoo|safari|legoland|disney\w*|theme park|water ?park|sea ?world|universal|helicopter|hot air balloon|skydiv\w*)\b/i;
const PAID = /\b(museum|aquarium|tours?|cruise|kayak\w*|lessons?|show|tickets?|gondola|tram|observatory|spa|class)\b/i;
const FREE = /\b(beach|park|trail|pier|cove|cliffs?|bluffs?|hike|viewpoint|lookout|overlook|boardwalk|promenade|reserve|gardens?|plaza|square|quarter|village|district|neighbou?rhood|old town|downtown|little italy|chinatown|embarcadero|waterfront|mountain|pools?|shores?|bay|lake|monument|mission|church|cathedral|street|walk)\b/i;
const CHEAP_FOOD = /\b(tacos?|taqueria|caf[eé]|coffee|bakery|donuts?|deli|market|food hall|food truck|burritos?|pizza|ice cream|gelato|fish ?tacos?)\b/i;
const FANCY_FOOD = /\b(steakhouse|fine dining|omakase|tasting menu|michelin|chef'?s table)\b/i;

/**
 * A sensible guess at the cost when no traveller has priced it. Beaches, hikes, parks and neighbourhoods
 * are free; zoos and theme parks are $$$; museums, aquariums and tours $$; food by what it sounds like.
 * Undefined when there's no good guess.
 */
export function guessCost(p: Pick<Place, 'title' | 'subtype'>): CostBand | undefined {
  const t = p.title;
  if (BIG_TICKET.test(t)) return 3;
  if (p.subtype === 'beach' || p.subtype === 'hike') return 0;
  if (p.subtype === 'food') return FANCY_FOOD.test(t) ? 3 : CHEAP_FOOD.test(t) ? 1 : 2;
  if (p.subtype === 'nightlife') return FREE.test(t) ? 0 : 2;
  if (PAID.test(t) || p.subtype === 'museum') return 2;
  if (FREE.test(t)) return 0;
  return undefined;
}

export function costOf(p: Place, known: { band: number } | undefined): Cost | undefined {
  if (known && known.band >= 0 && known.band <= 3) return { band: known.band as CostBand, guess: false };
  const g = guessCost(p);
  return g === undefined ? undefined : { band: g, guess: true };
}

/** "Free" or "$$" on a card. Guesses read the same: the Cost filter says where the bands come from. */
export const costLabel = (c: Cost | undefined) => (!c ? '' : c.band === 0 ? 'Free' : '$'.repeat(c.band));

// ---------- Who goes ----------

export type Party = 'solo' | 'couples' | 'families' | 'groups';
export const PARTY_OPTIONS: { value: Party; label: string }[] = [
  { value: 'solo', label: 'Solo travellers' },
  { value: 'couples', label: 'Couples' },
  { value: 'families', label: 'Families' },
  { value: 'groups', label: 'Groups of friends' },
];

const FAMILY_WORDS = /\b(kids?|family|families|toddlers?|grandkids|children|legoland|disneyland)\b/i;
const COUPLE_WORDS = /\b(honeymoon|anniversary|romantic|couples?|babymoon|getaway for two)\b/i;
const GROUP_WORDS = /\b(friends|girls'?|guys'?|bachelor(ette)?|crew|reunion|squad|lads)\b/i;
const SOLO_WORDS = /\b(solo|on my own|by myself)\b/i;

/**
 * Who a trip was: the owner's travel styles (Family, Solo), how many are going, and the trip's title.
 * Undefined when nothing says (a trip with nobody else added may still be a couple).
 */
export function partyOf(t: Trip, owner: User | null | undefined): Party | undefined {
  const styles = owner?.travelStyles ?? [];
  const others = (t.members ?? t.memberIds.map((userId) => ({ userId, rsvp: 'going' as const }))).filter((m) => m.rsvp === 'going' || m.rsvp === 'maybe').length;
  if (styles.includes('Family') || FAMILY_WORDS.test(t.title)) return 'families';
  if (GROUP_WORDS.test(t.title) || others >= 2) return 'groups';
  if (COUPLE_WORDS.test(t.title) || others === 1) return 'couples';
  if (SOLO_WORDS.test(t.title) || (others === 0 && styles.includes('Solo'))) return 'solo';
  return undefined;
}

// ---------- When ----------

export type Season = 'dec-feb' | 'mar-may' | 'jun-aug' | 'sep-nov';
/** By months rather than seasons' names, which flip between hemispheres. */
export const SEASON_OPTIONS: { value: Season; label: string }[] = [
  { value: 'dec-feb', label: 'December to February' },
  { value: 'mar-may', label: 'March to May' },
  { value: 'jun-aug', label: 'June to August' },
  { value: 'sep-nov', label: 'September to November' },
];
const SEASON_OF: Season[] = ['dec-feb', 'dec-feb', 'mar-may', 'mar-may', 'mar-may', 'jun-aug', 'jun-aug', 'jun-aug', 'sep-nov', 'sep-nov', 'sep-nov', 'dec-feb'];

export function seasonOf(t: Trip): Season | undefined {
  const m = t.startDate ? Number(t.startDate.slice(5, 7)) : NaN;
  return m >= 1 && m <= 12 ? SEASON_OF[m - 1] : undefined;
}

// ---------- Quick picks ----------

export type Quick = 'free' | 'rainy' | 'kids' | 'locals' | 'gems';
export const QUICK_OPTIONS: { value: Quick; label: string; hint: string }[] = [
  { value: 'free', label: 'Free', hint: 'Nothing to pay to get in' },
  { value: 'rainy', label: 'Rainy day', hint: 'Indoors: museums, food, markets, shows' },
  { value: 'kids', label: 'Good with kids', hint: 'Families went, or it suits children' },
  { value: 'locals', label: 'Loved by locals', hint: 'Picked by travellers who live here' },
  { value: 'gems', label: 'Hidden gems', hint: 'In only a trip or two, with a traveller’s tip or heart' },
];

const INDOOR = /\b(museums?|aquarium|market|food hall|brewery|brewing|bistro|gallery|theat(re|er)|cinema|spa|mall|library|arcade|bowling|escape room|cooking class|planetarium|science)\b/i;
const KID_FRIENDLY = /\b(zoo|safari|aquarium|legoland|disney\w*|theme park|water ?park|children'?s|kids?|science|tide ?pools?|seals?|playground|carousel|railroad|train)\b/i;

/** What the page knows about a place beyond the Place itself. */
export type Facts = {
  cost?: Cost;
  parties: Set<Party>;
  seasons: Set<Season>;
  /** Trips by travellers who live in this city. */
  localTrips: number;
  hearts: number;
  trips: number;
  /** Up and down votes (thing_stats). */
  ups: number;
  downs: number;
  ticketed: boolean;
  area?: string;
};

export function placeFacts(
  p: Place,
  opts: { cityKey: string; cityName: string; owner: (id: string) => User | null; known?: { band: number }; hearts?: number; trips?: number; ups?: number; downs?: number; ticketed: boolean },
): Facts {
  const parties = new Set<Party>();
  const seasons = new Set<Season>();
  let localTrips = 0;
  for (const t of p.trips) {
    const owner = opts.owner(t.ownerId);
    const party = partyOf(t, owner);
    if (party) parties.add(party);
    const season = seasonOf(t);
    if (season) seasons.add(season);
    if (owner?.homeCity && cityKeyOf(owner.homeCity) === opts.cityKey) localTrips++;
  }
  const where = p.location.split(',')[0].trim();
  return {
    cost: costOf(p, opts.known),
    parties,
    seasons,
    localTrips,
    hearts: opts.hearts ?? 0,
    trips: Math.max(opts.trips ?? 0, p.trips.length),
    ups: opts.ups ?? 0,
    downs: opts.downs ?? 0,
    ticketed: opts.ticketed,
    area: p.area ?? (where && where.toLowerCase() !== opts.cityName.toLowerCase() && where.toLowerCase() !== opts.cityKey ? where : undefined),
  };
}

export function quickMatch(q: Quick, p: Place, f: Facts): boolean {
  switch (q) {
    case 'free':
      return f.cost?.band === 0;
    case 'rainy':
      return p.subtype !== 'beach' && p.subtype !== 'hike' && (p.subtype === 'museum' || p.subtype === 'food' || INDOOR.test(p.title));
    case 'kids':
      return f.parties.has('families') || KID_FRIENDLY.test(p.title);
    case 'locals':
      return f.localTrips > 0;
    case 'gems':
      return f.trips <= 2 && !f.ticketed && !BIG_TICKET.test(p.title) && (p.tips.length > 0 || f.hearts > 0);
  }
}
