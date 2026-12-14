import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineLogoUrl } from '@/lib/airlines';
import { AWARD_TOOLS, openExternal } from '@/lib/award-ideas';
import { flightDealItems, money } from '@/lib/deals';
import { centsLabel } from '@/lib/points';
import { bookPaths, dealValue, foundAgo, pointsText, type PointsDeal } from '@/lib/points-deals';
import { fullName, rewardsById, rewardsHref, rewardsMark } from '@/lib/rewards';
import type { Wallet } from '@/lib/wallet';

import { DealCard } from './deal-card';
import { flightSave } from './flight-deal-card';
import { ThemedText } from './themed-text';
import { useButtonStyle } from './ui';
import { MarkLogo } from './wallet-ui';

const VERDICT: Record<string, { label: string; color: string }> = {
  great: { label: 'Great', color: '#0B7A5C' },
  good: { label: 'Good', color: Accent },
  fair: { label: 'Fair', color: '#8A6D1F' },
  poor: { label: 'Pay cash', color: '#B42318' },
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "May 13". */
const shortDay = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;
const stopsText = (n: number) => (n === 0 ? 'Nonstop' : n === 1 ? '1 stop' : `${n} stops`);
/** "SAN → NRT" one way, "SAN ⇄ CDG" round trip. */
const route = (d: PointsDeal) => `${d.from} ${d.return ? '⇄' : '→'} ${d.to}`;
/** "May 13" one way, "Feb 27 – Mar 6" round trip. */
const dates = (d: PointsDeal) => (d.return ? `${shortDay(d.depart)} – ${shortDay(d.return)}` : shortDay(d.depart));
/** "3h ago" from "Found 3h ago". */
const ago = (iso: string) => foundAgo(iso).replace(/^Found /, '');

/** A small filled pill with white text. */
function Pill({ text, color, label }: { text: string; color: string; label?: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: color }]} accessibilityLabel={label}>
      <ThemedText style={styles.pillText} numberOfLines={1}>
        {text}
      </ThemedText>
    </View>
  );
}

/** Value per point (against the cash fare), seats left and how fresh the seats are, as pills. */
function DealPills({ d }: { d: PointsDeal }) {
  const value = dealValue(d);
  const verdict = value ? VERDICT[value.verdict] : undefined;
  const low = d.seats <= 2;
  return (
    <>
      {value && verdict ? (
        <Pill text={`${centsLabel(value.cents)}/pt · ${verdict.label}`} color={verdict.color} label={`${centsLabel(value.cents)} a point against ${money(d.cash)} cash: ${verdict.label}`} />
      ) : null}
      <Pill text={d.seats >= 9 ? '9+ seats' : d.seats === 1 ? 'Last seat' : `${d.seats} left`} color={low ? '#C4320A' : 'rgba(0,0,0,0.6)'} />
      <Pill text={`🕒 ${ago(d.foundAt)}`} color="rgba(0,0,0,0.6)" label={foundAgo(d.foundAt)} />
    </>
  );
}

/** How you'd book it from your Wallet ("Chase → Aeroplan · ✓ Enough"), else the program it books through. */
function BookLine({ d, wallet }: { d: PointsDeal; wallet?: Wallet | null }) {
  const p = rewardsById(d.pointsProgram);
  if (!p) return null;
  const path = bookPaths(d.pointsProgram, wallet)[0];
  const enough = path?.have !== undefined ? path.have >= d.points : undefined;
  return (
    <Link href={rewardsHref(p.id)}>
      <View style={styles.line}>
        <MarkLogo mark={rewardsMark(p)} size={18} />
        <ThemedText type="small" themeColor={path ? 'text' : 'textSecondary'} numberOfLines={1} style={path ? { fontWeight: '600', flexShrink: 1 } : { flexShrink: 1 }}>
          {path ? path.label : fullName(p)}
        </ThemedText>
        {enough !== undefined ? (
          <ThemedText type="small" style={{ color: enough ? '#0B7A5C' : '#8A6D1F' }} numberOfLines={1}>
            {enough ? '✓ Enough' : `${Math.max(1, Math.round((d.points - (path!.have ?? 0)) / 1000))}k short`}
          </ThemedText>
        ) : null}
      </View>
    </Link>
  );
}

