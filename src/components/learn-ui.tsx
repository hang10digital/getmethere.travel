import { Link, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineHref, airlineInfo } from '@/lib/airline-guide';
import { cardGuide, cardGuideHref, cardName, type CardGuide } from '@/lib/card-guides';
import { centsLabel, POINT_VALUES } from '@/lib/points';
import { CARD_TRIP_PERKS, PERKS_CHECKED } from '@/lib/trip-cards';
import { CARDS } from '@/lib/wallet';
import { fullName, rewardsHref, rewardsPrograms, type RewardsKind } from '@/lib/rewards';
import type { LearnBlock } from '@/lib/rewards-learn';

import { Callout, Checklist, Compare, Faq, IconCards, InfoTable, Rich, Steps, ToolCards } from './article-ui';
import { BagFeeCalc } from './bag-fee-calc';
import { BasicFareCheck } from './basic-fare-check';
import { AwardNightCheck } from './award-night-check';
import { EsimCheck } from './esim-check';
import { ClaimServices, EsimSellerList } from './partner-links';
import { FxFeeCheck } from './fx-fee-check';
import { TrustedPick } from './trusted-pick';
import { CardPerkFinder } from './card-perk-finder';
import { InsuranceCostCheck } from './insurance-cost-check';
import { StatusCheck } from './status-check';
import { AirportToCity } from './airport-to-city';
import { BookDirectCheck } from './book-direct-check';
import { SportsGearCheck } from './sports-gear-check';
import { AccessNoticeCheck } from './access-notice-check';
import { BumpPayCheck } from './bump-pay-check';
import { PregnancyFlyCheck } from './pregnancy-fly-check';
import { JrPassCheck } from './jr-pass-check';
import { RentalExtrasCheck } from './rental-extras-check';
import { BudgetBagCheck } from './budget-bag-check';
import { PlugCheck } from './plug-check';
import { RoamingCheck } from './roaming-check';
import { LoungePassCheck } from './lounge-pass-check';
import { PetCheck } from './pet-check';
import { CardGuideTiles } from './card-guide-tiles';
import { CarryOnChecker } from './carry-on-checker';
import { GearPickList } from './gear-picks';
import { AirlineTile } from './guide-tiles';
import { ThemedText } from './themed-text';
import { Grid } from './ui';

/** One block of a points how-to (see rewards-learn.ts). */
export function LearnBlockView({ block }: { block: LearnBlock }) {
  switch (block.kind) {
    case 'p':
      return <Rich text={block.text} />;
    case 'tip':
    case 'warn':
    case 'note':
      return <Callout kind={block.kind} title={block.title} text={block.text} />;
    case 'steps':
      return <Steps items={block.items} />;
    case 'cards':
      return <IconCards items={block.items} />;
    case 'table':
      return <InfoTable head={block.head} rows={block.rows} note={block.note} flex={block.flex} />;
    case 'compare':
      return <Compare good={block.good} poor={block.poor} />;
    case 'checklist':
      return <Checklist items={block.items} />;
    case 'faq':
      return <Faq items={block.items} />;
    case 'tools':
      return <ToolCards items={block.items} />;
    case 'formula':
      return <Formula />;
    case 'values':
      return <ValueBars />;
    case 'transfers':
      return <TransferPartners />;
    case 'bars':
      return <Bars block={block} />;
    case 'airlines':
      return (
        <Grid minWidth={240} max={3} rowGap={Spacing.three}>
          {block.codes.map((c) => {
            const a = airlineInfo(c);
            return a ? <AirlineTile key={c} a={a} /> : null;
          })}
        </Grid>
      );
    case 'card-guides':
      return <CardGuideTiles guides={block.ids.map(cardGuide).filter((g): g is CardGuide => g !== null)} />;
    case 'free-bag-cards':
      return <FreeBagCards />;
    case 'gear':
      return <GearPickList ids={block.ids} />;
    case 'widget':
      return block.id === 'carry-on' ? <CarryOnChecker boxed /> : block.id === 'basic-fare' ? <BasicFareCheck /> : block.id === 'pets' ? <PetCheck /> : block.id === 'lounge-pass' ? <LoungePassCheck /> : block.id === 'roaming' ? <RoamingCheck /> : block.id === 'esim' ? <EsimCheck /> : block.id === 'claim-services' ? <ClaimServices source="claims" /> : block.id === 'esim-sellers' ? <EsimSellerList source="esim" /> : block.id === 'award-nights' ? <AwardNightCheck /> : block.id === 'fx-fee' ? <FxFeeCheck /> : block.id === 'plugs' ? <PlugCheck /> : block.id === 'trusted-pick' ? <TrustedPick /> : block.id === 'card-perks' ? <CardPerkFinder /> : block.id === 'insurance-cost' ? <InsuranceCostCheck /> : block.id === 'status' ? <StatusCheck /> : block.id === 'budget-bag' ? <BudgetBagCheck /> : block.id === 'airport-to-city' ? <AirportToCity /> : block.id === 'jr-pass' ? <JrPassCheck /> : block.id === 'rental-tolls' ? <RentalExtrasCheck /> : block.id === 'book-direct' ? <BookDirectCheck /> : block.id === 'sports-gear' ? <SportsGearCheck /> : block.id === 'access-notice' ? <AccessNoticeCheck /> : block.id === 'bump-pay' ? <BumpPayCheck /> : block.id === 'pregnancy-fly' ? <PregnancyFlyCheck /> : <BagFeeCalc boxed />;
  }
}

