import { Link, Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { onPhotoText } from '@/components/photo-scrim';
import { useAdmin } from '@/components/admin-edit';
import { ArticleColumns } from '@/components/article-ui';
import { AskBox } from '@/components/ask-box';
import { CitySection, DayPreview, HowPeoplePlan, MONTH_LETTERS, type PlanStat } from '@/components/city-ui';
import { useCountryPractical } from '@/components/country-practical';
import { EventCard } from '@/components/event-ui';
import { GuideTeaser } from '@/components/guide-ui';
import { HeroFacts } from '@/components/hero-facts';
import { SaveToTripLink } from '@/components/trip-save';
import { HeroTop, heroUp } from '@/components/hero-top';
import { ListCard } from '@/components/list-ui';
import { PhotoCredit } from '@/components/photo-credit';
import { CardGrid, CityCard, Photo } from '@/components/place-card';
import { TopRoutes } from '@/components/route-ui';
import { heading, ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Comments, VoteArrows } from '@/components/reviews';
import { PUBLIC_COMMENTS } from '@/lib/features';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useContentVotes } from '@/hooks/use-content-votes';
import { useLoad } from '@/hooks/use-load';
import { searchPublicTrips } from '@/lib/api';
import { upcoming, useCountryEvents, useEventsFor } from '@/lib/city-events';
import { flag } from '@/lib/countries';
import { attributesFor } from '@/lib/country-attributes';
import { countryCover } from '@/lib/country-cover';
import { factsFor, monthsLabel } from '@/lib/country-facts';
import { countryFromParam, countryGuideHref, countryGuideKey, countryHref, countrySlug, useCountry } from '@/lib/country-pages';
import { searchDays, searchLists } from '@/lib/discover-search';
import type { SampleDay } from '@/lib/discover';
import { EMPTY_FILTERS } from '@/lib/explore';
import { useGuide } from '@/lib/guides';
import type { TravelList } from '@/lib/lists';
import { usePageTitle } from '@/lib/nav-trail';
import { usePageMeta } from '@/lib/page-meta';
import type { Trip } from '@/lib/types';
import { SomethingWrong } from '@/components/something-wrong';

const PREVIEW = 6;

/**
 * A country page (/countries/<slug>), built like a city page but about the whole country: its written
 * guide, when to go, the cities travellers go to, what you need before you go (entry for your passport, the
 * live advisory, money, language, plugs, holidays), events in its cities, lists, sample days and trips.
 */
export default function CountryScreen() {
  const { country: raw } = useLocalSearchParams<{ country: string }>();
  const c = countryFromParam(raw);
  if (c && raw && raw.toLowerCase() !== countrySlug(c.code)) return <Redirect href={countryHref(c.code)} />;
  if (!c) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t know that country.</ThemedText>
        <Link href="/world/countries">
          <ThemedText style={{ color: Accent }}>See every country →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <Country code={c.code} />;
}

