import { JumpMenu } from '@/components/jump-menu';
import { usePageTitle } from '@/lib/nav-trail';
import { onPhotoText } from '@/components/photo-scrim';
import { AskBox } from '@/components/ask-box';
import { Link } from 'expo-router';
import { HeroTop, heroUp } from '@/components/hero-top';
import { HeroFacts } from '@/components/hero-facts';
import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { areasHref, NeighbourhoodCard } from '@/components/area-ui';
import { AdminEditButton } from '@/components/admin-edit';
import { CityCoverEditor } from '@/components/city-cover';
import { PhotoCredit } from '@/components/photo-credit';
import { ListCard, newListHref, useCityLists } from '@/components/list-ui';
import { HotelPriceMap } from '@/components/hotel-price-map';
import { HowPeopleGetHere, TopRoutes } from '@/components/route-ui';
import { CityMissing, CitySection, DayPreview, dayTripsHref, daysHref, HowPeoplePlan, listsHref, MONTH_LETTERS, type PlanStat, staysHref, thingsHref, eatHref, experiencesHref, tripsHref, useCity } from '@/components/city-ui';
import { ExperienceTile } from '@/components/ideas-ui';
import { CardGrid, Photo, PlaceCard } from '@/components/place-card';
import { heading, ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { audioToursUrl, openPartner } from '@/lib/affiliate';
import { placeTickets, ticketRank } from '@/lib/place-booking';
import { upcoming, useCityEvents } from '@/lib/city-events';
import { EventCard, eventsHref } from '@/components/event-ui';
import { citySlug, nightsRange, placeKeyOf, topMonths, type City, type Place } from '@/lib/discover';
import { cityStays } from '@/lib/stays';
import { useCityAreas } from '@/lib/areas';
import { costLabel, costOf } from '@/lib/thing-filters';
import { experienceGroups } from '@/lib/experience-types';
import { moreTickets } from '@/lib/ticket-catalog';
import { CUISINES, cuisinesOf, GROUPS, isEating, kindLine, KINDS, kindOf, type KindGroup } from '@/lib/thing-kinds';
import { PeopleGrid, peopleHref, useCityPeople } from '@/components/city-people';
import { ThingCard } from '@/components/city-ui';
import { featuredAsPlace, featuredSlots, useFeatured, withFeatured } from '@/components/featured';
import type { Href } from 'expo-router';
import { useCityCover } from '@/lib/city-photos';
import { Comments, VoteArrows } from '@/components/reviews';
import { PUBLIC_COMMENTS } from '@/lib/features';
import { useContentVotes } from '@/hooks/use-content-votes';
import { cityHeartKey } from '@/lib/hearts';
import { countryByName, flag } from '@/lib/countries';
import { countryHref } from '@/lib/country-links';
import { usePageMeta } from '@/lib/page-meta';
import { CityAirports } from '@/components/city-airports';
import { PassAndToursLines, StorageLine } from '@/components/partner-links-ui';
import { CityCarLine } from '@/components/rental-car-ui';
import { GuideIntro } from '@/components/guide-ui';
import { HScroll } from '@/components/hscroll';
import { SomethingWrong } from '@/components/something-wrong';
import { AskTravellers } from '@/components/qa-ui';
import { LookGroup } from '@/components/look-group';

export default function CityScreen() {
  const { city, loading, error } = useCity();
  usePageTitle(city?.name);
  usePageMeta(
    city
      ? {
          title: `${city.name} travel guide`,
          description: `Plan a trip to ${city.name}: things to do, where to eat and stay, neighbourhoods, sample days and real itineraries from travellers.`,
          type: 'website',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': ['City', 'TouristDestination'],
            name: city.name,
            ...(city.country ? { containedInPlace: { '@type': 'Country', name: city.country } } : {}),
          },
        }
      : null,
  );
  const areas = useCityAreas(city);
  const { lists } = useCityLists(city?.key);
  const cover = useCityCover(city);
  const [editingPhoto, setEditingPhoto] = useState(false);
  const votes = useContentVotes('city', city ? cityHeartKey(city.key) : '');
  const featuredDo = useFeatured(city?.key, 'do');
  const featuredStay = useFeatured(city?.key, 'stay');

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const things = thingCounts(city);
  const hotels = cityStays(city);
  const seeShown = city.places
    .filter((p) => !p.operator && !isEating(kindOf(p)))
    .sort((a, b) => ticketRank(ticketsOfPlace(b)) - ticketRank(ticketsOfPlace(a)))
    .slice(0, PREVIEW);
  const stats = ([
    { value: nightsRange(city.nights) ?? '', label: 'Typical stay', bars: city.nights.length >= 4 ? nightBars(city.nights) : undefined },
    {
      value: topMonths(city) ?? '',
      label: 'Busiest months',
      bars: city.trips.length >= 4 ? { counts: city.monthCounts, labels: MONTH_LETTERS, on: topThree(city.monthCounts), name: 'Trips by month' } : undefined,
    },
    { value: String(things.total), label: 'Things to do', href: thingsHref(city), split: thingSplit(things) },
    city.dayTrips.length
      ? { value: String(city.dayTrips.length), label: city.dayTrips.length === 1 ? 'Day trip out' : 'Day trips out', href: dayTripsHref(city), note: dayTripNote(city) }
      : null,
  ] as (PlanStat | null)[]).filter((s): s is PlanStat => !!s?.value);

  return (
    <Screen>
      <LookGroup>
      {editingPhoto ? <CityCoverEditor city={city} current={cover} onClose={() => setEditingPhoto(false)} /> : null}

      <View style={heroUp}>
        <Photo id={city.key} url={cover?.url} icon="📍" height={300} alt={city.country ? `${city.name}, ${city.country}` : city.name} hero />
        <HeroTop links={[{ label: '← All cities', href: '/world' }]}>
          <AdminEditButton label="Edit photo" onPress={() => setEditingPhoto(true)} />
        </HeroTop>
        <View style={styles.heroText}>
          <ThemedText {...heading(1)} style={styles.heroTitle} numberOfLines={city.country ? 1 : 2}>
            {city.name}
          </ThemedText>
          {city.country ? (
            countryByName(city.country) ? (
              // The country opens its country page: when to go, its other cities, entry rules.
              <Link href={countryHref(countryByName(city.country)!.code)}>
                <ThemedText style={[styles.kicker, styles.kickerLink]} numberOfLines={1}>
                  {`${flag(countryByName(city.country)!.code)}  ${city.country} ›`}
                </ThemedText>
              </Link>
            ) : (
              <ThemedText style={styles.kicker} numberOfLines={1}>
                {city.country}
              </ThemedText>
            )
          ) : null}
        </View>
        <PhotoCredit credit={cover?.credit} link={cover?.link} />
      </View>
      <HeroFacts
        votes={<VoteArrows votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} onSave={votes.save} onRemove={votes.remove} />}
        trips={city.trips.length}
        things={things.total}
        save={{ kind: 'city', key: cityHeartKey(city.key), name: city.name, location: city.country, photoUrl: cover?.url }}
        aside={<CityAirports name={city.name} country={city.country} />}
      />
      <GuideIntro city={city} />

      <AskBox place={city.name} />

      <CitySection title="How people plan it">
        <HowPeoplePlan city={city} stats={stats} />
      </CitySection>

      <UpcomingEvents city={city} />

      {areas.length > 0 && (
        <CitySection
          title={`Neighbourhoods of ${city.name}`}
          note="What each part of town is like, so you can pick where to spend your days and where to stay."
          more={{ href: areasHref(city.key), label: areas.length > PREVIEW ? `View all ${areas.length}` : 'Compare them' }}>
          <CardGrid>
            {areas.slice(0, PREVIEW).map((a) => (
              <NeighbourhoodCard key={a.key} area={a} cityName={city.name} />
            ))}
          </CardGrid>
        </CitySection>
      )}

      {things.see > 0 && (
        <CitySection
          title={`See & do in ${city.name}`}
          note="Sights, beaches, museums and places to go. Ones you can book tickets for first, then by how many trips include them."
          more={{ href: thingsHref(city), label: things.see > PREVIEW ? `View all ${things.see}` : 'Filter' }}>
          <KindChips city={city} group="do" />
          <CardGrid>
            {withFeatured(seeShown, featuredDo, { all: city.places, keepLength: true }).map(({ place: p, featured }) => (
              <PlaceCard key={p.key} place={p} featured={featured} />
            ))}
          </CardGrid>
        </CitySection>
      )}

      <EatSection city={city} />

      <ExperiencesSection city={city} />

      {city.dayTrips.length > 0 && (
        <CitySection
          title={`Day trips from ${city.name}`}
          more={{ href: dayTripsHref(city), label: city.dayTrips.length > 3 ? `View all ${city.dayTrips.length}` : 'More detail' }}>
          <CardGrid>
            {city.dayTrips.slice(0, 3).map((p) => (
              <PlaceCard key={p.key} place={p} />
            ))}
          </CardGrid>
        </CitySection>
      )}

      <HowPeopleGetHere city={city.key} name={city.name} />

      <TopRoutes city={city.key} name={city.name} skip={[city.key]} />

      <CitySection
        title="Lists by travellers"
        note={lists.length ? 'Favourite spots, ranked and explained by people who went.' : undefined}
        more={lists.length ? { href: listsHref(city), label: `View all ${lists.length}` } : { href: newListHref(city.key) as never, label: 'Make a list' }}>
        {lists.length ? (
          <>
            <CardGrid>
              {lists.slice(0, PREVIEW).map((l) => (
                <ListCard key={l.id} list={l} />
              ))}
            </CardGrid>
            <Link href={newListHref(city.key)}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                ＋ Make your own list
              </ThemedText>
            </Link>
          </>
        ) : (
          <ThemedText themeColor="textSecondary">
            No lists for {city.name} yet. Make the first one: your top 10 breakfast spots, the best sunset views, or a full guide.
          </ThemedText>
        )}
      </CitySection>

      <CitySection
        title={`Where to stay in ${city.name}`}
        note={hotels.length ? 'Hotels travellers stayed at and our picks. View all to compare them on a map, or see live prices for every hotel.' : 'Live prices from the big booking sites. Pick your dates on the map.'}
        more={{ href: staysHref(city), label: hotels.length > PREVIEW ? `View all ${hotels.length} and live prices` : hotels.length ? 'Map and live prices' : 'Open full page' }}>
        {hotels.length > 0 ? (
          <CardGrid>
            {withFeatured(hotels.slice(0, PREVIEW), featuredStay, { all: hotels, keepLength: true }).map(({ place: p, featured }) => (
              <PlaceCard key={p.key} place={p} featured={featured} />
            ))}
          </CardGrid>
        ) : Platform.OS === 'web' ? (
          <HotelPriceMap place={city.country ? `${city.name}, ${city.country}` : city.name} />
        ) : null}
      </CitySection>
      {/* Getting around: one quiet line, the airport page has rental cars in full. */}
      <CityCarLine cityKey={city.key} cityName={city.name} country={city.country} />
      <StorageLine city={city.name} country={city.country} source="city" />

      {city.sampleDays.length > 0 && (
        <CitySection
          title="Sample days"
          note="Real days from travellers' itineraries. Open one to see it hour by hour."
          more={{ href: daysHref(city), label: city.days.length > city.sampleDays.length ? `View all ${city.days.length}` : 'Compare them' }}>
          <CardGrid>
            {city.sampleDays.map((d) => (
              <DayPreview key={d.id} day={d} />
            ))}
          </CardGrid>
        </CitySection>
      )}

      {PUBLIC_COMMENTS && (
<CitySection title={`What travellers say about ${city.name}`} note="Vote it up or down and leave a tip for the next person.">
        <View style={{ width: "100%" }}>
          <Comments votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} what="city" onSave={votes.save} onRemove={votes.remove} />
        </View>
      </CitySection>
)}

      <AskTravellers about={{ kind: 'city', key: city.key, name: city.name, cityKey: city.key, cityName: city.name }} />

      <PeopleSection city={city} />

      <CitySection
        title={`Trips through ${city.name}`}
        note="Copy any of them and make it yours."
        more={city.trips.length > PREVIEW ? { href: tripsHref(city), label: `View all ${city.trips.length}` } : { href: tripsHref(city), label: 'Filter' }}>
        <TripGrid>
          {city.trips.slice(0, PREVIEW).map((t) => (
            <TripCard key={t.id} trip={t} />
          ))}
        </TripGrid>
      </CitySection>
      <SomethingWrong record={{ kind: 'city', key: city.key, label: city.name }} />
      <JumpMenu />
      </LookGroup>
    </Screen>
  );
}

