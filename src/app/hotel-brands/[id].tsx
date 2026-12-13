import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BrandLogo, brandStyles, LoyaltyBox } from '@/components/brand-ui';
import { CitySection } from '@/components/city-ui';
import { DealCard } from '@/components/deal-card';
import { FilterRow, Pill } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Screen } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { publicStaysNamed, tripsByIds } from '@/lib/api';
import { SAMPLE_HOTEL_DEALS } from '@/lib/deals';
import { cityKeyOf, citySlug, placeId, placeKeyOf } from '@/lib/discover';
import { brandLogo, groupLogo, hotelBrandById, hotelBrandOf, searchWords, type HotelBrand } from '@/lib/hotel-brands';
import { stayBooking } from '@/lib/place-booking';
import { selectMyWallet, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';
import { rewardsById, rewardsHref } from '@/lib/rewards';
import { statusIn } from '@/lib/wallet';

/**
 * A hotel group's page (Marriott, Hilton, Hyatt…), kept light: what it is, its brands, its loyalty
 * program with the reader's status, its hotels our travellers stayed at (and our picks) by city, each
 * with See prices, and the trips that stayed with it. Bundled data and our own trips only.
 */
export default function HotelBrandScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const b = hotelBrandById(id);
  if (!b) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have a page for that hotel brand.</ThemedText>
        <Link href="/hotel-brands">
          <ThemedText style={{ color: Accent }}>See all hotel brands →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <BrandPage key={b.id} b={b} />;
}

type Hotel = { key: string; name: string; city: string; country?: string; tripIds: Set<string>; pick: boolean };

