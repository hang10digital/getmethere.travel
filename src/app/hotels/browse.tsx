import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { QuietLinks } from '@/components/brand-ui';
import { HotelDealCard, HotelDealRow } from '@/components/hotel-deal-card';
import { brandOfProgram, hotelBrandHref } from '@/lib/hotel-brands';
import { AiAnswer, AiPicksHead, AiSearchBar, PickWhy, useAiSearch } from '@/components/ai-search';
import { FilterBar, MultiSelect, SearchBox, SearchDrop, ShowMore, usePaging } from '@/components/explore-ui';
import { HotelTabs } from '@/components/hotel-tabs';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Chip, Screen, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { townOf, useNextTrip } from '@/lib/hotel-search';
import { daysUntil } from '@/lib/dates';
import { hotelStatus, SAMPLE_HOTEL_DEALS, type HotelDeal } from '@/lib/deals';
import { cityKeyOf, citySlug, placeKeyOf } from '@/lib/discover';
import { useKnownCities } from '@/hooks/use-cities';
import { loadCatalogStays, loadPlaceRowsLite } from '@/lib/api';
import { placeOf } from '@/lib/geo';
import { placeInfo } from '@/lib/places';
import { adminHidden } from '@/lib/travel-place';
import type { StoredPlaceInfo } from '@/lib/place-info';
import { PRICE_LEVELS, priceLabel, priceLevel, STAY_STYLES, stayStyle } from '@/lib/stays';
import { selectMyWallet, useStore } from '@/lib/store';
import { hotelProgramOf, programById } from '@/lib/wallet';
import { usePageMeta } from '@/lib/page-meta';
import type { AiField } from '@/lib/discover-ai';
import { LookGroup } from '@/components/look-group';
import '@/lib/geo-now';

type Sort = 'picked' | 'name' | 'city' | 'class' | 'priceUp' | 'priceDown';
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
const SORTS: { value: Sort; label: string }[] = [
  { value: 'picked', label: 'Most popular' },
  { value: 'class', label: 'Highest class' },
  { value: 'priceUp', label: 'Price guide: low to high' },
  { value: 'priceDown', label: 'Price guide: high to low' },
  { value: 'city', label: 'City A to Z' },
  { value: 'name', label: 'Name A to Z' },
];

/**
 * Explore → Hotels: hotels we like, with your loyalty status shown on the chains you belong to.
 * There's no hotel price feed, so no prices here: "See prices" opens the hotel on a booking site through Stay22.
 */