const PREVIEW = 6;

/** The next few of the city's signature events (parades, festivals, big shows), with a link to all of them. */
function UpcomingEvents({ city }: { city: City }) {
  const { events } = useCityEvents(city.key);
  if (!events.length) return null;
  const next = upcoming(events, 3);
  return (
    <CitySection
      title="Upcoming events"
      note={`The festivals, parades and big days ${city.name} is known for.`}
      more={{ href: eventsHref(city.key), label: `View all ${events.length}` }}>
      <CardGrid>
        {next.map((e) => (
          <EventCard key={e.id} event={e} cityName={city.name} />
        ))}
      </CardGrid>
    </CitySection>
  );
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', ...onPhotoText },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', ...onPhotoText },
  kickerLink: { textDecorationLine: 'underline', textDecorationColor: 'rgba(255,255,255,0.5)' },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  chips: { flexDirection: 'row', flexWrap: 'nowrap', gap: Spacing.two },
});

/** A thing to do's tickets link, with any admin fix applied (for ordering the preview). */
const ticketsOfPlace = (p: Place) => placeTickets({ placeKey: placeKeyOf(p.title, p.location) });

/**
 * Experiences: tours, cruises and lessons you book with someone who runs them, travellers' and partners'
 * as one list (near-duplicates as options on one card). View all opens the Experiences page.
 */
