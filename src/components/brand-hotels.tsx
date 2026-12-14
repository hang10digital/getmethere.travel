import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { LoyaltyBox } from '@/components/brand-ui';
import { CardStats } from '@/components/card-stats';
import { useThingStats } from '@/components/heart-button';
import { CitySection } from '@/components/city-ui';
import { DealCard } from '@/components/deal-card';
import { FilterRow, Pill, SearchBox } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { TripCard, TripGrid } from '@/components/trip-card';
import { openPartner } from '@/lib/affiliate';
import { publicStaysNamed, tripsByIds } from '@/lib/api';
import { SAMPLE_HOTEL_DEALS } from '@/lib/deals';
import { cityKeyOf, citySlug, placeId, placeKeyOf } from '@/lib/discover';
import type { HotelBrand } from '@/lib/hotel-brands';
import { stayBooking } from '@/lib/place-booking';
import { rewardsById, rewardsHref } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';
import { statusIn } from '@/lib/wallet';

/**
 * The hotels and trips part of a hotel group or brand page: hotels our travellers stayed at (and our
 * picks) by city, each with See prices, then the public trips that stayed there. `words` are what we
 * ask the database for; `isOurs` decides, by hotel name, which results really belong to the page.
 */
/** "Westin" → "Westin hotels", but "W Hotels" stays as it is. */
export const hotelsOf = (name: string) => (/\b(hotels?|resorts?|inns?|suites|collection)$/i.test(name) ? name : `${name} hotels`);

type Hotel = { key: string; name: string; city: string; country?: string; tripIds: Set<string>; pick: boolean };
export type BrandFound = { hotels: Hotel[]; trips: Trip[] };

