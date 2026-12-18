/**
 * Free nights on points stays, read on AWARD_NIGHTS_READ (The Points Guy, Dec 2026; AwardWallet on Marriott, May 2026).
 * Behind "Free hotel nights compared" and its points-stay check (components/award-night-check.tsx).
 */

export const AWARD_NIGHTS_READ = '2026-12-18';

export type AwardNightRule = {
  id: string;
  program: string;
  /** Who gets it. */
  who: string;
  /** Free nights on a points stay of `nights` nights. */
  free: (nights: number) => number;
  rule: string;
};

export const AWARD_NIGHT_RULES: AwardNightRule[] = [
  {
    id: 'marriott',
    program: 'Marriott Bonvoy',
    who: 'Every member',
    free: (n) => Math.floor(n / 5),
    rule: 'One night free for every 5 points nights in a stay; the cheapest nights are the free ones. Free night certificates don’t count toward the 5.',
  },
  {
    id: 'hilton',
    program: 'Hilton Honors',
    who: 'Silver status and up',
    free: (n) => Math.min(4, Math.floor(n / 5)),
    rule: 'Every fifth night free on standard room rewards, up to 4 free nights a stay. Not on points-and-money or premium rooms.',
  },
  {
    id: 'ihg',
    program: 'IHG One Rewards',
    who: 'IHG credit cardholders',
    free: (n) => Math.floor(n / 4),
    rule: 'Every fourth night free on standard room rewards of 4+ nights in a row. Not on points-and-cash.',
  },
];
