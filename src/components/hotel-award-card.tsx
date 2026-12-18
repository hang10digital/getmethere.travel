import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { openExternal } from '@/lib/award-ideas';
import {
  centsPerPoint,
  chartRange,
  HYATT_CHART,
  HYATT_LEVELS,
  pricingOf,
  PROGRAM_PRICING,
  STAY_VERDICT,
  stayVerdict,
  type AwardStay,
} from '@/lib/award-stays';
import { citySlug, cityKeyOf, placeId, placeKeyOf } from '@/lib/discover';
import { stayBooking } from '@/lib/place-booking';
import { centsLabel, pointsLabel } from '@/lib/points';
import { bookPaths } from '@/lib/points-deals';
import { rewardsById, rewardsHref, rewardsMark, type RewardsProgram } from '@/lib/rewards';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import { statusIn, type Wallet } from '@/lib/wallet';

import { HeartButton } from './heart-button';
import { HoverHint } from './hover-hint';
import { LineIcon, type LineIconName } from './line-icon';
import { Photo, standInFor } from './place-card';
import { AddToTripButton } from './save-to-trip';
import { ThemedText } from './themed-text';
import { useButtonStyle } from './ui';
import { MarkLogo } from './wallet-ui';

/** "25k", "7.5k", "110k". */
export const kLabel = (n: number) => (n >= 1000 ? `${Number((n / 1000).toFixed(n % 1000 ? 1 : 0))}k` : `${n}`);

/** Whether the program's longer-stay perk applies to this traveller: Hilton needs status, IHG a card we don't track. */
export function perkFor(s: AwardStay, wallet?: Wallet | null): { text: string; needs: string; yours: boolean } | null {
  const p = PROGRAM_PRICING[s.program];
  if (!p?.perk) return null;
  const status = wallet ? statusIn(wallet, s.program) : undefined;
  const yours = s.program === 'marriott' ? !!status : s.program === 'hilton' ? !!status && status !== 'member' : false;
  return { text: p.perk, needs: p.perkNeeds ?? '', yours };
}

/** The quiet facts as small icon badges: how it's priced (Hyatt category and range), longer-stay perk, all-inclusive. */
function StayBadges({ s, wallet }: { s: AwardStay; wallet?: Wallet | null }) {
  const range = chartRange(s);
  const pricing = pricingOf(s);
  const perk = perkFor(s, wallet);
  return (
    <View style={styles.badges}>
      {pricing === 'chart' && range ? (
        <Badge icon="table" text={`Cat ${s.category} · ${kLabel(range[0])}–${kLabel(range[1])}`} hint={`World of Hyatt category ${s.category}: ${pointsLabel(range[0])} to ${pointsLabel(range[1])} points a night, by date`} />
      ) : pricing === 'fixed' ? (
        <Badge icon="tag" text="Fixed value" hint="ALL Accor: 2,000 points take €40 off the cash rate, any hotel, any date" />
      ) : (
        <Badge icon="trending" text="Dynamic" hint="No award chart: the points price follows the cash rate, so check your dates" />
      )}
      {perk ? <Badge icon="gift" text={perk.yours ? `${perk.text} ✓` : perk.text} hint={perk.yours ? `${perk.text}: your status qualifies` : `${perk.text}: ${perk.needs}`} accent /> : null}
      {s.allInclusive ? <Badge icon="utensils" text="All-inclusive" hint="Meals and drinks included in the points price" /> : null}
    </View>
  );
}

function Badge({ icon, text, hint, accent }: { icon: LineIconName; text: string; hint: string; accent?: boolean }) {
  const theme = useTheme();
  const color = accent ? Accent : theme.textSecondary;
  return (
    <HoverHint label={hint} style={[styles.badge, { backgroundColor: accent ? AccentTint : theme.backgroundElement }]}>
      <LineIcon name={icon} color={color} size={13} />
      <ThemedText style={[styles.badgeText, { color }]} numberOfLines={1}>
        {text}
      </ThemedText>
    </HoverHint>
  );
}

/** "● 1.7¢ a point · Good value", against what the program's points are usually worth. */
function ValueLine({ s }: { s: AwardStay }) {
  const v = STAY_VERDICT[stayVerdict(s)];
  const cents = centsPerPoint(s);
  return (
    <HoverHint label={`About $${pointsLabel(s.cash)} cash a night, so each point is worth ${centsLabel(cents)} here`} style={styles.line}>
      <View style={[styles.dot, { backgroundColor: v.color }]} />
      <ThemedText type="small" style={{ color: v.color, fontWeight: '600' }} numberOfLines={1}>
        {v.label}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
        {`${centsLabel(cents)}/pt vs $${pointsLabel(s.cash)}`}
      </ThemedText>
    </HoverHint>
  );
}

