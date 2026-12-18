/**
 * Transfer bonuses: when a bank adds extra points on transfers to one airline or hotel for a few weeks.
 * Live bonuses hide themselves the day after they end. Kept up in the weekly slot: check two dated
 * trackers (Roame, AwardHack, Going), add new bonuses with their end dates, move ended ones into RECENT
 * and update CHECKED. Never copy anyone's text: just the bank, partner, size and dates.
 *
 * Checked 18 December 2026 against Going (16 Dec), Thrifty Traveler (4 Dec) and One Mile at a Time; each live
 * bonus lists the pages it was read on. Banks show bonuses only to signed-in members, so a bonus needs two
 * dated trackers that agree; one that only one tracker lists is left out. "Usual" sizes come from
 * AwardHack's bonus history since 2017.
 */

export type BankId = 'chase-ur' | 'amex-mr' | 'capital-one-miles' | 'citi-ty' | 'bilt-points';

export type TransferBonus = {
  from: BankId;
  /** A rewards guide id when we have one, else the partner's name. */
  to: string;
  /** Extra points, in percent: 40 means 1,000 points become 1,400. */
  bonus: number;
  /** ISO date it ends (last day to transfer). */
  ends: string;
  /** ISO date it started, when known. */
  starts?: string;
  /** The usual size of this bank's bonus to this partner, when it has a history. */
  usual?: string;
  note?: string;
  /** Dated pages the bonus was read on. */
  sources?: { label: string; url: string }[];
};

export const BONUSES_CHECKED = '2026-12-18';

export const LIVE_BONUSES: TransferBonus[] = [
  {
    from: 'chase-ur',
    to: 'virgin-atlantic',
    bonus: 40,
    starts: '2026-11-16',
    ends: '2026-12-30',
    usual: '30%',
    note: 'Bigger than Chase’s usual 30% to Virgin.',
    sources: [
      { label: 'One Mile at a Time: Chase to Virgin Atlantic 40% bonus, 16 Nov to 30 Dec 2026 (17 Nov 2026)', url: 'https://onemileatatime.com/deals/chase-virgin-atlantic-transfer-bonus/' },
      { label: 'Going: current transfer bonuses (16 Dec 2026)', url: 'https://www.going.com/guides/credit-card-transfer-bonuses' },
      { label: 'Thrifty Traveler: all ongoing transfer bonuses (4 Dec 2026)', url: 'https://thriftytraveler.com/guides/credit-card/all-ongoing-credit-card-transfer-bonuses' },
    ],
  },
];

/** Bonuses that ended in the last couple of months: a guide to what comes round. */
export const RECENT_BONUSES: TransferBonus[] = [
  { from: 'amex-mr', to: 'lifemiles', bonus: 10, ends: '2026-12-16' },
  { from: 'capital-one-miles', to: 'qatar', bonus: 15, ends: '2026-12-14' },
  { from: 'amex-mr', to: 'marriott', bonus: 35, ends: '2026-12-11' },
  { from: 'chase-ur', to: 'ihg', bonus: 80, ends: '2026-12-03' },
  { from: 'chase-ur', to: 'wyndham', bonus: 30, ends: '2026-12-03' },
  { from: 'amex-mr', to: 'virgin-atlantic', bonus: 30, ends: '2026-12-01' },
  { from: 'chase-ur', to: 'british-airways', bonus: 30, ends: '2026-12-01' },
  { from: 'chase-ur', to: 'iberia', bonus: 30, ends: '2026-12-01' },
  { from: 'chase-ur', to: 'Aer Lingus AerClub', bonus: 30, ends: '2026-12-01' },
  { from: 'capital-one-miles', to: 'Copa ConnectMiles', bonus: 30, ends: '2026-12-01' },
  { from: 'amex-mr', to: 'flying-blue', bonus: 25, ends: '2026-11-01' },
];

/** How often bonuses come round for the popular pairs, from the bonus history. */
export const BONUS_PATTERNS: { from: BankId; to: string; usual: string; often: string }[] = [
  { from: 'amex-mr', to: 'virgin-atlantic', usual: '30%', often: '13 times since 2017' },
  { from: 'chase-ur', to: 'virgin-atlantic', usual: '30%', often: '13 times since 2017' },
  { from: 'citi-ty', to: 'lifemiles', usual: '25%', often: '19 times since 2017' },
  { from: 'amex-mr', to: 'lifemiles', usual: '15%', often: '18 times since 2017' },
];

const DAY = 86_400_000;
const at = (iso: string) => Date.parse(`${iso}T23:59:59Z`);

/** Live bonuses that haven't ended, soonest end first. */
export const liveBonuses = (now = Date.now()) => LIVE_BONUSES.filter((b) => at(b.ends) + DAY / 2 >= now).sort((a, b) => a.ends.localeCompare(b.ends));

/** Ended bonuses, newest first, including live ones that have since ended. */
export const recentBonuses = (now = Date.now()) =>
  [...LIVE_BONUSES.filter((b) => at(b.ends) + DAY / 2 < now), ...RECENT_BONUSES].sort((a, b) => b.ends.localeCompare(a.ends));

/** Days left, 0 on the last day. */
export const daysLeft = (b: TransferBonus, now = Date.now()) => Math.max(0, Math.floor((at(b.ends) - now) / DAY));

/** True when our last check is old enough that the list may be missing new bonuses. */
export const bonusesStale = (now = Date.now()) => now - at(BONUSES_CHECKED) > 10 * DAY;
