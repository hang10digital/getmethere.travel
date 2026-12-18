import type { LineIconName } from '@/components/line-icon';

import { CHECKED_LEARN_2 } from './rewards-learn-checked-2';
import { CHECKED_LEARN } from './rewards-learn-checked';
import { MORE_LEARN } from './rewards-learn-more';
import { LEARN_TOOLS } from './rewards-learn-tools';

/**
 * How-to guides for points and miles, written by us (December 2026). Plain words, no jargon without an
 * explanation, and built from visual blocks (cards, steps, tables, tips) rather than walls of text, with
 * links into our own tools where they help. No cash prices: they go stale. Facts were checked in
 * December 2026 against program pages and points sites (point.me's award release windows, AwardWallet's
 * fuel surcharge list of July 2026, hotel free-night rules of December 2026).
 *
 * Text in blocks is plain, with **bold** and [label](/path) links.
 */

export type Callout = 'tip' | 'warn' | 'note';

export type LearnBlock =
  | { kind: 'p'; text: string }
  | { kind: Callout; title: string; text: string }
  /** Numbered steps, each a small card. */
  | { kind: 'steps'; items: { title: string; text: string }[] }
  /** Two or three cards side by side, each with an icon. */
  | { kind: 'cards'; items: { icon: LineIconName; title: string; text: string; tag?: string }[] }
  /** A small table; `rows` cells are plain text with **bold**. */
  | { kind: 'table'; head: string[]; rows: string[][]; note?: string; /** Column widths, relative (InfoTable). */ flex?: number[] }
  /** Good uses against poor ones. */
  | { kind: 'compare'; good: { title: string; items: string[] }; poor: { title: string; items: string[] } }
  | { kind: 'checklist'; items: string[] }
  /** Short questions and answers. */
  | { kind: 'faq'; items: { q: string; a: string }[] }
  /** (cash − fees) ÷ points, worked through once. */
  | { kind: 'formula' }
  /** Our cents-a-point values, live from points.ts, as bars. */
  | { kind: 'values' }
  /** Which card points move to which airline and hotel, live from rewards-data.ts. */
  | { kind: 'transfers' }
  /** Our own tools, as link cards. */
  | { kind: 'tools'; items: Tool[] }
  /**
   * A bar chart: one bar per item, or two when items carry `second` (e.g. paid ahead against paid at the
   * airport). `unit` goes before the number ("$"), `suffix` after it (" in").
   */
  | { kind: 'bars'; items: { label: string; value: number; second?: number; href?: string }[]; legend?: [string, string]; unit?: string; suffix?: string; note?: string }
  /** Airline tiles from our airline guides (IATA codes). */
  | { kind: 'airlines'; codes: string[] }
  /** Card guide tiles (card-guides.ts ids): art, fee, today's offer. */
  | { kind: 'card-guides'; ids: string[] }
  /** Every card we cover that gives a free checked bag, with who it covers, live from trip-cards.ts. */
  | { kind: 'free-bag-cards' }
  /** Product picks from gear-picks.ts (GEAR ids), each with a "Check price on Amazon" link and its review. */
  | { kind: 'gear'; ids: string[] }
  /** One of our interactive tools, inside the article. */
  | { kind: 'widget'; id: 'bag-fees' | 'carry-on' | 'basic-fare' | 'pets' | 'lounge-pass' | 'roaming' | 'esim' | 'award-nights' | 'fx-fee' | 'plugs' | 'trusted-pick' | 'card-perks' | 'insurance-cost' | 'status' | 'budget-bag' | 'airport-to-city' | 'jr-pass' | 'rental-tolls' | 'book-direct' | 'sports-gear' | 'access-notice' | 'bump-pay' | 'pregnancy-fly' | 'claim-services' | 'esim-sellers' };

export type Tool = { href: string; icon: LineIconName; title: string; note: string; soon?: boolean };

