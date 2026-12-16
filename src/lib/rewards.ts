/**
 * Rewards program guides: lookups over rewards-data.ts, and the links other pages use to point here
 * (airline and hotel brand pages, the wallet, lounges, hotel pages). Bundled data only.
 */
import { REWARDS, type RewardsKind, type RewardsProgram } from './rewards-data';
import { BANK_CURRENCIES, CARDS, programById } from './wallet';
import { airlineLogoFallbackUrl } from './airlines';
import { F } from './hotel-brand-logos';
import { currencyMark, programMark, type Mark } from './wallet-art';

export type { RewardsProgram, RewardsKind };

const byId = new Map(REWARDS.map((r) => [r.id, r]));

export const rewardsPrograms = (kind?: RewardsKind) => REWARDS.filter((r) => !kind || r.kind === kind);
export const rewardsById = (id: string | undefined | null): RewardsProgram | null => (id ? (byId.get(id) ?? null) : null);
export const rewardsHref = (id: string) => `/rewards/${id}` as const;

export const KIND_TITLES: Record<RewardsKind, string> = { airline: 'Airline programs', hotel: 'Hotel programs', card: 'Credit card points' };

/** The program's logo: the airline's, the hotel group's, or the bank's mark. */
export function rewardsMark(r: RewardsProgram): Mark {
  const p = programById(r.id);
  if (p) return programMark(p);
  return currencyMark(r.id);
}

/** Hotel programs' own sites, for their square site icon. */
const HOTEL_DOMAINS: Record<string, string> = {
  marriott: 'marriott.com',
  hilton: 'hilton.com',
  hyatt: 'hyatt.com',
  ihg: 'ihg.com',
  accor: 'accor.com',
  wyndham: 'wyndhamhotels.com',
  choice: 'choicehotels.com',
};

/**
 * A square icon for a program, for tiles where the name sits right beside it: the airline's tail icon
 * (Google Flights' square logos) or the hotel group's site icon. Wordmarks squeezed into a small plate
 * are hard to read. Bank programs keep their usual mark. Falls back to the monogram if it won't load.
 */
export function rewardsIcon(r: RewardsProgram): Mark {
  const base = rewardsMark(r);
  const code = r.airlines?.[0];
  if (code) return { text: code, color: base.color, logo: airlineLogoFallbackUrl(code), square: true };
  if (r.kind === 'hotel' && HOTEL_DOMAINS[r.id]) return { text: base.text, color: base.color, logo: F(HOTEL_DOMAINS[r.id]), square: true };
  return base;
}

/** The guide for an airline, by IATA code ("HA" → Atmos Rewards). */
export const rewardsForAirline = (code: string | undefined | null) => (code ? (REWARDS.find((r) => r.airlines?.includes(code.toUpperCase())) ?? null) : null);

/** The guide for a wallet program or bank currency id, when there is one. */
export const rewardsForWallet = (id: string | undefined | null) => rewardsById(id);

/** Which program a wallet card earns ("amex-gold" → Membership Rewards, "delta-reserve" → SkyMiles). */
export function rewardsForCard(cardId: string): RewardsProgram | null {
  const bank = BANK_CURRENCIES.find((c) => c.cards.includes(cardId));
  if (bank) return rewardsById(bank.id);
  return REWARDS.find((r) => r.kind !== 'card' && r.cards?.includes(cardId)) ?? null;
}

/** A transfer partner's display name and, when we have a guide for it, its page. */
export function partnerOf(to: string): { name: string; href?: string } {
  const r = rewardsById(to);
  return r ? { name: fullName(r), href: rewardsHref(r.id) } : { name: to };
}

/** "Delta SkyMiles", "Marriott Bonvoy", "Amex Membership Rewards": the name people search for. */
export function fullName(r: RewardsProgram): string {
  if (r.kind === 'card') return r.id === 'amex-mr' ? 'Amex Membership Rewards' : r.id === 'chase-ur' ? 'Chase Ultimate Rewards' : r.id === 'citi-ty' ? 'Citi ThankYou Points' : r.name;
  if (r.id === 'delta') return 'Delta SkyMiles';
  if (r.id === 'united') return 'United MileagePlus';
  if (r.id === 'american') return 'American AAdvantage';
  if (r.id === 'virgin-atlantic') return 'Virgin Atlantic Flying Club';
  if (r.id === 'southwest') return 'Southwest Rapid Rewards';
  if (r.id === 'jetblue') return 'JetBlue TrueBlue';
  return r.name;
}

/** The card programs whose points move into this airline or hotel program, with the rate. */
export function transfersInto(id: string): { from: RewardsProgram; ratio: string }[] {
  return REWARDS.flatMap((r) => (r.transfers ?? []).filter((t) => t.to === id).map((t) => ({ from: r, ratio: t.ratio })));
}

/** The wallet cards to show on a program's page. */
export const cardsOf = (r: RewardsProgram) => (r.cards ?? []).map((id) => CARDS.find((c) => c.id === id)).filter((c) => !!c);

/** The program guides behind a set of cards, once each (for a lounge's "who gets in"). */
export function rewardsForCards(cardIds: string[]): RewardsProgram[] {
  const out = new Map<string, RewardsProgram>();
  for (const id of cardIds) {
    const r = rewardsForCard(id);
    if (r) out.set(r.id, r);
  }
  return [...out.values()];
}