/** How you'd book it from your Wallet ("Chase → World of Hyatt · ✓ Enough"), else the program's name. */
function WalletLine({ s, wallet, p }: { s: AwardStay; wallet?: Wallet | null; p: RewardsProgram }) {
  const path = bookPaths(s.program, wallet)[0];
  const enough = path?.have !== undefined ? path.have >= s.points : undefined;
  return (
    <Link href={rewardsHref(p.id)} asChild>
      <Pressable style={StyleSheet.flatten([styles.line, { minWidth: 0 }])}>
        <MarkLogo mark={rewardsMark(p)} size={18} />
        <ThemedText type="small" themeColor={path ? 'text' : 'textSecondary'} numberOfLines={1} style={path ? { fontWeight: '600', flexShrink: 1 } : { flexShrink: 1 }}>
          {/* "Chase → World of Hyatt": the ratio lives on the program page, so the line stays one line. */}
          {path ? path.label.replace(/ \(.*\)$/, '') : p.name}
        </ThemedText>
        {enough !== undefined ? (
          <ThemedText type="small" style={{ color: enough ? '#0B7A5C' : '#8A6D1F' }} numberOfLines={1}>
            {enough ? '✓ Enough' : `${kLabel(Math.max(1000, Math.round((s.points - (path!.have ?? 0)) / 1000) * 1000))} short`}
          </ThemedText>
        ) : null}
      </Pressable>
    </Link>
  );
}

const stayHref = (s: AwardStay) => ({
  pathname: '/places/[city]/[place]' as const,
  params: { city: citySlug(cityKeyOf(s.metro ?? s.city) ?? s.city), place: placeId(s.name), name: s.name, cat: 'stay', sub: 'hotel', where: s.city },
});
const heartOf = (s: AwardStay) => ({ kind: 'place' as const, key: placeKeyOf(s.name, s.city), name: s.name, category: 'stay' as const, subtype: 'hotel', location: s.city });
const itemsOf = (s: AwardStay) => [{ category: 'stay' as const, subtype: 'hotel', title: s.name, day: null, time: null, details: { location: `${s.city}, ${s.country}` } }];