const findSeats = () => {
  const tool = AWARD_TOOLS[0];
  if (tool) openExternal(tool.url);
};

/**
 * An award fare as a card, the same shape as a cash deal. The photo carries the quick reads as pills
 * (value per point against the cash fare, seats left, when they were found); under it only the city and
 * points, the route and dates, airline · cabin · stops, and how you'd book it from your Wallet.
 */
export function PointsDealCard({ deal: d, wallet, sample }: { deal: PointsDeal; wallet?: Wallet | null; sample?: boolean }) {
  return (
    <DealCard
      id={d.id}
      photoOf={d.toCity}
      photoFallback={`${d.toCity}, ${d.country}`}
      kicker={`${route(d)} · ${dates(d)}`}
      badge={sample ? 'Sample' : undefined}
      title={d.toCity}
      price={pointsText(d.points)}
      priceNote={`+ ${money(d.price)} fees`}
      facts={[`${d.airline} · ${d.cabin} · ${stopsText(d.stops)}`]}
      logo={d.airlineCode ? airlineLogoUrl(d.airlineCode) : undefined}
      photoBadges={<DealPills d={d} />}
      extra={<BookLine d={d} wallet={wallet} />}
      book={AWARD_TOOLS[0] ? { label: 'Find seats', onPress: findSeats } : undefined}
      tripTitle={`${d.toCity} trip`}
      items={flightDealItems(d)}
      save={flightSave(d)}
    />
  );
}

/**
 * The same award as one compact row, like a flight search result: airline, where and when, the pills,
 * your Wallet path, points + fees, and Find seats. Rows wrap onto more lines on phones.
 */
export function PointsDealRow({ deal: d, wallet, sample }: { deal: PointsDeal; wallet?: Wallet | null; sample?: boolean }) {
  const theme = useTheme();
  const look = useButtonStyle('primary', 'sm');
  return (
    <View style={[styles.row, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.who}>
        {d.airlineCode ? <Image source={{ uri: airlineLogoUrl(d.airlineCode) }} style={styles.logo} contentFit="contain" accessibilityIgnoresInvertColors /> : <View style={styles.logo} />}
        <View style={{ flex: 1, gap: 1 }}>
          <View style={styles.line}>
            <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={1}>
              {d.toCity}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {`${route(d)} · ${dates(d)}${sample ? ' · Sample' : ''}`}
            </ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {`${d.airline} · ${d.cabin} · ${stopsText(d.stops)}`}
          </ThemedText>
        </View>
      </View>
      <View style={styles.middle}>
        <View style={styles.pills}>
          <DealPills d={d} />
        </View>
        <BookLine d={d} wallet={wallet} />
      </View>
      <View style={styles.end}>
        <View style={{ alignItems: 'flex-end' }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            {pointsText(d.points)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {`+ ${money(d.price)} fees`}
          </ThemedText>
        </View>
        {AWARD_TOOLS[0] ? (
          <Pressable accessibilityRole="link" onPress={findSeats} style={({ pressed }) => [look.container, pressed && { opacity: 0.8 }]}>
            <ThemedText type="smallBold" style={{ color: look.text }}>
              Find seats ↗
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  pill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { color: '#fff', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.four,
    rowGap: Spacing.two,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 4,
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexGrow: 1, flexBasis: 280, minWidth: 240 },
  logo: { width: 32, height: 32, borderRadius: 6 },
  middle: { gap: 4, flexGrow: 1, flexBasis: 260, minWidth: 220 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  end: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginLeft: 'auto' },
});
