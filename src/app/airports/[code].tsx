import { Image } from 'expo-image';
import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AirportHotels, useAirportHotels } from '@/components/airport-hotels';
import { ArticleColumns, articleStyles, Callout, IconCards, InfoTable, PointList, sectionId, TextCards, type ArticleSection, type GlanceFact } from '@/components/article-ui';
import { BackLink, HeroTop, heroUp } from '@/components/hero-top';
import { LineIcon } from '@/components/line-icon';
import { PhotoCredit } from '@/components/photo-credit';

import { CitySection } from '@/components/city-ui';
import { FlightDealCard } from '@/components/flight-deal-card';
import { LoungeCard, LoungeShelf } from '@/components/lounge-card';
import { CardGrid, Photo } from '@/components/place-card';
import { AirportRentalCars } from '@/components/rental-car-ui';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  airlineCodeOf,
  airlineLabel,
  airportDetailFor,
  airportHref,
  airportInfo,
  airportPhoto,
  airportPlace,
  commonsPage,
  commonsUrl,
  localTime,
  otherAirports,
  type AirportDetail,
  type AirportInfo,
} from '@/lib/airport-guide';
import { airlineLogoUrl } from '@/lib/airlines';
import { airlineHref, hasAirlinePage } from '@/lib/airline-guide';
import { citiesWithPages, searchPublicTrips } from '@/lib/api';
import { citySlug } from '@/lib/discover';
import { EMPTY_FILTERS } from '@/lib/explore';
import { useLiveFares } from '@/lib/fares';
import { placeOf } from '@/lib/geo';
import { loungesAt } from '@/lib/lounges';
import { usePageMeta } from '@/lib/page-meta';
import { formatTime, usePrefs } from '@/lib/prefs';

/**
 * An airport's own page, laid out like the city guides: a cover photo, At a glance and "In this guide"
 * beside the text. The busiest US airports have a full written guide (airport-details-data.ts:
 * terminals, every airline, getting in, pick-ups, parking, security, families, hotels); every other
 * airport gets the short guide line, its home airlines and the basics. Then lounges, cheap fares and
 * where our travellers fly. All bundled data, our own trips and the cached fares feed: a visit costs nothing.
 */
export default function AirportScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const a = airportInfo(code);
  usePrefs();

  if (!a) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t know an airport with the code {String(code ?? '').toUpperCase()}.</ThemedText>
        <Link href="/flights/airports">
          <ThemedText style={{ color: Accent }}>See all airports →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <AirportPage key={a.code} a={a} />;
}

