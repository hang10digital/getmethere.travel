import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { CityMissing, SubpageHead, ThingCard, useCity } from '@/components/city-ui';
import { FilterBar, MultiSelect, SearchBox } from '@/components/explore-ui';
import { placeHeart, placeHref } from '@/components/place-card';
import { StaysMap, type MapPin } from '@/components/stays-map';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { requestThingStats } from '@/lib/api';
import { placeKeyOf, placeMatches, type Place } from '@/lib/discover';
import type { ThingStats } from '@/lib/hearts';
import { usePlaceCoords } from '@/lib/place-coords';
import { BRANDS, brandOf, cityStays, PRICE_LEVELS, priceLabel, priceLevel, STAY_STYLES, stayStyle } from '@/lib/stays';
import { cityStaysUrl, openPartner } from '@/lib/affiliate';
import { stayBooking } from '@/lib/place-booking';
import { HotelPriceMap } from '@/components/hotel-price-map';
import { selectThingStats, useStore, type State } from '@/lib/store';

const tripsLine = (n: number) => (n ? `In ${n} ${n === 1 ? 'trip' : 'trips'}` : null);

type Sort = 'stayed' | 'rated' | 'cheap' | 'fancy' | 'az';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'stayed', label: 'Most stayed' },
  { value: 'rated', label: 'Top rated' },
  { value: 'cheap', label: 'Price: low to high' },
  { value: 'fancy', label: 'Price: high to low' },
  { value: 'az', label: 'A to Z' },
];
const RATINGS = [
  { value: 4.5, label: '4.5 ★ and up' },
  { value: 4, label: '4 ★ and up' },
  { value: 3, label: '3 ★ and up' },
];

