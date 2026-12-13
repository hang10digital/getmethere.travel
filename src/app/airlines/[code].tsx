import { Image } from 'expo-image';
import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { brandStyles, LinkPill, LoyaltyBox, PillRow, PlainPill } from '@/components/brand-ui';
import { CitySection } from '@/components/city-ui';
import { FlightDealCard } from '@/components/flight-deal-card';
import { LoungeCard, LoungeShelf } from '@/components/lounge-card';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineInfo, airlineLounges, allianceLabel, allianceLounges, type AirlineInfo } from '@/lib/airline-guide';
import { airlineCodeOf, airlineLogoUrl } from '@/lib/airlines';
import { airportHref, airportInfo, hasAirportPage } from '@/lib/airport-guide';
import { publicFlightsOn } from '@/lib/api';
import type { FlightDeal } from '@/lib/deals';
import { loadFareDeals } from '@/lib/fares';
import { journey } from '@/lib/flight-times';
import { selectMyWallet, useStore } from '@/lib/store';
import { rewardsForAirline, rewardsHref } from '@/lib/rewards';
import { ALLIANCE_NAMES, allianceStatus, statusIn } from '@/lib/wallet';

/**
 * An airline's own page, kept light like the airport pages: what it is, its hubs, its loyalty program
 * (with the reader's status), cheap fares on it, the routes our travellers fly on it and its lounges.
 * Everything comes from bundled data, our own trips and the cached fares feed, so a visit costs nothing.
 */
export default function AirlineScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const a = airlineInfo(code);
  if (!a) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t know an airline with the code {String(code ?? '').toUpperCase()}.</ThemedText>
        <Link href="/airlines">
          <ThemedText style={{ color: Accent }}>See all airlines →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <AirlinePage key={a.code} a={a} />;
}