function ExperiencesSection({ city }: { city: City }) {
  const groups = useMemo(() => experienceGroups(city.experiences, moreTickets(city.key), city.key), [city]);
  // A featured slot for one business that runs experiences (a cruise line, a surf school), not a kind of
  // experience with several operators to compare. Random among paying businesses, like every featured spot.
  const featuredExp = useFeatured(city.key, 'experience');
  if (!groups.length) return null;
  return (
    <CitySection
      title={`Experiences in ${city.name}`}
      note="Tours, cruises and lessons you book with someone who runs them. Ones you can book tickets for first, then the ones travellers did most."
      more={{ href: experiencesHref(city), label: groups.length > PREVIEW ? `View all ${groups.length}` : 'More detail' }}>
      <Grid minWidth={260} max={3} rowGap={Spacing.four}>
        {featuredSlots(groups.slice(0, PREVIEW), featuredExp, true).map((s) =>
          s.featured ? (
            <PlaceCard key={`featured:${s.featured.key}`} place={featuredAsPlace(s.featured, city.places)} featured />
          ) : (
            <ExperienceTile key={s.item.key} group={s.item} city={city} />
          ),
        )}
      </Grid>
      <Pressable onPress={() => openPartner(audioToursUrl(city.name), 'city')} accessibilityRole="link" style={{ alignSelf: 'flex-start' }}>
        <ThemedText type="small" themeColor="textSecondary">
          🎧 Rather go at your own pace?{' '}
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Self-guided audio tours of {city.name} ↗
          </ThemedText>
        </ThemedText>
      </Pressable>
      <PassAndToursLines city={city.name} country={city.country} source="city" />
    </CitySection>
  );
}