/** A bar chart, one or two bars an item, with the numbers at the end. */
function Bars({ block }: { block: Extract<LearnBlock, { kind: 'bars' }> }) {
  const theme = useTheme();
  const max = Math.max(...block.items.map((it) => Math.max(it.value, it.second ?? 0)), 1);
  // Money keeps cents as two digits ($27.50, not $27.5).
  const num = (v: number) => `${block.unit ?? ''}${block.unit === '$' && v % 1 ? v.toFixed(2) : v}${block.suffix ?? ''}`;
  const SECOND = '#4C7DD9';
  return (
    <View style={{ gap: Spacing.two }}>
      {block.legend ? (
        <View style={styles.legend}>
          {block.legend.map((l, i) => (
            <View key={l} style={styles.legendItem}>
              <View style={[styles.swatch, { backgroundColor: i === 0 ? Accent : SECOND }]} />
              <ThemedText type="small" themeColor="textSecondary">
                {l}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
      {block.items.map((it) => (
        <View key={it.label} style={styles.barRow}>
          <View style={styles.barName}>
            {it.href ? (
              <Link href={it.href as Href}>
                <ThemedText type="small" numberOfLines={1} style={{ color: Accent }}>
                  {it.label}
                </ThemedText>
              </Link>
            ) : (
              <ThemedText type="small" numberOfLines={1}>
                {it.label}
              </ThemedText>
            )}
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            {[it.value, ...(it.second !== undefined ? [it.second] : [])].map((v, i) => (
              <View key={i} style={styles.barLine}>
                <View style={[styles.barTrack, { backgroundColor: theme.backgroundElement }]}>
                  <View style={[styles.bar, { width: `${Math.max(4, (v / max) * 100)}%`, backgroundColor: i === 0 ? Accent : SECOND }]} />
                </View>
                <ThemedText type="smallBold" style={styles.barNum}>
                  {num(v)}
                </ThemedText>
              </View>
            ))}
          </View>
        </View>
      ))}
      {block.note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {block.note}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Cards we cover that give a free checked bag on their airline, with who the bag covers. */
function FreeBagCards() {
  const rows = Object.entries(CARD_TRIP_PERKS).flatMap(([id, p]) => {
    if (!p.freeBag) return [];
    const card = CARDS.find((c) => c.id === id);
    const airline = airlineInfo(p.freeBag.airline);
    if (!card) return [];
    const name = cardGuide(id) ? `[${cardName(card)}](${cardGuideHref(id)})` : cardName(card);
    const air = airline ? `[${airline.name}](${airlineHref(airline.code)})` : p.freeBag.airline;
    const text = p.freeBag.text.charAt(0).toUpperCase() + p.freeBag.text.slice(1);
    return [[name, air, text]];
  });
  return <InfoTable head={['Card', 'Airline', 'Free bags']} rows={rows} note={`From our card guides, checked ${PERKS_CHECKED}. The cardholder usually has to be on the booking, and the bag is free on the airline’s own flights only.`} />;
}

/** (cash − fees) ÷ points, worked through once with round numbers. */
function Formula() {
  const theme = useTheme();
  const part = (big: string, small: string, accent?: boolean) => (
    <View style={[styles.term, { backgroundColor: accent ? Accent : theme.backgroundElement }]}>
      <ThemedText style={[styles.termBig, accent && { color: '#ffffff' }]}>{big}</ThemedText>
      <ThemedText type="small" themeColor={accent ? undefined : 'textSecondary'} style={accent ? { color: '#ffffff' } : undefined}>
        {small}
      </ThemedText>
    </View>
  );
  const op = (s: string) => <ThemedText style={styles.op}>{s}</ThemedText>;
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.formula}>
        {op('(')}
        {part('$600', 'cash price')}
        {op('−')}
        {part('$50', 'fees on the award')}
        {op(')')}
        {op('÷')}
        {part('40,000', 'points')}
        {op('=')}
        {part('1.4¢', 'a point', true)}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        An example with round numbers. Our calculator does the sum for any award.
      </ThemedText>
    </View>
  );
}

const KIND_ORDER: { kind: RewardsKind; label: string }[] = [
  { kind: 'card', label: 'Card points' },
  { kind: 'airline', label: 'Airline miles' },
  { kind: 'hotel', label: 'Hotel points' },
];

/** Our cents-a-point value for each program, as bars, grouped by kind. Live from points.ts. */
function ValueBars() {
  const theme = useTheme();
  const max = Math.max(...Object.values(POINT_VALUES));
  return (
    <View style={{ gap: Spacing.four }}>
      {KIND_ORDER.map(({ kind, label }) => {
        const list = rewardsPrograms(kind)
          .filter((r) => POINT_VALUES[r.id] !== undefined)
          .sort((a, b) => POINT_VALUES[b.id] - POINT_VALUES[a.id]);
        if (!list.length) return null;
        return (
          <View key={kind} style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold" themeColor="textSecondary" style={styles.groupTitle}>
              {label}
            </ThemedText>
            {list.map((r) => {
              const c = POINT_VALUES[r.id];
              return (
                <View key={r.id} style={styles.barRow}>
                  <Link href={rewardsHref(r.id) as Href} style={styles.barName}>
                    <ThemedText type="small" numberOfLines={1}>
                      {fullName(r)}
                    </ThemedText>
                  </Link>
                  <View style={[styles.barTrack, { backgroundColor: theme.backgroundElement }]}>
                    <View style={[styles.bar, { width: `${Math.max(6, (c / max) * 100)}%`, backgroundColor: kind === 'card' ? Accent : kind === 'airline' ? '#4C7DD9' : '#B07CD8' }]} />
                  </View>
                  <ThemedText type="smallBold" style={styles.barValue}>
                    {centsLabel(c)}
                  </ThemedText>
                </View>
              );
            })}
          </View>
        );
      })}
      <ThemedText type="small" themeColor="textSecondary">
        Our own estimates, checked December 2026. Points used for cash back or gift cards are usually worth less; a great business class award can be worth far more.
      </ThemedText>
    </View>
  );
}

const SHORT: Record<string, string> = {
  'amex-mr': 'Amex',
  'chase-ur': 'Chase',
  'capital-one-miles': 'Capital One',
  'citi-ty': 'Citi',
  'bilt-points': 'Bilt',
};

/**
 * Which card points move to each airline and hotel we have a guide for, and at what rate, from the card
 * programs' transfer lists. Partners most banks share come first.
 */
function TransferPartners() {
  const theme = useTheme();
  const cards = rewardsPrograms('card');
  const partners = [...rewardsPrograms('airline'), ...rewardsPrograms('hotel')]
    .map((p) => ({
      p,
      from: cards.flatMap((c) => {
        const t = (c.transfers ?? []).find((x) => x.to === p.id);
        return t ? [{ card: c, ratio: t.ratio.split(' ')[0] }] : [];
      }),
    }))
    .filter((x) => x.from.length)
    .sort((a, b) => b.from.length - a.from.length);
  return (
    <View style={[styles.matrix, { borderColor: theme.backgroundSelected }]}>
      {partners.map(({ p, from }, i) => (
        <View key={p.id} style={[styles.partnerRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected }]}>
          <Link href={rewardsHref(p.id) as Href} style={styles.partnerName}>
            <ThemedText type="smallBold" style={{ fontSize: 15, color: Accent }}>
              {fullName(p)}
            </ThemedText>
          </Link>
          <View style={styles.pills}>
            {from.map(({ card, ratio }) => (
              <View key={card.id} style={[styles.pill, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small" style={{ fontSize: 13, lineHeight: 18 }}>
                  {SHORT[card.id] ?? card.name}
                  <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13, lineHeight: 18 }}>
                    {` ${ratio}`}
                  </ThemedText>
                </ThemedText>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  formula: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  term: { borderRadius: 12, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, alignItems: 'center' },
  termBig: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  op: { fontSize: 22, lineHeight: 28, fontWeight: '300' },
  groupTitle: { fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  barName: { width: '38%', maxWidth: 190 },
  barTrack: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  bar: { height: 10, borderRadius: 5 },
  barValue: { width: 40, textAlign: 'right' },
  barLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  barNum: { width: 56, textAlign: 'right' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  matrix: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, overflow: 'hidden' },
  partnerRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three, rowGap: Spacing.two, padding: Spacing.three },
  partnerName: { width: 210, flexShrink: 1 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1, minWidth: 180 },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
});