function AirportPage({ a }: { a: AirportInfo }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 600;
  const d = airportDetailFor(a.code);
  const photo = airportPhoto(a.code);
  const lounges = loungesAt(a.code);
  const others = otherAirports(a.code);
  const time = localTime(a.tz);
  const cityKey = a.city.toLowerCase();
  const hotels = useAirportHotels(a, d?.hotels);
  const [cityPage, setCityPage] = useState(false);
  useEffect(() => {
    let live = true;
    citiesWithPages([cityKey]).then((s) => live && setCityPage(s.has(cityKey)), () => {});
    return () => {
      live = false;
    };
  }, [cityKey]);
  usePageMeta({
    title: `${a.name} (${a.code}) · Airport guide`,
    description: d?.intro ?? a.summary ?? `${a.name}: getting there, lounges and cheap flights from ${a.code}.`,
    image: photo ? commonsUrl(photo, 960) : undefined,
  });

  const us = a.country === 'United States';
  const sections: ArticleSection[] = d ? fullSections(a, d) : lightSections(a, us);
  // Rental cars come from the rental car guide (rental-cars.ts); the component brings its own heading.
  sections.splice(d ? 2 : sections.length, 0, { id: 'rental-cars', heading: '', body: <AirportRentalCars code={a.code} city={a.city} /> });
  if (hotels?.length) {
    sections.splice(sections.length - (d ? 1 : 0), 0, {
      id: 'hotels',
      heading: d?.hotels?.length ? 'Hotels at or near the airport' : `Airport hotels near ${a.code}`,
      body: <AirportHotels a={a} hotels={hotels} />,
    });
  }

  const glance: GlanceFact[] = [
    { icon: 'plane', label: 'Code', value: a.code },
    ...(d ? [{ icon: 'luggage' as const, label: 'Terminals', value: `${d.terminals.length}` }] : []),
    ...(d ? [{ icon: 'pin' as const, label: `To ${a.city}`, value: d.toCentre }] : []),
    ...(d ? [{ icon: 'users' as const, label: 'Passengers', value: d.passengers }] : []),
    ...(a.airlines.length ? [{ icon: 'globe' as const, label: d ? 'Biggest airlines' : 'Home airlines', value: a.airlines.slice(0, 3).map(airlineLabel).join(', ') }] : []),
    ...(d ? [{ icon: 'wifi' as const, label: 'Wifi', value: d.wifi }] : []),
    ...(time ? [{ icon: 'clock' as const, label: 'Local time', value: formatTime(time) }] : []),
  ];

  const links = (
    <View style={styles.links}>
      {cityPage ? <Pill href={`/places/${citySlug(cityKey)}`} label={`Explore ${a.city} →`} accent /> : null}
      {others.map((o) => (
        <Pill key={o.code} href={airportHref(o.code)} label={`${o.code} · ${o.name}`} />
      ))}
    </View>
  );

  return (
    <Screen>
      {photo ? (
        <View style={heroUp}>
          <Photo id={`airport-${a.code}`} url={commonsUrl(photo)} icon="✈️" height={narrow ? 260 : 340} now />
          <HeroTop links={[{ label: '← All airports', href: '/flights/airports' }]} title={a.name} />
          <View style={styles.heroText}>
            <ThemedText style={styles.kicker}>
              {a.code} · {airportPlace(a)}
            </ThemedText>
            <ThemedText style={[styles.heroTitle, narrow && styles.heroTitleSmall]} numberOfLines={2}>
              {a.name}
            </ThemedText>
          </View>
          <PhotoCredit credit={photo.credit} link={commonsPage(photo)} />
        </View>
      ) : (
        <>
          <BackLink parent={{ label: 'All airports', href: '/flights/airports' }} title={a.name} />
          <View style={[styles.hero, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={[styles.code, { color: Accent }]}>{a.code}</ThemedText>
            <View style={{ gap: 4, flexShrink: 1 }}>
              <ThemedText type="title" style={styles.name}>
                {a.name}
              </ThemedText>
              <ThemedText themeColor="textSecondary">{airportPlace(a)}</ThemedText>
            </View>
          </View>
        </>
      )}
      <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }}>
        {[time ? `🕒 ${formatTime(time)} local time` : '', d ? 'Full guide, checked December 2026' : a.inGuide ? 'Short guide, December 2026' : ''].filter(Boolean).join(' · ')}
      </ThemedText>

      <ArticleColumns
        intro={
          <View style={{ gap: Spacing.three }}>
            {d?.intro || a.summary ? <ThemedText style={articleStyles.dek}>{d?.intro ?? a.summary}</ThemedText> : null}
            {links}
          </View>
        }
        glance={glance}
        sections={sections}
        end={
          <ThemedText type="small" themeColor="textSecondary">
            {d ? (
              <>
                Checked against{' '}
                <ThemedText type="small" style={{ color: Accent }} onPress={() => Linking.openURL(d.site.url)}>
                  {d.site.label}
                </ThemedText>{' '}
                and the airlines in December 2026. Terminals, prices and pick-up spots change, so check with the airport or your airline before you fly. Spotted something out of date?{' '}
              </>
            ) : (
              'A light guide to the airport, last reviewed December 2026. Terminals, transport and airlines change, so check with your airline before you fly. Spotted something out of date? '
            )}
            <Link href="/support">
              <ThemedText type="small" style={{ color: Accent }}>
                Tell us
              </ThemedText>
            </Link>
          </ThemedText>
        }
      />

      <CitySection
        title={`Lounges at ${a.code}`}
        more={lounges.length ? { href: { pathname: '/flights/lounges', params: { airport: a.code } }, label: 'Who gets in' } : undefined}>
        {lounges.length ? (
          <LoungeShelf title="">
            {lounges.map((l) => (
              <LoungeCard key={l.id} lounge={l} />
            ))}
          </LoungeShelf>
        ) : (
          <ThemedText themeColor="textSecondary">No lounges in our guide here yet.</ThemedText>
        )}
      </CitySection>

      <Fares a={a} />
      <WhereTravellersGo a={a} />
    </Screen>
  );
}

const WAY_ICON = { train: 'train', bus: 'bus', car: 'car', shuttle: 'bus' } as const;
const section = (heading: string, body: ReactNode): ArticleSection => ({ id: sectionId(heading), heading, body: <View style={{ gap: Spacing.three }}>{body}</View> });