/**
 * The kinds of thing in one group ("Beaches 13", "Museums & galleries 6"), most first, each opening
 * Things to do filtered to it. The See & do row ends with a way into Eat & drink.
 */
function KindChips({ city, group, selected, onSelect }: { city: City; group: KindGroup; selected?: string; onSelect?: (kind?: string) => void }) {
  const theme = useTheme();
  const counts = new Map<string, number>();
  for (const p of city.places) {
    const k = kindOf(p);
    if (k.group === group) counts.set(k.value, (counts.get(k.value) ?? 0) + 1);
  }
  const kinds = KINDS.filter((k) => counts.has(k.value)).sort((a, b) => counts.get(b.value)! - counts.get(a.value)!);
  if (!kinds.length) return null;
  const other = GROUPS.find((g) => g.value !== group)!;
  const otherCount = city.places.filter((p) => kindOf(p).group === other.value).length;
  // Picked chips go dark like every filter Chip, never green like a primary button.
  const chip = (on: boolean) => StyleSheet.flatten([styles.chip, { borderColor: on ? theme.text : theme.backgroundSelected, backgroundColor: on ? theme.text : 'transparent' }]);
  // One row: more kinds scroll sideways rather than wrapping onto more lines.
  return (
    <HScroll contentContainerStyle={styles.chips}>
      {onSelect ? (
        <Pressable onPress={() => onSelect(undefined)} style={chip(!selected)}>
          <ThemedText type="small" style={{ color: !selected ? theme.background : theme.text, fontWeight: !selected ? '600' : '400' }}>
            All
          </ThemedText>
        </Pressable>
      ) : null}
      {kinds.map((k) => {
        const on = selected === k.value;
        const label = (
          <ThemedText type="small" style={{ color: on ? theme.background : theme.text, fontWeight: on ? '600' : '400' }}>
            {k.label} <ThemedText type="small" style={{ color: on ? theme.background : theme.textSecondary }}>{counts.get(k.value)}</ThemedText>
          </ThemedText>
        );
        return onSelect ? (
          <Pressable key={k.value} onPress={() => onSelect(on ? undefined : k.value)} style={chip(on)}>
            {label}
          </Pressable>
        ) : (
          <Link key={k.value} href={{ pathname: group === 'eat' ? '/places/[city]/eat-and-drink' : '/places/[city]/see-and-do', params: { city: citySlug(city.key), kind: k.value } }} asChild>
            <Pressable style={chip(false)}>{label}</Pressable>
          </Link>
        );
      })}
      {!onSelect && otherCount ? (
        <Link href={other.value === 'eat' ? eatHref(city) : thingsHref(city)} asChild>
          <Pressable style={chip(false)}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {other.label} {otherCount} →
            </ThemedText>
          </Pressable>
        </Link>
      ) : null}
    </HScroll>
  );
}

