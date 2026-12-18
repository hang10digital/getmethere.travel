import { Image } from '@/components/image';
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

/** How you'd book it from your Wallet ("Chase → Aeroplan · ✓ Enough"), else the program it books through. */
function BookLine({ d, wallet, quiet }: { d: PointsDeal; wallet?: Wallet | null; /** Grey text, no bold (List rows). */ quiet?: boolean }) {
  const p = rewardsById(d.pointsProgram);
  if (!p) return null;
  const path = bookPaths(d.pointsProgram, wallet)[0];
  const enough = path?.have !== undefined ? path.have >= d.points : undefined;
  return (
    <Link href={rewardsHref(p.id)} style={quiet ? { minWidth: 0, maxWidth: '100%' } : undefined}>
      <View style={[styles.line, quiet && { flexWrap: 'nowrap', minWidth: 0 }]}>
        <MarkLogo mark={rewardsMark(p)} size={18} />
        <ThemedText type="small" themeColor={path && !quiet ? 'text' : 'textSecondary'} numberOfLines={1} style={path && !quiet ? { fontWeight: '600', flexShrink: 1 } : { flexShrink: 1 }}>
          {path ? path.label : fullName(p)}
        </ThemedText>
        {enough !== undefined ? (
          <ThemedText type="small" style={quiet ? { flexShrink: 0 } : { color: enough ? '#0B7A5C' : '#8A6D1F' }} themeColor={quiet ? 'textSecondary' : undefined} numberOfLines={1}>
            {quiet ? (enough ? '✓' : `· ${Math.max(1, Math.round((d.points - (path!.have ?? 0)) / 1000))}k short`) : enough ? '✓ Enough' : `${Math.max(1, Math.round((d.points - (path!.have ?? 0)) / 1000))}k short`}
          </ThemedText>
        ) : null}
      </View>
    </Link>
  );
}

/** "Found 9h ago · Last seat": grey, with red only for the last one or two seats. `short` drops "Found". */
function Freshness({ d, short }: { d: PointsDeal; short?: boolean }) {
  const low = d.seats <= 2;
  if (short && !low) {
    return (
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 0 }}>
        {ago(d.foundAt)}
      </ThemedText>
    );
  }
  const seats = d.seats === 1 ? 'Last seat' : low ? '2 seats left' : d.seats >= 9 ? '9+ seats' : `${d.seats} seats`;
  return (
    <View style={[styles.line, { flexWrap: 'nowrap', flexShrink: 0 }]}>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {`${short ? ago(d.foundAt) : foundAgo(d.foundAt)} ·`}
      </ThemedText>
      <ThemedText type="small" numberOfLines={1} themeColor={low ? undefined : 'textSecondary'} style={low ? { color: '#C4320A', fontWeight: '600' } : undefined}>
        {seats}
      </ThemedText>
    </View>
  );
}

/** "13¢/pt · Great" as quiet coloured text, for List rows. */
function RowValue({ d }: { d: PointsDeal }) {
  const value = dealValue(d);
  const verdict = value ? VERDICT[value.verdict] : undefined;
  if (!value || !verdict) return null;
  return (
    <ThemedText type="small" style={{ color: verdict.color, fontWeight: '600' }} accessibilityLabel={`${centsLabel(value.cents)} a point against ${money(d.cash)} cash: ${verdict.label}`}>
      {`${centsLabel(value.cents)}/pt · ${verdict.label}`}
    </ThemedText>
  );
}

const findSeats = () => {
  const tool = AWARD_TOOLS[0];
  if (tool) openExternal(tool.url);
};

/**
 * An award fare as a card, the same shape as a cash deal, with nothing on the photo but the +. Under it,
 * two balanced columns: city, route and date, airline · cabin · stops and your Wallet path on the left;
 * points, fees, value per point (in its verdict colour) and freshness/seats on the right. Find seats sits
 * bottom left and Plan this trip bottom right.
 */
export function PointsDealCard({ deal: d, wallet, sample }: { deal: PointsDeal; wallet?: Wallet | null; sample?: boolean }) {
  const logo = d.airlineCode ? airlineLogoUrl(d.airlineCode) : undefined;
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
      rows={
        <>
          <View style={styles.cardRow}>
            <View style={[styles.line, { flexShrink: 1 }]}>
              {logo ? <Image source={{ uri: logo }} style={styles.smallLogo} contentFit="contain" accessibilityIgnoresInvertColors /> : null}
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
                {`${d.airline} · ${d.cabin} · ${stopsText(d.stops)}`}
              </ThemedText>
            </View>
            <RowValue d={d} />
          </View>
          <View style={styles.cardRow}>
            <View style={{ flexShrink: 1, minWidth: 0, overflow: 'hidden' }}>
              <BookLine d={d} wallet={wallet} quiet />
            </View>
            <Freshness d={d} short />
          </View>
        </>
      }
      spreadActions
      book={AWARD_TOOLS[0] ? { label: 'Find seats', onPress: findSeats } : undefined}
      tripTitle={`${d.toCity} trip`}
      items={flightDealItems(d)}
      save={flightSave(d)}
    />
  );
}

/**
 * The same award as one compact row, like a flight search result: airline, where and when; your Wallet
 * path and when the seats were found in quiet grey (red only for the last 1–2 seats); then points, fees and
 * the value per point in its verdict colour, and Find seats. No pills, so the row stays calm. Rows wrap onto more lines on phones.
 */
export function PointsDealRow({ deal: d, wallet, sample }: { deal: PointsDeal; wallet?: Wallet | null; sample?: boolean }) {
  const theme = useTheme();
  const look = useButtonStyle('primary', 'sm');
  return (
    <View style={[styles.row, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.who}>
        {d.airlineCode ? <Image source={{ uri: airlineLogoUrl(d.airlineCode) }} alt={`${d.airline} logo`} style={styles.logo} contentFit="contain" accessibilityIgnoresInvertColors /> : <View style={styles.logo} />}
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
        <BookLine d={d} wallet={wallet} quiet />
        <Freshness d={d} />
      </View>
      <View style={styles.end}>
        <View style={{ alignItems: 'flex-end' }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            {pointsText(d.points)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {`+ ${money(d.price)} fees`}
          </ThemedText>
          <RowValue d={d} />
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
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  smallLogo: { width: 16, height: 16, borderRadius: 3 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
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
  end: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginLeft: 'auto' },
});
