/**
 * "Your cards on this trip": what the traveller's own Wallet does for one trip. Lounges they can use at
 * the airports they fly from, free checked bags on the airlines they fly, hotel status at the stays they
 * booked, which card to pay with for delay cover, rental cars and spending abroad, and, for priced flights
 * and stays, whether points or cash is the better way to pay.
 *
 * Card protections below were checked in December 2026 against these dated sources: Chase's United Explorer
 * travel protection page; CNBC Select's trip delay cards (Nov 2026); NerdWallet's Amex trip delay guide
 * (Oct 2026) and Citi travel insurance guide (Aug 2026); Frequent Miler's premium card protections chart
 * (Aug 2026); 10xTravel's baggage cover list (Oct 2026); Maxworth's rental car cover table (Dec 2026);
 * Bankrate's Strata Premier guide (Jul 2026); The Points Guy's Bilt protections (Oct 2026). Only facts we
 * found are listed; a card with no entry for a cover shows nothing rather than a guess. Every view says
 * to check the card's own benefit guide, since terms (and who on the booking is covered) differ.
 *
 * The points or cash sum needs no award data: it turns the cash price into the most points worth spending
 * on it at our value for the program (points.ts), so the traveller can compare it with the award price
 * the airline or hotel shows them.
 */
import { airlineCode } from './airlines';
import { SAMPLE_AWARD_STAYS } from './award-stays';
import type { ItemCost } from './budget';
import { daysBetween } from './dates';
import { isCarRental } from './item-types';
import { flightLounges, loungesFor } from './lounges';
import { bookPaths } from './points-deals';
import { POINT_FLOORS, POINT_VALUES } from './points';
import { rewardsById } from './rewards';
import { waysToBook } from './rewards-overviews';
import type { ItineraryItem } from './types';
import {
  ALLIANCE_OF,
  BANK_CURRENCIES,
  cardById,
  hotelProgramOf,
  NETWORK_NAMES,
  passesOf,
  programById,
  type Wallet,
} from './wallet';

export const PERKS_CHECKED = 'December 2026';

/** Delay cover: after how many hours it starts, and up to how much. */
type Cover = { hours: number; amount: string; note?: string };
/** primary: pays first. abroad: primary outside your home country only. business: primary on business rentals. secondary: after your own insurance. */
export type RentalCover = 'primary' | 'abroad' | 'business' | 'secondary';

export type CardTripPerks = {
  /** Trip delay: meals, a hotel and essentials when a trip paid with the card is held up. */
  delay?: Cover;
  /** Bags that arrive late: essentials bought while you wait. */
  bagDelay?: Cover;
  /** Bags lost or damaged: up to this much a person. */
  lostBag?: string;
  rental?: RentalCover;
  /** true: no foreign transaction fee; false: charges one (the fee); missing: not checked. */
  noFx?: boolean;
  fxFee?: string;
  /** A free checked bag on one airline (IATA code). */
  freeBag?: { airline: string; text: string };
  /** Hotel status the card gives while you hold it (wallet.ts program id and tier name). */
  hotelStatus?: { program: string; tier: string }[];
};

const D6 = { hours: 6, amount: '$500' };
const D12_500 = { hours: 12, amount: '$500' };
const D12_300 = { hours: 12, amount: '$300' };
const BAG_5 = { hours: 6, amount: '$100 a day for 5 days' };
const BAG_3 = { hours: 6, amount: '$100 a day for 3 days' };

