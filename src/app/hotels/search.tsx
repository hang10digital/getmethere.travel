import { Image } from '@/components/image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { FilterBar, MultiSelect } from '@/components/explore-ui';
import { HotelPriceMap } from '@/components/hotel-price-map';
import { HotelTabs } from '@/components/hotel-tabs';
import { PlaceField } from '@/components/place-field';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, Screen } from '@/components/ui';
import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cityStaysUrl, openPartner } from '@/lib/affiliate';
import { formatDay } from '@/lib/dates';
import { money } from '@/lib/deals';
import { placeText, townOf, useNextTripCity, useHotelSearch, useWhereField, type HotelResult, type StaySearch } from '@/lib/hotel-search';
import { hotelProgramOf } from '@/lib/wallet';
import { usePageMeta } from '@/lib/page-meta';

type Sort = 'picked' | 'cheap' | 'rating' | 'stars';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'picked', label: 'Recommended' },
  { value: 'cheap', label: 'Price: low to high' },
  { value: 'rating', label: 'Guest rating' },
  { value: 'stars', label: 'Stars' },
];
const STARS = [
  { value: '5', label: '5 stars' },
  { value: '4', label: '4 stars' },
  { value: '3', label: '3 stars' },
  { value: 'less', label: '2 stars or less' },
];
const starsOf = (h: HotelResult) => (h.stars ? (h.stars >= 2.5 ? String(Math.round(h.stars)) : 'less') : '');
const PRICES = [
  { value: 'under150', label: 'Under $150 a night', test: (n: number) => n < 150 },
  { value: '150to300', label: '$150 to $300', test: (n: number) => n >= 150 && n <= 300 },
  { value: 'over300', label: 'Over $300', test: (n: number) => n > 300 },
];
const GUESTS = [1, 2, 3, 4];

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Explore → Hotels → Search: every hotel in a place with prices for your dates. We don't sell rooms:
 * each hotel opens the booking site that pays best through Stay22, with our ID, so the booking site is
 * the merchant and we earn a commission. With a Stay22 API key on the server the hotels are listed here;
 * until then, Stay22's live price map does the same job. Starts on the next trip's city, and the
 * search lives in the URL (/hotels/search?where=Lisbon&checkin=2027-03-05&checkout=2027-03-09&adults=2).
 */
