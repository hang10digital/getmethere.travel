import { useState } from 'react';

import { QuietLinks } from '@/components/brand-ui';
import { DealCard, SampleNote } from '@/components/deal-card';
import { brandOfProgram, hotelBrandHref } from '@/lib/hotel-brands';
import { ExploreTabs, FilterBar, MultiSelect, SearchBox } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { openPartner } from '@/lib/affiliate';
import { stayBooking } from '@/lib/place-booking';
import { hotelDealItems, hotelStatus, isDream, SAMPLE_HOTEL_DEALS, type HotelDeal } from '@/lib/deals';
import { cityKeyOf, citySlug, placeId, placeKeyOf } from '@/lib/discover';
import { useKnownCities } from '@/hooks/use-cities';
import { selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import { hotelProgramOf, programById, type Wallet } from '@/lib/wallet';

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
  const user = useStore(selectCurrentUser);
  const wallet = useStore(selectMyWallet);
  const [query, setQuery] = useState('');
  const [mine, setMine] = useState(false);
  const [brand, setBrand] = useState<string[]>([]);
  const [country, setCountry] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('picked');

  const dreams = user?.dreamDestinations ?? [];
  const cityKeys = useKnownCities(SAMPLE_HOTEL_DEALS.map((d) => cityKeyOf(d.city) ?? ''));
  const q = query.trim().toLowerCase();
  const hasPrograms = !!wallet?.programs.some((p) => programById(p.id)?.kind === 'hotel');

  const results = SAMPLE_HOTEL_DEALS.filter(
    (d) =>
      (!q || `${d.name} ${d.city} ${d.country}`.toLowerCase().includes(q)) &&
      (!mine || !!hotelStatus(wallet, d.name)?.status) &&
      (!brand.length || brand.includes(brandOf(d.name))) &&
      (!country.length || country.includes(d.country)),
  ).sort((a, b) => Number(isDream(dreams, b.city, b.country)) - Number(isDream(dreams, a.city, a.country)));
  const activeCount = [mine, brand.length, country.length].filter(Boolean).length;
  const filtered = !!(q || activeCount);
  const countries = [...new Set(SAMPLE_HOTEL_DEALS.map((d) => d.country))].sort();
  const clear = () => {
    setQuery('');
    setMine(false);
    setBrand([]);
    setCountry([]);
  };

  return (
    <Screen>
      <ExploreTabs active="hotels" intro="Hotels worth a trip, with your status on the chains you belong to. Each city's full list, with live prices, is on its page." />

      <SearchBox value={query} onChange={setQuery} placeholder="Search a city, country or hotel" />
      <FilterBar count={results.length} noun={['hotel', 'hotels']} onClear={filtered ? clear : undefined} sorts={SORTS} sort={sort} onSort={setSort}>
        <MultiSelect label="Brand" values={brand} options={BRANDS} onChange={setBrand} />
        <MultiSelect label="Country" values={country} options={countries.map((c) => ({ value: c, label: c }))} onChange={setCountry} />
        {hasPrograms && (
          <MultiSelect label="Status" values={mine ? ['mine'] : []} options={[{ value: 'mine', label: 'Where I have status' }]} onChange={(v) => setMine(v.length > 0)} />
        )}
      </FilterBar>
      <QuietLinks
        links={[
          ...brand
            .map((id) => brandOfProgram(id))
            .filter((b): b is NonNullable<typeof b> => !!b)
            .map((b) => ({ href: hotelBrandHref(b.id), label: `About ${b.name}` })),
          { href: '/hotel-brands', label: 'All hotel brands' },
          { href: '/rewards', label: 'Rewards programs' },
        ]}
      />

      <SampleNote>Tap See prices for live rates and availability.</SampleNote>
      {results.length === 0 && <ThemedText themeColor="textSecondary">No hotels match. Try fewer filters.</ThemedText>}
      <CardGrid>
        {results.map((d) => (
          <HotelDealCard key={d.id} deal={d} wallet={wallet} dream={isDream(dreams, d.city, d.country)} hasCityPage={cityKeys.has(cityKeyOf(d.city) ?? '')} />
        ))}
      </CardGrid>
    </Screen>
  );
}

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