/** The hotels our travellers stayed at (and our picks) whose names belong to the page, and the public trips that stayed there. */
export function useBrandHotels(words: string[], isOurs: (hotel: string) => boolean): BrandFound | null {
  const [found, setFound] = useState<BrandFound | null>(null);
  const wordsKey = words.join('|');

  useEffect(() => {
    let live = true;
    (async () => {
      const by = new Map<string, Hotel>();
      const add = (title: string, where: string, country: string | undefined, tripId: string | null, pick: boolean) => {
        const town = where.split(',')[0].trim();
        if (!town) return;
        const key = placeKeyOf(title, town);
        const h = by.get(key) ?? { key, name: title, city: town, country, tripIds: new Set<string>(), pick };
        if (tripId) h.tripIds.add(tripId);
        h.pick ||= pick;
        by.set(key, h);
      };
      for (const d of SAMPLE_HOTEL_DEALS) if (isOurs(d.name)) add(d.name, d.city, d.country, null, true);
      const items = (await publicStaysNamed(wordsKey.split('|')).catch(() => [])).filter((i) => isOurs(i.title));
      for (const i of items) add(i.title, i.details.location ?? '', undefined, i.tripId, false);
      const hotels = [...by.values()].sort((x, y) => y.tripIds.size - x.tripIds.size || Number(y.pick) - Number(x.pick) || x.name.localeCompare(y.name));
      const tripIds = [...new Set(items.map((i) => i.tripId))].slice(0, 6);
      const trips = await tripsByIds(tripIds).catch(() => [] as Trip[]);
      if (live) setFound({ hotels, trips: trips.filter((t) => t.visibility === 'public') });
    })();
    return () => {
      live = false;
    };
    // isOurs follows the words; asking again for the same words would only repeat the same query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordsKey]);
  return found;
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * The hotels as calm cards, with a search box (name, city, country or brand) and a row of city filters.
 * `brandOf` names the brand inside the group ("Moxy"), shown before the city and searched too.
 */
export function BrandHotelList({ found, name, brandOf }: { found: BrandFound | null; name: string; brandOf?: (hotel: string) => string | undefined }) {
  const [city, setCity] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const cities = useMemo(() => {
    const n = new Map<string, number>();
    for (const h of found?.hotels ?? []) n.set(h.city, (n.get(h.city) ?? 0) + 1);
    return [...n.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([c]) => c);
  }, [found]);
  const all = found?.hotels ?? [];
  if (!found) return <ThemedText themeColor="textSecondary">Finding hotels…</ThemedText>;
  if (!all.length) return <ThemedText themeColor="textSecondary">No one has stayed at {hotelsOf(name)} in a trip here yet.</ThemedText>;
  const q = fold(query.trim());
  const matches = all.filter((h) => (!city || h.city === city) && (!q || fold([h.name, h.city, h.country ?? '', brandOf?.(h.name) ?? ''].join(' ')).includes(q)));
  const shown = matches.slice(0, city || q ? 30 : 12);
  return (
    <View style={{ gap: Spacing.three }}>
      {all.length > 6 ? <SearchBox value={query} onChange={setQuery} placeholder={`Search ${all.length} ${hotelsOf(name)} by name, city or brand`} compact /> : null}
      {cities.length > 1 ? (
        <FilterRow>
          <Pill label="All cities" selected={!city} onPress={() => setCity(null)} />
          {cities.slice(0, 12).map((c) => (
            <Pill key={c} label={c} selected={city === c} onPress={() => setCity(city === c ? null : c)} />
          ))}
        </FilterRow>
      ) : null}
      {shown.length ? (
        <CardGrid>
          {shown.map((h) => (
            <BrandHotelCard key={h.key} h={h} brand={brandOf?.(h.name)} />
          ))}
        </CardGrid>
      ) : (
        <ThemedText themeColor="textSecondary">No {hotelsOf(name)} match that. Try another name or city.</ThemedText>
      )}
      {matches.length > shown.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          Showing {shown.length} of {matches.length}. Search or pick a city to see the rest.
        </ThemedText>
      ) : null}
    </View>
  );
}

/** The public trips that stayed with the brand, as trip cards. */
export function BrandTrips({ trips }: { trips: Trip[] }) {
  return (
    <TripGrid>
      {trips.map((t) => (
        <TripCard key={t.id} trip={t} />
      ))}
    </TripGrid>
  );
}

export function BrandHotels({ name, words, isOurs, brandOf }: { name: string; words: string[]; isOurs: (hotel: string) => boolean; brandOf?: (hotel: string) => string | undefined }) {
  const found = useBrandHotels(words, isOurs);
  return (
    <>
      <CitySection title={hotelsOf(name)} note={found && !found.hotels.length ? undefined : 'Where travellers stayed, and our picks. Tap See prices for live rates.'}>
        <BrandHotelList found={found} name={name} brandOf={brandOf} />
      </CitySection>

      {found?.trips.length ? (
        <CitySection title={`Trips that stayed with ${name}`}>
          <BrandTrips trips={found.trips} />
        </CitySection>
      ) : null}
    </>
  );
}

/** The group's loyalty program, with the reader's own status when it's in their wallet. */
export function BrandLoyalty({ b, brand }: { b: HotelBrand; brand?: string }) {
  const wallet = useStore(selectMyWallet);
  const at = brand ?? b.name;
  if (!b.loyalty) {
    return <LoyaltyBox title="No points program" lines={[`${b.name} doesn't run a points program; book direct or through a travel adviser for perks.`]} />;
  }
  const mine = b.programInfo && wallet ? statusIn(wallet, b.programInfo.id) : undefined;
  const lines = mine
    ? [mine === 'member' ? `You're a member, so you earn ${b.loyalty} points at ${hotelsOf(at)}.` : `You have ${mine} status, so you earn ${b.loyalty} points and get your perks at ${hotelsOf(at)}.`]
    : b.programInfo
      ? [`Stays at ${brand ? hotelsOf(brand) : 'its hotels'} earn ${b.loyalty} points.`]
      : [`Stays at ${brand ? hotelsOf(brand) : 'its hotels'} earn ${b.loyalty} points or perks.`];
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

function BrandHotelCard({ h, brand }: { h: Hotel; brand?: string }) {
  const where = h.country ? `${h.city}, ${h.country}` : h.city;
  const booking = stayBooking({ name: h.name, where, placeKey: h.key });
  const cityKey = cityKeyOf(h.city) ?? h.city.toLowerCase();
  const key = placeKeyOf(h.name, h.city);
  const stats = useThingStats('place', key);
  // The trips count is ours (public trips that stayed); saves and votes come from the store, all as icons.
  const n = h.tripIds.size;
  return (
    <DealCard
      id={h.key}
      photoOf={h.name}
      place={{ title: h.name, location: h.city, category: 'stay', subtype: 'hotel' }}
      icon="🏨"
      kicker={[brand, where].filter(Boolean).join(' · ')}
      badge={!n && h.pick ? 'Our pick' : undefined}
      title={h.name}
      rows={<CardStats stats={{ ...stats, trips: n }} save={{ kind: 'place', key, name: h.name, category: 'stay', subtype: 'hotel', location: h.city }} />}
      book={booking ? { label: booking.label, onPress: () => openPartner(booking.url, 'hotels') } : undefined}
      tripTitle={`${h.city} trip`}
      items={[{ category: 'stay', subtype: 'hotel', title: h.name, day: null, time: null, details: { location: where } }]}
      href={{
        pathname: '/places/[city]/[place]',
        params: { city: citySlug(cityKey), place: placeId(h.name), name: h.name, cat: 'stay', sub: 'hotel', where: h.city },
      }}
    />
  );
}