export type LearnGuide = {
  id: string;
  title: string;
  blurb: string;
  /** A Commons photo for the cover: file name and its hash path ("a/ab"), with the credit to show. */
  cover: { file: string; path: string; credit: string };
  /** At a glance: a few words each. */
  glance: { icon: LineIconName; label: string; value: string }[];
  sections: { heading: string; blocks: LearnBlock[] }[];
  /** Tools to try, shown as cards at the end. */
  tools: Tool[];
  updated: string;
  /** Points how-tos only: which section of Rewards → How-tos it sits in. */
  section?: LearnSection;
  /** Pages the facts were checked against (read the day they were written), shown at the end and in Admin → Data health. */
  sources?: { label: string; url: string }[];
  /** When the sources were read (ISO date). */
  checked?: string;
  /** Travel how-tos: the day every source was read (ISO date), when `checked` holds the month shown on the page. */
  read?: string;
};

export type LearnSection = 'start' | 'earn' | 'transfer' | 'book' | 'status' | 'hotel' | 'keep';

/** Rewards → How-tos, in reading order: a headline and one short line each (Mark, 2026-12-17: like Resources → How-tos). */
export const LEARN_SECTIONS: { id: LearnSection; title: string; note: string }[] = [
  { id: 'start', title: 'Getting started', note: 'The kinds of points, the words people use, and what points are worth.' },
  { id: 'earn', title: 'Earning more', note: 'Card offers, everyday spending and the rules banks set.' },
  { id: 'transfer', title: 'Moving card points', note: 'Transfer partners, bonuses, and moving points without mistakes.' },
  { id: 'book', title: 'Booking awards', note: 'Finding seats, booking partners, fees, and changing plans.' },
  { id: 'status', title: 'Status, upgrades and lounges', note: 'Elite tiers, how upgrades clear, lounges and lifetime status.' },
  { id: 'hotel', title: 'Hotel points', note: 'Free nights, certificates and how award prices are set.' },
  { id: 'keep', title: 'Keeping your points safe', note: 'Expiry, closing cards, account security and common mistakes.' },
];

const T = LEARN_TOOLS;

/** A guide rewritten in the Data health pass (rewards-learn-checked.ts), kept in its place in this list. */
function checkedLearn(id: string): LearnGuide {
  const found = [...CHECKED_LEARN, ...CHECKED_LEARN_2].find((g) => g.id === id);
  if (!found) throw new Error(`No checked guide ${id}`);
  return found;
}

