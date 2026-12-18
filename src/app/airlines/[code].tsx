import { JumpMenu } from '@/components/jump-menu';
import { onPhotoText } from '@/components/photo-scrim';
import { Image } from '@/components/image';
import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { LinkPill, LoyaltyBox, PillRow, PlainPill, QuietLinks } from '@/components/brand-ui';
import { ArticleColumns, articleStyles, Callout, Compare, Faq, IconCards, InfoTable, Rich, TextCards, ToolCards, type ToolLink, type ArticleSection, type GlanceFact } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { FlightDealCard } from '@/components/flight-deal-card';
import { BackLink, HeroTop, heroUp } from '@/components/hero-top';
import { LoungeCard, LoungeShelf } from '@/components/lounge-card';
import { PhotoCredit } from '@/components/photo-credit';
import { CardGrid, Photo } from '@/components/place-card';
import { heading, ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineHref, airlineInfo, airlineLounges, airlinePhoto, allianceLabel, allianceLounges, allianceMates, type AirlineInfo } from '@/lib/airline-guide';
import { airlineFull, type AirlineFull } from '@/lib/airline-guide-full';
import { airlineLight, type AirlineLight } from '@/lib/airline-guide-light';
import { airlineCodeOf, airlineLogoUrl } from '@/lib/airlines';
import { AIRLINE_LIST_CHECKED } from '@/lib/airline-list';
import { airportHref, airportInfo, hasAirportPage } from '@/lib/airport-guide';
import { publicFlightsOn } from '@/lib/api';
import type { FlightDeal } from '@/lib/deals';
import { loadFareDeals } from '@/lib/fares';
import { journey } from '@/lib/flight-times';
import { planesNamedIn } from '@/lib/plane-guides';
import { faqLd, usePageMeta } from '@/lib/page-meta';
import { rewardsForAirline, rewardsHref } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { ALLIANCE_NAMES, allianceStatus, statusIn } from '@/lib/wallet';
import { SomethingWrong } from '@/components/something-wrong';

/**
 * An airline's guide, laid out like the city and program guides: a photo of its plane, At a glance, an
 * "In this guide" contents column, then fares and what's included, cabins and seats, the fleet, where it
 * flies, lounges, loyalty, partners, tips and a short FAQ. The airlines people fly most have a full,
 * fact-checked guide (airline-guide-full.ts); the rest get a lighter one built from what we know.
 * Cheap fares on the airline and the routes travellers fly on it come from the cached fares feed and
 * our own trips, so a visit costs nothing.
 */
export default function AirlineScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const a = airlineInfo(code);
  if (!a) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t know an airline with the code {String(code ?? '').toUpperCase()}.</ThemedText>
        <Link href="/flights/airlines">
          <ThemedText style={{ color: Accent }}>See all airlines →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <AirlinePage key={a.code} a={a} />;
}

/** "2026-12-17" → "December 2026". */
const readDayOf = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const checkedMonth = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** "Southwest Airlines'", "Delta's". */
const possessive = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);

const KIND_LABEL = { full: 'Full-service airline', low: 'Low-cost airline' } as const;

