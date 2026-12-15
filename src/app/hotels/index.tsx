import { Link, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { QuietLinks } from '@/components/brand-ui';
import { CitySection } from '@/components/city-ui';
import { DealCard, SampleNote } from '@/components/deal-card';
import { brandOfProgram, hotelBrandHref } from '@/lib/hotel-brands';
import { AiAnswer, AiPicksHead, AiSearchBar, PickWhy, useAiSearch, WithToggle } from '@/components/ai-search';
import { FilterBar, MultiSelect, SearchBox } from '@/components/explore-ui';
import { HotelTabs } from '@/components/hotel-tabs';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Chip, Grid, Screen, useButtonStyle } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { townOf, useNextTripCity } from '@/lib/hotel-search';
import { openPartner } from '@/lib/affiliate';
import { stayBooking } from '@/lib/place-booking';
import { hotelDealItems, hotelStatus, isDream, SAMPLE_HOTEL_DEALS, type HotelDeal } from '@/lib/deals';
import { cityKeyOf, citySlug, placeId, placeKeyOf } from '@/lib/discover';
import { GUIDE_SEEDS } from '@/lib/guides-data';
import { useKnownCities } from '@/hooks/use-cities';
import { loadPlaceRowLite } from '@/lib/api';
import type { StoredPlaceInfo } from '@/lib/place-info';
import { PRICE_LEVELS, priceLabel, priceLevel, STAY_STYLES, stayStyle } from '@/lib/stays';
import { selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import { hotelProgramOf, programById, type Wallet } from '@/lib/wallet';
import { usePageMeta } from '@/lib/page-meta';
import type { AiField } from '@/lib/discover-ai';

type Sort = 'picked';
/** The big chains, by loyalty program, plus everything else. */
const BRANDS: { value: string; label: string }[] = [
  { value: 'hilton', label: 'Hilton' },
  { value: 'marriott', label: 'Marriott' },
  { value: 'hyatt', label: 'Hyatt' },
  { value: 'ihg', label: 'IHG' },
  { value: 'accor', label: 'Accor' },
  { value: 'independent', label: 'Independent' },
];
const brandOf = (name: string) => hotelProgramOf(name)?.id ?? 'independent';
const SORTS: { value: Sort; label: string }[] = [{ value: 'picked', label: 'Our picks' }];

/**
 * Explore → Hotels: hotels we like, with your loyalty status shown on the chains you belong to.
 * There's no hotel price feed, so no prices here: "See prices" opens the hotel on a booking site through Stay22.
 */
export default function HotelsScreen() {
  usePageMeta({ title: 'Hotels', description: 'Find hotels by city and neighbourhood, compare prices, and see where travellers actually stayed.' });
  const user = useStore(selectCurrentUser);
  const wallet = useStore(selectMyWallet);
  const [query, setQuery] = useState('');
  const [mine, setMine] = useState(false);
  const [brand, setBrand] = useState<string[]>([]);
  const [country, setCountry] = useState<string[]>([]);
  const [stars, setStars] = useState<string[]>([]);
  const [price, setPrice] = useState<string[]>([]);
  const [style, setStyle] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('picked');

  const dreams = user?.dreamDestinations ?? [];
  const cityKeys = useKnownCities(SAMPLE_HOTEL_DEALS.map((d) => cityKeyOf(d.city) ?? ''));
  const q = query.trim().toLowerCase();
  const hasPrograms = !!wallet?.programs.some((p) => programById(p.id)?.kind === 'hotel');

  // Star class comes from what OpenStreetMap says about each hotel, saved on its place row (the same "Class" its page shows).
  const rows = useStore((st) => st.placeRows);
  useEffect(() => {
    for (const d of SAMPLE_HOTEL_DEALS) void loadPlaceRowLite(placeKeyOf(d.name, d.city));
  }, []);
  const starsOf = (d: HotelDeal) => {
    const n = ((rows?.[placeKeyOf(d.name, d.city)]?.info as StoredPlaceInfo | undefined)?.osm?.stars) ?? 0;
    return n ? String(n) : '';
  };
  const priceOf = (d: HotelDeal) => String(priceLevel({ title: d.name, subtype: 'hotel' }) ?? '');

  type F = { q: string; mine: boolean; brand: string[]; country: string[]; stars: string[]; price: string[]; style: string[] };
  const keep = (f: F) => (d: HotelDeal) =>
    (!f.q || `${d.name} ${d.city} ${d.country}`.toLowerCase().includes(f.q)) &&
    (!f.mine || !!hotelStatus(wallet, d.name)?.status) &&
    (!f.brand.length || f.brand.includes(brandOf(d.name))) &&
    (!f.country.length || f.country.includes(d.country)) &&
    (!f.stars.length || f.stars.includes(starsOf(d))) &&
    (!f.price.length || f.price.includes(priceOf(d))) &&
    (!f.style.length || f.style.includes(stayStyle({ title: d.name, subtype: 'hotel' })));
  const results = SAMPLE_HOTEL_DEALS.filter(keep({ q, mine, brand, country, stars, price, style })).sort((a, b) => Number(isDream(dreams, b.city, b.country)) - Number(isDream(dreams, a.city, a.country)));
  const activeCount = [mine, brand.length, country.length, stars.length, price.length, style.length].filter(Boolean).length;
  const filtered = !!(q || activeCount);
  const starOptions = [5, 4, 3, 2, 1]
    .filter((n) => SAMPLE_HOTEL_DEALS.some((d) => starsOf(d) === String(n)))
    .map((n) => ({ value: String(n), label: `${'★'.repeat(n)} ${n}-star` }));
  const priceOptions = PRICE_LEVELS.filter((l) => SAMPLE_HOTEL_DEALS.some((d) => priceOf(d) === String(l.value))).map((l) => ({ value: String(l.value), label: `${priceLabel(l.value)} · ${l.hint}` }));
  const styleOptions = STAY_STYLES.filter((st) => SAMPLE_HOTEL_DEALS.some((d) => stayStyle({ title: d.name, subtype: 'hotel' }) === st)).map((st) => ({ value: st, label: st }));
  const countries = [...new Set(SAMPLE_HOTEL_DEALS.map((d) => d.country))].sort();
  const clear = () => {
    setQuery('');
    setMine(false);
    setBrand([]);
    setCountry([]);
    setStars([]);
    setPrice([]);
    setStyle([]);
  };

  // ✨ AI search: the question becomes these same filters, plus a few top hotels from the list.
  const aiFields: AiField[] = [
    { key: 'query', label: 'Search', kind: 'text', hint: 'One city, country or hotel name, matched against the list. Empty when other filters say it', get: () => query, set: setQuery },
    { key: 'brand', label: 'Brand', kind: 'multi', options: BRANDS, get: () => brand, set: setBrand },
    { key: 'country', label: 'Country', kind: 'multi', options: countries.map((c) => ({ value: c, label: c })), get: () => country, set: setCountry },
    { key: 'stars', label: 'Class', kind: 'multi', options: starOptions, get: () => stars, set: setStars },
    { key: 'price', label: 'Price guide', kind: 'multi', options: priceOptions, get: () => price, set: setPrice },
    { key: 'style', label: 'Style', kind: 'multi', options: styleOptions, get: () => style, set: setStyle },
    ...(hasPrograms
      ? [{ key: 'mine', label: 'Status', kind: 'multi' as const, options: [{ value: 'mine', label: 'Where I have status' }], get: () => (mine ? ['mine'] : []), set: (v: string[]) => setMine(v.length > 0) }]
      : []),
  ];
  const ai = useAiSearch<Sort, HotelDeal>({
    page: 'hotels',
    fields: aiFields,
    sorts: SORTS,
    sort,
    setSort,
    judge: {
      noun: 'hotels',
      load: async (v) => {
        const arr = (k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []);
        const text = typeof v.query === 'string' ? v.query.trim().toLowerCase() : '';
        return SAMPLE_HOTEL_DEALS.filter(keep({ q: text, mine: arr('mine').length > 0, brand: arr('brand'), country: arr('country'), stars: arr('stars'), price: arr('price'), style: arr('style') }));
      },
      id: (d) => d.id,
      label: (d) => `${d.name}, ${d.city}, ${d.country}${d.note ? `. ${d.note}` : ''}`,
    },
  });
  // Only the hotels that really fit the question, while the AI's answer is showing.
  const matched = ai.matches ? results.filter((d) => ai.matches!.has(d.id)) : results;
  const picked = ai.picks
    .map((p) => ({ deal: matched.find((d) => d.id === p.id), why: p.why }))
    .filter((x): x is { deal: HotelDeal; why: string } => !!x.deal);
  const pickedIds = new Set(picked.map((x) => x.deal.id));

  return (
    <Screen>
      <HotelTabs active="deals" intro="Hotels worth a trip, with your status on the chains you belong to. Search for prices on your dates, or see each city's full list on its page." />
      <HomeStrip />
      <WhereToStay />

      <AiSearchBar
        ai={ai}
        placeholder="Ask: best beach hotels for a honeymoon"
        ideas={['Best beach hotels for a honeymoon', 'Hyatts in Europe', 'Where can I use my hotel status?']}
        renderOff={(toggle) => (
          <WithToggle toggle={toggle}>
            <SearchBox value={query} onChange={setQuery} placeholder="Search a city, country or hotel" roomRight={110} />
          </WithToggle>
        )}
      />
      <FilterBar count={matched.length} noun={['hotel', 'hotels']} onClear={filtered ? clear : undefined} sorts={SORTS} sort={sort} onSort={setSort}>
        <MultiSelect label="Brand" values={brand} options={BRANDS} onChange={setBrand} />
        <MultiSelect label="Country" values={country} options={countries.map((c) => ({ value: c, label: c }))} onChange={setCountry} />
        {starOptions.length > 0 && <MultiSelect label="Class" values={stars} options={starOptions} onChange={setStars} />}
        <MultiSelect label="Price guide" values={price} options={priceOptions} onChange={setPrice} />
        <MultiSelect label="Style" values={style} options={styleOptions} onChange={setStyle} />
        {hasPrograms && <Chip label="Where I have status" selected={mine} onPress={() => setMine(!mine)} />}
      </FilterBar>
      <QuietLinks
        links={[
          ...brand
            .map((id) => brandOfProgram(id))
            .filter((b): b is NonNullable<typeof b> => !!b)
            .map((b) => ({ href: hotelBrandHref(b.id), label: `About ${b.name}` })),
          { href: '/hotels/brands', label: 'All hotel brands' },
          { href: '/rewards', label: 'Rewards programs' },
        ]}
      />

      <AiAnswer ai={ai} />
      {picked.length ? (
        <>
          <AiPicksHead ai={ai} noun="hotels" />
          <CardGrid>
            {picked.map(({ deal: d, why }) => (
              <View key={d.id} style={{ flex: 1, gap: Spacing.one }}>
                <PickWhy why={why} />
                <HotelDealCard deal={d} wallet={wallet} dream={isDream(dreams, d.city, d.country)} hasCityPage={cityKeys.has(cityKeyOf(d.city) ?? '')} />
              </View>
            ))}
          </CardGrid>
        </>
      ) : null}
      <SampleNote>Tap See prices for live rates and availability.</SampleNote>
      {matched.length === 0 && <ThemedText themeColor="textSecondary">{ai.matches ? 'Nothing here fits that question. Try asking it another way.' : 'No hotels match. Try fewer filters.'}</ThemedText>}
      <CardGrid>
        {matched.filter((d) => !pickedIds.has(d.id)).map((d) => (
          <HotelDealCard key={d.id} deal={d} wallet={wallet} dream={isDream(dreams, d.city, d.country)} hasCityPage={cityKeys.has(cityKeyOf(d.city) ?? '')} />
        ))}
      </CardGrid>
    </Screen>
  );
}

/** "Where to stay in <next trip's city>": the city's hotels, neighbourhoods, guide and a price search. Never the home city. */
function WhereToStay() {
  const home = useNextTripCity();
  const key = cityKeyOf(home) ?? '';
  const known = useKnownCities(key ? [key] : []);
  const town = townOf(home);
  const slug = citySlug(key);
  if (!home || !known.has(key)) return null;
  const links: { href: Href; title: string; note: string }[] = [
    { href: `/places/${slug}/stays`, title: `Every hotel in ${town}`, note: 'Where travellers stayed, on a map, with filters for brand, style and price.' },
    { href: `/places/${slug}/areas`, title: `${town} neighbourhoods`, note: 'Which part of town suits you, before you pick a hotel.' },
    ...(GUIDE_SEEDS[key] ? [{ href: `/places/${slug}/guide` as Href, title: `${town} guide`, note: 'Our long read on the city: where to go, eat and stay.' }] : []),
    { href: { pathname: '/hotels/search', params: { where: home } }, title: `Hotel prices in ${town}`, note: 'Every hotel with prices for your dates.' },
  ];
  return (
    <CitySection title={`Where to stay in ${town}`}>
      <Grid minWidth={240} max={4} rowGap={Spacing.three}>
        {links.map((g) => (
          <Link key={g.title} href={g.href}>
            <ThemedText>
              <ThemedText style={{ color: Accent }}>{g.title} →</ThemedText>
              {'\n'}
              <ThemedText type="small" themeColor="textSecondary">
                {g.note}
              </ThemedText>
            </ThemedText>
          </Link>
        ))}
      </Grid>
    </CitySection>
  );
}

/** The next trip's city: its full hotel list and a price search for it. Hidden when no trip is coming up. */
function HomeStrip() {
  const theme = useTheme();
  const primary = useButtonStyle('primary', 'sm');
  const secondary = useButtonStyle('secondary', 'sm');
  const home = useNextTripCity();
  const cityKeys = useKnownCities(home ? [cityKeyOf(home) ?? ''] : []);
  const town = townOf(home);
  const key = cityKeyOf(home) ?? '';
  if (!home) return null;
  return (
    <View style={[styles.strip, { backgroundColor: theme.backgroundElement }]}>
      <View style={{ flex: 1, minWidth: 220, gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          Staying in {town}?
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Prices for your dates, or every hotel travellers stayed at.
        </ThemedText>
      </View>
      <View style={styles.stripLinks}>
        <Link href={{ pathname: '/hotels/search', params: { where: home } }} asChild>
          <Pressable style={primary.container}>
            <ThemedText type="smallBold" style={{ color: primary.text }}>
              Hotel prices in {town}
            </ThemedText>
          </Pressable>
        </Link>
        {cityKeys.has(key) ? (
          <Link href={`/places/${citySlug(key)}/stays`} asChild>
            <Pressable style={secondary.container}>
              <ThemedText type="smallBold" style={{ color: secondary.text }}>All hotels in {town}</ThemedText>
            </Pressable>
          </Link>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, borderRadius: 14, padding: Spacing.three },
  stripLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});

function HotelDealCard({ deal: d, wallet, dream, hasCityPage }: { deal: HotelDeal; wallet: Wallet | null; dream: boolean; hasCityPage: boolean }) {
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
