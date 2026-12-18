import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { CardStats } from '@/components/card-stats';
import { DealCard, usePlanTrip } from '@/components/deal-card';
import { HoverHint } from '@/components/hover-hint';
import { LineIcon, type LineIconName } from '@/components/line-icon';
import { useThingStats } from '@/components/heart-button';
import { Photo, standInFor } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { hotelDealItems, hotelStatus, type HotelDeal } from '@/lib/deals';
import { cityKeyOf, citySlug, placeId, placeKeyOf } from '@/lib/discover';
import { stayBooking } from '@/lib/place-booking';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import { hotelProgramOf, type Wallet } from '@/lib/wallet';
import { useLookPress } from './look-group';
import type { LookCard } from './ask-quick-look';

/** A hotel we like, as a photo card with your status on its chain and a booking link. Hotels → Browse and Hotels → Home. */
export function HotelDealCard({ deal: d, wallet, dream, hasCityPage }: { deal: HotelDeal; wallet: Wallet | null; dream: boolean; hasCityPage: boolean }) {
  const chain = hotelStatus(wallet, d.name);
  const booking = stayBooking({ name: d.name, where: whereOf(d), placeKey: placeKeyOf(d.name, d.city) });
  const sub = d.subtype ?? 'hotel';
  return (
    <DealCard
      id={d.id}
      photoOf={d.name}
      place={{ title: d.name, location: d.city, category: 'stay', subtype: sub, photoUrl: d.photoUrl }}
      icon="🏨"
      kicker={`${whereOf(d)}${chain && !chain.status ? ` · ${chain.program.name}` : ''}`}
      title={d.name}
      badge={dream ? '★ Dream list' : undefined}
      facts={d.note}
      book={booking ? { label: booking.label, onPress: () => openPartner(booking.url, 'hotels') } : undefined}
      titleMark={chain?.status ? <EarnCheck program={chain.program.name} status={chain.status} /> : null}
      tripTitle={`${d.city} trip`}
      items={hotelDealItems(d)}
      heart={{ kind: 'place', key: placeKeyOf(d.name, d.city), name: d.name, category: 'stay', subtype: sub, location: d.city }}
      href={{
        pathname: '/places/[city]/[place]',
        params: { city: citySlug(cityKeyOf(d.city) ?? d.city), place: placeId(d.name), name: d.name, cat: 'stay', sub, where: d.city },
      }}
      look={hotelLook(d)}
      more={hasCityPage ? { href: `/places/${citySlug(cityKeyOf(d.city) ?? d.city)}/stays`, label: `${d.city} hotels` } : undefined}
    />
  );
}

/**
 * A small green check right after the hotel's name when your Wallet has its chain: hovering it says
 * "You earn Marriott Bonvoy points here", so the card needs no extra line and the buttons stay put.
 */
function EarnCheck({ program, status }: { program: string; status: string }) {
  const label = `You earn ${program} points here${status === 'member' ? '' : ` (${status} status)`}`;
  return (
    <HoverHint label={label} style={styles.earn}>
      <LineIcon name="check" color="#fff" size={11} />
    </HoverHint>
  );
}

/** A hotel's quick look (LookGroup on Hotels → Browse): the place pop-up, with Add to trip and Save. */
const hotelLook = (d: HotelDeal): LookCard => ({ kind: 'place', name: d.name, cityKey: cityKeyOf(d.city) ?? d.city, slug: placeId(d.name), category: 'stay', subtype: d.subtype ?? 'hotel', location: d.city, photo: d.photoUrl });

/** "Lisbon, Portugal", or just the town when we don't know its country. */
const whereOf = (d: HotelDeal) => (d.country ? `${d.city}, ${d.country}` : d.city);

/** What the Browse page knows about a hotel beyond the deal: class, price guide and style. */
export type HotelFacts = { stars?: string; price?: string; style?: string };

/**
 * The same hotel as one row in the List view of Hotels → Browse, laid out like the Points list: photo,
 * name and where on the left; brand, class, price guide, style and the deal note as small badges in
 * the middle; the save row, See prices and Plan this trip on the right. Wraps to two lines on phones.
 */