/**
 * Where to eat and drink: restaurants, tacos, cafés, bars and breweries from travellers' trips, with a
 * kind filter right here and a cuisine line on each card. View all opens the Eat & drink page.
 */
function EatSection({ city }: { city: City }) {
  const [kind, setKind] = useState<string>();
  const featuredEat = useFeatured(city.key, 'eat');
  const eats = city.places.filter((p) => isEating(kindOf(p)));
  if (eats.length < 3) return null;
  const shown = (kind ? eats.filter((p) => kindOf(p).value === kind) : eats).slice(0, PREVIEW);
  const cuisines = CUISINES.filter((c) => eats.some((p) => cuisinesOf(p).includes(c.value)));
  return (
    <CitySection
      title={`Eat & drink in ${city.name}`}
      note="Restaurants, taco stands, cafés and bars travellers went back to, with what they ordered."
      more={{ href: { pathname: '/places/[city]/eat-and-drink', params: { city: citySlug(city.key), ...(kind ? { kind } : {}) } } as Href, label: `View all ${eats.length}` }}>
      <KindChips city={city} group="eat" selected={kind} onSelect={setKind} />
      <CardGrid>
        {withFeatured(shown, featuredEat, { all: city.places, only: kind ? eats.filter((p) => kindOf(p).value === kind) : undefined, keepLength: true }).map(({ place: p, featured }) => (
          <ThingCard key={p.key} place={p} kicker={kindLine(p)} cost={costLabel(costOf(p, undefined)) || undefined} featured={featured} />
        ))}
      </CardGrid>
      {cuisines.length > 1 ? (
        <ThemedText type="small" themeColor="textSecondary">
          By cuisine:{' '}
          {cuisines.map((c, n) => (
            <ThemedText key={c.value} type="small">
              {n > 0 ? ' · ' : ''}
              <Link href={{ pathname: '/places/[city]/eat-and-drink', params: { city: citySlug(city.key), cuisine: c.value } }}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  {c.label}
                </ThemedText>
              </Link>
            </ThemedText>
          ))}
        </ThemedText>
      ) : null}
    </CitySection>
  );
}

