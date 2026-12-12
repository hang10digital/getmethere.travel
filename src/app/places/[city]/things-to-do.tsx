import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CityMissing, SubpageHead, ThingCard, useCity } from '@/components/city-ui';
import { AreaCard, ExperienceCard, KindTabs } from '@/components/ideas-ui';
import { areaHref } from '@/components/area-ui';
import { areaNamed, useCityAreas, type CityArea } from '@/lib/areas';
import { FilterBar, MultiSelect, SearchBox, ShowMore, usePaging } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { type City, INTERESTS, placeKeyOf, placeMatches, type Experience, type IdeaArea, type Place, type PlaceSort, type TimeOfDay } from '@/lib/discover';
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
type View_ = 'places' | 'experiences' | 'ideas';
const VIEWS: View_[] = ['places', 'experiences', 'ideas'];

const TIME_ORDER: Record<string, number> = { morning: 0, afternoon: 1, evening: 2, 'full day': 3 };

/**
 * Every thing to do in a city, in three kinds (src/lib/plan-kind.ts): real places (one listing each, in a
 * photo grid with filters), bookable experiences (however travellers wrote them, with partners' offers),
 * and loose ideas by part of town, pointing at the places travellers picked there.
 */
export default function ThingsToDoScreen() {
  const params = useLocalSearchParams<{ interest?: string; view?: string }>();
  const [view, setView] = useState<View_>(VIEWS.includes(params.view as View_) ? (params.view as View_) : 'places');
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

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (text: string) => words.every((w) => text.toLowerCase().includes(w));
  const experiences = city.experiences.filter(
    (e) => !words.length || hit([e.name, ...e.ideas.map((i) => `${i.title} ${i.tips.map((t) => t.text).join(' ')}`), ...e.places.map((p) => p.title)].join(' ')),
  );
  const areas = city.ideas
    .map((a): IdeaArea => (!words.length || hit(a.name ?? '') ? a : { ...a, ideas: a.ideas.filter((i) => hit(`${i.title} ${i.tips.map((t) => t.text).join(' ')}`)) }))
    .filter((a) => a.ideas.length);
  const ideaCount = city.ideas.reduce((n, a) => n + a.ideas.length, 0);
  const note = [
    `${all.length} ${all.length === 1 ? 'place' : 'places'}`,
    city.experiences.length ? `${city.experiences.length} ${city.experiences.length === 1 ? 'experience' : 'experiences'}` : '',
    ideaCount ? `${ideaCount} loose ${ideaCount === 1 ? 'idea' : 'ideas'}` : '',
  ].filter(Boolean);
  const tabs = [
    { value: 'places' as const, label: 'Places', count: all.length },
    ...(city.experiences.length ? [{ value: 'experiences' as const, label: 'Experiences', count: city.experiences.length }] : []),
    ...(ideaCount ? [{ value: 'ideas' as const, label: 'Ideas', count: ideaCount }] : []),
  ];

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
      <SubpageHead city={city} title={`Things to do in ${city.name}`} note={`${listWords(note)} from travellers' trips, with tickets where you can book ahead.`} />

      <PartnerStrip city={city.name} country={city.country} />

      {tabs.length > 1 && <KindTabs tabs={tabs} active={view} onChange={setView} />}

      {view === 'experiences' ? (
        <>
          <SearchBox value={query} onChange={setQuery} placeholder="Search experiences" />
          <ThemedText themeColor="textSecondary">Things you can book, grouped however travellers wrote them, with where they did them.</ThemedText>
          <ExperienceList list={experiences} city={city} onClear={() => setQuery('')} />
        </>
      ) : view === 'ideas' ? (
        <>
          <SearchBox value={query} onChange={setQuery} placeholder="Search ideas and areas" />
          <ThemedText themeColor="textSecondary">Loose plans by part of town, with the real places travellers picked there.</ThemedText>
          <IdeaList list={areas} city={city} onClear={() => setQuery('')} />
        </>
      ) : (
      <>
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
      </>
      )}
    </Screen>
  );
}

/** A thing to do's tickets link, with any admin fix applied. */
const ticketsOf = (p: Place) => placeTickets({ name: p.title, where: p.location, placeKey: placeKeyOf(p.title, p.location), subtype: p.subtype });

function ExperienceList({ list, city, onClear }: { list: Experience[]; city: City; onClear: () => void }) {
  if (!list.length) return <Nothing city={city.name} onClear={onClear} />;
  return (
    <Grid minWidth={260} max={3} rowGap={Spacing.three}>
      {list.map((e) => (
        <ExperienceCard key={e.key} exp={e} city={city} />
      ))}
    </Grid>
  );
}

function IdeaList({ list, city, onClear }: { list: IdeaArea[]; city: City; onClear: () => void }) {
  const areas = useCityAreas(city);
  if (!list.length) return <Nothing city={city.name} onClear={onClear} />;
  return (
    <Grid minWidth={300} max={2} rowGap={Spacing.three}>
      {list.map((a) => (
        <AreaCard key={a.key} area={a} city={city} href={areaFor(areas, a.name)} />
      ))}
    </Grid>
  );
}

/** The neighbourhood page for an ideas group, when the city has one by that name. */
function areaFor(areas: CityArea[], name: string | undefined) {
  const a = areaNamed(areas, name);
  return a ? areaHref(a) : undefined;
}

function Nothing({ city, onClear }: { city: string; onClear: () => void }) {
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText themeColor="textSecondary">Nothing like that in {city} trips yet.</ThemedText>
      <Pressable onPress={onClear}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          Clear search
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** "a, b and c" */
const listWords = (w: string[]) => (w.length < 2 ? (w[0] ?? '') : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`);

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
