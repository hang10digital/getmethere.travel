import { useState } from 'react';

import { DealCard, SampleNote } from '@/components/deal-card';
import { ExploreTabs, FilterPanel, SearchBox, Select } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { daysBetween, formatDay } from '@/lib/dates';
import { hotelDealItems, hotelStatus, isDream, money, monthOf, percentOff, SAMPLE_HOTEL_DEALS, type HotelDeal } from '@/lib/deals';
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
const PRICES = [150, 250, 400, 600].map((n) => ({ value: n, label: `Under ${money(n)}` }));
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
  const [month, setMonth] = useState<string>();
  const [mine, setMine] = useState(false);
  const [brand, setBrand] = useState<string>();
  const [country, setCountry] = useState<string>();
  const [maxPrice, setMaxPrice] = useState<number>();
  const [sort, setSort] = useState<Sort>('drop');
  const [showMore, setShowMore] = useState(false);

  const dreams = user?.dreamDestinations ?? [];
  const q = query.trim().toLowerCase();
  const months = MONTH_ORDER.filter((m) => SAMPLE_HOTEL_DEALS.some((d) => monthOf(d.checkIn) === m));
  const hasPrograms = !!wallet?.programs.some((p) => programById(p.id)?.kind === 'hotel');

  const results = SAMPLE_HOTEL_DEALS.filter(
    (d) =>
      (!q || `${d.name} ${d.city} ${d.country}`.toLowerCase().includes(q)) &&
      (!month || monthOf(d.checkIn) === month) &&
      (!mine || !!hotelStatus(wallet, d.name)?.status) &&
      (!brand || brandOf(d.name) === brand) &&
      (!country || d.country === country) &&
      (!maxPrice || d.nightly <= maxPrice),
  ).sort((a, b) => {
    const dream = Number(isDream(dreams, b.city, b.country)) - Number(isDream(dreams, a.city, a.country));
    if (dream) return dream;
    return sort === 'cheapest' ? a.nightly - b.nightly : percentOff(b.nightly, b.usual) - percentOff(a.nightly, a.usual);
  });
  const activeCount = [month, mine, brand, country, maxPrice].filter(Boolean).length;
  const filtered = !!(q || activeCount);
  const countries = [...new Set(SAMPLE_HOTEL_DEALS.map((d) => d.country))].sort();
  const clear = () => {
    setQuery('');
    setMonth(undefined);
    setMine(false);
    setBrand(undefined);
    setCountry(undefined);
    setMaxPrice(undefined);
  };

  return (
    <Screen wide>
      <ExploreTabs active="hotels" intro="Hotel deals worth a trip, with your status on the chains you belong to." />

      <SearchBox value={query} onChange={setQuery} placeholder="Search a city, country or hotel" />
      <FilterPanel
        open={showMore}
        onToggle={() => setShowMore(!showMore)}
        activeCount={activeCount}
        count={results.length}
        noun={['deal', 'deals']}
        onClear={filtered ? clear : undefined}
        sorts={SORTS}
        sort={sort}
        onSort={setSort}>
        <Select label="Brand" any="Any brand" value={brand} options={BRANDS} onChange={setBrand} />
        <Select label="Country" any="Any country" value={country} options={countries.map((c) => ({ value: c, label: c }))} onChange={setCountry} />
        <Select label="Month" any="Any month" value={month} options={months.map((m) => ({ value: m, label: m }))} onChange={setMonth} />
        <Select label="Price a night" any="Any price" value={maxPrice} options={PRICES} onChange={setMaxPrice} />
        {hasPrograms && (
          <Select label="Your status" any="All hotels" value={mine ? 'mine' : undefined} options={[{ value: 'mine', label: 'Where I have status' }]} onChange={(v) => setMine(!!v)} />
        )}
      </FilterPanel>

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
    />
  );
}
