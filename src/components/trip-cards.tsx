import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { LineIcon } from '@/components/line-icon';
import { ThemedText } from '@/components/themed-text';
import { SideCard } from '@/components/trip-overview';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ItemCost } from '@/lib/budget';
import { convert, useRates } from '@/lib/currency';
import { centsLabel, dollars, pointsLabel } from '@/lib/points';
import { rewardsHref } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { PERKS_CHECKED, pointsOrCash, tripPerks, type PointsOrCash } from '@/lib/trip-cards';
import { isBooked } from '@/lib/trip-todos';
import type { ItineraryItem } from '@/lib/types';
import { walletSize } from '@/lib/wallet';

/** A plan's price in US dollars (what our point values are in), or null until rates load. */
function useUsd(cost: ItemCost | undefined): number | null {
  const { rates } = useRates();
  if (!cost) return null;
  if (cost.currency === 'USD') return cost.amount;
  return rates ? convert(rates, cost.amount, cost.currency, 'USD') : null;
}

/** "Use United miles only if the award is under 38,000 a ticket" in plain words, with the Wallet's balance. */
export function pointsOrCashText(r: PointsOrCash): { lead: string; more: string } {
  if (r.portal) {
    const p = r.portal;
    return {
      lead: `Pay cash (${dollars(r.cash)} ${r.per}), or about ${pointsLabel(p.points)} ${p.bank} points ${p.how}.`,
      more: `That gets ${centsLabel(p.cents)} a point; we value them at about ${centsLabel(p.worth)} moved to airline and hotel partners, so cash usually wins.`,
    };
  }
  const via = r.path?.includes('→') ? ` (${r.path})` : '';
  const have =
    r.have !== undefined ? ` You have ${pointsLabel(r.have)}${via}${r.have >= r.breakEven ? ' ✓' : ''}.` : r.path ? ` ${r.path}.` : '';
  const typical = r.typical
    ? ` A standard room here usually costs about ${pointsLabel(r.typical)}, so ${r.typical > r.breakEven ? 'cash is usually the better deal' : 'points are usually the better deal'}.`
    : '';
  return {
    lead: `Use ${r.programName} ${r.unit} only if it costs under ${pointsLabel(r.breakEven)} ${r.per} (plus taxes); above that, pay the ${dollars(r.cash)}${r.per === 'a night' ? ' a night' : ''}.`,
    more: `${typical}${have}`.trim(),
  };
}

/** The opened plan's "Points or cash" line, for planners who can see its price. Nothing for booked plans. */
export function PlanPointsOrCash({ item, cost, people = 1 }: { item: ItineraryItem; cost?: ItemCost; people?: number }) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const usd = useUsd(cost);
  if (!wallet || !walletSize(wallet) || isBooked(item) || item.details.paidWith) return null;
  const r = pointsOrCash(item, cost, usd, wallet, people);
  if (!r) return null;
  const t = pointsOrCashText(r);
  return (
    <View style={[styles.poc, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '700' }}>
        Points or cash?
      </ThemedText>
      <ThemedText type="small">{t.lead}</ThemedText>
      {t.more ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t.more}
        </ThemedText>
      ) : null}
      {!r.portal ? (
        <Pressable onPress={() => router.push(rewardsHref(r.program) as Href)} accessibilityRole="link" hitSlop={6} style={{ alignSelf: 'flex-start' }}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            {r.programName} guide →
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * "Your cards on this trip": a side card for the person looking at it, from their own Wallet (nobody else
 * on the trip sees it). Shows only what applies to this trip; with an empty Wallet, one line pointing there.
 */
export function TripCardsCard({
  items,
  abroad,
  costFor,
  people,
}: {
  items: ItineraryItem[];
  abroad: boolean;
  /** Planners see prices, so they also get points or cash for unbooked flights and stays. */
  costFor?: (itemId: string) => ItemCost | undefined;
  people: number;
}) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const { rates } = useRates();
  const travels = items.some((i) => (i.category === 'travel' && i.subtype === 'flight') || i.category === 'stay');
  if (!travels) return null;

  if (!wallet || !walletSize(wallet))
    return (
      <SideCard id="cards" title="Your cards on this trip">
        <Pressable onPress={() => router.push('/settings/wallet' as Href)} accessibilityRole="link" style={styles.row}>
          <LineIcon name="wallet" color={theme.textSecondary} size={16} />
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
            Add your cards and loyalty programs to Wallet to see lounges, free bags, delay cover and points or cash for this trip.{' '}
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              Open Wallet →
            </ThemedText>
          </ThemedText>
        </Pressable>
      </SideCard>
    );

  const perks = tripPerks(items, wallet, abroad);
  const usdOf = (c: ItemCost) => (c.currency === 'USD' ? c.amount : rates ? convert(rates, c.amount, c.currency, 'USD') : null);
  const choices = costFor
    ? items
        .filter((i) => !isBooked(i))
        .map((i) => {
          const c = costFor(i.id);
          return { item: i, r: c ? pointsOrCash(i, c, usdOf(c), wallet, people) : null };
        })
        .filter((x): x is { item: ItineraryItem; r: PointsOrCash } => !!x.r && !x.r.portal)
        .slice(0, 4)
    : [];
  if (!perks.length && !choices.length) return null;

  return (
    <SideCard id="cards" title="Your cards on this trip">
      <View style={{ gap: Spacing.three }}>
        {perks.map((p) => (
          <Pressable
            key={p.key}
            disabled={!p.href && !p.airport}
            onPress={() =>
              p.airport ? router.push({ pathname: '/flights/lounges', params: { airport: p.airport } }) : router.push(p.href as Href)
            }
            accessibilityRole={p.href || p.airport ? 'link' : undefined}
            style={styles.row}>
            <LineIcon name={p.icon} color={theme.textSecondary} size={16} />
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText type="smallBold">{p.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {p.text}
              </ThemedText>
            </View>
          </Pressable>
        ))}
        {choices.length ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">Points or cash</ThemedText>
            {choices.map(({ item, r }) => (
              <ThemedText key={item.id} type="small" themeColor="textSecondary">
                <ThemedText type="small">{planName(item)}: </ThemedText>
                points if under {pointsLabel(r.breakEven)} {r.programName} {r.unit} {r.per}
                {r.have !== undefined ? ` (you have ${pointsLabel(r.have)}${r.path?.includes('→') ? ` via ${r.path.split(' → ')[0]}` : ''})` : ''}
              </ThemedText>
            ))}
          </View>
        ) : null}
        <View style={[styles.foot, { borderColor: theme.backgroundSelected }]}>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, flex: 1 }}>
            Only you see this. Card cover checked {PERKS_CHECKED}; check your card’s benefit guide before you count on it.
          </ThemedText>
          <Pressable onPress={() => router.push('/settings/wallet' as Href)} accessibilityRole="link" hitSlop={6}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              Wallet →
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </SideCard>
  );
}

const planName = (i: ItineraryItem) =>
  i.category === 'travel' && i.details.from && i.details.to ? `${i.details.fromCode ?? i.details.from} → ${i.details.toCode ?? i.details.to}` : (i.details.placeName || i.title).trim();

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  foot: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two, borderTopWidth: 1, paddingTop: Spacing.two },
  poc: { borderRadius: 12, padding: Spacing.two + 2, gap: 4 },
});