function Country({ code }: { code: string }) {
  const theme = useTheme();
  const admin = useAdmin();
  const { entry, loading } = useCountry(code);
  const name = entry?.name ?? code;
  const facts = factsFor(code);
  // Countries without a written facts line yet use the rough best months from country-attributes.ts.
  const bestMonths = facts?.best.length ? facts.best : (attributesFor(code)?.best ?? []);
  const cover = countryCover(code);
  const guide = useGuide(countryGuideKey(code), name, { includeHidden: admin });
  const practical = useCountryPractical(code);
  const votes = useContentVotes('country', code);
  usePageTitle(name);
  usePageMeta({
    title: `${name} travel guide`,
    description: `Plan a trip to ${name}: the best time to go, cities to visit, entry rules for your passport, money, language and plugs, events, sample days and real trips.`,
    image: cover?.url,
    type: 'website',
    jsonLd: { '@context': 'https://schema.org', '@type': ['Country', 'TouristDestination'], name, ...(cover?.url ? { image: cover.url } : {}) },
  });

  const indexName = entry?.indexName ?? name;
  const [lists, setLists] = useState<TravelList[]>([]);
  const [days, setDays] = useState<SampleDay[]>([]);
  const [trips, setTrips] = useState<{ trips: Trip[]; total: number }>({ trips: [], total: 0 });
  // The list and day searches also match the country's name in place names ("Japanese Friendship Garden"
  // in San Diego), so they ask for more and keep the ones in this country's cities.
  const cityKeys = new Set((entry?.cities ?? []).map((x) => x.key));
  const cityKeyList = [...cityKeys].sort().join('|');
  useLoad(async () => {
    if (loading) return;
    const [l, d, t] = await Promise.all([
      searchLists({ to: indexName, kinds: [], sizes: [], makers: [], types: [], sort: 'popular' }, 0, 24).catch(() => null),
      searchDays({ to: indexName, styles: [], paces: [], months: [], who: [], budgets: [], times: [], sort: 'popular' }, 0, 24).catch(() => null),
      searchPublicTrips({ filters: { ...EMPTY_FILTERS, to: indexName }, sort: 'popular' }, 0, PREVIEW).catch(() => null),
    ]);
    if (l) setLists(l.lists.filter((x) => cityKeys.has(x.cityKey)).slice(0, PREVIEW));
    if (d) setDays(d.days.filter((x) => cityKeys.has(x.cityKey)).slice(0, 3));
    if (t) setTrips({ trips: t.trips, total: t.total });
  }, `country:${indexName}:${loading ? 'wait' : cityKeyList}`);

  const cities = entry?.cities ?? [];
  const { events } = useEventsFor(cities.slice(0, 12).map((x) => x.key));
  // The country's events: the world list's big ones and its cities' own, each once, biggest draws first.
  const { events: countryEvents } = useCountryEvents(code);
  const allEvents = [...countryEvents, ...events.filter((e) => !countryEvents.some((x) => x.id === e.id))];
  const soon = upcoming(allEvents.filter((e) => e.world || e.fame >= 2), PREVIEW);

  const stats = (
    [
      bestMonths.length ? { value: monthsLabel(bestMonths), label: 'Best time to go', note: facts?.why } : null,
      entry && entry.trips >= 4
        ? { value: topMonthsLabel(entry.monthCounts), label: 'When travellers go', bars: { counts: entry.monthCounts, labels: MONTH_LETTERS, on: topThree(entry.monthCounts), name: 'Trips by month' } }
        : null,
      cities.length ? { value: String(cities.length), label: cities.length === 1 ? 'City with a guide' : 'Cities with guides', href: `/world/cities?country=${encodeURIComponent(indexName)}`, note: cities.slice(0, 3).map((x) => x.name).join(', ') } : null,
      entry?.trips ? { value: String(entry.trips), label: entry.trips === 1 ? 'Trip by a traveller' : 'Trips by travellers' } : null,
    ] as (PlanStat | null)[]
  ).filter((s): s is PlanStat => !!s);

  return (
    <Screen>
      <View style={heroUp}>
        {cover ? (
          <Photo id={`country:${code}`} url={cover.url} icon="🌍" height={300} alt={name} hero />
        ) : (
          <View style={[styles.flagBand, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={styles.bigFlag}>{flag(code)}</ThemedText>
          </View>
        )}
        <HeroTop links={[{ label: '← All countries', href: '/world/countries' }]} />
        <View style={[styles.heroText, !cover && { position: 'relative' }]}>
          <ThemedText {...heading(1)} style={[styles.heroTitle, !cover && { color: theme.text }]} numberOfLines={2}>
            {cover ? `${flag(code)} ` : ''}
            {name}
          </ThemedText>
          {entry?.continent ? <ThemedText style={[styles.kicker, !cover && { color: theme.textSecondary }]}>{entry.continent}</ThemedText> : null}
        </View>
        {cover ? <PhotoCredit credit={cover.credit} link={cover.link} /> : null}
      </View>
      <HeroFacts
        votes={<VoteArrows votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} onSave={votes.save} onRemove={votes.remove} />}
        trips={entry?.trips ?? 0}
        cities={entry?.cities.length ?? 0}
        save={{ kind: 'country', key: code, name, location: entry?.continent, photoUrl: cover?.url }}>
        {/* The link aligns itself to the top; centre it on the facts row. */}
        <View style={{ alignSelf: 'center' }}>
          <SaveToTripLink thing={{ kind: 'country', key: code, name, location: entry?.continent, photoUrl: cover?.url }} label="Add to trip" quiet />
        </View>
      </HeroFacts>

      {facts ? <ThemedText style={styles.blurb}>{guide?.dek ?? facts.blurb}</ThemedText> : guide ? <ThemedText style={styles.blurb}>{guide.dek}</ThemedText> : null}
      <GuideTeaser guide={guide} href={countryGuideHref(code)} name={name} admin={admin} />

      <AskBox place={name} />

      {stats.length ? (
        <CitySection title={`When to go to ${name}`}>
          <HowPeoplePlan stats={stats} />
        </CitySection>
      ) : null}

      <CitySection
        title={`Cities in ${name}`}
        note={cities.length ? 'Where travellers go, most visited first. Each city has things to do, places to eat and stay, and real days out.' : undefined}
        more={cities.length > PREVIEW ? { href: `/world/cities?country=${encodeURIComponent(indexName)}` as never, label: `View all ${cities.length}` } : undefined}>
        {cities.length ? (
          <CardGrid>
            {cities.slice(0, PREVIEW).map((x) => (
              <CityCard key={x.key} city={x} />
            ))}
          </CardGrid>
        ) : (
          <ThemedText themeColor="textSecondary">{loading ? 'Loading cities…' : `No city guides for ${name} yet. Plan a trip there and it will show up here.`}</ThemedText>
        )}
      </CitySection>

      <TopRoutes country={indexName} name={name} skip={cities.slice(0, PREVIEW).map((x) => x.key)} />

      {practical ? (
        <CitySection title="Before you go" note="Entry rules for your passport, the travel advisory, money, language, plugs and holidays. Sources are linked on each part.">
          <ArticleColumns glance={practical.glance} sections={practical.sections} />
        </CitySection>
      ) : null}

      {soon.length > 0 && (
        <CitySection
          title={`Events in ${name}`}
          note={`Festivals, holidays and big days worth planning a trip to ${name} around, coming up first.`}
          more={countryEvents.some((e) => e.world) ? { href: `/world/events?country=${code}` as never, label: 'Big events' } : undefined}>
          <CardGrid>
            {soon.map((e) => (
              <EventCard key={e.id} event={e} cityName={cities.find((x) => x.key === e.cityKey)?.name ?? e.cityName} showPlace />
            ))}
          </CardGrid>
        </CitySection>
      )}

      {lists.length > 0 && (
        <CitySection title="Lists by travellers" note="Favourite spots, ranked and explained by people who went." more={{ href: `/world/lists?to=${encodeURIComponent(indexName)}` as never, label: 'View all' }}>
          <CardGrid>
            {lists.map((l) => (
              <ListCard key={l.id} list={l} showCity />
            ))}
          </CardGrid>
        </CitySection>
      )}

      {days.length > 0 && (
        <CitySection title="Sample days" note="Real days from travellers' itineraries. Open one to see it hour by hour." more={{ href: `/world/days?to=${encodeURIComponent(indexName)}` as never, label: 'View all' }}>
          <CardGrid>
            {days.map((d) => (
              <DayPreview key={d.id} day={d} showCity />
            ))}
          </CardGrid>
        </CitySection>
      )}

      {trips.trips.length > 0 && (
        <CitySection
          title={`Trips to ${name}`}
          note="Copy any of them and make it yours."
          more={{ href: `/world/trips?to=${encodeURIComponent(indexName)}` as never, label: trips.total > PREVIEW ? `View all ${trips.total}` : 'Filter' }}>
          <TripGrid>
            {trips.trips.map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </TripGrid>
        </CitySection>
      )}
      {PUBLIC_COMMENTS && (
<CitySection title={`What travellers say about ${name}`} note="Vote it up or down and leave a tip for the next person.">
        <View style={{ width: '100%' }}>
          <Comments votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} what="country" onSave={votes.save} onRemove={votes.remove} />
        </View>
      </CitySection>
)}

      <SomethingWrong record={{ kind: 'country', key: code, label: name }} />
    </Screen>
  );
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The three busiest months, in calendar order: "Mar, Apr, Oct". */
function topMonthsLabel(counts: number[]): string {
  const on = topThree(counts);
  return counts.map((_, i) => i).filter(on).slice(0, 3).map((i) => MONTHS_SHORT[i]).join(', ');
}
const topThree = (counts: number[]) => {
  const third = [...counts].sort((a, b) => b - a)[2] || 1;
  return (i: number) => counts[i] >= third;
};

const styles = StyleSheet.create({
  flagBand: { height: 150, alignItems: 'center', justifyContent: 'center' },
  bigFlag: { fontSize: 96, lineHeight: 110 },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', ...onPhotoText },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', ...onPhotoText },
  blurb: { fontSize: 18, lineHeight: 27, maxWidth: 760 },
});