/** By wallet.ts card id. */
export const CARD_TRIP_PERKS: Record<string, CardTripPerks> = {
  'chase-sapphire-reserve': { delay: D6, bagDelay: BAG_5, lostBag: '$3,000', rental: 'primary', noFx: true },
  'chase-sapphire-preferred': { delay: D12_500, bagDelay: BAG_5, lostBag: '$3,000', rental: 'primary', noFx: true },
  'ink-business-preferred': { delay: D12_500, bagDelay: BAG_5, lostBag: '$3,000', rental: 'business', noFx: true },
  'ink-business-unlimited': { bagDelay: BAG_3, rental: 'business', noFx: false, fxFee: '3%' },
  'ink-business-cash': { bagDelay: BAG_3, noFx: false, fxFee: '3%' },
  'chase-freedom-unlimited': { rental: 'secondary', noFx: false, fxFee: '3%' },
  'chase-freedom-flex': { rental: 'secondary', noFx: true },
  'amex-platinum': {
    delay: D6,
    rental: 'secondary',
    noFx: true,
    hotelStatus: [
      { program: 'hilton', tier: 'Gold' },
      { program: 'marriott', tier: 'Gold Elite' },
    ],
  },
  'amex-business-platinum': {
    delay: D6,
    lostBag: '$3,000',
    rental: 'secondary',
    noFx: true,
    hotelStatus: [
      { program: 'hilton', tier: 'Gold' },
      { program: 'marriott', tier: 'Gold Elite' },
    ],
  },
  'amex-gold': { delay: D12_300, lostBag: '$500 checked, $1,250 carry-on', rental: 'secondary', noFx: true },
  'amex-business-gold': { delay: D12_300, lostBag: '$500 checked, $1,250 carry-on', rental: 'secondary', noFx: true },
  'amex-blue-business-plus': { rental: 'secondary', noFx: false, fxFee: '2.7%' },
  'capital-one-venture-x': { delay: D6, lostBag: '$3,000', rental: 'primary', noFx: true },
  'venture-x-business': { noFx: true },
  'capital-one-venture': { rental: 'secondary', noFx: true },
  'capital-one-ventureone': { noFx: true },
  'citi-strata-elite': { delay: D6, lostBag: '$5,000', rental: 'abroad', noFx: true },
  'citi-strata-premier': { delay: D6, lostBag: '$3,000', rental: 'secondary', noFx: true },
  'citi-double-cash': { noFx: false },
  'citi-aadvantage-executive': {
    noFx: true,
    freeBag: { airline: 'AA', text: 'first bag free for you and up to 8 companions on domestic flights' },
  },
  'citi-aadvantage-platinum': { noFx: true, freeBag: { airline: 'AA', text: 'first bag free for you and 4 companions on domestic flights' } },
  'united-explorer': {
    delay: D12_500,
    bagDelay: BAG_3,
    lostBag: '$3,000',
    rental: 'primary',
    noFx: true,
    freeBag: { airline: 'UA', text: 'first bag free for you and a companion' },
  },
  'united-quest': {
    delay: D12_500,
    bagDelay: BAG_3,
    lostBag: '$3,000',
    rental: 'primary',
    noFx: true,
    freeBag: { airline: 'UA', text: 'first and second bags free for you and a companion' },
  },
  'united-club-infinite': {
    freeBag: { airline: 'UA', text: 'two free bags for you and a companion' },
  },
  'delta-reserve': { delay: D6, lostBag: '$500 checked, $1,250 carry-on', rental: 'secondary', noFx: true, freeBag: { airline: 'DL', text: 'first bag free for you and up to 8 companions' } },
  'delta-platinum': { delay: D12_300, lostBag: '$500 checked, $1,250 carry-on', rental: 'secondary', noFx: true, freeBag: { airline: 'DL', text: 'first bag free for you and up to 8 companions' } },
  'delta-gold': { lostBag: '$500 checked, $1,250 carry-on', rental: 'secondary', noFx: true, freeBag: { airline: 'DL', text: 'first bag free for you and up to 8 others on the booking' } },
  'alaska-atmos-summit': {
    delay: D6,
    bagDelay: { hours: 6, amount: '$100 a day' },
    lostBag: '$3,000',
    rental: 'primary',
    noFx: true,
    freeBag: { airline: 'AS', text: 'first bag free for you and up to 6 others on the booking' },
  },
  bilt: { delay: { hours: 6, amount: '$300', note: 'Obsidian and Palladium only' }, rental: 'secondary' },
  'southwest-priority': { bagDelay: BAG_3, lostBag: '$3,000', noFx: true, freeBag: { airline: 'WN', text: 'first bag free for you and up to 8 others on the booking' } },
  'southwest-premier': { noFx: true, freeBag: { airline: 'WN', text: 'first bag free for you and up to 8 others on the booking' } },
  'southwest-plus': { noFx: true, freeBag: { airline: 'WN', text: 'first bag free for you and up to 8 others on the booking' } },
  'marriott-brilliant': { delay: D6, lostBag: '$3,000', rental: 'secondary', noFx: true, hotelStatus: [{ program: 'marriott', tier: 'Platinum Elite' }] },
  'marriott-boundless': { delay: D12_500, bagDelay: BAG_5, lostBag: '$3,000', noFx: true, hotelStatus: [{ program: 'marriott', tier: 'Silver Elite' }] },
  'marriott-bevy': { delay: D12_300, lostBag: '$500 checked, $1,250 carry-on', noFx: true, hotelStatus: [{ program: 'marriott', tier: 'Gold Elite' }] },
  'hilton-aspire': { delay: D6, lostBag: '$3,000', rental: 'secondary', noFx: true, hotelStatus: [{ program: 'hilton', tier: 'Diamond' }] },
  'hilton-surpass': { lostBag: '$500 checked, $1,250 carry-on', rental: 'secondary', noFx: true, hotelStatus: [{ program: 'hilton', tier: 'Gold' }] },
  'hilton-honors': { rental: 'secondary', noFx: true, hotelStatus: [{ program: 'hilton', tier: 'Silver' }] },
  'hilton-business': { lostBag: '$500 checked, $1,250 carry-on', rental: 'secondary', noFx: true, hotelStatus: [{ program: 'hilton', tier: 'Gold' }] },
  'world-of-hyatt': { bagDelay: BAG_5, lostBag: '$3,000', rental: 'secondary', noFx: true, hotelStatus: [{ program: 'hyatt', tier: 'Discoverist' }] },
  'ihg-premier': { bagDelay: BAG_3, lostBag: '$3,000', noFx: true },
};