function AirlinePage({ a }: { a: AirlineInfo }) {
  const full = airlineFull(a.code);
  // A listed airline gets general fare advice from its sourced kind; no cabins until a guide reads them.
  const light = full ? undefined : a.basic && a.kind ? { kind: a.kind, site: a.site ?? '', cabins: [] } : airlineLight(a.code);
  const photo = airlinePhoto(a.code);
  const narrow = useWindowDimensions().width < 600;
  const site = full?.site ?? (light?.site || undefined);
  const checked = (full?.read && readDayOf(full.read)) || full?.checked || (a.basic ? checkedMonth(AIRLINE_LIST_CHECKED) : a.inGuide ? 'December 2026' : undefined);
  usePageMeta({
    title: `${a.name} guide: fares, bags, seats and lounges`,
    description: a.summary ?? `Fares, cabins, lounges and loyalty on ${a.name}.`,
    image: photo?.url,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Airline',
        name: a.name,
        iataCode: a.code,
        ...(a.summary ? { description: a.summary } : {}),
        ...(site ? { url: site } : {}),
        ...(photo?.url ? { image: photo.url } : {}),
      },
      ...((faq) => (faq ? [faq] : []))(faqLd(full ? full.faq : lightFaq(a, light))),
    ],
  });

  const sections = full ? fullSections(a, full) : lightSections(a, light);
  const glance = glanceFor(a, full, light);

  return (
    <Screen>
      {photo ? (
        <View style={heroUp}>
          <Photo id={`airline-${a.code}`} url={photo.url} icon="✈️" height={340} alt={`${a.name} plane`} now hero />
          <HeroTop links={[{ label: '← All airlines', href: '/flights/airlines' }]} title={a.name} />
          <View style={styles.heroText} pointerEvents="none">
            <View style={styles.logo}>
              <Image source={{ uri: airlineLogoUrl(a.code) }} alt={`${a.name} logo`} style={{ width: 40, height: 40 }} contentFit="contain" />
            </View>
            <ThemedText {...heading(1)} style={[styles.heroTitle, narrow && styles.heroTitleSmall]} numberOfLines={2}>
              {a.name}
            </ThemedText>
          </View>
          <PhotoCredit credit={photo.credit} link={photo.link} />
        </View>
      ) : (
        <PlainHero a={a} />
      )}
      <View style={styles.meta}>
        <ThemedText type="small" themeColor="textSecondary">
          {[full ? 'Airline guide' : a.basic ? 'Airline profile' : 'Airline guide (short)', a.code, a.country, checked ? `Checked ${checked}` : ''].filter(Boolean).join(' · ')}
        </ThemedText>
        {site ? (
          <Pressable onPress={() => Linking.openURL(site)} accessibilityRole="link">
            <ThemedText type="small" style={{ color: Accent }}>
              {a.name} website ↗
            </ThemedText>
          </Pressable>
        ) : null}
      </View>

      <ArticleColumns
        intro={
          <View style={{ gap: Spacing.three }}>
            {a.summary ? <ThemedText style={articleStyles.dek}>{a.summary}</ThemedText> : null}
            {full ? (
              <>
                <Callout kind="tip" label="Best for" title="" text={full.bestFor} />
                <Compare good={{ title: 'Why people like it', items: full.pros }} poor={{ title: 'Watch out for', items: full.cons }} />
              </>
            ) : null}
          </View>
        }
        glance={glance}
        sections={sections}
        end={
          <View style={{ gap: Spacing.three }}>
            {full?.sources?.length ? (
              <View style={{ gap: 4 }}>
                <ThemedText type="smallBold">Sources{full.read ? ` (read ${readDayOf(full.read)})` : ''}</ThemedText>
                {full.sources.map((s) => (
                  <Link key={s.url} href={s.url as Href} target="_blank">
                    <ThemedText type="small" style={{ color: Accent }}>
                      {s.label} ↗
                    </ThemedText>
                  </Link>
                ))}
              </View>
            ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            {full?.read
              ? `Every fact here was read on the pages listed above on ${readDayOf(full.read)}, ${possessive(a.name)} own first. Airlines change fares, fees and cabins often, so check with ${a.name} before you book.`
              : full
              ? `Checked ${full.checked} against ${possessive(a.name)} own fare, bag and on-board pages. Airlines change fares, fees and cabins often, so check with ${a.name} before you book.`
              : a.basic
                ? `Basic facts on ${a.name} from Wikidata, checked ${checkedMonth(AIRLINE_LIST_CHECKED)}; alliance from the alliance's own member list. A full guide is on the way. Fares, bags and alliances change, so check with ${a.name} before you book.`
                : `A short guide to ${a.name}, last reviewed December 2026. Fares, bags and alliances change, so check with ${a.name} before you book.`}
          </ThemedText>
          </View>
        }
      />

      <Fares a={a} />
      <MoreAirlines a={a} />
      <SomethingWrong record={{ kind: 'airline', key: a.code, label: a.name }} />
      <JumpMenu />
    </Screen>
  );
}

/** The old logo header, for an airline with no photo yet (airlines outside the guide). */
function PlainHero({ a }: { a: AirlineInfo }) {
  const theme = useTheme();
  return (
    <>
      <BackLink parent={{ label: 'All airlines', href: '/flights/airlines' }} title={a.name} />
      <View style={[styles.plainHero, { backgroundColor: theme.backgroundElement }]}>
        <View style={styles.plainLogo}>
          <Image source={{ uri: airlineLogoUrl(a.code) }} alt={`${a.name} logo`} style={{ width: 52, height: 52 }} contentFit="contain" />
        </View>
        <View style={{ gap: 4, flexShrink: 1 }}>
          <ThemedText {...heading(1)} type="title" style={{ fontSize: 32, lineHeight: 38 }}>
            {a.name}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{[a.code, a.country, a.listed ? allianceLabel(a.alliance) : ''].filter(Boolean).join(' · ')}</ThemedText>
        </View>
      </View>
    </>
  );
}

function glanceFor(a: AirlineInfo, full?: AirlineFull, light?: AirlineLight): GlanceFact[] {
  const hubs = a.hubs.filter((c) => airportInfo(c));
  const facts: GlanceFact[] = [];
  if (a.listed) facts.push({ icon: 'globe', label: 'Alliance', value: allianceLabel(a.alliance) });
  if (hubs.length) facts.push({ icon: 'pin', label: hubs.length === 1 ? 'Hub' : 'Main hubs', value: hubs.slice(0, 3).map((c) => airportInfo(c)!.city).join(', ') });
  if (a.loyalty) facts.push({ icon: 'wallet', label: 'Loyalty', value: a.loyalty });
  if (full) {
    facts.push({ icon: 'plane', label: 'Fleet', value: full.fleetShort });
    facts.push({ icon: 'link', label: 'Wi-Fi', value: full.wifiShort });
    facts.push({ icon: 'luggage', label: 'Cheapest fare', value: firstCell(full) });
  } else if (light) {
    facts.push({ icon: 'info', label: 'Type', value: KIND_LABEL[light.kind] });
    if (light.cabins.length) facts.push({ icon: 'users', label: 'Cabins', value: light.cabins.join(', ') });
  }
  if (a.basic) {
    facts.push({ icon: 'plane', label: 'Codes', value: [`IATA ${a.code}`, a.icao ? `ICAO ${a.icao}` : ''].filter(Boolean).join(' · ') });
    if (a.founded) facts.push({ icon: 'calendar', label: 'Founded', value: a.founded });
  }
  if (a.inGuide && !a.basic) facts.push({ icon: 'check', label: 'Checked', value: (full?.read && readDayOf(full.read)) || full?.checked || 'December 2026' });
  if (a.basic) facts.push({ icon: 'check', label: 'Checked', value: checkedMonth(AIRLINE_LIST_CHECKED) });
  return facts;
}

/** "Basic Economy", from the first fare row's bold name. */
const firstCell = (f: AirlineFull) => f.fares.rows[0][0].replace(/\*\*/g, '').split(',')[0];

/** Our side-by-side airline comparisons (Discover → Resources → Compare airlines). */
const COMPARE_LINKS = [
  { href: '/how-to/checked-bag-fees', icon: 'luggage', title: 'Bag fees compared', note: 'What every US airline charges per bag.' },
  { href: '/how-to/legroom-by-airline', icon: 'up', title: 'Legroom compared', note: 'Economy and extra-legroom seats, ranked.' },
  { href: '/how-to/basic-economy-compared', icon: 'sliders', title: 'Basic fares compared', note: 'What the cheapest fare leaves out.' },
  { href: '/how-to/wifi-by-airline', icon: 'wifi', title: 'Wi-Fi compared', note: 'Who has it free, and who has none.' },
  { href: '/how-to/sports-gear-by-airline', icon: 'luggage', title: 'Surfboards, skis and golf', note: 'Sports gear fees and size limits.' },
] satisfies ToolLink[];

function CompareLinks() {
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.subhead}>
        Compare with other airlines
      </ThemedText>
      <ToolCards items={COMPARE_LINKS} max={5} />
    </View>
  );
}