/** Ratings, hearts and trips for many places at once. */
function useStatsFor(places: Place[]): Record<string, ThingStats | undefined> {
  const keys = places.map((p) => placeHeart(p).key);
  const sig = keys.join('|');
  useEffect(() => keys.forEach((k) => requestThingStats('place', k)), [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const select = useMemo(
    () => (s: State) => Object.fromEntries(places.map((p, i) => [p.key, selectThingStats('place', keys[i])(s)])),
    [sig], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return useStore(select, sig);
}

/**
 * Where travellers stay in a city, for the research phase: every hotel, hostel and campsite from their
 * trips, with filters on one bar and a map beside the list (above it on phones, behind a toggle).
 */
export default function StaysScreen() {
  const { city, loading, error } = useCity();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 960;
  const [query, setQuery] = useState('');
  const [price, setPrice] = useState<number[]>([]);
  const [brand, setBrand] = useState<string[]>([]);
  const [area, setArea] = useState<string[]>([]);
  const [rating, setRating] = useState<number[]>([]);
  const [style, setStyle] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('stayed');
  const [hover, setHover] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);

  const stays = useMemo(() => (city ? cityStays(city) : []), [city]);
  const [tab, setTab] = useState<'ours' | 'live'>('ours');
  const stats = useStatsFor(stays);
  const where = usePlaceCoords(useMemo(() => stays.map((p) => ({ key: p.key, name: p.title, town: p.location })), [stays]));

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const facts = new Map(
    stays.map((p) => [p.key, { price: priceLevel(p), brand: brandOf(p.title), style: stayStyle(p), area: where[p.key]?.area, rating: stats[p.key]?.ratings ? stats[p.key]?.rating : undefined }]),
  );
  const minRating = rating.length ? Math.min(...rating) : 0;
  const results = stays
    .filter((p) => {
      const f = facts.get(p.key)!;
      return (
        placeMatches(p, query) &&
        (!price.length || (f.price !== undefined && price.includes(f.price))) &&
        (!brand.length || brand.includes(f.brand)) &&
        (!area.length || (!!f.area && area.includes(f.area))) &&
        (!minRating || (f.rating ?? 0) >= minRating) &&
        (!style.length || style.includes(f.style))
      );
    })
    .sort((a, b) => {
      const fa = facts.get(a.key)!;
      const fb = facts.get(b.key)!;
      if (sort === 'rated') return (fb.rating ?? 0) - (fa.rating ?? 0);
      if (sort === 'cheap') return (fa.price ?? 9) - (fb.price ?? 9);
      if (sort === 'fancy') return (fb.price ?? 0) - (fa.price ?? 0);
      if (sort === 'az') return a.title.localeCompare(b.title);
      return 0; // already most stayed first
    });

  const areas = [...new Set([...facts.values()].map((f) => f.area).filter((a): a is string => !!a))].sort();
  const brands = BRANDS.filter((b) => [...facts.values()].some((f) => f.brand === b.value));
  const styles_ = STAY_STYLES.filter((st) => [...facts.values()].some((f) => f.style === st));
  const prices = PRICE_LEVELS.filter((l) => [...facts.values()].some((f) => f.price === l.value));
  const filtered = !!(query || price.length || brand.length || area.length || rating.length || style.length);
  const clear = () => {
    setQuery('');
    setPrice([]);
    setBrand([]);
    setArea([]);
    setRating([]);
    setStyle([]);
  };

  const pins: MapPin[] = results.flatMap((p) => {
    const at = where[p.key]?.at;
    if (!at) return [];
    const f = facts.get(p.key)!;
    return [{ key: p.key, name: p.title, label: f.price ? priceLabel(f.price) : f.rating ? `★ ${f.rating.toFixed(1)}` : '🏨', at, href: placeHref(p) }];
  });
  // With no traveller hotels yet, open on live prices.
  const view = stays.length ? tab : 'live';
  const pending = results.filter((p) => where[p.key] === undefined).length;
  const onWeb = Platform.OS === 'web';

  const list =
    results.length === 0 ? (
      <View style={{ gap: Spacing.two }}>
        <ThemedText themeColor="textSecondary">No stays match. Try fewer filters.</ThemedText>
        <Pressable onPress={clear}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Clear filters
          </ThemedText>
        </Pressable>
      </View>
    ) : (
      <Grid minWidth={230} max={wide ? 2 : 3} rowGap={Spacing.four}>
        {results.map((p) => {
          const f = facts.get(p.key)!;
          const kicker = [p.pick ? 'Our pick' : null, f.style !== 'Other' ? f.style : null, f.price ? priceLabel(f.price) : null].filter(Boolean).join(' · ');
          const meta = [
            f.area,
            f.brand !== 'independent' ? BRANDS.find((b) => b.value === f.brand)?.label : null,
            f.rating ? `★ ${f.rating.toFixed(1)} (${stats[p.key]?.ratings})` : null,
            tripsLine(Math.max(p.trips.length, stats[p.key]?.trips ?? 0)),
            p.pick && p.pick !== 'Our pick' && !p.trips.length ? p.pick : null,
          ]
            .filter(Boolean)
            .join(' · ');
          const booking = stayBooking({ name: p.title, where: city.name, placeKey: placeKeyOf(p.title, p.location), subtype: p.subtype });
          return (
            <ThingCard
              key={p.key}
              place={p}
              kicker={kicker || undefined}
              meta={meta}
              highlight={hover === p.key}
              onHover={(on) => setHover(on ? p.key : null)}
              book={booking ? { label: booking.label, url: booking.url, source: 'city' } : undefined}
            />
          );
        })}
      </Grid>
    );

  return (
    <Screen>
      <SubpageHead
        city={city}
        title={`Where to stay in ${city.name}`}
        note="Hotels travellers stayed at and our picks, with what they thought ($ levels are a rough guide from the brand). Or every hotel in town with live prices."
      />

      <View style={[styles.tabs, { borderBottomColor: theme.backgroundSelected }]} accessibilityRole="tablist">
        {(
          [
            ['ours', `Travellers' hotels · ${stays.length}`],
            ['live', 'All hotels, live prices'],
          ] as const
        ).map(([value, label]) => (
          <Pressable
            key={value}
            onPress={() => setTab(value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: view === value }}
            style={[styles.tab, view === value && { borderBottomColor: Accent }]}>
            <ThemedText type="smallBold" themeColor={view === value ? 'text' : 'textSecondary'}>
              {label}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      {view === 'live' ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="small" themeColor="textSecondary">
            Prices from Booking.com, Expedia, Vrbo and more. Pick your dates on the map.
          </ThemedText>
          {onWeb ? (
            <HotelPriceMap place={city.country ? `${city.name}, ${city.country}` : city.name} height={Math.max(520, Math.round(width * 0.5))} />
          ) : (
            <Pressable onPress={() => openPartner(cityStaysUrl(city.country ? `${city.name}, ${city.country}` : city.name), 'city')}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                See hotel prices in {city.name} ↗
              </ThemedText>
            </Pressable>
          )}
        </View>
      ) : (
        <>
      <View style={{ gap: Spacing.three, zIndex: 5 }}>
        <SearchBox value={query} onChange={setQuery} placeholder="Search hotels and tips" />
        <FilterBar count={results.length} noun={['stay', 'stays']} onClear={filtered ? clear : undefined} sorts={SORTS} sort={sort} onSort={setSort}>
          <MultiSelect label="Price" values={price} options={prices} onChange={setPrice} />
          <MultiSelect label="Style" values={style} options={styles_.map((st) => ({ value: st, label: st }))} onChange={setStyle} />
          <MultiSelect label="Neighbourhood" values={area} options={areas.map((a) => ({ value: a, label: a }))} onChange={setArea} />
          <MultiSelect label="Brand" values={brand} options={brands} onChange={setBrand} />
          <MultiSelect label="Rating" values={rating} options={RATINGS} onChange={setRating} />
        </FilterBar>
      </View>

      {onWeb && !wide && (
        <View style={[styles.toggle, { backgroundColor: theme.backgroundElement }]}>
          {(['List', 'Map'] as const).map((v) => {
            const on = (v === 'Map') === showMap;
            return (
              <Pressable key={v} onPress={() => setShowMap(v === 'Map')} style={[styles.toggleBtn, on && { backgroundColor: theme.background }]}>
                <ThemedText type="small" style={{ fontWeight: on ? '700' : '400' }}>
                  {v}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      )}

      {wide ? (
        <View style={styles.split}>
          <View style={{ flex: 1, minWidth: 0 }}>{list}</View>
          {onWeb && (
            <View style={styles.mapSide}>
              <StaysMap pins={pins} active={hover} onHover={setHover} height={640} pending={pending} />
            </View>
          )}
        </View>
      ) : showMap ? (
        <StaysMap pins={pins} active={hover} onHover={setHover} height={Math.round(width * 1.1)} pending={pending} />
      ) : (
        list
      )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: 'row', gap: Spacing.four, alignItems: 'flex-start' },
  mapSide: { width: '46%', position: 'sticky' as 'relative', top: Spacing.three } as object,
  tabs: { flexDirection: 'row', gap: Spacing.four, borderBottomWidth: 1 },
  tab: { paddingVertical: Spacing.two, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  toggle: { flexDirection: 'row', alignSelf: 'flex-start', borderRadius: 999, padding: 3 },
  toggleBtn: { borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: 6 },
});