/** The written guide's sections, in the order travellers need them. */
function fullSections(a: AirportInfo, d: AirportDetail): ArticleSection[] {
  const out: ArticleSection[] = [
    section(
      'Terminals and airlines',
      <>
        <InfoTable head={['Terminal', 'Airlines']} rows={d.terminals.map((t) => [`**${t.name}**`, t.note ? `${t.airlines} (${t.note})` : t.airlines])} />
        {d.terminalNote ? <Callout kind="tip" title="Getting around" text={d.terminalNote} /> : null}
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          Every airline flying here ({d.airlines.length + (d.seasonal?.length ?? 0)})
        </ThemedText>
        <AirlineChips names={d.airlines} />
        {d.seasonal?.length ? (
          <>
            <ThemedText type="small" themeColor="textSecondary">
              Some months only
            </ThemedText>
            <AirlineChips names={d.seasonal} />
          </>
        ) : null}
        {d.airlineNews ? <Callout kind="note" title="Coming up" text={d.airlineNews} /> : null}
      </>,
    ),
    section(
      'Getting there and away',
      <IconCards items={d.ways.map((w) => ({ icon: WAY_ICON[w.icon], title: w.title, text: w.text, tag: [w.time, w.cost].filter(Boolean).join(' · ') || undefined }))} />,
    ),
    section('Pick-ups and drop-offs', <IconCards items={d.pickup.map((p) => ({ icon: 'pin' as const, title: p.title, text: p.text, tag: p.tag }))} />),
    section('Parking', <IconCards items={d.parking.map((p) => ({ icon: 'parking' as const, title: p.title, text: p.text, tag: p.tag }))} />),
    section('Security, PreCheck and CLEAR', <PointList items={d.security} icon="shield" />),
    section(
      'Food, wifi and comfort',
      <>
        {d.food?.length ? <PointList items={d.food} icon="heart" /> : null}
        <PointList items={d.comfort.filter((c) => !/^Lounges:/.test(c))} icon="wifi" />
      </>,
    ),
    section('Families, pets and accessibility', <PointList items={d.families} icon="users" />),
    section('Good to know', <TextCards items={d.tips} />),
  ];
  return out;
}

/** What we can say about any other airport: the short guide line, its home airlines and the basics of flying from it. */
function lightSections(a: AirportInfo, us: boolean): ArticleSection[] {
  const out: ArticleSection[] = [];
  if (a.toTown) out.push(section(`Getting into ${a.city}`, <Callout kind="tip" title="" label="Getting there" text={a.toTown} />));
  if (a.airlines.length)
    out.push(
      section(
        'Hub airlines',
        <>
          <ThemedText type="small" themeColor="textSecondary">
            The airlines based here. Many more fly in: check your booking for the terminal.
          </ThemedText>
          <AirlineChips codes={a.airlines} />
        </>,
      ),
    );
  out.push(
    section(
      'Before you fly',
      <PointList
        icon="check"
        items={[
          'Check which terminal your airline uses the day before: it is on your booking or the airport’s website.',
          us ? 'Arrive 2 hours before a domestic flight and 3 hours before an international one.' : 'Arrive about 2 hours before short flights and 3 hours before long-haul ones.',
          ...(us ? ['You need a REAL ID or a passport at security. TSA PreCheck and CLEAR speed things up at most big airports.'] : ['Bring your passport even for some short flights, and check the entry rules for where you land.']),
          'Taking a taxi? Use the official rank outside arrivals, not drivers who approach you inside.',
        ]}
      />,
    ),
  );
  return out;
}

/** Airline chips: logo and name, linking to our airline page when we have one. */
function AirlineChips({ names, codes }: { names?: string[]; codes?: string[] }) {
  const theme = useTheme();
  const items = codes ? codes.map((c) => ({ code: c, name: airlineLabel(c) })) : (names ?? []).map((n) => ({ code: airlineCodeOf(n), name: n }));
  return (
    <View style={styles.airlines}>
      {items.map(({ code, name }) => {
        const inner = (
          <>
            {code ? <Image source={{ uri: airlineLogoUrl(code) }} style={styles.logo} contentFit="contain" /> : <LineIcon name="plane" color={theme.textSecondary} size={16} />}
            <ThemedText type="small">{name}</ThemedText>
          </>
        );
        return code && hasAirlinePage(code) ? (
          <Link key={name} href={airlineHref(code)} asChild>
            <Pressable style={StyleSheet.flatten([styles.airline, { borderColor: theme.backgroundSelected }])}>{inner}</Pressable>
          </Link>
        ) : (
          <View key={name} style={[styles.airline, { borderColor: theme.backgroundSelected }]}>
            {inner}
          </View>
        );
      })}
    </View>
  );
}