/** "Know your plane" guides for the planes this airline flies. */
function FleetLinks({ text }: { text: string }) {
  const planes = planesNamedIn(text);
  if (!planes.length) return null;
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.subhead}>
        Know your plane
      </ThemedText>
      <ToolCards items={planes.map((p) => ({ href: `/how-to/${p.id}`, icon: 'plane', title: p.name, note: `${p.layout} economy, about ${p.width} in seats.` }))} max={8} />
    </View>
  );
}

// ── Full guides ──────────────────────────────────────────────────────────────────────────────────

function fullSections(a: AirlineInfo, f: AirlineFull): ArticleSection[] {
  return [
    {
      id: 'fares',
      heading: 'Fares and what’s included',
      body: (
        <View style={{ gap: Spacing.three }}>
          <Rich text={f.faresIntro} />
          <InfoTable head={f.fares.head} rows={f.fares.rows} note={f.fares.note} />
          <CompareLinks />
        </View>
      ),
    },
    {
      id: 'cabins',
      heading: 'Cabins and seats',
      body: (
        <View style={{ gap: Spacing.three }}>
          <IconCards items={f.cabins} />
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.subhead}>
            On board
          </ThemedText>
          <IconCards
            items={[
              { icon: 'link', title: 'Wi-Fi', text: f.wifi },
              { icon: 'sun', title: 'Screens and power', text: f.screens },
              { icon: 'heart', title: 'Food and drink', text: f.food },
            ]}
          />
        </View>
      ),
    },
    {
      id: 'fleet',
      heading: 'The fleet',
      body: (
        <View style={{ gap: Spacing.three }}>
          <Rich text={f.fleet} />
          <FleetLinks text={f.fleet} />
        </View>
      ),
    },
    { id: 'where', heading: 'Where it flies', body: <Where a={a} text={f.where} /> },
    { id: 'lounges', heading: 'Lounges', body: <Lounges a={a} text={f.lounges} /> },
    { id: 'loyalty', heading: 'Loyalty', body: <Loyalty a={a} text={f.loyalty} /> },
    { id: 'partners', heading: 'Alliance and partners', body: <Partners a={a} text={f.partners} /> },
    { id: 'tips', heading: 'Tips', body: <TextCards items={f.tips} /> },
    { id: 'faq', heading: 'Questions people ask', body: <Faq items={f.faq} /> },
  ];
}

