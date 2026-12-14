import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { airlineLogoUrl } from '@/lib/airlines';
import { AWARD_TOOLS, openExternal } from '@/lib/award-ideas';
import { formatDay } from '@/lib/dates';
import { flightDealItems, money } from '@/lib/deals';
import { centsLabel } from '@/lib/points';
import { bookPaths, dealValue, foundAgo, pointsText, seatsText, type PointsDeal } from '@/lib/points-deals';
import { fullName, rewardsById, rewardsHref, rewardsMark } from '@/lib/rewards';
import type { Wallet } from '@/lib/wallet';

import { DealCard } from './deal-card';
import { flightSave } from './flight-deal-card';
import { ThemedText } from './themed-text';
import { MarkLogo } from './wallet-ui';

const VERDICT: Record<string, { label: string; color: string }> = {
  great: { label: 'Great value', color: '#0B7A5C' },
  good: { label: 'Good value', color: Accent },
  fair: { label: 'Fair value', color: '#8A6D1F' },
  poor: { label: 'Cash is better', color: '#B42318' },
};

/**
 * An award fare as a card, the same shape as a cash deal: the photo, where to, points + taxes, airline
 * and cabin, an example date. Then what makes it worth acting on: when the seats were found and how many
 * are left, what each point is worth against the cash fare, and how you'd book it with your own Wallet
 * ("Amex → Flying Club (1:1)"), else the program it books through. Find seats opens an award search tool.
 */
export function PointsDealCard({ deal: d, wallet, sample }: { deal: PointsDeal; wallet?: Wallet | null; sample?: boolean }) {
  const p = rewardsById(d.pointsProgram);
  const stops = d.stops === 0 ? 'Nonstop' : d.stops === 1 ? '1 stop' : `${d.stops} stops`;
  const when = d.return ? `${formatDay(d.depart)} to ${formatDay(d.return)}` : formatDay(d.depart);
  const tool = AWARD_TOOLS[0];
  const value = dealValue(d);
  const verdict = value ? VERDICT[value.verdict] : undefined;
  const path = bookPaths(d.pointsProgram, wallet)[0];
  const enough = path?.have !== undefined ? path.have >= d.points : undefined;
  const lowSeats = d.seats <= 2;
  return (
    <DealCard
      id={d.id}
      photoOf={d.toCity}
      photoFallback={`${d.toCity}, ${d.country}`}
      kicker={`${d.from} → ${d.to}`}
      badge={sample ? 'Sample' : undefined}
      title={d.toCity}
      price={pointsText(d.points)}
      priceNote={`+ ${money(d.price)} fees`}
      facts={[`${d.airline} · ${d.cabin} · ${stops}`, `${d.return ? 'Round trip' : 'One way'} · e.g. ${when}`]}
      logo={d.airlineCode ? airlineLogoUrl(d.airlineCode) : undefined}
      extra={
        <View style={styles.extra}>
          <View style={styles.line}>
            <ThemedText type="small" themeColor="textSecondary">
              {foundAgo(d.foundAt)}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              ·
            </ThemedText>
            <ThemedText type="small" style={lowSeats ? { color: '#B42318', fontWeight: '600' } : undefined} themeColor={lowSeats ? undefined : 'textSecondary'}>
              {seatsText(d.seats)}
            </ThemedText>
          </View>
          {value && verdict ? (
            <View style={styles.line}>
              <ThemedText type="small" style={{ color: verdict.color, fontWeight: '700' }}>
                {`${centsLabel(value.cents)} a point`}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {`· ${verdict.label} vs ${money(d.cash)} cash`}
              </ThemedText>
            </View>
          ) : null}
          {p ? (
            <Link href={rewardsHref(p.id)}>
              <View style={styles.line}>
                <MarkLogo mark={rewardsMark(p)} size={18} />
                <ThemedText type="small" themeColor={path ? 'text' : 'textSecondary'} numberOfLines={1} style={path ? { fontWeight: '600' } : undefined}>
                  {path ? path.label : `Book with ${fullName(p)}`}
                </ThemedText>
                {enough !== undefined ? (
                  <ThemedText type="small" style={{ color: enough ? '#0B7A5C' : '#8A6D1F' }} numberOfLines={1}>
                    {enough ? '· ✓ Enough' : `· ${(d.points - (path!.have ?? 0)).toLocaleString('en-US')} short`}
                  </ThemedText>
                ) : null}
              </View>
            </Link>
          ) : null}
        </View>
      }
      book={tool ? { label: 'Find seats', onPress: () => openExternal(tool.url) } : undefined}
      tripTitle={`${d.toCity} trip`}
      items={flightDealItems(d)}
      save={flightSave(d)}
    />
  );
}

const styles = StyleSheet.create({
  extra: { gap: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
});
