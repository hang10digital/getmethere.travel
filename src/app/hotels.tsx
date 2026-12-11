import { useState } from 'react';

import { DealCard, SampleNote } from '@/components/deal-card';
import { ExploreTabs, FilterBar, MultiSelect, SearchBox } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { daysBetween, formatDay } from '@/lib/dates';
import { hotelDealItems, hotelStatus, isDream, money, monthOf, percentOff, SAMPLE_HOTEL_DEALS, type HotelDeal } from '@/lib/deals';
import { placeKeyOf } from '@/lib/discover';
import { MONTH_ORDER } from '@/lib/explore';
import { selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import { hotelProgramOf, programById, type Wallet } from '@/lib/wallet';

type Sort = 'drop' | 'cheapest';
/** The big chains, by loyalty program, plus everything else. */
const BRANDS: { value: string; label: string }[] = [
  { value: 'hilton', label: 'Hilton' },
  { value: 'marriott', label: 'Marriott' },
  { value: 'hyatt', label: 'Hyatt' },
  { value: 'ihg', label: 'IHG' },
  { value: 'accor', label: 'Accor' },
  { value: 'independent', label: 'Independent' },
];
/** Price a night bands. */
const PRICE_BANDS = [
  { min: 0, max: 150, label: 'Under $150' },
  { min: 150, max: 300, label: '$150 to $300' },
  { min: 300, max: 500, label: '$300 to $500' },
  { min: 500, max: Infinity, label: '$500+' },
];
const brandOf = (name: string) => hotelProgramOf(name)?.id ?? 'independent';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'drop', label: 'Best deal' },
  { value: 'cheapest', label: 'Cheapest' },
];

/** Explore → Hotels: hotel deals, with your loyalty status shown on the chains you belong to. */
export default function HotelsScreen() {
  const user = useStore(selectCurrentUser);
  const wallet = useStore(selectMyWallet);
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState<string[]>([]);
  const [mine, setMine] = useState(false);
  const [brand, setBrand] = useState<string[]>([]);
  const [country, setCountry] = useState<string[]>([]);
  const [price, setPrice] = useState<number[]>([]);
  const [sort, setSort] = useState<Sort>('drop');

  const dreams = user?.dreamDestinations ?? [];
  const q = query.trim().toLowerCase();
  const months = MONTH_ORDER.filter((m) => SAMPLE_HOTEL_DEALS.some((d) => monthOf(d.checkIn) === m));
  const hasPrograms = !!wallet?.programs.some((p) => programById(p.id)?.kind === 'hotel');

  const results = SAMPLE_HOTEL_DEALS.filter(
    (d) =>
      (!q || `${d.name} ${d.city} ${d.country}`.toLowerCase().includes(q)) &&
      (!month.length || month.includes(monthOf(d.checkIn))) &&
      (!mine || !!hotelStatus(wallet, d.name)?.status) &&
      (!brand.length || brand.includes(brandOf(d.name))) &&
      (!country.length || country.includes(d.country)) &&
      (!price.length || price.some((i) => d.nightly >= PRICE_BANDS[i].min && d.nightly < PRICE_BANDS[i].max)),
  ).sort((a, b) => {
    const dream = Number(isDream(dreams, b.city, b.country)) - Number(isDream(dreams, a.city, a.country));
    if (dream) return dream;
    return sort === 'cheapest' ? a.nightly - b.nightly : percentOff(b.nightly, b.usual) - percentOff(a.nightly, a.usual);
  });
  const activeCount = [month.length, mine, brand.length, country.length, price.length].filter(Boolean).length;
  const filtered = !!(q || activeCount);
  const countries = [...new Set(SAMPLE_HOTEL_DEALS.map((d) => d.country))].sort();
  const clear = () => {
    setQuery('');
    setMonth([]);
    setMine(false);
    setBrand([]);
    setCountry([]);
    setPrice([]);
  };

  return (
    <Screen>
      <ExploreTabs active="hotels" intro="Hotel deals worth a trip, with your status on the chains you belong to." />

      <SearchBox value={query} onChange={setQuery} placeholder="Search a city, country or hotel" />
      <FilterBar count={results.length} noun={['deal', 'deals']} onClear={filtered ? clear : undefined} sorts={SORTS} sort={sort} onSort={setSort}>
        <MultiSelect label="Brand" values={brand} options={BRANDS} onChange={setBrand} />
        <MultiSelect label="Country" values={country} options={countries.map((c) => ({ value: c, label: c }))} onChange={setCountry} />
        <MultiSelect label="Month" values={month} options={months.map((m) => ({ value: m, label: m }))} onChange={setMonth} />
        <MultiSelect label="Price a night" values={price} options={PRICE_BANDS.map((b, i) => ({ value: i, label: b.label }))} onChange={setPrice} />
        {hasPrograms && (
          <MultiSelect label="Status" values={mine ? ['mine'] : []} options={[{ value: 'mine', label: 'Where I have status' }]} onChange={(v) => setMine(v.length > 0)} />
        )}
      </FilterBar>

      <SampleNote what="rates" />
      {results.length === 0 && <ThemedText themeColor="textSecondary">No deals match. Try fewer filters.</ThemedText>}
      <CardGrid>
        {results.map((d) => (
          <HotelDealCard key={d.id} deal={d} wallet={wallet} dream={isDream(dreams, d.city, d.country)} />
        ))}
      </CardGrid>
    </Screen>
  );
}

function HotelDealCard({ deal: d, wallet, dream }: { deal: HotelDeal; wallet: Wallet | null; dream: boolean }) {
  const nights = daysBetween(d.checkIn, d.checkOut).length - 1;
  const chain = hotelStatus(wallet, d.name);
  return (
    <DealCard
      id={d.id}
      photoOf={d.name}
      photoFallback={d.city}
      icon="🏨"
      kicker={`${d.city} · ${d.country}`}
      title={d.name}
      price={money(d.nightly)}
      priceNote="a night"
      off={percentOff(d.nightly, d.usual)}
      badge={dream ? '★ On your dream list' : undefined}
      facts={[`e.g. ${formatDay(d.checkIn)} to ${formatDay(d.checkOut)} (${nights} ${nights === 1 ? 'night' : 'nights'})`, d.note].filter(Boolean).join(' · ')}
      extra={
        chain ? (
          <ThemedText type="small" style={chain.status ? { color: Accent } : undefined} themeColor={chain.status ? undefined : 'textSecondary'}>
            {chain.status
              ? `${chain.program.name}${chain.status === 'member' ? ' member' : ` ${chain.status}`}: you earn points and status perks here`
              : `Earns ${chain.program.name} points`}
          </ThemedText>
        ) : null
      }
      tripTitle={`${d.city} trip`}
      items={hotelDealItems(d)}
      heart={{ kind: 'place', key: placeKeyOf(d.name, d.city), name: d.name, category: 'stay', subtype: 'hotel', location: d.city }}
    />
  );
}