const short = (id: string) => cardById(id)?.name ?? id;

// ── What the trip has ─────────────────────────────────────────────────────────────────────────────

const isFlight = (i: ItineraryItem) => i.category === 'travel' && i.subtype === 'flight';
const stayName = (i: ItineraryItem) => (i.details.placeName || i.title).trim();

export type PerkLine = {
  key: string;
  icon: 'plane' | 'luggage' | 'shield' | 'bed' | 'car' | 'banknote' | 'clock';
  /** The lead, in bold: "Lounges", "Free checked bag". */
  title: string;
  text: string;
  /** Opens a page (lounge list, card guide). */
  href?: string;
  /** The airport, for the lounge link. */
  airport?: string;
};

/**
 * The trip's perk lines for this Wallet, most useful first. `abroad`: the trip leaves the traveller's home
 * currency (so foreign fees matter). Only what applies to this trip shows: no bag line without a flight
 * on that airline, no rental line without a rental car.
 */
export function tripPerks(items: ItineraryItem[], wallet: Wallet, abroad: boolean): PerkLine[] {
  const out: PerkLine[] = [];
  const cards = wallet.cards.filter((id) => cardById(id));
  const flights = items.filter(isFlight);
  const perk = (id: string) => CARD_TRIP_PERKS[id] ?? {};

  // Lounges: at each airport the trip flies from, the ones this Wallet opens.
  const seen = new Set<string>();
  const lounges: { code: string; n: number }[] = [];
  for (const f of flights) {
    const info = flightLounges(f);
    const code = info?.from?.code;
    if (!code || seen.has(code)) continue;
    seen.add(code);
    const found = loungesFor(code, wallet, info.flight);
    const n = found?.lounges.filter((l) => l.access.yours).length ?? 0;
    if (n) lounges.push({ code, n });
  }
  if (lounges.length) {
    const nets = [...new Set(passesOf(wallet).map((p) => NETWORK_NAMES[p.network]))];
    out.push({
      key: 'lounges',
      icon: 'plane',
      title: 'Lounges',
      text: `${lounges.map((l) => `${l.n} at ${l.code}`).join(', ')}${nets.length ? ` (${nets.slice(0, 3).join(', ')})` : ''}`,
      airport: lounges[0].code,
    });
  }

  // Free checked bags on the airlines the trip flies.
  const airlines = new Set(flights.flatMap((f) => [airlineCode(f), ...(f.details.legs ?? []).map((l) => l.airline?.slice(0, 2))]).filter(Boolean) as string[]);
  for (const id of cards) {
    const bag = perk(id).freeBag;
    if (!bag || !airlines.has(bag.airline)) continue;
    if (out.some((l) => l.key === `bag-${bag.airline}`)) continue;
    const name = flights.find((f) => airlineCode(f) === bag.airline)?.details.airline ?? bag.airline;
    out.push({ key: `bag-${bag.airline}`, icon: 'luggage', title: `Free checked bag on ${name}`, text: `With your ${short(id)}: ${bag.text}.`, href: `/rewards/cards/${id}` });
  }

  // Delay cover: the card that steps in soonest (then pays most). Counts only when the trip was paid with it.
  if (flights.length) {
    const best = cards
      .filter((id) => perk(id).delay)
      .sort((a, b) => perk(a).delay!.hours - perk(b).delay!.hours || dollarsOf(perk(b).delay!.amount) - dollarsOf(perk(a).delay!.amount))[0];
    if (best) {
      const p = perk(best);
      const extras = [p.bagDelay ? 'late bags' : '', p.lostBag ? `lost bags (up to ${p.lostBag})` : ''].filter(Boolean);
      out.push({
        key: 'delay',
        icon: 'clock',
        title: `Pay for flights with your ${short(best)}`,
        text: `Meals and a hotel after a ${p.delay!.hours}-hour delay, up to ${p.delay!.amount}${p.delay!.note ? ` (${p.delay!.note})` : ''}${extras.length ? `, plus ${list(extras)}` : ''}. Only when the trip is paid with it.`,
        href: `/rewards/cards/${best}`,
      });
    } else {
      const bagOnly = cards.find((id) => perk(id).bagDelay);
      if (bagOnly) {
        const p = perk(bagOnly);
        out.push({
          key: 'delay',
          icon: 'clock',
          title: `Late bags: your ${short(bagOnly)}`,
          text: `Covers essentials after a ${p.bagDelay!.hours}-hour bag delay, ${p.bagDelay!.amount}${p.lostBag ? `, and lost bags up to ${p.lostBag}` : ''}, when you paid with it.`,
          href: `/rewards/cards/${bagOnly}`,
        });
      }
    }
  }

  // Hotel status at the trip's stays: the best of the Wallet's own tier and any tier a card gives.
  const stays = items.filter((i) => i.category === 'stay');
  const statusSeen = new Set<string>();
  for (const s of stays) {
    const program = hotelProgramOf(stayName(s));
    if (!program || statusSeen.has(program.id)) continue;
    const st = hotelStatusFor(program.id, wallet);
    if (!st) continue;
    statusSeen.add(program.id);
    out.push({
      key: `status-${program.id}`,
      icon: 'bed',
      title: `${HOTEL_SHORT[program.id] ?? program.name} ${st.tier} at ${stayName(s)}`,
      text: st.via ? `From your ${st.via}. Add your member number when you book so it counts.` : 'Add your member number to the booking so it counts.',
    });
  }

  // Rental car: primary cover beats secondary; "abroad" only counts on a trip abroad.
  if (items.some(isCarRental)) {
    const rank = (r?: RentalCover) => (r === 'primary' ? 3 : r === 'abroad' && abroad ? 3 : r === 'business' ? 2 : r ? 1 : 0);
    const best = [...cards].sort((a, b) => rank(perk(b).rental) - rank(perk(a).rental))[0];
    const r = best ? perk(best).rental : undefined;
    if (best && r) {
      const text =
        r === 'primary' || (r === 'abroad' && abroad)
          ? 'Its cover is primary: pay the rental with it and you can turn down the counter’s damage waiver.'
          : r === 'business'
            ? 'Primary cover on business rentals; on a personal trip it only pays what your own insurance doesn’t.'
            : 'Its cover is secondary: it pays what your own car insurance doesn’t, when you turn down the counter’s damage waiver.';
      out.push({ key: 'rental', icon: 'car', title: `Rental car: your ${short(best)}`, text, href: `/rewards/cards/${best}` });
    }
  }

  // Abroad: which cards have no foreign fee, and which to leave at home.
  if (abroad && cards.length) {
    const free = cards.filter((id) => perk(id).noFx === true);
    const fee = cards.filter((id) => perk(id).noFx === false);
    if (free.length || fee.length) {
      const parts = [
        free.length ? `No foreign fees on your ${list(free.map(short))}.` : 'None of your cards in Wallet skip the foreign fee.',
        fee.length ? `Leave the ${list(fee.map((id) => `${short(id)} (${perk(id).fxFee ?? 'a fee'})`))} at home.` : '',
      ];
      out.push({ key: 'fx', icon: 'banknote', title: 'Paying abroad', text: parts.filter(Boolean).join(' ') });
    }
  }
  return out;
}