// ── Lighter guides ───────────────────────────────────────────────────────────────────────────────

function lightSections(a: AirlineInfo, l?: AirlineLight): ArticleSection[] {
  const low = l?.kind === 'low';
  const sections: ArticleSection[] = [];
  if (l) {
    sections.push({
      id: 'fares',
      heading: 'Fares and what’s included',
      body: (
        <View style={{ gap: Spacing.three }}>
          <Rich
            text={
              low
                ? `${a.name} is a low-cost airline: the cheapest fare usually covers only a small bag that fits under the seat. A bigger cabin bag, checked bags, choosing a seat and food are extras, often cheaper when you add them at booking than at the airport.`
                : `${a.name} sells its seats as a few fare types, from a basic fare with the fewest extras up to flexible fares you can change or refund. The basic fare may not include a checked bag or a free seat choice, especially on short flights.`
            }
          />
          <Callout kind="warn" title="Check before you book" text={`Bags, seats and change rules differ by fare and route. The fare details on ${possessive(a.name)} website, or in the booking, say exactly what's included.`} />
          <CompareLinks />
        </View>
      ),
    });
    if (l.cabins.length) sections.push({
      id: 'cabins',
      heading: 'Cabins',
      body: (
        <View style={{ gap: Spacing.three }}>
          <PillRow>
            {l.cabins.map((c) => (
              <PlainPill key={c} label={c} />
            ))}
          </PillRow>
          <ThemedText type="small" themeColor="textSecondary">
            {l.cabins.length === 1 ? 'One cabin on every flight.' : 'Not every cabin is on every plane or route; the seat map shows what your flight has.'}
          </ThemedText>
        </View>
      ),
    });
  }
  sections.push({ id: 'where', heading: 'Where it flies', body: <Where a={a} text="" /> });
  if (airlineLounges(a).length || allianceLounges(a).length) sections.push({ id: 'lounges', heading: 'Lounges', body: <Lounges a={a} text="" /> });
  if (a.loyalty || a.alliance) sections.push({ id: 'loyalty', heading: 'Loyalty', body: <Loyalty a={a} text="" /> });
  sections.push({
    id: 'partners',
    heading: 'Alliance and partners',
    body: (
      <Partners
        a={a}
        text={
          a.alliance
            ? `${a.name} is in **${ALLIANCE_NAMES[a.alliance]}**, so you can earn and spend miles from other ${ALLIANCE_NAMES[a.alliance]} airlines on its flights, and alliance status gets you perks like lounges and priority boarding on international trips.`
            : `${a.name} isn't in an alliance. It may still have partner airlines for connections and earning points; its website lists them.`
        }
      />
    ),
  });
  if (l) sections.push({ id: 'tips', heading: 'Tips', body: <TextCards items={low ? LOW_TIPS : FULL_TIPS} /> });
  sections.push({ id: 'faq', heading: 'Questions people ask', body: <Faq items={lightFaq(a, l)} /> });
  return sections;
}

