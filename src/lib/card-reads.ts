/**
 * What each card guide was read against. Every card guide, its welcome offer and its trip cover were re-read
 * on 18 December 2026: the issuer's own card page first (always listed first, from the guide's `site`), then
 * the issuer's benefit guides, then dated points-site write-ups where the issuer page doesn't print a number
 * (Amex and Citi show each person their own offer; some pages leave protections to the benefit guide).
 *
 * `perkSources` lists the pages the trip cover (trip-cards.ts) came from when they differ from the card page.
 * Facts we couldn't find on any of these pages were taken off the guide. Pure data: the API imports it.
 */

export type ReadSource = { label: string; url: string };

export type CardRead = {
  /** Pages read besides the issuer's card page. */
  sources?: ReadSource[];
  /** Where the trip cover came from, when it isn't the card page alone. */
  perkSources?: ReadSource[];
};

/** The day every card guide, offer and trip cover was read. */
export const CARDS_READ = '2026-12-18';

const CHASE_SAPPHIRE_PREFERRED: ReadSource = {
  label: 'Chase: Sapphire Preferred travel protections guide',
  url: 'https://www.chase.com/personal/credit-cards/education/chase-cards/sapphire-preferred-travel-protections-guide',
};
const CHASE_SAPPHIRE_INSURANCE: ReadSource = {
  label: 'Chase: Sapphire travel insurance guide',
  url: 'https://chase.com/personal/credit-cards/education/basics/chase-sapphire-travel-insurance-guide',
};
const CHASE_INK_BAGS: ReadSource = {
  label: 'Chase: Ink baggage delay insurance',
  url: 'https://www.chase.com/personal/credit-cards/education/rewards-benefits/chase-ink-baggage-delay-insurance',
};
const NW_INK: ReadSource = {
  label: 'NerdWallet: Ink Business Cash vs Ink Business Unlimited (Oct 2026)',
  url: 'https://www.nerdwallet.com/business/credit-cards/learn/chase-ink-business-cash-vs-ink-business-unlimited',
};
const NW_CAPITAL_ONE: ReadSource = {
  label: 'NerdWallet: Capital One travel insurance (29 Sep 2026)',
  url: 'https://www.nerdwallet.com/travel/learn/capital-one-travel-insurance',
};
const SOUTHWEST_2027: ReadSource = { label: 'Southwest: Rapid Rewards 2027 FAQ', url: 'https://www.southwest.com/rapid-rewards/2027/faq/' };

export const CARD_READS: Record<string, CardRead> = {
  'chase-sapphire-preferred': { perkSources: [CHASE_SAPPHIRE_PREFERRED] },
  'chase-sapphire-reserve': { perkSources: [CHASE_SAPPHIRE_INSURANCE] },
  'chase-freedom-unlimited': {
    perkSources: [{ label: 'NerdWallet: Chase Freedom Unlimited review, rates and fees (1 Oct 2026)', url: 'https://www.nerdwallet.com/credit-cards/reviews/chase-freedom-unlimited' }],
  },
  'chase-freedom-flex': {},
  'ink-business-preferred': {
    sources: [
      { label: 'The Points Guy: Ink Business Preferred review (21 Sep 2026)', url: 'https://thepointsguy.com/credit-cards/reviews/ink-business-preferred-card-review/' },
      { label: 'One Mile at a Time: Ink Preferred cell phone protection', url: 'https://onemileatatime.com/guides/chase-ink-preferred-cell-phone-protection/' },
    ],
    perkSources: [CHASE_INK_BAGS, { label: 'The Points Guy: Ink Business Preferred review (21 Sep 2026)', url: 'https://thepointsguy.com/credit-cards/reviews/ink-business-preferred-card-review/' }],
  },
  'ink-business-unlimited': { sources: [NW_INK], perkSources: [CHASE_INK_BAGS, NW_INK] },
  'ink-business-cash': { sources: [NW_INK], perkSources: [CHASE_INK_BAGS, NW_INK] },
  'united-explorer': {},
  'united-quest': {},
  'united-club-infinite': {},
  'southwest-plus': { sources: [SOUTHWEST_2027] },
  'southwest-premier': { sources: [SOUTHWEST_2027] },
  'southwest-priority': { sources: [SOUTHWEST_2027] },
  'marriott-boundless': {},
  'world-of-hyatt': {},
  'ihg-premier': {},
  'amex-gold': {},
  'amex-platinum': {},
  'amex-business-gold': {},
  'amex-business-platinum': {},
  'amex-blue-business-plus': {
    perkSources: [
      {
        label: 'Amex: Blue Business Plus rates and fees',
        url: 'https://americanexpress.com/us/credit-cards/card-application/apply/prospect/terms/bluebusinessplus-credit-card/42732-9-0',
      },
    ],
  },
  'delta-gold': {},
  'delta-platinum': {},
  'delta-reserve': {},
  'hilton-honors': {},
  'hilton-surpass': {},
  'hilton-aspire': {},
  'hilton-business': {},
  'marriott-brilliant': {},
  'marriott-bevy': {},
  'capital-one-venture-x': {
    sources: [{ label: 'The Points Guy: Venture X FAQs (26 Sep 2026)', url: 'https://thepointsguy.com/credit-cards/capital-one-venture-x-faqs' }],
    perkSources: [NW_CAPITAL_ONE],
  },
  'capital-one-venture': { perkSources: [NW_CAPITAL_ONE] },
  'capital-one-ventureone': {
    sources: [
      { label: 'Capital One: Venture miles transfer partners (2 Nov 2026)', url: 'https://www.capitalone.com/learn-grow/money-management/venture-miles-transfer-partnerships/' },
    ],
  },
  'venture-x-business': {},
  'citi-strata-elite': {
    sources: [{ label: 'The Points Guy: Strata Premier vs Strata Elite (4 Feb 2026)', url: 'https://thepointsguy.com/credit-cards/citi-strata-premier-vs-strata-elite' }],
    perkSources: [{ label: 'NerdWallet: Citi Strata Elite travel insurance (21 Apr 2026)', url: 'https://www.nerdwallet.com/travel/learn/citi-strata-elite-travel-insurance' }],
  },
  'citi-strata-premier': {
    perkSources: [
      { label: 'Upgraded Points: Strata Premier travel insurance (10 Aug 2026)', url: 'https://upgradedpoints.com/credit-cards/reviews/citi-strata-premier-card/travel-insurance-benefits' },
    ],
  },
  'citi-double-cash': {},
  'citi-aadvantage-executive': {},
  'citi-aadvantage-platinum': {},
  'alaska-atmos-summit': {
    sources: [{ label: 'NerdWallet: Atmos Rewards Summit card benefits (18 Nov 2026)', url: 'https://www.nerdwallet.com/credit-cards/learn/benefits-of-the-atmos-rewards-summit-card' }],
  },
  bilt: {},
};

/** The issuer's card page first, then the other pages read. */
export function cardSources(id: string, site: string, issuer: string): ReadSource[] {
  const read = CARD_READS[id];
  if (!read) return [];
  const own = { label: `${issuer}: card page`, url: site };
  const extra = [...(read.sources ?? []), ...(read.perkSources ?? [])];
  return [own, ...extra.filter((s, i) => s.url !== site && extra.findIndex((x) => x.url === s.url) === i)];
}

/** Pages the trip cover came from: the benefit pages when listed, else the card page. */
export function perkSources(id: string, site: string): ReadSource[] {
  const read = CARD_READS[id];
  if (!read) return [];
  return [{ label: 'Card page', url: site }, ...(read.perkSources ?? [])];
}