const HOTEL_SHORT: Record<string, string> = { marriott: 'Marriott', hilton: 'Hilton', hyatt: 'Hyatt', ihg: 'IHG', accor: 'Accor', wyndham: 'Wyndham', choice: 'Choice' };
const dollarsOf = (s: string) => Number(s.replace(/[^\d]/g, '')) || 0;
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** The best status the Wallet has with a hotel program: its own tier, or one a card gives. */
export function hotelStatusFor(programId: string, wallet: Wallet): { tier: string; via?: string } | null {
  const program = programById(programId);
  if (!program) return null;
  const rank = (t: string) => program.tiers.indexOf(t);
  let best: { tier: string; via?: string } | null = null;
  const own = wallet.programs.find((p) => p.id === programId)?.tier;
  if (own) best = { tier: own };
  for (const id of wallet.cards) {
    for (const s of CARD_TRIP_PERKS[id]?.hotelStatus ?? []) {
      if (s.program !== programId) continue;
      if (!best || rank(s.tier) > rank(best.tier)) best = { tier: s.tier, via: short(id) };
    }
  }
  return best;
}

// ── Points or cash ────────────────────────────────────────────────────────────────────────────────

export type PointsOrCash = {
  /** Rewards id of the program to book with. */
  program: string;
  programName: string;
  unit: string;
  /** The most points worth spending (taxes and fees aside), rounded to 500. */
  breakEven: number;
  /** "a ticket", "a night", "for the booking". */
  per: string;
  /** How the Wallet gets there: "You have United MileagePlus" / "Chase → United". */
  path?: string;
  /** Points the Wallet has there (after transfer), when typed in or read from a statement. */
  have?: number;
  /** What the cash price is in dollars, per `per`. */
  cash: number;
  /** A typical award price for this hotel, when we know it (award-stays.ts). */
  typical?: number;
  /** A bank's travel portal at a fixed value, when no program path fits. */
  portal?: { bank: string; cents: number; points: number; how: string; worth: number };
};