function BrandPage({ b }: { b: HotelBrand }) {
  const theme = useTheme();
  const [found, setFound] = useState<{ hotels: Hotel[]; trips: Trip[] } | null>(null);
  const [city, setCity] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const by = new Map<string, Hotel>();
      const add = (name: string, where: string, country: string | undefined, tripId: string | null, pick: boolean) => {
        const town = where.split(',')[0].trim();
        if (!town) return;
        const key = placeKeyOf(name, town);
        const h = by.get(key) ?? { key, name, city: town, country, tripIds: new Set<string>(), pick };
        if (tripId) h.tripIds.add(tripId);
        h.pick ||= pick;
        by.set(key, h);
      };
      for (const d of SAMPLE_HOTEL_DEALS) if (hotelBrandOf(d.name)?.id === b.id) add(d.name, d.city, d.country, null, true);
      const items = await publicStaysNamed(searchWords(b)).catch(() => []);
      for (const i of items) {
        if (hotelBrandOf(i.title)?.id !== b.id) continue;
        add(i.title, i.details.location ?? '', undefined, i.tripId, false);
      }
      const hotels = [...by.values()].sort((x, y) => y.tripIds.size - x.tripIds.size || Number(y.pick) - Number(x.pick) || x.name.localeCompare(y.name));
      const tripIds = [...new Set(items.filter((i) => hotelBrandOf(i.title)?.id === b.id).map((i) => i.tripId))].slice(0, 6);
      const trips = await tripsByIds(tripIds).catch(() => [] as Trip[]);
      if (live) setFound({ hotels, trips: trips.filter((t) => t.visibility === 'public') });
    })();
    return () => {
      live = false;
    };
  }, [b]);

  const cities = useMemo(() => {
    const n = new Map<string, number>();
    for (const h of found?.hotels ?? []) n.set(h.city, (n.get(h.city) ?? 0) + 1);
    return [...n.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([c]) => c);
  }, [found]);
  const hotels = (found?.hotels ?? []).filter((h) => !city || h.city === city).slice(0, city ? 30 : 12);

  return (
    <Screen>
      <Link href="/hotel-brands">
        <ThemedText type="small" themeColor="textSecondary">
          ← All hotel brands
        </ThemedText>
      </Link>

      <View style={[brandStyles.hero, { backgroundColor: theme.backgroundElement }]}>
        <BrandLogo {...groupLogo(b)} name={b.name} width={132} height={84} />
        <View style={{ gap: 4, flexShrink: 1 }}>
          <ThemedText type="title" style={brandStyles.name}>
            {b.name}
          </ThemedText>
          {b.loyalty ? <ThemedText themeColor="textSecondary">{b.loyalty}</ThemedText> : null}
        </View>
      </View>

      <ThemedText style={brandStyles.summary}>{b.summary}</ThemedText>

      {b.brands.length > 1 ? (
        <View style={{ gap: 6 }}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            Its brands
          </ThemedText>
          <View style={styles.brands}>
            {b.brands.map((n) => (
              <View key={n} style={styles.brand}>
                <BrandLogo {...brandLogo(b, n)} name={n} width={120} height={64} />
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ textAlign: 'center' }}>
                  {n}
                </ThemedText>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <Loyalty b={b} />

      <CitySection
        title={`${b.name} hotels`}
        note={found && !found.hotels.length ? undefined : 'Where travellers stayed, and our picks. Tap See prices for live rates.'}>
        {!found ? (
          <ThemedText themeColor="textSecondary">Finding hotels…</ThemedText>
        ) : !found.hotels.length ? (
          <ThemedText themeColor="textSecondary">No one has stayed at a {b.name} hotel in a trip here yet.</ThemedText>
        ) : (
          <>
            {cities.length > 1 ? (
              <FilterRow>
                <Pill label="All cities" selected={!city} onPress={() => setCity(null)} />
                {cities.slice(0, 12).map((c) => (
                  <Pill key={c} label={c} selected={city === c} onPress={() => setCity(city === c ? null : c)} />
                ))}
              </FilterRow>
            ) : null}
            <CardGrid>
              {hotels.map((h) => (
                <BrandHotelCard key={h.key} h={h} />
              ))}
            </CardGrid>
          </>
        )}
      </CitySection>

      {found?.trips.length ? (
        <CitySection title={`Trips that stayed with ${b.name}`}>
          <TripGrid>
            {found.trips.map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </TripGrid>
        </CitySection>
      ) : null}

      <ThemedText type="small" themeColor="textSecondary">
        A light guide to {b.name}, last reviewed December 2026. Hotels are matched by name, so a few may be missed or belong elsewhere.
      </ThemedText>
    </Screen>
  );
}

function Loyalty({ b }: { b: HotelBrand }) {
  const wallet = useStore(selectMyWallet);
  if (!b.loyalty) {
    return <LoyaltyBox title="No points program" lines={[`${b.name} doesn't run a points program; book direct or through a travel adviser for perks.`]} />;
  }
  const mine = b.programInfo && wallet ? statusIn(wallet, b.programInfo.id) : undefined;
  const lines = mine
    ? [mine === 'member' ? `You're a member, so you earn ${b.loyalty} points at these hotels.` : `You have ${mine} status, so you earn ${b.loyalty} points and get your perks here.`]
    : b.programInfo
      ? [`Stays at its hotels earn ${b.loyalty} points.`]
      : [`Stays at its hotels earn ${b.loyalty} points or perks.`];
  const guide = rewardsById(b.program);
  return (
    <LoyaltyBox
      title={`Loyalty program: ${b.loyalty}`}
      lines={lines}
      walletLabel={b.programInfo ? (mine ? 'See your wallet' : 'Add it to your wallet') : undefined}
      guide={guide ? { href: rewardsHref(guide.id), label: `How ${guide.name} works` } : undefined}
    />
  );
}

function BrandHotelCard({ h }: { h: Hotel }) {
  const where = h.country ? `${h.city}, ${h.country}` : h.city;
  const booking = stayBooking({ name: h.name, where, placeKey: h.key });
  const cityKey = cityKeyOf(h.city) ?? h.city.toLowerCase();
  const n = h.tripIds.size;
  return (
    <DealCard
      id={h.key}
      photoOf={h.name}
      place={{ title: h.name, location: h.city, category: 'stay', subtype: 'hotel' }}
      icon="🏨"
      kicker={where}
      title={h.name}
      facts={n ? `In ${n} ${n === 1 ? 'trip' : 'trips'}` : 'Our pick'}
      book={booking ? { label: booking.label, onPress: () => openPartner(booking.url, 'hotels') } : undefined}
      tripTitle={`${h.city} trip`}
      items={[{ category: 'stay', subtype: 'hotel', title: h.name, day: null, time: null, details: { location: where } }]}
      heart={{ kind: 'place', key: placeKeyOf(h.name, h.city), name: h.name, category: 'stay', subtype: 'hotel', location: h.city }}
      href={{
        pathname: '/places/[city]/[place]',
        params: { city: citySlug(cityKey), place: placeId(h.name), name: h.name, cat: 'stay', sub: 'hotel', where: h.city },
      }}
    />
  );
}

const styles = StyleSheet.create({
  brands: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  brand: { width: 120, gap: 6 },
});