export default function HotelSearchScreen() {
  usePageMeta({ title: 'Search hotels', description: 'Search hotels in any city and compare prices across booking sites.' });
  const params = useLocalSearchParams<{ where?: string; checkin?: string; checkout?: string; adults?: string }>();
  const home = useNextTripCity();
  const [where, setWhere] = useWhereField(params.where);
  const [checkin, setCheckin] = useState(params.checkin ?? addDays(today(), 21));
  const [checkout, setCheckout] = useState(params.checkout ?? addDays(today(), 24));
  const [adults, setAdults] = useState(Number(params.adults) || 2);
  const [problem, setProblem] = useState<string | null>(null);
  const [stars, setStars] = useState<string[]>([]);
  const [prices, setPrices] = useState<string[]>([]);
  const [flexible, setFlexible] = useState(false);
  const [sort, setSort] = useState<Sort>('picked');

  // The search that ran is the one in the URL; with none, the next trip's city on the default dates.
  const asked: StaySearch | null = params.where
    ? { where: params.where, checkin: params.checkin ?? checkin, checkout: params.checkout ?? checkout, adults: Number(params.adults) || 2 }
    : home
      ? { where: home, checkin, checkout, adults }
      : null;
  const { loading, answer } = useHotelSearch(asked);

  const search = () => {
    const w = placeText(where);
    if (!w) return setProblem('Pick a city, area or hotel to stay in.');
    if (!checkin || checkin < today()) return setProblem('Pick a check-in date from today on.');
    if (!checkout || checkout <= checkin) return setProblem('Check-out has to be after check-in.');
    setProblem(null);
    setStars([]);
    setPrices([]);
    setFlexible(false);
    router.setParams({ where: w, checkin, checkout, adults: String(adults) });
  };

  const live = !!answer?.configured;
  const all = answer?.hotels ?? [];
  const results = all
    .filter(
      (h) =>
        (!stars.length || stars.includes(starsOf(h))) &&
        (!prices.length || (h.nightly !== undefined && PRICES.some((p) => prices.includes(p.value) && p.test(h.nightly!)))) &&
        (!flexible || h.freeCancellation),
    )
    .sort((a, b) =>
      sort === 'cheap'
        ? (a.nightly ?? 1e9) - (b.nightly ?? 1e9)
        : sort === 'rating'
          ? (b.rating ?? 0) - (a.rating ?? 0)
          : sort === 'stars'
            ? (b.stars ?? 0) - (a.stars ?? 0) || (a.nightly ?? 1e9) - (b.nightly ?? 1e9)
            : 0,
    );
  const filtered = !!(stars.length || prices.length || flexible);
  const town = asked ? townOf(asked.where) : '';
  const nights = asked ? Math.round((Date.parse(asked.checkout) - Date.parse(asked.checkin)) / 864e5) : 0;
  const summary = asked
    ? `${town}, ${formatDay(asked.checkin)} to ${formatDay(asked.checkout)}, ${nights} ${nights === 1 ? 'night' : 'nights'}, ${asked.adults} ${asked.adults === 1 ? 'guest' : 'guests'}.`
    : '';

  return (
    <Screen>
      <HotelTabs active="search" intro="Every hotel in a place, with prices for your dates from Booking.com, Expedia, Hotels.com and more. Book on the site you like." />

      <View style={{ gap: Spacing.three, zIndex: 20 }}>
        <View style={[styles.fields, { zIndex: 10 }]}>
          <PlaceField label="Where" value={where} onChange={setWhere} placeholder="City, area or hotel" />
        </View>
        <View style={styles.fields}>
          <DateField label="Check in" value={checkin} onChange={setCheckin} />
          <DateField label="Check out" value={checkout} onChange={setCheckout} />
          <View style={{ gap: 6 }}>
            <ThemedText type="smallBold">Guests</ThemedText>
            <View style={styles.row}>
              {GUESTS.map((n) => (
                <Chip key={n} label={n === 4 ? '4+' : String(n)} selected={adults === n} onPress={() => setAdults(n)} />
              ))}
            </View>
          </View>
          <View style={styles.go}>
            <Button label="Search hotels" onPress={search} />
          </View>
        </View>
        {problem ? <ThemedText style={{ color: '#D93F3F' }}>{problem}</ThemedText> : null}
      </View>

      {!asked ? (
        <ThemedText themeColor="textSecondary">Pick where and when, then search. You’ll see the hotels there with prices for your dates.</ThemedText>
      ) : loading ? (
        <ThemedText type="small" themeColor="textSecondary">
          Finding hotels in {town}…
        </ThemedText>
      ) : live && all.length ? (
        <>
          <FilterBar
            count={results.length}
            noun={['hotel', 'hotels']}
            onClear={filtered ? () => (setStars([]), setPrices([]), setFlexible(false)) : undefined}
            sorts={SORTS}
            sort={sort}
            onSort={setSort}>
            <MultiSelect label="Price" values={prices} options={PRICES.map((p) => ({ value: p.value, label: p.label }))} onChange={setPrices} />
            <MultiSelect label="Stars" values={stars} options={STARS} onChange={setStars} />
            <MultiSelect label="Cancellation" values={flexible ? ['free'] : []} options={[{ value: 'free', label: 'Free cancellation' }]} onChange={(v) => setFlexible(v.length > 0)} />
          </FilterBar>
          <ThemedText type="small" themeColor="textSecondary">
            {summary} Live prices for the whole stay, taxes as the site shows them. They can change when you book.
          </ThemedText>
          {!results.length ? <ThemedText themeColor="textSecondary">No hotels match these filters.</ThemedText> : null}
          <View style={{ gap: Spacing.two }}>
            {results.map((h) => (
              <HotelRow key={h.id} hotel={h} currency={answer!.currency} />
            ))}
          </View>
        </>
      ) : (
        <PriceMapFallback s={asked} summary={summary} empty={live} />
      )}
    </Screen>
  );
}

/**
 * Before the API key is set (or when it finds nothing): Stay22's own map of hotels with live prices for
 * the dates, which needs no key and earns the same commission, plus a button to the full list.
 */