/** A hotel we have a typical award price for, matched on its name. */
const hotelStay = (name: string) => {
  const n = name.toLowerCase();
  return SAMPLE_AWARD_STAYS.find((s) => n.includes(s.name.toLowerCase()) || s.name.toLowerCase().includes(n));
};

const round500 = (n: number) => Math.max(500, Math.round(n / 500) * 500);

/**
 * Points or cash for one priced flight or stay, in US dollars (`usd`, the plan's price converted). Flights:
 * the airline's own program and its alliance's best booking programs that the Wallet can reach (held, or
 * by moving bank points), the one with the most points first. Stays: the hotel's own program. With no
 * program path, the bank points the Wallet earns, spent in the bank's travel portal at their fixed value.
 */
export function pointsOrCash(item: ItineraryItem, cost: ItemCost | undefined, usd: number | null, wallet: Wallet, people = 1): PointsOrCash | null {
  if (!cost || !usd || usd <= 0) return null;
  const flight = isFlight(item);
  const stay = item.category === 'stay';
  if (!flight && !stay) return null;

  let cash = usd;
  let per = 'for the booking';
  if (flight) {
    // Awards are priced a seat at a time: a price for the whole group is split across it.
    if (!cost.perPerson && people > 1) cash = usd / people;
    per = 'a ticket';
  } else {
    const nights = item.day && item.details.endDay ? Math.max(1, daysBetween(item.day, item.details.endDay).length - 1) : 1;
    cash = usd / nights;
    per = 'a night';
  }

  const candidates: string[] = [];
  if (flight) {
    const code = airlineCode(item);
    if (code) for (const w of waysToBook(code, ALLIANCE_OF[code], undefined)) candidates.push(w.program);
  } else {
    const p = hotelProgramOf(stayName(item));
    if (p) candidates.push(p.id);
  }

  const options = candidates
    .filter((id) => POINT_VALUES[id] !== undefined && rewardsById(id))
    .map((id, order) => ({ id, order, path: bookPaths(id, wallet)[0] }))
    .filter((o) => o.path);
  options.sort((a, b) => (b.path.have ?? -1) - (a.path.have ?? -1) || a.order - b.order);
  const pick = options[0];
  if (pick) {
    const r = rewardsById(pick.id)!;
    const typical = stay ? hotelStay(stayName(item))?.points : undefined;
    return {
      program: pick.id,
      programName: r.name,
      unit: r.unit,
      breakEven: round500(cash / (POINT_VALUES[pick.id] / 100)),
      per,
      path: pick.path.label,
      have: pick.path.have,
      cash,
      typical,
    };
  }

  // No program path: bank points through the bank's own travel site.
  const bank = BANK_CURRENCIES.filter((b) => POINT_FLOORS[b.id] && b.cards.some((c) => wallet.cards.includes(c)))
    .map((b) => ({ b, have: wallet.points.find((p) => p.id === b.id)?.balance ?? -1 }))
    .sort((x, y) => y.have - x.have)[0]?.b;
  if (!bank) return null;
  const floor = POINT_FLOORS[bank.id];
  return {
    program: bank.id,
    programName: bank.name,
    unit: 'points',
    breakEven: 0,
    per,
    cash,
    have: wallet.points.find((p) => p.id === bank.id)?.balance,
    portal: { bank: bank.name, cents: floor.cents, points: Math.round(cash / (floor.cents / 100)), how: floor.how, worth: POINT_VALUES[bank.id] ?? floor.cents },
  };
}