export function HotelDealRow({ deal: d, wallet, dream, facts }: { deal: HotelDeal; wallet: Wallet | null; dream: boolean; facts: HotelFacts }) {
  const theme = useTheme();
  // Wide screens: name, badges and actions sit in fixed columns, so the badges line up down the page and are
  // cut off on the right when they run out of room. Narrow screens wrap onto two lines as before.
  const wide = useWindowDimensions().width >= WIDE_ROW;
  const chain = hotelStatus(wallet, d.name);
  const program = hotelProgramOf(d.name);
  const booking = stayBooking({ name: d.name, where: whereOf(d), placeKey: placeKeyOf(d.name, d.city) });
  const sub = d.subtype ?? 'hotel';
  const place = { title: d.name, location: d.city, category: 'stay' as const, subtype: sub, photoUrl: d.photoUrl };
  const photo = usePlacePhotoFor(place);
  const url = typeof photo === 'string' ? photo : photo?.url;
  const heart = { kind: 'place' as const, key: placeKeyOf(d.name, d.city), name: d.name, category: 'stay' as const, subtype: sub, location: d.city };
  const stats = useThingStats(heart.kind, heart.key);
  const { busy, plan } = usePlanTrip(`${d.city} trip`, hotelDealItems(d));
  const href = {
    pathname: '/places/[city]/[place]' as const,
    params: { city: citySlug(cityKeyOf(d.city) ?? d.city), place: placeId(d.name), name: d.name, cat: 'stay', sub, where: d.city },
  };
  const n = Number(facts.stars) || 0;
  const look = useLookPress(hotelLook(d));
  return (
    <View style={[styles.row, wide && styles.rowWide, { borderColor: theme.backgroundSelected }]}>
      <Pressable onPress={look ?? (() => router.push(href))} accessibilityRole="link" accessibilityLabel={d.name} style={[styles.who, wide && styles.whoWide]}>
        <View style={styles.thumb}>
          <Photo id={d.id} url={url} icon="🏨" height={56} alt={d.name} tag={false} standIn={standInFor('stay', sub, d.name)} />
        </View>
        <View style={styles.text}>
          <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16 }}>
            {d.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {whereOf(d)}
          </ThemedText>
        </View>
      </Pressable>
      <View style={[styles.middle, wide && styles.middleWide]}>
        <View style={[styles.badges, wide && styles.badgesWide]}>
          {dream ? <Pill text="★ Dream list" accent /> : null}
          {chain?.status ? <Pill icon="wallet" text={`${chain.program.name} · ${chain.status}`} accent /> : program ? <Pill icon="wallet" text={program.name} /> : <Pill text="Independent" />}
          {n ? <Pill text={`${'★'.repeat(n)} ${n}-star`} /> : null}
          {facts.price ? <Pill icon="banknote" text={facts.price} /> : null}
          {facts.style ? <Pill icon="bed" text={facts.style} /> : null}
        </View>
        {d.note ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {d.note}
          </ThemedText>
        ) : null}
      </View>
      <View style={[styles.end, wide && styles.endWide]}>
        <CardStats stats={{ ...stats, trips: stats?.trips ?? 0 }} save={heart} />
        {booking ? <Button label={`${booking.label} ↗`} size="sm" style={{ alignSelf: 'center' }} onPress={() => openPartner(booking.url, 'hotels')} /> : null}
        <Button label={busy ? 'Planning…' : 'Plan this trip'} size="sm" variant="secondary" style={{ alignSelf: 'center' }} disabled={busy} onPress={plan} />
      </View>
    </View>
  );
}

/** Screen width from which List rows keep one line with fixed columns. */
const WIDE_ROW = 900;

function Pill({ icon, text, accent }: { icon?: LineIconName; text: string; accent?: boolean }) {
  const theme = useTheme();
  const color = accent ? Accent : theme.textSecondary;
  return (
    <View style={[styles.pill, { backgroundColor: accent ? AccentTint : theme.backgroundElement }]}>
      {icon ? <LineIcon name={icon} color={color} size={13} /> : null}
      <ThemedText style={[styles.pillText, { color }]} numberOfLines={1}>
        {text}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  earn: { width: 16, height: 16, borderRadius: 8, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.four,
    rowGap: Spacing.two,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexGrow: 1, flexBasis: 280, minWidth: 240 },
  thumb: { width: 84, borderRadius: 10, overflow: 'hidden' },
  text: { flex: 1, minWidth: 0, gap: 1 },
  middle: { gap: 4, flexGrow: 1, flexBasis: 300, minWidth: 220 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, flexShrink: 0 },
  pillText: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  end: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginLeft: 'auto' },
  rowWide: { flexWrap: 'nowrap' },
  whoWide: { flexGrow: 0, flexShrink: 0, flexBasis: 330, width: 330, minWidth: 0 },
  middleWide: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: 'hidden' },
  badgesWide: { flexWrap: 'nowrap' },
  endWide: { flexShrink: 0 },
});
