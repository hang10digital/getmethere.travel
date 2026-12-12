import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CityMissing, SubpageHead, ThingCard, useCity } from '@/components/city-ui';
import { FilterBar, MultiSelect, SearchBox, ShowMore, usePaging } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { INTERESTS, placeKeyOf, placeMatches, type Place, type PlaceSort, type TimeOfDay } from '@/lib/discover';
import { subtypeOf } from '@/lib/item-types';
import { audioToursUrl, openPartner, ticketsUrl } from '@/lib/affiliate';
import { placeTickets, ticketRank } from '@/lib/place-booking';
import { useTheme } from '@/hooks/use-theme';

const TIMES: { value: TimeOfDay; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
];
type Sort = PlaceSort | 'picked';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'picked', label: 'Recommended' },
  { value: 'added', label: 'Most added' },
  { value: 'time', label: 'Time of day' },
  { value: 'az', label: 'A to Z' },
];
const TIME_ORDER: Record<string, number> = { morning: 0, afternoon: 1, evening: 2, 'full day': 3 };

/** Every thing to do in a city: search, one filter bar, and a dense photo grid. */
export default function ThingsToDoScreen() {
  const params = useLocalSearchParams<{ interest?: string }>();
  const { city, loading, error } = useCity();
  const [query, setQuery] = useState('');
  const [interest, setInterest] = useState<string[]>(params.interest ? [params.interest] : []);
  const [time, setTime] = useState<TimeOfDay[]>([]);
  const [extras, setExtras] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('picked');

  const subtypes = INTERESTS.filter((i) => interest.includes(i.label)).flatMap((i) => i.subtypes);
  const all = city?.places ?? [];
  const places = all
    .filter(
      (p) =>
        placeMatches(p, query) &&
        (!subtypes.length || subtypes.includes(p.subtype)) &&
        (!time.length || (p.timeOfDay && time.includes(p.timeOfDay))) &&
        (!extras.includes('tips') || p.tips.length > 0) &&
        (!extras.includes('popular') || p.trips.length > 1) &&
        (!extras.includes('tickets') || !!ticketsOf(p)),
    )
    .sort(sorter(sort));
  const { page, more, shown, total } = usePaging(places, `${query}|${interest}|${time}|${extras}|${sort}`, 24);

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const interests = INTERESTS.filter((i) => all.some((p) => i.subtypes.includes(p.subtype)));
  const times = TIMES.filter((t) => all.some((p) => p.timeOfDay === t.value));
  const filtered = !!(query || interest.length || time.length || extras.length);
  const clear = () => {
    setQuery('');
    setInterest([]);
    setTime([]);
    setExtras([]);
  };

  return (
    <Screen>
      <SubpageHead city={city} title={`Things to do in ${city.name}`} note={`${all.length} places travellers put in their trips, with tickets where you can book ahead.`} />

      <PartnerStrip city={city.name} country={city.country} />

      <View style={{ gap: Spacing.three, zIndex: 5 }}>
        <SearchBox value={query} onChange={setQuery} placeholder="Search names and tips" />
        <FilterBar count={places.length} noun={['place', 'places']} onClear={filtered ? clear : undefined} sorts={SORTS} sort={sort} onSort={setSort}>
          <MultiSelect
            label="Type"
            values={interest}
            options={interests.map((i) => ({ value: i.label, label: i.label, hint: `${all.filter((p) => i.subtypes.includes(p.subtype)).length} places` }))}
            onChange={setInterest}
          />
          <MultiSelect label="Time of day" values={time} options={times} onChange={setTime} />
          <MultiSelect
            label="More"
            values={extras}
            options={[
              { value: 'popular', label: 'In more than one trip' },
              { value: 'tips', label: 'Has travellers’ tips' },
              { value: 'tickets', label: 'Tickets you can book' },
            ]}
            onChange={setExtras}
          />
        </FilterBar>
      </View>

      {places.length === 0 ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText themeColor="textSecondary">Nothing like that in {city.name} trips yet.</ThemedText>
          <Pressable onPress={clear}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Clear filters
            </ThemedText>
          </Pressable>
        </View>
      ) : (
        <>
          <Grid minWidth={220} max={4} rowGap={Spacing.four}>
            {page.map((p) => {
              const t = ticketsOf(p);
              return (
                <ThingCard
                  key={p.key}
                  place={p}
                  kicker={subtypeOf(p.category, p.subtype).label}
                  book={t ? { label: t.label, url: t.url, source: 'city' } : undefined}
                />
              );
            })}
          </Grid>
          <ShowMore shown={shown} total={total} noun="places" onPress={more} />
        </>
      )}
    </Screen>
  );
}

/** A thing to do's tickets link, with any admin fix applied. */
const ticketsOf = (p: Place) => placeTickets({ name: p.title, where: p.location, placeKey: placeKeyOf(p.title, p.location), subtype: p.subtype });

function sorter(sort: Sort) {
  // Recommended: an exact ticket page first, then a ticket search, then the most added (buildCities' order).
  if (sort === 'picked') return (a: Place, b: Place) => ticketRank(ticketsOf(b)) - ticketRank(ticketsOf(a));
  if (sort === 'az') return (a: Place, b: Place) => a.title.localeCompare(b.title);
  if (sort === 'time') return (a: Place, b: Place) => (TIME_ORDER[a.timeOfDay ?? ''] ?? 4) - (TIME_ORDER[b.timeOfDay ?? ''] ?? 4) || (a.usualTime ?? '').localeCompare(b.usualTime ?? '');
  return () => 0; // buildCities already ranks by how many trips include them
}

/**
 * Bookable things beyond what travellers listed: tickets and attractions (Tiqets) and self-guided
 * audio tours (WeGoTrip) for the whole city. Partner links, so they earn a commission.
 */
function PartnerStrip({ city, country }: { city: string; country?: string }) {
  const theme = useTheme();
  const where = country ? `${city} ${country}` : city;
  const cards = [
    { icon: '🎟️', title: 'Tickets and attractions', note: `Skip-the-line entry in ${city}`, url: ticketsUrl(city) },
    { icon: '🎧', title: 'Audio tours', note: 'Self-guided, on your phone', url: audioToursUrl(where) },
  ];
  return (
    <View style={partner.row}>
      {cards.map((c) => (
        <Pressable
          key={c.title}
          onPress={() => openPartner(c.url, 'city')}
          accessibilityRole="link"
          style={({ pressed }) => [partner.card, { backgroundColor: theme.backgroundElement }, pressed && { opacity: 0.7 }]}>
          <ThemedText style={{ fontSize: 22, lineHeight: 28 }}>{c.icon}</ThemedText>
          <View style={{ flex: 1 }}>
            <ThemedText type="smallBold">{c.title} ↗</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {c.note}
            </ThemedText>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const partner = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  card: { flexGrow: 1, flexBasis: 260, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
});
