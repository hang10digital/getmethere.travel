import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { CityMissing, SubpageHead, ThingCard, useCity } from '@/components/city-ui';
import { FilterBar, MultiSelect, SearchBox } from '@/components/explore-ui';
import { placeHeart, placeHref } from '@/components/place-card';
import { StaysMap, type MapPin } from '@/components/stays-map';
import { withFeatured } from '@/components/featured';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { requestThingStats } from '@/lib/api';
import { placeKeyOf, placeMatches, type Place } from '@/lib/discover';
import { byVotes, type ThingStats } from '@/lib/hearts';
import { usePlaceCoords } from '@/lib/place-coords';
import { BRANDS, brandOf, cityStays, PRICE_LEVELS, priceLabel, priceLevel, STAY_STYLES, stayStyle } from '@/lib/stays';
import { cityStaysUrl, openPartner } from '@/lib/affiliate';
import { stayBooking } from '@/lib/place-booking';
import { HotelPriceMap } from '@/components/hotel-price-map';
import { selectThingStats, useStore, type State } from '@/lib/store';
import { AreaMissing, areaPlace, useAreaFeatured, useAreaScope } from '@/components/area-scope';
import { areaHref } from '@/lib/page-links';
import { usePageTitle } from '@/lib/nav-trail';
import { usePageMeta } from '@/lib/page-meta';
import { LookGroup } from '@/components/look-group';


type Sort = 'stayed' | 'top' | 'loved' | 'cheap' | 'fancy' | 'az';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'stayed', label: 'Most stayed' },
  { value: 'top', label: 'Top rated' },
  { value: 'loved', label: 'Most saved' },
  { value: 'cheap', label: 'Price: low to high' },
  { value: 'fancy', label: 'Price: high to low' },
  { value: 'az', label: 'A to Z' },
];