/** A few of the travellers with public trips here; "See who's visited" opens all of them. */
function PeopleSection({ city }: { city: City }) {
  const { people, note } = useCityPeople(city);
  if (people.length < 2) return null;
  return (
    <CitySection
      title={`People who've been to ${city.name}`}
      note="Travellers who shared their trips here. Follow them to see where they go next."
      more={people.length > PEOPLE ? { href: peopleHref(city), label: "See who's visited" } : undefined}>
      <PeopleGrid people={people.slice(0, PEOPLE)} note={note} />
      {people.length > PEOPLE ? (
        <ThemedText type="small" themeColor="textSecondary">
          And {people.length - PEOPLE} more {people.length - PEOPLE === 1 ? 'traveller' : 'travellers'}.
        </ThemedText>
      ) : null}
    </CitySection>
  );
}

const PEOPLE = 6;

/** How many nights travellers stay, 1 to 7+, with the typical range coloured. */
function nightBars(nights: number[]): NonNullable<PlanStat['bars']> {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const n of nights) if (n > 0) counts[Math.min(n, 7) - 1]++;
  const lo = nights[Math.floor((nights.length - 1) * 0.34)];
  const hi = nights[Math.ceil((nights.length - 1) * 0.66)];
  return { counts, labels: ['1', '2', '3', '4', '5', '6', '7+'], on: (i) => i + 1 >= Math.min(lo, 7) && i + 1 <= Math.min(hi, 7), name: 'Nights people stay' };
}

/** The three busiest months. */
const topThree = (counts: number[]) => {
  const third = [...counts].sort((a, b) => b - a)[Math.min(2, counts.length - 1)] || 1;
  return (i: number) => counts[i] >= third;
};

/** Things to do split into eating and drinking, and everything else. */
/**
 * Things to do as the Things to do page splits them: places to eat & drink, places to see & do (operators
 * such as a surf school count as experiences there), and experiences (tours, cruises, lessons).
 */
function thingCounts(city: City) {
  const places = city.places.filter((p) => !p.operator);
  const eat = places.filter((p) => isEating(kindOf(p))).length;
  const experiences = experienceGroups(city.experiences, moreTickets(city.key), city.key).length;
  return { eat, see: places.length - eat, experiences, total: places.length + experiences };
}

function thingSplit(c: ReturnType<typeof thingCounts>): PlanStat['split'] {
  const parts = [
    { label: 'eat & drink', n: c.eat },
    { label: 'see & do', n: c.see },
    { label: 'experiences', n: c.experiences },
  ].filter((p) => p.n > 0);
  return parts.length > 1 ? parts : undefined;
}

/** "Carlsbad Flower Fields, Temecula Valley wineries and 3 more" */
function dayTripNote(city: City): string {
  const names = city.dayTrips.map((p) => p.title);
  return names.length <= 2 ? names.join(' and ') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
}