const FIRST_LEARN: LearnGuide[] = [
  checkedLearn('basics'),
  checkedLearn('transfers'),
  checkedLearn('award-seats'),
  checkedLearn('worth'),
  checkedLearn('status'),
  {
    id: 'hotel-points',
    title: 'Getting more from hotel points',
    blurb: 'How hotel awards are priced, free nights on longer stays, and where points go furthest.',
    cover: { file: 'Hotel_Room_Bed_(40144499253).jpg', path: '2/25', credit: 'Tony Webster, CC BY' },
    glance: [
      { icon: 'calendar', label: 'Fixed chart', value: 'Hyatt' },
      { icon: 'moon', label: 'Free nights', value: 'Hilton, Marriott, IHG' },
      { icon: 'up', label: 'Best value', value: 'Pricey cities, busy dates' },
    ],
    sections: [
      {
        heading: 'How hotel awards are priced',
        blocks: [
          {
            kind: 'cards',
            items: [
              { icon: 'calendar', title: 'A published chart', tag: 'Hyatt', text: 'Each hotel sits in a category, and since May 2026 each category has five price levels, from Lowest to Top. Busy dates can’t cost more than the chart’s top level. See [Hyatt’s award levels](/rewards/learn/hyatt-award-levels).' },
              { icon: 'sliders', title: 'Priced by demand', tag: 'Marriott, Hilton, IHG', text: 'The points follow the cash rate, so a busy weekend costs more points. Value is steadier but rarely spectacular.' },
              { icon: 'wallet', title: 'A set cash value', tag: 'Accor', text: 'Points come off the bill like cash, so they’re worth the same anywhere in the group.' },
            ],
          },
        ],
      },
      {
        heading: 'Free nights on longer stays',
        blocks: [
          {
            kind: 'table',
            head: ['Program', 'The deal', 'Who gets it'],
            rows: [
              ['[Hilton Honors](/rewards/hilton)', 'Every 5th night free', 'Members with status, Silver and up'],
              ['[Marriott Bonvoy](/rewards/marriott)', 'Book 5 nights, pay points for 4', 'All members'],
              ['[IHG One Rewards](/rewards/ihg)', '4th night free', 'IHG credit card holders'],
              ['[World of Hyatt](/rewards/hyatt)', 'None', '–'],
            ],
            note: 'On standard award nights booked all on points, in one booking. Checked December 2026.',
          },
          { kind: 'tip', title: 'Book in blocks', text: 'Staying a week? Book five or four nights to get the free one, then pay cash or points for the rest.' },
        ],
      },
      {
        heading: 'Where hotel points go furthest',
        blocks: [
          {
            kind: 'compare',
            good: { title: 'Good uses', items: ['Expensive cities and resort areas', 'Busy dates, on a chart that doesn’t rise with demand', 'Longer stays with a free night', 'Hotels with high resort fees that awards waive (Hilton, Hyatt)'] },
            poor: { title: 'Poor uses', items: ['Cheap roadside hotels', 'Moving hotel points to airlines', 'Shopping or gift cards'] },
          },
        ],
      },
      {
        heading: 'Free night certificates',
        blocks: [
          {
            kind: 'p',
            text: 'Many hotel credit cards give a free night each year. They’re easy to forget: note the expiry date, and use them for a pricey night rather than a cheap one.',
          },
          { kind: 'note', title: 'Topping up', text: 'Marriott lets you add points to some certificates to reach a pricier hotel. Hilton’s are good at almost any of its hotels.' },
          { kind: 'p', text: 'Card points can move to hotels too: Chase points to Hyatt is one of the best transfers there is. See [how transfers work](/rewards/learn/transfers).' },
        ],
      },
    ],
    tools: [T.hotelPoints, T.worth, T.wallet],
    updated: 'December 2026',
    sources: [
      { label: 'The Points Party: free 4th or 5th night on points (Dec 2026)', url: 'https://thepointsparty.com/articles/hotel-free-fourth-fifth-night-on-points' },
      { label: 'AwardWallet: Hyatt’s new award charts (Feb 2026)', url: 'https://awardwallet.com/news/world-of-hyatt/new-award-charts/' },
      { label: 'Chase: IHG One Rewards Premier card page, fourth reward night free (read Dec 18, 2026)', url: 'https://creditcards.chase.com/travel-credit-cards/ihg-rewards-club/premier' },
    ],
    checked: '2026-12-18',
  },
  checkedLearn('statement-emails'),
  checkedLearn('status-match'),
  checkedLearn('alliances'),
  checkedLearn('stopovers'),
  checkedLearn('expiry-pooling'),
  checkedLearn('earn-without-flying'),
  checkedLearn('buying-points'),
];

/** The first 13 guides' sections (they were written before sections existed). */
const FIRST_SECTIONS: Record<string, LearnSection> = {
  basics: 'start',
  worth: 'start',
  alliances: 'start',
  'earn-without-flying': 'earn',
  'buying-points': 'earn',
  transfers: 'transfer',
  'award-seats': 'book',
  stopovers: 'book',
  status: 'status',
  'status-match': 'status',
  'hotel-points': 'hotel',
  'expiry-pooling': 'keep',
  'statement-emails': 'keep',
};

export const LEARN: LearnGuide[] = [...FIRST_LEARN.map((g) => ({ ...g, section: g.section ?? FIRST_SECTIONS[g.id] ?? 'start' })), ...MORE_LEARN];

/** Guides in one section, in reading order. */
export const learnIn = (section: LearnSection) => LEARN.filter((g) => g.section === section);

export const learnById = (id: string | undefined | null) => LEARN.find((g) => g.id === id) ?? null;

/** The cover photo at a size Wikimedia caches. */
export const learnCover = (g: LearnGuide, width = 1280) => {
  const f = encodeURIComponent(g.cover.file.replace(/ /g, '_'));
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${g.cover.path}/${f}/${width}px-${f}`;
};

export const learnCoverPage = (g: LearnGuide) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(g.cover.file.replace(/ /g, '_'))}`;

/** Rough reading time, from all the words in the guide. */
export function learnMinutes(g: LearnGuide): number {
  const words = JSON.stringify(g.sections).split(/\s+/).length;
  return Math.max(2, Math.ceil(words / 200));
}