const LOW_TIPS = [
  'Measure your bag: low-cost airlines are strict about the free under-seat size and charge at the gate.',
  'Add bags and seats when you book; they usually cost more later and most at the airport.',
  'Check which airport it flies to: low-cost airlines often use secondary airports further from town.',
  'Check in online in good time; some charge for check-in at the airport.',
];

const FULL_TIPS = [
  'Compare the basic fare with the next one up: a checked bag and a seat are often included for a little more.',
  'Join the loyalty program before you fly so the miles count, even if you fly rarely.',
  'Pick your seat early on long flights, especially if you are travelling together.',
];

function lightFaq(a: AirlineInfo, l?: AirlineLight): { q: string; a: string }[] {
  const hubs = a.hubs.filter((c) => airportInfo(c)).map((c) => `${airportInfo(c)!.city} (${c})`);
  const faq: { q: string; a: string }[] = [];
  faq.push({ q: `Is ${a.name} in an alliance?`, a: a.alliance ? `Yes, ${ALLIANCE_NAMES[a.alliance]}.` : 'No.' });
  if (hubs.length) faq.push({ q: `Where is ${a.name} based?`, a: `Its main ${hubs.length === 1 ? 'hub is' : 'hubs are'} ${hubs.slice(0, 4).join(', ')}.` });
  if (a.loyalty) faq.push({ q: `What is ${possessive(a.name)} loyalty program?`, a: `${a.loyalty}.` });
  if (l?.kind === 'low') faq.push({ q: `Does ${a.name} include a carry-on bag?`, a: 'Usually only a small under-seat bag on the cheapest fare; a bigger cabin bag costs extra.' });
  return faq;
}

// ── Shared pieces ────────────────────────────────────────────────────────────────────────────────

function Where({ a, text }: { a: AirlineInfo; text: string }) {
  const hubs = a.hubs.filter((c) => airportInfo(c));
  return (
    <View style={{ gap: Spacing.three }}>
      {text ? <Rich text={text} /> : null}
      {hubs.length ? (
        <View style={{ gap: 6 }}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {hubs.length === 1 ? 'Hub' : 'Hubs'}
          </ThemedText>
          <PillRow>
            {hubs.map((c) =>
              hasAirportPage(c) ? <LinkPill key={c} href={airportHref(c)} label={`${c} · ${airportInfo(c)!.city}`} /> : <PlainPill key={c} label={`${c} · ${airportInfo(c)!.city}`} />,
            )}
          </PillRow>
        </View>
      ) : null}
      <Routes a={a} />
    </View>
  );
}