/** Book with points on the program's own site; Cash prices through our hotel partner. */
function Actions({ s, p, compact }: { s: AwardStay; p: RewardsProgram; compact?: boolean }) {
  const primary = useButtonStyle('primary', 'sm');
  const secondary = useButtonStyle('secondary', 'sm');
  const booking = stayBooking({ name: s.name, where: `${s.city}, ${s.country}`, placeKey: placeKeyOf(s.name, s.city) });
  return (
    <View style={styles.actions}>
      {booking ? (
        <Pressable accessibilityRole="link" onPress={() => openPartner(booking.url, 'hotels')} style={({ pressed }) => [secondary.container, pressed && { opacity: 0.8 }]}>
          <ThemedText type="smallBold" style={{ color: secondary.text }}>
            {compact ? 'Cash' : 'Cash prices'}
          </ThemedText>
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="link" accessibilityLabel={`Book ${s.name} with ${p.name} points`} onPress={() => openExternal(p.site)} style={({ pressed }) => [primary.container, pressed && { opacity: 0.8 }]}>
        <ThemedText type="smallBold" style={{ color: primary.text }}>
          Book with points ↗
        </ThemedText>
      </Pressable>
    </View>
  );
}

/**
 * A hotel award as a card: the photo (with + Add to trip), then name and points, where and the brand,
 * small badges for how it's priced (Hyatt category and range, dynamic, fixed value) and longer-stay
 * perks, a one-line value read against cash, and how you'd book it from your Wallet. The footer keeps the
 * save on the left and the two buttons on the right.
 */
export function HotelAwardCard({ stay: s, wallet, sample }: { stay: AwardStay; wallet?: Wallet | null; sample?: boolean }) {
  const p = rewardsById(s.program);
  const photo = usePlacePhotoFor({ title: s.name, location: s.city, category: 'stay', subtype: 'hotel' });
  if (!p) return null;
  const href = stayHref(s);
  return (
    <View style={styles.card}>
      <View>
        <Link href={href} asChild>
          <Pressable>
            <Photo id={s.id} url={photo?.url} icon="🏨" height={180} standIn={standInFor('stay', 'hotel', s.name)} alt={`${s.name}, ${s.city}`} />
          </Pressable>
        </Link>
        <AddToTripButton items={itemsOf(s)} newTripTitle={`${s.city} trip`} />
      </View>
      <View style={{ gap: 6 }}>
        <View>
          <View style={styles.top}>
            <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16, flexShrink: 1 }}>
              <Link href={href}>{s.name}</Link>
            </ThemedText>
            <ThemedText type="smallBold" style={{ fontSize: 16 }}>
              {pointsLabel(s.points)}
            </ThemedText>
          </View>
          <View style={styles.top}>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
              {[s.city, s.brand, sample ? 'Sample' : ''].filter(Boolean).join(' · ')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              pts a night
            </ThemedText>
          </View>
        </View>
        <StayBadges s={s} wallet={wallet} />
        <ValueLine s={s} />
        <WalletLine s={s} wallet={wallet} p={p} />
      </View>
      <View style={styles.footer}>
        <HeartButton thing={heartOf(s)} look="stat" />
        <Actions s={s} p={p} />
      </View>
    </View>
  );
}

/** The same stay as one compact row: logo, name and where, badges, value, points and the buttons. */
export function HotelAwardRow({ stay: s, wallet, sample }: { stay: AwardStay; wallet?: Wallet | null; sample?: boolean }) {
  const theme = useTheme();
  const p = rewardsById(s.program);
  if (!p) return null;
  return (
    <View style={[styles.row, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.who}>
        <MarkLogo mark={rewardsMark(p)} size={32} />
        <View style={{ flex: 1, gap: 1 }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={1}>
            <Link href={stayHref(s)}>{s.name}</Link>
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[s.city, s.brand, sample ? 'Sample' : ''].filter(Boolean).join(' · ')}
          </ThemedText>
        </View>
      </View>
      <View style={styles.middle}>
        <StayBadges s={s} wallet={wallet} />
        <ValueLine s={s} />
      </View>
      <View style={styles.end}>
        <HeartButton thing={heartOf(s)} look="stat" />
        <View style={{ alignItems: 'flex-end' }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            {pointsLabel(s.points)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            pts a night
          </ThemedText>
        </View>
        <Actions s={s} p={p} compact />
      </View>
    </View>
  );
}

/**
 * One tile per hotel program saying how it prices a free night (chart, dynamic, fixed value), its
 * longer-stay perk, and the traveller's status in it. Opens the program's guide.
 */
export function PricingTile({ p, wallet }: { p: RewardsProgram; wallet?: Wallet | null }) {
  const theme = useTheme();
  const info = PROGRAM_PRICING[p.id];
  const status = wallet ? statusIn(wallet, p.id) : undefined;
  const icon: LineIconName = info?.pricing === 'chart' ? 'table' : info?.pricing === 'fixed' ? 'tag' : 'trending';
  return (
    <Link href={rewardsHref(p.id)} asChild>
      <Pressable style={StyleSheet.flatten([styles.tile, { borderColor: theme.backgroundSelected }])}>
        <View style={styles.line}>
          <MarkLogo mark={rewardsMark(p)} size={28} />
          <View style={{ flex: 1 }}>
            <ThemedText type="smallBold" numberOfLines={1}>
              {p.name}
            </ThemedText>
            {status ? (
              <ThemedText type="small" style={{ color: Accent, fontSize: 12 }} numberOfLines={1}>
                {status === 'member' ? 'Yours' : `Yours · ${status}`}
              </ThemedText>
            ) : null}
          </View>
        </View>
        {info ? (
          <View style={styles.tileLine}>
            <LineIcon name={icon} color={theme.textSecondary} size={14} />
            <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
              {info.how}
            </ThemedText>
          </View>
        ) : null}
        {info?.perk ? (
          <View style={styles.tileLine}>
            <LineIcon name="gift" color={Accent} size={14} />
            <ThemedText type="small" style={{ flex: 1 }}>
              <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                {info.perk}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">{` · ${info.perkNeeds}`}</ThemedText>
            </ThemedText>
          </View>
        ) : null}
      </Pressable>
    </Link>
  );
}

/**
 * World of Hyatt's chart since 20 May 2026 as a small table, categories down, price levels across.
 * The categories on screen (from the stays) are marked, so a card's "Cat 5" is easy to find here.
 */
export function HyattChart({ mark }: { mark: Set<string> }) {
  const theme = useTheme();
  const rows = Object.entries(HYATT_CHART).filter(([c]) => /\d/.test(c));
  const cell = (text: string, opts: { head?: boolean; hit?: boolean; first?: boolean } = {}) => (
    <View style={[styles.cell, opts.first && styles.cellFirst]}>
      <ThemedText type={opts.head || opts.first ? 'smallBold' : 'small'} themeColor={opts.head ? 'textSecondary' : undefined} style={opts.hit ? { color: Accent } : undefined}>
        {text}
      </ThemedText>
    </View>
  );
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={[styles.table, { borderColor: theme.backgroundSelected }]}>
        <View style={[styles.tr, { backgroundColor: theme.backgroundElement }]}>
          {cell('Category', { head: true, first: true })}
          {HYATT_LEVELS.map((l) => (
            <View key={l}>{cell(l, { head: true })}</View>
          ))}
        </View>
        {rows.map(([cat, prices]) => {
          const hit = mark.has(cat);
          return (
            <View key={cat} style={[styles.tr, { borderTopColor: theme.backgroundSelected, borderTopWidth: 1 }, hit && { backgroundColor: AccentTint }]}>
              {cell(`Cat ${cat}`, { first: true, hit })}
              {prices.map((n, i) => (
                <View key={i}>{cell(pointsLabel(n))}</View>
              ))}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  top: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.two },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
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
  middle: { gap: 4, flexGrow: 1, flexBasis: 260, minWidth: 220 },
  end: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginLeft: 'auto' },
  tile: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.two, height: '100%' },
  tileLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  table: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  tr: { flexDirection: 'row' },
  cell: { width: 112, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  cellFirst: { width: 100 },
});
