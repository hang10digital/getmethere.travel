import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { airlineLogoUrl } from '@/lib/airlines';
import { AWARD_TOOLS, openExternal } from '@/lib/award-ideas';
import { formatDay } from '@/lib/dates';
import { flightDealItems, money, type FlightDeal } from '@/lib/deals';
import { pointsText } from '@/lib/points-deals';
import { fullName, rewardsById, rewardsHref, rewardsMark } from '@/lib/rewards';

import { DealCard } from './deal-card';
import { flightSave } from './flight-deal-card';
import { ThemedText } from './themed-text';
import { MarkLogo } from './wallet-ui';

/**
 * An award fare as a card, the same shape as a cash deal: the photo, where to, points + taxes, airline
 * and cabin, an example date, and the program it books through. Find seats opens an award search tool;
 * Save to a trip keeps a snapshot like a cash fare does.
 */
export function PointsDealCard({ deal: d, sample }: { deal: FlightDeal & { window?: string }; sample?: boolean }) {
  const p = rewardsById(d.pointsProgram);
  const stops = d.stops === 0 ? 'Nonstop' : d.stops === 1 ? '1 stop' : `${d.stops} stops`;
  const when = d.return ? `${formatDay(d.depart)} to ${formatDay(d.return)}` : formatDay(d.depart);
  const tool = AWARD_TOOLS[0];
  return (
    <DealCard
      id={d.id}
      photoOf={d.toCity}
      photoFallback={`${d.toCity}, ${d.country}`}
      kicker={`${d.from} → ${d.to}`}
      badge={sample ? 'Sample' : undefined}
      title={d.toCity}
      price={pointsText(d.points ?? 0)}
      priceNote={`+ ${money(d.price)} fees`}
      facts={[`${d.airline} · ${d.cabin} · ${stops}`, `${d.return ? 'Round trip' : 'One way'} · e.g. ${when}`]}
      logo={d.airlineCode ? airlineLogoUrl(d.airlineCode) : undefined}
      extra={
        p ? (
          <Link href={rewardsHref(p.id)}>
            <View style={styles.program}>
              <MarkLogo mark={rewardsMark(p)} size={18} />
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {`Book with ${fullName(p)}`}
              </ThemedText>
            </View>
          </Link>
        ) : undefined
      }
      book={tool ? { label: 'Find seats', onPress: () => openExternal(tool.url) } : undefined}
      tripTitle={`${d.toCity} trip`}
      items={flightDealItems(d)}
      save={flightSave(d)}
    />
  );
}

const styles = StyleSheet.create({
  program: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