function PriceMapFallback({ s, summary, empty }: { s: StaySearch; summary: string; empty: boolean }) {
  const { height } = useWindowDimensions();
  const town = townOf(s.where);
  const full = () => openPartner(cityStaysUrl(s.where, s.checkin, s.checkout), 'hotels');
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.mapHead}>
        <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1, minWidth: 220 }}>
          {empty ? `We couldn’t list hotels for ${town} here. ` : ''}
          {summary} Live prices on the map; tap a hotel to see its rooms and book.
        </ThemedText>
        <Button label={`See every hotel in ${town}`} variant="secondary" onPress={full} />
      </View>
      <HotelPriceMap place={s.where} checkIn={s.checkin} checkOut={s.checkout} height={Math.max(460, Math.min(720, height - 260))} />
    </View>
  );
}

/** One hotel: photo, name, stars and guest rating, where, the cheapest price, and See prices. */
function HotelRow({ hotel: h, currency }: { hotel: HotelResult; currency: string }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const narrow = width < 640;
  const cash = (n: number) => (currency === 'USD' ? money(n) : `${Math.round(n).toLocaleString('en-US')} ${currency}`);
  const program = hotelProgramOf(h.name);
  const sites = h.offers.slice(0, 3).map((o) => `${siteName(o.supplier)} ${cash(o.total)}`);
  return (
    <Card style={[styles.card, narrow && styles.cardNarrow]}>
      {h.photo ? (
        <Image source={{ uri: h.photo }} style={[styles.photo, narrow && styles.photoNarrow]} contentFit="cover" />
      ) : (
        <View style={[styles.photo, narrow && styles.photoNarrow, { backgroundColor: theme.backgroundSelected }]} />
      )}
      <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
        <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 23 }}>
          {h.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[h.stars ? `${'★'.repeat(Math.round(h.stars))}` : '', h.rating ? `${h.rating.toFixed(1)}/10${h.reviews ? ` (${h.reviews.toLocaleString('en-US')})` : ''}` : '', program?.name]
            .filter(Boolean)
            .join(' · ')}
        </ThemedText>
        {h.address ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {h.address}
          </ThemedText>
        ) : null}
        {h.freeCancellation ? (
          <ThemedText type="small" style={{ color: Accent }}>
            Free cancellation
          </ThemedText>
        ) : null}
        {sites.length > 1 ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {sites.join(' · ')}
          </ThemedText>
        ) : null}
      </View>
      <View style={[styles.priceCol, narrow && styles.priceColNarrow]}>
        {h.nightly ? (
          <View style={{ alignItems: narrow ? 'flex-start' : 'flex-end' }}>
            <ThemedText type="subtitle" style={styles.price}>
              {cash(h.nightly)}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              a night{h.total ? `, ${cash(h.total)} total` : ''}
            </ThemedText>
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Price on the site
          </ThemedText>
        )}
        <Pressable onPress={() => openPartner(h.url, 'hotels')} style={[styles.book, { backgroundColor: Accent }]}>
          <ThemedText type="smallBold" style={{ color: '#fff' }}>
            See prices
          </ThemedText>
        </Pressable>
      </View>
    </Card>
  );
}

const SITES: Record<string, string> = { booking: 'Booking.com', expedia: 'Expedia', hotelscom: 'Hotels.com', hotels: 'Hotels.com', agoda: 'Agoda', vrbo: 'Vrbo', airbnb: 'Airbnb', trip: 'Trip.com', tripcom: 'Trip.com' };
const siteName = (s: string) => SITES[s.toLowerCase().replace(/[^a-z]/g, '')] ?? s.charAt(0).toUpperCase() + s.slice(1);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, alignItems: 'flex-end' },
  go: { justifyContent: 'flex-end' },
  mapHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  card: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  cardNarrow: { flexDirection: 'column', alignItems: 'stretch' },
  photo: { width: 140, height: 104, borderRadius: 12 },
  photoNarrow: { width: '100%', height: 160 },
  priceCol: { alignItems: 'flex-end', gap: Spacing.two, minWidth: 130 },
  priceColNarrow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { fontSize: 22, lineHeight: 28 },
  book: { borderRadius: Radius.button, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
});