function Lounges({ a, text }: { a: AirlineInfo; text: string }) {
  const own = airlineLounges(a);
  const partner = allianceLounges(a);
  return (
    <View style={{ gap: Spacing.three }}>
      {text ? <Rich text={text} /> : null}
      {own.length ? (
        <LoungeShelf title={`${a.name} lounges in our guide`}>
          {own.map((l) => (
            <LoungeCard key={l.id} lounge={l} />
          ))}
        </LoungeShelf>
      ) : null}
      {partner.length ? (
        <LoungeShelf title={`${ALLIANCE_NAMES[a.alliance!]} lounges`} hint={`${ALLIANCE_NAMES[a.alliance!]} status gets you in when you fly ${a.name} or its partners.`}>
          {partner.map((l) => (
            <LoungeCard key={l.id} lounge={l} />
          ))}
        </LoungeShelf>
      ) : null}
    </View>
  );
}

/** The loyalty program, and what the reader's wallet says about it. */
function Loyalty({ a, text }: { a: AirlineInfo; text: string }) {
  const wallet = useStore(selectMyWallet);
  const lines: string[] = [];
  const mine = a.program && wallet ? statusIn(wallet, a.program.id) : undefined;
  if (mine) lines.push(mine === 'member' ? `You're a member.` : `You have ${mine} status.`);
  const partner = a.alliance && wallet ? allianceStatus(wallet)[a.alliance] : undefined;
  if (partner && !mine) lines.push(`Your ${partner.level} (from ${partner.via}) counts on ${a.name}.`);
  const guide = rewardsForAirline(a.code);
  if (!a.loyalty && !text) return null;
  return (
    <View style={{ gap: Spacing.three }}>
      {text ? <Rich text={text} /> : null}
      <LoyaltyBox
        title={a.loyalty ? `Loyalty program: ${a.loyalty}` : ALLIANCE_NAMES[a.alliance!]}
        lines={lines}
        walletLabel={a.program && !mine ? 'Add it to your wallet' : mine ? 'See your wallet' : undefined}
        guide={guide ? { href: rewardsHref(guide.id), label: `Read the ${guide.name} guide` } : undefined}
      />
    </View>
  );
}

function Partners({ a, text }: { a: AirlineInfo; text: string }) {
  const mates = allianceMates(a);
  return (
    <View style={{ gap: Spacing.three }}>
      <Rich text={text} />
      {mates.length ? (
        <View style={{ gap: 6 }}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            Other {ALLIANCE_NAMES[a.alliance!]} airlines
          </ThemedText>
          <PillRow>
            {mates.map((m) => (
              <LinkPill key={m.code} href={airlineHref(m.code)} label={m.name} />
            ))}
          </PillRow>
        </View>
      ) : null}
    </View>
  );
}

/** Quiet links to the airline index and the rewards guides. */
function MoreAirlines({ a }: { a: AirlineInfo }) {
  const links: { href: Href; label: string }[] = [{ href: '/flights/airlines', label: 'All airlines' }];
  if (a.alliance) links.push({ href: '/rewards', label: 'Rewards program guides' });
  return <QuietLinks links={links} />;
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
    <View style={{ gap: 6 }}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        Where travellers fly {a.name} · {total} {total === 1 ? 'flight' : 'flights'} in trips on getmethere
      </ThemedText>
      <PillRow>
        {routes.map((r) => (
          <LinkPill key={`${r.from}-${r.to}`} href={airportHref(r.from)} label={`${r.from} → ${r.to}${r.trips > 1 ? ` · ${r.trips}` : ''}`} />
        ))}
      </PillRow>
    </View>
  );
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: Spacing.two, flexDirection: 'row', alignItems: 'center' },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', flexShrink: 1, ...onPhotoText },
  heroTitleSmall: { fontSize: 30, lineHeight: 35 },
  logo: { width: 56, height: 56, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: 4, marginTop: -Spacing.two },
  subhead: { fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase', marginTop: Spacing.two },
  plainHero: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.four, borderRadius: 20 },
  plainLogo: { width: 72, height: 72, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