function Pill({ href, label, accent }: { href: string; label: string; accent?: boolean }) {
  const theme = useTheme();
  return (
    <Link href={href as never} asChild>
      <Pressable style={StyleSheet.flatten([styles.pill, { borderColor: accent ? Accent : theme.backgroundSelected }])}>
        <ThemedText type="small" style={accent ? { color: Accent, fontWeight: '700' } : undefined} numberOfLines={1}>
          {label}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** The cheapest fare to each place from here, from the cached fares feed: six cards and a link to the rest. */
function Fares({ a }: { a: AirportInfo }) {
  const fares = useLiveFares(a.code);
  const best = useMemo(() => {
    const seen = new Set<string>();
    return [...fares.deals]
      .sort((x, y) => x.price - y.price)
      .filter((d) => !seen.has(d.to) && seen.add(d.to))
      .slice(0, 6);
  }, [fares.deals]);
  if (!fares.available || (!fares.loading && !best.length)) return null;
  return (
    <CitySection
      title={`Cheap flights from ${a.code}`}
      note="Round trips travellers found in the last few days. Prices change, so check them when you book."
      more={{ href: { pathname: '/flights', params: { from: a.code } }, label: 'All fares' }}>
      {fares.loading ? (
        <ThemedText themeColor="textSecondary">Finding fares…</ThemedText>
      ) : (
        <CardGrid>
          {best.map((d) => (
            <FlightDealCard key={d.id} deal={d} dream={false} />
          ))}
        </CardGrid>
      )}
    </CitySection>
  );
}

type Destination = { key: string; name: string; trips: number; page: boolean };

/** Where trips that start here go, by city, most trips first. Hidden until a public trip leaves from here. */
function WhereTravellersGo({ a }: { a: AirportInfo }) {
  const [list, setList] = useState<{ total: number; places: Destination[] } | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const { trips, facts, total } = await searchPublicTrips({ filters: { ...EMPTY_FILTERS, from: a.code } }, 0, 200);
      const counts = new Map<string, Destination>();
      for (const t of trips) {
        const f = facts.get(t.id);
        const seen = new Set<string>();
        for (const raw of f?.places ?? []) {
          const p = placeOf(raw);
          if (!p || (p.kind !== 'city' && p.kind !== 'airport')) continue;
          const name = p.kind === 'airport' ? (airportInfo(p.key.slice(2))?.city ?? p.name) : p.name;
          const key = name.toLowerCase();
          if (key === a.city.toLowerCase() || seen.has(key)) continue;
          seen.add(key);
          const d = counts.get(key) ?? { key, name, trips: 0, page: false };
          d.trips += 1;
          counts.set(key, d);
        }
      }
      const places = [...counts.values()].sort((x, y) => y.trips - x.trips || x.name.localeCompare(y.name)).slice(0, 12);
      const pages = await citiesWithPages(places.map((p) => p.key)).catch(() => new Set<string>());
      for (const p of places) p.page = pages.has(p.key);
      if (live) setList({ total, places });
    })().catch(() => live && setList({ total: 0, places: [] }));
    return () => {
      live = false;
    };
  }, [a.code, a.city]);

  if (!list?.places.length) return null;
  return (
    <CitySection
      title={`Where travellers go from ${a.code}`}
      note={`From ${list.total} ${list.total === 1 ? 'trip' : 'trips'} that start here.`}>
      <View style={styles.links}>
        {list.places.map((p) =>
          p.page ? (
            <Pill key={p.key} href={`/places/${citySlug(p.key)}`} label={`${p.name} · ${p.trips}`} />
          ) : (
            <View key={p.key} style={[styles.pill, { borderColor: 'transparent' }]}>
              <ThemedText type="small" themeColor="textSecondary">
                {p.name} · {p.trips}
              </ThemedText>
            </View>
          ),
        )}
      </View>
    </CitySection>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.four, borderRadius: 20, padding: Spacing.four },
  code: { fontSize: 64, lineHeight: 70, fontWeight: '800', letterSpacing: 2 },
  name: { fontSize: 30, lineHeight: 36 },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 4 },
  kicker: { color: '#ffffff', fontSize: 13, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', opacity: 0.9 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800' },
  heroTitleSmall: { fontSize: 28, lineHeight: 34 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, maxWidth: '100%' },
  airlines: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  airline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  logo: { width: 22, height: 22 },
});