export default function HotelsScreen() {
  usePageMeta({ title: 'Hotels', description: 'Find hotels by city and neighbourhood, compare prices, and see where travellers actually stayed.' });
  const wallet = useStore(selectMyWallet);
  const [query, setQuery] = useState('');
  const [mine, setMine] = useState(false);
  const [brand, setBrand] = useState<string[]>([]);
  const [country, setCountry] = useState<string[]>([]);
  const [stars, setStars] = useState<string[]>([]);
  const [price, setPrice] = useState<string[]>([]);
  const [style, setStyle] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('picked');
  const [view, setView] = useState<'cards' | 'list'>('cards');

  // No Dream list badge here: a dream of "Australia" would tag every Australian hotel in the catalog (Mark, 2026-12-17).
  const { hotels: all, loading } = useAllHotels();
  const q = query.trim().toLowerCase();
  const hasPrograms = !!wallet?.programs.some((p) => programById(p.id)?.kind === 'hotel');

  // Star class comes from what OpenStreetMap says about each hotel, saved on its place row (the same "Class" its page shows).
  const rows = useStore((st) => st.placeRows);
  useEffect(() => {
    // Catalog hotels bring their class with them; only our picks need their place rows read.
    void loadPlaceRowsLite(SAMPLE_HOTEL_DEALS.map((d) => placeKeyOf(d.name, d.city)));
  }, []);
  const starsOf = (d: HotelDeal) => {
    const n = d.stars ?? ((rows?.[placeKeyOf(d.name, d.city)]?.info as StoredPlaceInfo | undefined)?.osm?.stars) ?? 0;
    return n ? String(n) : '';
  };
  const kindOf = (d: HotelDeal) => ({ title: d.name, subtype: d.subtype ?? 'hotel' });
  const priceOf = (d: HotelDeal) => String(priceLevel(kindOf(d)) ?? '');

  type F = { q: string; mine: boolean; brand: string[]; country: string[]; stars: string[]; price: string[]; style: string[] };
  const keep = (f: F) => (d: HotelDeal) =>
    (!f.q || `${d.name} ${d.city} ${d.country}`.toLowerCase().includes(f.q)) &&
    (!f.mine || !!hotelStatus(wallet, d.name)?.status) &&
    (!f.brand.length || f.brand.includes(brandOf(d.name))) &&
    (!f.country.length || f.country.includes(d.country)) &&
    (!f.stars.length || f.stars.includes(starsOf(d))) &&
    (!f.price.length || f.price.includes(priceOf(d))) &&
    (!f.style.length || f.style.includes(stayStyle(kindOf(d))));
  // Most popular: the hotels travellers save, stay at and vote for, then our 30 hand picks, then the best known,
  // spread out so one country doesn't fill the top (spreadByCountry). Hotels with no class or price guide go
  // last on those sorts.
  const num = (v: string, none: number) => (v ? Number(v) : none);
  const order: Record<Sort, (a: HotelDeal, b: HotelDeal) => number> = {
    picked: (a, b) => (b.score ?? 0) - (a.score ?? 0) || Number(!!b.pick) - Number(!!a.pick) || (b.fame ?? 0) - (a.fame ?? 0),
    class: (a, b) => num(starsOf(b), 0) - num(starsOf(a), 0),
    priceUp: (a, b) => num(priceOf(a), 99) - num(priceOf(b), 99),
    priceDown: (a, b) => num(priceOf(b), 0) - num(priceOf(a), 0),
    city: (a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name),
    name: (a, b) => a.name.localeCompare(b.name),
  };
  const sorted = all.filter(keep({ q, mine, brand, country, stars, price, style })).sort(order[sort]);
  const results = sort === 'picked' ? spreadByCountry(sorted) : sorted;
  const activeCount = [mine, brand.length, country.length, stars.length, price.length, style.length].filter(Boolean).length;
  const filtered = !!(q || activeCount);
  // Every class, with how many hotels have it so far (classes fill in as OpenStreetMap is checked: api/hotel-stars.ts).
  const starCounts = new Map<string, number>();
  for (const d of all) {
    const n = starsOf(d);
    if (n) starCounts.set(n, (starCounts.get(n) ?? 0) + 1);
  }
  const starOptions = [5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${'★'.repeat(n)} ${n}-star · ${(starCounts.get(String(n)) ?? 0).toLocaleString('en-US')}` }));
  const priceOptions = PRICE_LEVELS.filter((l) => all.some((d) => priceOf(d) === String(l.value))).map((l) => ({ value: String(l.value), label: `${priceLabel(l.value)} · ${l.hint}` }));
  const styleOptions = STAY_STYLES.filter((st) => all.some((d) => stayStyle(kindOf(d)) === st)).map((st) => ({ value: st, label: st }));
  const countries = [...new Set(all.map((d) => d.country).filter(Boolean))].sort();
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
        return all.filter(keep({ q: text, mine: arr('mine').length > 0, brand: arr('brand'), country: arr('country'), stars: arr('stars'), price: arr('price'), style: arr('style') }));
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
  const rest = matched.filter((d) => !pickedIds.has(d.id));
  const paging = usePaging(rest, JSON.stringify([q, mine, brand, country, stars, price, style, sort, view, ai.matches?.size ?? -1]), 48);
  const cityKeys = useKnownCities([...picked.map((x) => x.deal), ...paging.page].map((d) => cityKeyOf(d.city) ?? ''));

  return (
    <Screen>
      <LookGroup>
      <HotelTabs active="deals" intro="" />
      <NextTripLine />

      <FilterBar
        search={
          <AiSearchBar
            ai={ai}
            placeholder="Ask: best beach hotels for a honeymoon"
            ideas={['Best beach hotels for a honeymoon', 'Hyatts in Europe', 'Where can I use my hotel status?']}
            renderOff={(toggle) => (
              <>
                <SearchDrop label="Search" value={query} onClear={() => setQuery('')}>
                  {(close) => <SearchBox compact autoFocus value={query} onChange={setQuery} placeholder="A city, country or hotel" onSubmit={close} />}
                </SearchDrop>
                {toggle}
              </>
            )}
          />
        }
        count={matched.length} noun={['hotel', 'hotels']} onClear={filtered ? clear : undefined}
        sorts={SORTS}
        sort={sort}
        onSort={setSort}
        end={
          <Segmented
            options={[
              { value: 'cards', label: 'Cards', icon: 'grid' },
              { value: 'list', label: 'List', icon: 'list' },
            ]}
            value={view}
            onChange={setView}
            accessibilityLabel="Show hotels as"
            small
          />
        }>
        <MultiSelect label="Brand" values={brand} options={BRANDS} onChange={setBrand} />
        <MultiSelect label="Country" values={country} options={countries.map((c) => ({ value: c, label: c }))} onChange={setCountry} />
        <MultiSelect label="Class" values={stars} options={starOptions} onChange={setStars} />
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
                <HotelDealCard deal={d} wallet={wallet} dream={false} hasCityPage={cityKeys.has(cityKeyOf(d.city) ?? '')} />
              </View>
            ))}
          </CardGrid>
        </>
      ) : null}
      {matched.length === 0 && !loading && <ThemedText themeColor="textSecondary">{ai.matches ? 'Nothing here fits that question. Try asking it another way.' : 'No hotels match. Try fewer filters.'}</ThemedText>}
      {view === 'list' ? (
        <View style={{ gap: Spacing.two }}>
          {paging.page.map((d) => (
            <HotelDealRow
              key={d.id}
              deal={d}
              wallet={wallet}
              dream={false}
              facts={{
                stars: starsOf(d),
                price: priceOf(d) ? priceLabel(Number(priceOf(d))) : undefined,
                style: stayStyle(kindOf(d)) || undefined,
              }}
            />
          ))}
        </View>
      ) : (
        <CardGrid>
          {paging.page.map((d) => (
            <HotelDealCard key={d.id} deal={d} wallet={wallet} dream={false} hasCityPage={cityKeys.has(cityKeyOf(d.city) ?? '')} />
          ))}
        </CardGrid>
      )}
      <ShowMore shown={paging.shown} total={paging.total} noun="hotels" onPress={paging.more} />
      {loading ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading more hotels…
        </ThemedText>
      ) : null}
      </LookGroup>
    </Screen>
  );
}

/** How many hotels must come between two from the same country near the top of Most popular. */
const COUNTRY_GAP = 3;
/**
 * The same list in nearly the same order, but a hotel waits its turn when one of the last few shown is in
 * the same country, so the first page is a mix (not ten hotels in Sydney). Waiting hotels go first as soon
 * as they fit; once only one country is left, the rest follow in order.
 */
function spreadByCountry(list: HotelDeal[], gap = COUNTRY_GAP): HotelDeal[] {
  const out: HotelDeal[] = [];
  const waiting: HotelDeal[] = [];
  const fits = (d: HotelDeal) => !d.country || !out.slice(-gap).some((x) => x.country === d.country);
  const drain = () => {
    for (let i = waiting.findIndex(fits); i >= 0; i = waiting.findIndex(fits)) out.push(waiting.splice(i, 1)[0]);
  };
  for (const d of list) {
    drain();
    if (fits(d)) out.push(d);
    else waiting.push(d);
  }
  while (waiting.length) {
    drain();
    if (waiting.length) out.push(waiting.shift()!);
  }
  return out;
}

/** "Portugal" for "Lisbon": from our place list first, then the city → country table. */
const countryOf = (town: string) => placeOf(town)?.country ?? placeInfo(town).country ?? '';

/**
 * Every hotel we know: our 30 hand picks (with their notes) first, then every stay in the places catalog,
 * best known first, each once. The catalog comes in a thousand at a time, so the page fills as it loads.
 */
function useAllHotels(): { hotels: HotelDeal[]; loading: boolean } {
  // Our own copies of the picks, so the catalog's photo and class can be added without touching the shared list.
  const [ours] = useState(() => SAMPLE_HOTEL_DEALS.map((d) => ({ ...d })));
  const [catalog, setCatalog] = useState<HotelDeal[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    const picks = new Map(ours.map((d) => [placeKeyOf(d.name, d.city), d]));
    const toDeals = (rows: Awaited<ReturnType<typeof loadCatalogStays>>) => {
      const out: HotelDeal[] = [];
      for (const r of rows) {
        const key = `${r.cityKey}/${r.slug}`;
        const pick = picks.get(placeKeyOf(r.name, r.location)) ?? picks.get(key);
        // One of ours: keep it once, with the catalog's photo and class.
        if (pick) {
          pick.photoUrl ??= r.photoUrl;
          pick.stars ??= r.stars;
          pick.fame ??= r.fame;
          pick.score = r.score;
          continue;
        }
        if (adminHidden(key) === true) continue;
        const city = r.location.split(',')[0].trim() || r.cityKey;
        out.push({ id: `c-${key}`, name: r.name, city, country: countryOf(r.location), subtype: r.subtype, photoUrl: r.photoUrl, stars: r.stars, fame: r.fame, score: r.score });
      }
      return out;
    };
    loadCatalogStays((sofar) => live && setCatalog(toDeals(sofar)))
      .catch(() => undefined)
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [ours]);
  return { hotels: [...ours, ...catalog], loading };
}

/** One quiet line for the next trip: "Next trip: Carlsbad in 10 days · Search Carlsbad hotels →". Hidden with no upcoming trip. */
function NextTripLine() {
  const next = useNextTrip();
  const known = useKnownCities(next ? [cityKeyOf(next.city) ?? ''] : []);
  if (!next) return null;
  const town = townOf(next.city);
  const key = cityKeyOf(next.city) ?? '';
  const days = next.start ? daysUntil(next.start) : null;
  const when = days === null ? '' : days === 0 ? ' starts today' : days === 1 ? ' tomorrow' : ` in ${days} days`;
  return (
    <ThemedText type="small" themeColor="textSecondary">
      Next trip: {town}{when} ·{' '}
      <Link href={{ pathname: '/hotels/search', params: { where: next.city } }} style={{ color: Accent }}>
        Search {town} hotels →
      </Link>
      {known.has(key) ? (
        <>
          {' · '}
          <Link href={`/places/${citySlug(key)}/stays`} style={{ color: Accent }}>
            All {town} stays →
          </Link>
        </>
      ) : null}
    </ThemedText>
  );
}

