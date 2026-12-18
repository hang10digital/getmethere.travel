import { CARD_GUIDES, cardGuideHref, cardName, feeDollars, type CardGuide } from './card-guides';
import { cardById } from './wallet';

/**
 * Travel perks across our card guides, grouped for "What travel cards include" and its perk finder
 * (components/card-perk-finder.tsx). Each card's lounges, bags and status were read on the issuer's own page on
 * CARD_PERKS_READ (Delta's first-bag page for Delta's companion rules; NerdWallet for Alaska Atmos Summit, Citi
 * AAdvantage Platinum Select and the Marriott Brilliant's Priority Pass, whose issuer pages didn't load or disagree).
 */

export const CARD_PERKS_READ = '2026-12-18';

export type PerkKind = 'lounges' | 'bags' | 'hotel' | 'airline';

export const PERK_KINDS: { id: PerkKind; label: string }[] = [
  { id: 'lounges', label: 'Lounges' },
  { id: 'bags', label: 'Free checked bag' },
  { id: 'hotel', label: 'Hotel status' },
  { id: 'airline', label: 'Airline status' },
];

/** The perk line on a card for one kind, or '' when the card has none. */
export function perkText(g: CardGuide, kind: PerkKind): string {
  const find = (re: RegExp) => g.perks.find((p) => re.test(p.title))?.text ?? '';
  if (kind === 'lounges') return find(/^Lounge|^United Club passes/);
  if (kind === 'bags') return find(/^Checked bag/);
  if (kind === 'hotel') return find(/^Hotel status$/) || (g.kind === 'hotel' ? find(/^Status$/) : '');
  return g.kind === 'airline' ? find(/^Status$/) : '';
}

export const cardsWith = (kind: PerkKind) => CARD_GUIDES.filter((g) => perkText(g, kind)).sort((a, b) => feeDollars(a) - feeDollars(b));

export const cardTitle = (g: CardGuide) => {
  const card = cardById(g.id);
  return card ? cardName(card) : g.id;
};

export const cardLinkMd = (g: CardGuide) => `[${cardTitle(g)}](${cardGuideHref(g.id)})`;
