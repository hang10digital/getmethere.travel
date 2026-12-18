import { JumpMenu } from '@/components/jump-menu';
import { onPhotoText } from '@/components/photo-scrim';
import { Image } from '@/components/image';
import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AirportHotels, useAirportHotels } from '@/components/airport-hotels';
import { AirportWays } from '@/components/airport-to-city';
import { ArticleColumns, articleStyles, Callout, IconCards, InfoTable, PointList, sectionId, TextCards, type ArticleSection, type GlanceFact } from '@/components/article-ui';
import { HeroTop, heroUp } from '@/components/hero-top';
import { LineIcon } from '@/components/line-icon';
import { PhotoCredit } from '@/components/photo-credit';

import { CitySection } from '@/components/city-ui';
import { FlightDealCard } from '@/components/flight-deal-card';
import { LoungeCard, LoungeShelf } from '@/components/lounge-card';
import { CardGrid, Photo } from '@/components/place-card';
import { PlaceMap } from '@/components/place-map';
import { AirportRides, StorageLine } from '@/components/partner-links-ui';
import { AirportRentalCars } from '@/components/rental-car-ui';
import { heading, ThemedText } from '@/components/themed-text';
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
import { airlineHref, airlineInfo, airlineListCodes, hasAirlinePage } from '@/lib/airline-guide';
import { AIRLINE_NAMES } from '@/lib/airport-guide-data';
import { cityAirport } from '@/lib/airport-to-city';
import { passengersLabel } from '@/lib/airport-rank';
import { useAirportWorld, type AirportWorld } from '@/lib/airport-world';
import { citiesWithPages, searchPublicTrips } from '@/lib/api';
import { citySlug } from '@/lib/discover';
import { EMPTY_FILTERS } from '@/lib/explore';
import { useLiveFares } from '@/lib/fares';
import { placeOf } from '@/lib/geo';
import { loungesAt } from '@/lib/lounges';
import { usePageMeta } from '@/lib/page-meta';
import { airportCoords } from '@/lib/airport-coords';
import { formatTime, usePrefs } from '@/lib/prefs';
import { SomethingWrong } from '@/components/something-wrong';
import '@/lib/geo-now';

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
  const narrow = useWindowDimensions().width < 600;
  const d = airportDetailFor(a.code);
  const world = useAirportWorld(a.code);
  // A hand-checked photo first (full guides, airport-photos-data.ts), else the airport's own Wikidata photo.
  const photo = airportPhoto(a.code) ?? world?.photo;
  const based = useMemo(() => basedHere(a, world), [a, world]);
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
    jsonLd: (() => {
      const at = airportCoords(a.code);
      return {
        '@context': 'https://schema.org',
        '@type': 'Airport',
        name: a.name,
        iataCode: a.code,
        ...(photo ? { image: commonsUrl(photo, 960) } : {}),
        ...(d?.intro ?? a.summary ? { description: d?.intro ?? a.summary } : {}),
        address: { '@type': 'PostalAddress', addressLocality: a.city, ...(a.region ? { addressRegion: a.region } : {}), ...(a.country ? { addressCountry: a.country } : {}) },
        ...(at ? { geo: { '@type': 'GeoCoordinates', latitude: at[0], longitude: at[1] } } : {}),
      };
    })(),
  });

  const us = a.country === 'United States';
  const sections: ArticleSection[] = d ? fullSections(a, d) : lightSections(a, us, based);
  // The map goes before "Before you fly" on light pages, and at the end of a full guide.
  if (world) sections.splice(d ? sections.length : sections.length - 1, 0, whereItIs(a, world, narrow));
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
    ...(d
      ? [{ icon: 'users' as const, label: 'Passengers', value: d.passengers }]
      : a.passengers
        ? [{ icon: 'users' as const, label: a.passengers.year ? `Passengers (${a.passengers.year})` : 'Passengers a year', value: passengersLabel(a.passengers) }]
        : []),
    ...(d && a.airlines.length
      ? [{ icon: 'globe' as const, label: 'Biggest airlines', value: a.airlines.slice(0, 3).map(airlineLabel).join(', ') }]
      : based.length
        ? [{ icon: 'globe' as const, label: 'Home airlines', value: based.slice(0, 3).map(airlineLabel).join(', ') }]
        : []),
    ...(!d && world?.icao ? [{ icon: 'plane' as const, label: 'ICAO code', value: world.icao }] : []),
    ...(!d && world?.elevationFt !== undefined ? [{ icon: 'pin' as const, label: 'Elevation', value: elevation(world.elevationFt) }] : []),
    ...(d ? [{ icon: 'wifi' as const, label: 'Wifi', value: d.wifi }] : []),
    ...(time ? [{ icon: 'clock' as const, label: 'Local time', value: formatTime(time) }] : []),
  ];

  const links = (
    <View style={{ gap: Spacing.three }}>
      {cityPage ? (
        <View style={styles.links}>
          <Pill href={`/places/${citySlug(cityKey)}`} label={`Explore ${a.city} →`} accent />
        </View>
      ) : null}
      {others.length ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '700' }}>
            Other airports near {a.city}
          </ThemedText>
          <View style={styles.links}>
            {others.map((o) => {
              const airline = o.airlines.length > 0 || !!o.passengers || o.inGuide || o.fullGuide;
              return (
                <Pill
                  key={o.code}
                  href={airportHref(o.code)}
                  label={`${o.code} · ${o.name} · ${airline ? 'Airline flights' : 'Private & small planes, no airline flights'}`}
                />
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <Screen>
      {/* One cover box whatever we have, so nothing jumps when the photo list loads: the photo, else a calm plain cover. */}
      <View style={heroUp}>
        {photo ? (
          <Photo id={`airport-${a.code}`} url={commonsUrl(photo)} icon="✈️" height={narrow ? 260 : 340} alt={a.name} now hero />
        ) : (
          <View style={[styles.plain, { height: narrow ? 260 : 340 }]}>
            {world !== undefined ? (
              <>
                <ThemedText style={[styles.plainCode, narrow && styles.plainCodeSmall]}>{a.code}</ThemedText>
                <View style={styles.plainPlane}>
                  <LineIcon name="plane" color="rgba(255,255,255,0.35)" size={narrow ? 40 : 56} />
                </View>
              </>
            ) : null}
          </View>
        )}
        <HeroTop links={[{ label: '← All airports', href: '/flights/airports' }]} title={a.name} />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>
            {a.code} · {airportPlace(a)}
          </ThemedText>
          <ThemedText {...heading(1)} style={[styles.heroTitle, narrow && styles.heroTitleSmall]} numberOfLines={2}>
            {a.name}
          </ThemedText>
        </View>
        {photo ? <PhotoCredit credit={photo.credit} link={commonsPage(photo)} /> : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }}>
        {[time ? `🕒 ${formatTime(time)} local time` : '', d ? 'Full guide, checked December 2026' : `${cityAirport(a.code) ? 'Short guide' : 'Listed'}: facts from OurAirports and Wikidata`].filter(Boolean).join(' · ')}
      </ThemedText>

      <ArticleColumns
        intro={
          <View style={{ gap: Spacing.three }}>
            <ThemedText style={articleStyles.dek}>{d?.intro ?? a.summary ?? plainIntro(a, based)}</ThemedText>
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
            <Link href="/support/contact">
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
      <SomethingWrong record={{ kind: 'airport', key: a.code, label: `${a.name} (${a.code})` }} />
      <JumpMenu />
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
      <>
        <IconCards items={d.ways.map((w) => ({ icon: WAY_ICON[w.icon], title: w.title, text: w.text, tag: [w.time, w.cost].filter(Boolean).join(' · ') || undefined }))} />
        <AirportRides city={a.city} country={a.country} />
        <StorageLine city={a.city} country={a.country} source="airport" airport />
      </>,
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
function lightSections(a: AirportInfo, us: boolean, based: string[]): ArticleSection[] {
  const out: ArticleSection[] = [];
  const ways = cityAirport(a.code);
  // Ways into town (where we've read them), then rides to book ahead and bag storage (partner-links.ts).
  // Not for airfields without airline flights: nobody needs a transfer from a glider club.
  const served = a.inGuide || !!a.passengers || a.size >= 2 || a.airlines.length > 0;
  const rides = served ? (
    <>
      <AirportRides city={a.city} country={a.country} />
      <StorageLine city={a.city} country={a.country} source="airport" airport />
    </>
  ) : null;
  if (ways)
    out.push(
      section(
        `Getting into ${a.city}`,
        <>
          <AirportWays a={ways} />
          {rides}
        </>,
      ),
    );
  else if (a.toTown)
    out.push(
      section(
        `Getting into ${a.city}`,
        <>
          <Callout kind="tip" title="" label="Getting there" text={a.toTown} />
          {rides}
        </>,
      ),
    );
  else if (rides) out.push(section(`Getting into ${a.city}`, rides));
  if (based.length)
    out.push(
      section(
        'Airlines based here',
        <>
          <ThemedText type="small" themeColor="textSecondary">
            The airlines with a hub or base at {a.code}. Others fly in too: your booking says which terminal to use.
          </ThemedText>
          <AirlineChips codes={based} />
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

/**
 * Airlines based at an airport, biggest first: the short guide's list, then guide airlines that call it a
 * hub, then Wikidata's hubs (airport-world-*.ts). Only airlines we know by name, so no stray codes.
 */
function basedHere(a: AirportInfo, world: AirportWorld | null | undefined): string[] {
  // The guide's own airline list is only kept for full guides (airportInfo); the rest come from sourced hubs.
  const out = [...a.airlines];
  for (const c of airlineListCodes()) if (airlineInfo(c)?.hubs.includes(a.code)) out.push(c);
  for (const c of world?.hubs ?? []) out.push(c);
  return [...new Set(out)].filter((c) => AIRLINE_NAMES[c] || hasAirlinePage(c));
}

/** A plain first line for airports without a written guide, from the facts we have. */
function plainIntro(a: AirportInfo, based: string[]): string {
  const country = a.country && /^(United |Netherlands|Philippines|Bahamas|Czech Republic|Dominican Republic|Maldives|Gambia|Central African|Democratic Republic|Republic of)/.test(a.country) && !(a.region && a.region !== a.city) ? `the ${a.country}` : a.country;
  const where = [a.region !== a.city ? a.region : '', country].filter(Boolean).join(', ');
  const size = a.size === 3 ? 'A major airport' : a.size === 2 ? 'An airport' : 'A regional airport';
  const busy = a.passengers ? `, with about ${passengersLabel(a.passengers)} passengers a year${a.passengers.year ? ` (${a.passengers.year})` : ''}` : '';
  const home = based.length ? ` ${listOf(based.slice(0, 3).map(airlineLabel))} ${based.length === 1 ? 'has its base' : 'have bases'} here.` : '';
  return `${size} serving ${a.city}${where ? ` in ${where}` : ''}${busy}.${home}`;
}

const listOf = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** "17 ft (5 m)", or metres first for people who use km. */
function elevation(ft: number): string {
  const m = Math.round(ft * 0.3048);
  return `${ft.toLocaleString('en-US')} ft (${m.toLocaleString('en-US')} m)`;
}

/** The map and the plain facts every airport has: where it is, its codes, height and website. */
function whereItIs(a: AirportInfo, w: AirportWorld, narrow: boolean): ArticleSection {
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${w.fullName}, ${a.city}`)}`;
  return section(
    'Where it is',
    <>
      <PlaceMap googleId={null} at={{ lat: w.lat, lng: w.lng }} name={w.fullName} height={narrow ? 240 : 300} zoom={12} />
      <Facts
        rows={[
          ['Airport', w.fullName],
          ['Serves', airportPlace(a)],
          ['Codes', `${a.code} (IATA)${w.icao ? ` · ${w.icao} (ICAO)` : ''}`],
          ...(w.elevationFt !== undefined ? [['Elevation', elevation(w.elevationFt)] as [string, string]] : []),
        ]}
      />
      <View style={styles.links}>
        <Pill href={maps} label="Open in Maps ↗" external />
        {w.site ? <Pill href={w.site} label="Official website ↗" external /> : null}
      </View>
    </>,
  );
}

/** Label and value lines under the map. */
function Facts({ rows }: { rows: [string, string][] }) {
  const theme = useTheme();
  return (
    <View style={[styles.facts, { borderColor: theme.backgroundSelected }]}>
      {rows.map(([label, value], i) => (
        <View key={label} style={[styles.fact, i > 0 && { borderTopWidth: 1, borderTopColor: theme.backgroundSelected }]}>
          <ThemedText type="small" themeColor="textSecondary" style={{ width: 96 }}>
            {label}
          </ThemedText>
          <ThemedText type="small" style={{ flex: 1 }}>
            {value}
          </ThemedText>
        </View>
      ))}
    </View>
  );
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
            {code ? <Image source={{ uri: airlineLogoUrl(code) }} alt="" style={styles.logo} contentFit="contain" /> : <LineIcon name="plane" color={theme.textSecondary} size={16} />}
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

function Pill({ href, label, accent, external }: { href: string; label: string; accent?: boolean; external?: boolean }) {
  const theme = useTheme();
  if (external)
    return (
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(href)} style={[styles.pill, { borderColor: theme.backgroundSelected }]}>
        <ThemedText type="small" numberOfLines={1}>
          {label}
        </ThemedText>
      </Pressable>
    );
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
    // The feed covers every airport in the city (JFK also brings EWR and LGA); this page is about this one.
    return fares.deals
      .filter((d) => d.from === a.code)
      .sort((x, y) => x.price - y.price)
      .filter((d) => !seen.has(d.to) && seen.add(d.to))
      .slice(0, 6);
  }, [fares.deals]);
  if (!fares.available || (!fares.loading && !best.length))
    return (
      <CitySection title={`Flights from ${a.code}`}>
        <View style={styles.links}>
          <Pill href={`/flights/search?from=${a.code}`} label={`Search flights from ${a.code} →`} accent />
          <Pill href={`/flights/search?to=${a.code}`} label={`Flights to ${a.city}`} />
        </View>
      </CitySection>
    );
  return (
    <CitySection
      title={`Cheap flights from ${a.code}`}
      note="Round trips travellers found in the last few days. Prices change, so check them when you book."
      more={{ href: { pathname: '/flights/deals', params: { from: a.code } }, label: 'All fares' }}>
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

  if (!list) return null;
  if (!list.places.length)
    return (
      <CitySection title={`Where travellers go from ${a.code}`}>
        <View style={styles.links}>
          <ThemedText themeColor="textSecondary" style={{ alignSelf: 'center' }}>
            No shared trips start here yet.
          </ThemedText>
          <Pill href="/trips/new" label="Plan a trip →" accent />
        </View>
      </CitySection>
    );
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
  plain: { width: '100%', borderRadius: 20, overflow: 'hidden', backgroundColor: '#25403E', backgroundImage: 'linear-gradient(135deg, #2B4A47 0%, #1D3331 100%)' } as object,
  plainCode: { position: 'absolute', right: Spacing.four, top: Spacing.five, color: 'rgba(255,255,255,0.10)', fontSize: 160, lineHeight: 170, fontWeight: '900', letterSpacing: 6 },
  plainCodeSmall: { fontSize: 104, lineHeight: 112, top: Spacing.five + Spacing.two },
  plainPlane: { position: 'absolute', right: Spacing.four + 4, bottom: Spacing.four + 4 },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 4 },
  kicker: { color: '#ffffff', fontSize: 13, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', ...onPhotoText },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', ...onPhotoText },
  heroTitleSmall: { fontSize: 28, lineHeight: 34 },
  facts: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  fact: { flexDirection: 'row', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, maxWidth: '100%' },
  airlines: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  airline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  logo: { width: 22, height: 22 },
});
