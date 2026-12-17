import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardStats } from '@/components/card-stats';
import { DealCard } from '@/components/deal-card';
import { useThingStats } from '@/components/heart-button';
import { Photo, standInFor } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { hotelDealItems, hotelStatus, type HotelDeal } from '@/lib/deals';
import { cityKeyOf, citySlug, placeId, placeKeyOf } from '@/lib/discover';
import { stayBooking } from '@/lib/place-booking';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import type { Wallet } from '@/lib/wallet';

/** A hotel we like, as a photo card with your status on its chain and a booking link. Hotels → Browse and Hotels → Home. */
export function HotelDealCard({ deal: d, wallet, dream, hasCityPage }: { deal: HotelDeal; wallet: Wallet | null; dream: boolean; hasCityPage: boolean }) {
  const chain = hotelStatus(wallet, d.name);
  const booking = stayBooking({ name: d.name, where: `${d.city}, ${d.country}`, placeKey: placeKeyOf(d.name, d.city) });
  return (
    <DealCard
      id={d.id}
      photoOf={d.name}
      place={{ title: d.name, location: d.city, category: 'stay', subtype: 'hotel' }}
      icon="🏨"
      kicker={`${d.city}, ${d.country}${chain && !chain.status ? ` · ${chain.program.name}` : ''}`}
      title={d.name}
      badge={dream ? '★ Dream list' : undefined}
      facts={d.note}
      book={booking ? { label: booking.label, onPress: () => openPartner(booking.url, 'hotels') } : undefined}
      extra={
        chain?.status ? (
          <ThemedText type="small" numberOfLines={1} style={{ color: Accent }}>
            You earn {chain.program.name} points here
          </ThemedText>
        ) : null
      }
      tripTitle={`${d.city} trip`}
      items={hotelDealItems(d)}
      heart={{ kind: 'place', key: placeKeyOf(d.name, d.city), name: d.name, category: 'stay', subtype: 'hotel', location: d.city }}
      href={{
        pathname: '/places/[city]/[place]',
        params: { city: citySlug(cityKeyOf(d.city) ?? d.city), place: placeId(d.name), name: d.name, cat: 'stay', sub: 'hotel', where: d.city },
      }}
      more={hasCityPage ? { href: `/places/${citySlug(cityKeyOf(d.city) ?? d.city)}/stays`, label: `All hotels in ${d.city}` } : undefined}
    />
  );
}

/**
 * The same hotel as one line in the List view of Hotels → Browse: a small photo, the name, where it is
 * and the deal note or your status, the save row, and the booking link at the right.
 */
export function HotelDealRow({ deal: d, wallet, dream }: { deal: HotelDeal; wallet: Wallet | null; dream: boolean }) {
  const theme = useTheme();
  const chain = hotelStatus(wallet, d.name);
  const booking = stayBooking({ name: d.name, where: `${d.city}, ${d.country}`, placeKey: placeKeyOf(d.name, d.city) });
  const place = { title: d.name, location: d.city, category: 'stay' as const, subtype: 'hotel' };
  const photo = usePlacePhotoFor(place);
  const url = typeof photo === 'string' ? photo : photo?.url;
  const heart = { kind: 'place' as const, key: placeKeyOf(d.name, d.city), name: d.name, category: 'stay' as const, subtype: 'hotel', location: d.city };
  const stats = useThingStats(heart.kind, heart.key);
  const href = {
    pathname: '/places/[city]/[place]' as const,
    params: { city: citySlug(cityKeyOf(d.city) ?? d.city), place: placeId(d.name), name: d.name, cat: 'stay', sub: 'hotel', where: d.city },
  };
  const line = chain?.status ? `You earn ${chain.program.name} points here` : d.note;
  return (
    <View style={[styles.row, { borderBottomColor: theme.backgroundSelected }]}>
      <Pressable onPress={() => router.push(href)} accessibilityRole="link" accessibilityLabel={d.name} style={styles.main}>
        <View style={styles.thumb}>
          <Photo id={d.id} url={url} icon="🏨" height={72} tag={false} standIn={standInFor('stay', 'hotel', d.name)} />
        </View>
        <View style={styles.text}>
          <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16 }}>
            {dream ? '★ ' : ''}
            {d.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {d.city}, {d.country}
            {chain && !chain.status ? ` · ${chain.program.name}` : ''}
          </ThemedText>
          {line ? (
            <ThemedText type="small" numberOfLines={1} style={chain?.status ? { color: Accent } : { color: theme.textSecondary, fontSize: 12 }}>
              {line}
            </ThemedText>
          ) : null}
          <CardStats stats={{ ...stats, trips: stats?.trips ?? 0 }} save={heart} />
        </View>
      </Pressable>
      {booking ? <Button label={booking.label} size="sm" variant="secondary" style={{ alignSelf: 'center' }} onPress={() => openPartner(booking.url, 'hotels')} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two, paddingHorizontal: Spacing.one, borderBottomWidth: StyleSheet.hairlineWidth },
  main: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  thumb: { width: 104, borderRadius: 12, overflow: 'hidden' },
  text: { flex: 1, minWidth: 0, gap: 2 },
});