function AirlinePage({ a }: { a: AirlineInfo }) {
  const theme = useTheme();
  const hubs = a.hubs.filter((c) => airportInfo(c));
  const own = airlineLounges(a);
  const partner = allianceLounges(a);
  return (
    <Screen>
      <Link href="/airlines">
        <ThemedText type="small" themeColor="textSecondary">
          ← All airlines
        </ThemedText>
      </Link>

      <View style={[brandStyles.hero, { backgroundColor: theme.backgroundElement }]}>
        <View style={{ width: 72, height: 72, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
          <Image source={{ uri: airlineLogoUrl(a.code) }} style={{ width: 52, height: 52 }} contentFit="contain" />
        </View>
        <View style={{ gap: 4, flexShrink: 1 }}>
          <ThemedText type="title" style={brandStyles.name}>
            {a.name}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{[a.code, a.country, a.inGuide ? allianceLabel(a.alliance) : ''].filter(Boolean).join(' · ')}</ThemedText>
        </View>
      </View>

      {a.summary ? <ThemedText style={brandStyles.summary}>{a.summary}</ThemedText> : null}

      {hubs.length ? (
        <View style={{ gap: 6 }}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {hubs.length === 1 ? 'Hub' : 'Hubs'}
          </ThemedText>
          <PillRow>
            {hubs.map((c) =>
              hasAirportPage(c) ? (
                <LinkPill key={c} href={airportHref(c)} label={`${c} · ${airportInfo(c)!.city}`} />
              ) : (
                <PlainPill key={c} label={c} />
              ),
            )}
          </PillRow>
        </View>
      ) : null}

      <Loyalty a={a} />
      <Fares a={a} />
      <Routes a={a} />

      {own.length ? (
        <CitySection title={`${a.name} lounges`}>
          <LoungeShelf title="">
            {own.map((l) => (
              <LoungeCard key={l.id} lounge={l} note={l.airport} />
            ))}
          </LoungeShelf>
        </CitySection>
      ) : null}
      {partner.length ? (
        <CitySection title={`${ALLIANCE_NAMES[a.alliance!]} lounges`} note={`Lounges where ${ALLIANCE_NAMES[a.alliance!]} status gets you in when you fly ${a.name} or its partners.`}>
          <LoungeShelf title="">
            {partner.map((l) => (
              <LoungeCard key={l.id} lounge={l} note={l.airport} />
            ))}
          </LoungeShelf>
        </CitySection>
      ) : null}

      <ThemedText type="small" themeColor="textSecondary">
        A light guide to the airline, last reviewed December 2026. Hubs, alliances and programs change, so check with {a.name} before you fly.
      </ThemedText>
    </Screen>
  );
}

/** The loyalty program, and what the reader's wallet says about it. */
function Loyalty({ a }: { a: AirlineInfo }) {
  const wallet = useStore(selectMyWallet);
  if (!a.loyalty && !a.alliance) return null;
  const lines: string[] = [];
  const mine = a.program && wallet ? statusIn(wallet, a.program.id) : undefined;
  if (mine) lines.push(mine === 'member' ? `You're a member.` : `You have ${mine} status.`);
  const partner = a.alliance && wallet ? allianceStatus(wallet)[a.alliance] : undefined;
  if (partner && !mine) lines.push(`Your ${partner.level} (from ${partner.via}) counts on ${a.name}.`);
  if (a.alliance) lines.push(`${a.name} is in ${ALLIANCE_NAMES[a.alliance]}, so you can earn and use miles with its partners.`);
  else if (!a.loyalty) return null;
  const title = a.loyalty ? `Loyalty program: ${a.loyalty}` : ALLIANCE_NAMES[a.alliance!];
  const guide = rewardsForAirline(a.code);
  return (
    <LoyaltyBox
      title={title}
      lines={lines}
      walletLabel={a.program && !mine ? 'Add it to your wallet' : mine ? 'See your wallet' : undefined}
      guide={guide ? { href: rewardsHref(guide.id), label: `How ${guide.name} works` } : undefined}
    />
  );
}

/**
 * Cheap fares on this airline: the cached fares from its hubs and from the reader's nearest airport,
 * kept to the ones it flies, cheapest per route.
 */
function Fares({ a }: { a: AirlineInfo }) {
  const [got, setGot] = useState<{ available: boolean; deals: FlightDeal[] } | null>(null);
  useEffect(() => {
    let live = true;
    const origins = ['', ...a.hubs.slice(0, 3)];
    loadFareDeals(origins).then(
      ({ available, deals }) => {
        const seen = new Set<string>();
        const best = deals
          .filter((d) => d.airlineCode === a.code)
          .sort((x, y) => x.price - y.price)
          .filter((d) => !seen.has(`${d.from}-${d.to}`) && seen.add(`${d.from}-${d.to}`))
          .slice(0, 6);
        if (live) setGot({ available, deals: best });
      },
      () => live && setGot({ available: false, deals: [] }),
    );
    return () => {
      live = false;
    };
  }, [a.code, a.hubs]);
  if (got && (!got.available || !got.deals.length)) return null;
  return (
    <CitySection title={`Cheap flights on ${a.name}`} note="Round trips travellers found in the last few days. Prices change, so check them when you book.">
      {!got ? (
        <ThemedText themeColor="textSecondary">Finding fares…</ThemedText>
      ) : (
        <CardGrid>
          {got.deals.map((d) => (
            <FlightDealCard key={d.id} deal={d} dream={false} />
          ))}
        </CardGrid>
      )}
    </CitySection>
  );
}

type Route = { from: string; to: string; trips: number };

/** The routes our travellers fly on this airline, from public trips, most trips first. */
function Routes({ a }: { a: AirlineInfo }) {
  const [routes, setRoutes] = useState<Route[] | null>(null);
  useEffect(() => {
    let live = true;
    publicFlightsOn(a.code, a.name).then(
      (items) => {
        const by = new Map<string, Route & { tripIds: Set<string> }>();
        for (const item of items) {
          for (const leg of journey(item)?.segments ?? []) {
            if (airlineCodeOf(leg.airline, leg.flightNumber) !== a.code) continue;
            const from = leg.fromAirport?.code ?? '';
            const to = leg.toAirport?.code ?? '';
            if (!from || !to) continue;
            const key = `${from}-${to}`;
            const r = by.get(key) ?? { from, to, trips: 0, tripIds: new Set<string>() };
            r.tripIds.add(item.tripId);
            r.trips = r.tripIds.size;
            by.set(key, r);
          }
        }
        const list = [...by.values()].sort((x, y) => y.trips - x.trips || x.from.localeCompare(y.from)).slice(0, 16);
        if (live) setRoutes(list.map(({ from, to, trips }) => ({ from, to, trips })));
      },
      () => live && setRoutes([]),
    );
    return () => {
      live = false;
    };
  }, [a.code, a.name]);
  if (!routes?.length) return null;
  const total = routes.reduce((n, r) => n + r.trips, 0);
  return (
    <CitySection title={`Where travellers fly ${a.name}`} note={`From ${total} ${total === 1 ? 'flight' : 'flights'} in trips on getmethere.`}>
      <PillRow>
        {routes.map((r) => (
          <LinkPill key={`${r.from}-${r.to}`} href={airportHref(r.from)} label={`${r.from} → ${r.to}${r.trips > 1 ? ` · ${r.trips}` : ''}`} />
        ))}
      </PillRow>
    </CitySection>
  );
}