/** Hearts and trips for many places at once. */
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
export function StaysScreen({ areaKey }: { /** Just one neighbourhood's hotels (its own View all page). */ areaKey?: string } = {}) {
  const { city, loading, error } = useCity();
  const scope = useAreaScope(city, areaKey);
  const inArea = scope.area;
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 960;
  const [query, setQuery] = useState('');
  const [price, setPrice] = useState<number[]>([]);
  const [brand, setBrand] = useState<string[]>([]);
  const [area, setArea] = useState<string[]>([]);
  const [style, setStyle] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('stayed');
  const [hover, setHover] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);

  const stays = useMemo((): (Place & { pick?: string })[] => (inArea ? scope.stays : city ? cityStays(city) : []), [city, inArea, scope.stays]);
  const [tab, setTab] = useState<'ours' | 'live'>('ours');
  const stats = useStatsFor(stays);
  const where = usePlaceCoords(useMemo(() => stays.map((p) => ({ key: p.key, name: p.title, town: p.location })), [stays]));
  const featuredStay = useAreaFeatured(city, scope, 'stay');
  const placeName = city ? (inArea ? areaPlace(inArea, city) : city.name) : '';
  const heading = `Where to stay in ${inArea ? inArea.name : city?.name ?? ''}`;
  usePageTitle(city ? heading : undefined);
  usePageMeta(
    city && (!areaKey || inArea)
      ? {
          title: `Hotels in ${placeName}: where travellers stayed`,
          description: `${stays.length ? `${stays.length} ${stays.length === 1 ? 'hotel' : 'hotels'} travellers stayed at in ${placeName}, on a map with price levels and what they thought.` : `Where to stay in ${placeName}.`} Plus live prices for every hotel in ${city.name}.`,
          image: inArea?.photoUrl,
        }
      : null,
  );

  if (!city || scope.missing) {
    return (
      <Screen>
        {scope.missing ? <AreaMissing city={city} loading={loading} error={error} /> : <CityMissing loading={loading} error={error} />}
      </Screen>
    );
  }

  const facts = new Map(
    stays.map((p) => [p.key, { price: priceLevel(p), brand: brandOf(p.title), style: stayStyle(p), area: where[p.key]?.area, hearts: stats[p.key]?.hearts ?? 0 }]),
  );
  const results = stays
    .filter((p) => {
      const f = facts.get(p.key)!;
      return (
        placeMatches(p, query) &&
        (!price.length || (f.price !== undefined && price.includes(f.price))) &&
        (!brand.length || brand.includes(f.brand)) &&
        (!area.length || (!!f.area && area.includes(f.area))) &&
        (!style.length || style.includes(f.style))
      );
    })
    .sort((a, b) => {
      const fa = facts.get(a.key)!;
      const fb = facts.get(b.key)!;
      if (sort === 'top') return byVotes(stats[a.key], stats[b.key]);
      if (sort === 'loved') return fb.hearts - fa.hearts;
      if (sort === 'cheap') return (fa.price ?? 9) - (fb.price ?? 9);
      if (sort === 'fancy') return (fb.price ?? 0) - (fa.price ?? 0);
      if (sort === 'az') return a.title.localeCompare(b.title);
      return 0; // already most stayed first
    });

  const areas = inArea ? [] : [...new Set([...facts.values()].map((f) => f.area).filter((a): a is string => !!a))].sort();
  const brands = BRANDS.filter((b) => [...facts.values()].some((f) => f.brand === b.value));
  const styles_ = STAY_STYLES.filter((st) => [...facts.values()].some((f) => f.style === st));
  const prices = PRICE_LEVELS.filter((l) => [...facts.values()].some((f) => f.price === l.value));
  const filtered = !!(query || price.length || brand.length || area.length || style.length);
  const clear = () => {
    setQuery('');
    setPrice([]);
    setBrand([]);
    setArea([]);
    setStyle([]);
  };

  const pins: MapPin[] = results.flatMap((p) => {
    const at = where[p.key]?.at;
    if (!at) return [];
    const f = facts.get(p.key)!;
    return [{ key: p.key, name: p.title, label: f.price ? priceLabel(f.price) : '🏨', at, href: placeHref(p) }];
  });
  // With no traveller hotels yet, open on live prices.
  const view = stays.length ? tab : 'live';
  const pending = results.filter((p) => where[p.key] === undefined).length;
  const onWeb = Platform.OS === 'web';

  const list =
    results.length === 0 ? (
      <View style={{ gap: Spacing.two }}>
        <ThemedText themeColor="textSecondary">
          {inArea && !stays.length ? `No hotels in ${inArea.name} in travellers' trips yet. See live prices for the rest of ${city.name}.` : 'No stays match. Try fewer filters.'}
        </ThemedText>
        <Pressable onPress={clear}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Clear filters
          </ThemedText>
        </Pressable>
      </View>
    ) : (
      <Grid minWidth={230} max={wide ? 2 : 3} rowGap={Spacing.four}>
        {withFeatured(results, featuredStay, { all: stays, only: filtered ? results : undefined }).map(({ place: p, featured }) => {
          const f = facts.get(p.key) ?? { price: priceLevel(p), brand: brandOf(p.title), style: stayStyle(p), area: undefined, hearts: 0 };
          const kicker = [p.pick ? 'Our pick' : null, f.style !== 'Other' ? f.style : null, f.price ? priceLabel(f.price) : null].filter(Boolean).join(' · ');
          const meta = [
            f.area,
            f.brand !== 'independent' ? BRANDS.find((b) => b.value === f.brand)?.label : null,
            p.pick && p.pick !== 'Our pick' && !p.trips.length ? p.pick : null,
          ]
            .filter(Boolean)
            .join(' · ');
          const booking = stayBooking({ name: p.title, where: city.name, placeKey: placeKeyOf(p.title, p.location), subtype: p.subtype });
          return (
            <ThingCard
              key={p.key}
              place={p}
              featured={featured}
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
      <LookGroup>
      <SubpageHead
        city={city}
        title={heading}
        note={
          inArea
            ? `Hotels in ${inArea.name} that travellers stayed at, with what they thought ($ levels are a rough guide from the brand). Or every hotel in ${city.name} with live prices.`
            : "Hotels travellers stayed at and our picks, with what they thought ($ levels are a rough guide from the brand). Or every hotel in town with live prices."
        }
        back={inArea ? { label: inArea.name, href: areaHref(inArea) as never } : undefined}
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
          {areas.length ? <MultiSelect label="Neighbourhood" values={area} options={areas.map((a) => ({ value: a, label: a }))} onChange={setArea} /> : null}
          <MultiSelect label="Brand" values={brand} options={brands} onChange={setBrand} />
        </FilterBar>
      </View>

      {onWeb && !wide && (
        <Segmented
          options={[{ value: 'list', label: 'List', icon: 'list' }, { value: 'map', label: 'Map', icon: 'map' }]}
          value={showMap ? 'map' : 'list'}
          onChange={(v) => setShowMap(v === 'map')}
        />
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
      </LookGroup>
    </Screen>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: 'row', gap: Spacing.four, alignItems: 'flex-start' },
  mapSide: { width: '46%', position: 'sticky' as 'relative', top: Spacing.three } as object,
  tabs: { flexDirection: 'row', gap: Spacing.four, borderBottomWidth: 1 },
  tab: { paddingVertical: Spacing.two, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
});
