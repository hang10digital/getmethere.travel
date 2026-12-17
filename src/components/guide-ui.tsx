import { Link, type Href } from 'expo-router';
import { Fragment, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { areaNamed, type CityArea } from '@/lib/areas';
import { nightsRange, slug, type City, type Place } from '@/lib/discover';
import type { Heartable } from '@/lib/hearts';
import { climateFor, type CityClimate } from '@/lib/climate-data';
import { isEating, kindOf } from '@/lib/thing-kinds';
import { COUNTRY_GUIDE_SEEDS } from '@/lib/country-guides-data';
import { GUIDE_SEEDS } from '@/lib/guides-data';
import { guideFor, guideKey, parseGuide, useGuide, readingMinutes, updatedLabel, type Guide, type GuideEdit, type GuideSection, type Span } from '@/lib/guides';
import { contentEdits, resetContent, saveContent, useContentVersion } from '@/lib/site-content';
import { cityStays } from '@/lib/stays';

import { EditSheet, useAdmin } from './admin-edit';
import { useFeatured, withFeatured } from './featured';
import { daysHref, eatHref, staysHref, thingsHref } from './city-ui';
import { HeartButton } from './heart-button';
import { LineIcon, type LineIconName } from './line-icon';
import { AreaCommunity, CityCommunity } from './city-community';
import { AreaEvents, GuideEvents } from './event-ui';
import { CityCarLine } from './rental-car-ui';
import { useHighsLabel, WeatherChart, WeatherSpark } from './weather-chart';
import { SaveToTripLink } from './trip-save';
import { AreaPhoto, areaHref, areaPageHref } from './area-ui';
import { CardGrid, PlaceCard, PlacePhoto, placeHref } from './place-card';
import { JumpMenu } from './jump-menu';
import { ThemedText } from './themed-text';
import { Button, ErrorText, Field, Row, Segmented } from './ui';

/** /places/san-diego/guide or /places/san-diego/areas/little-italy/guide. */
export const guideHref = (cityKey: string, areaKey?: string) =>
  (areaKey ? `${areaHref({ cityKey, key: areaKey })}/guide` : `/places/${slug(cityKey)}/guide`) as Href;

/** Where a [[mention]] goes: a neighbourhood page, or a place page with its card under the section. */
type Target = { href: Href; place?: Place; area?: CityArea };

/**
 * Resolves the names a guide mentions against the city's own pages. Neighbourhoods we describe win
 * over a place of the same name ("Little Italy"), except the guide's own area, where the place is meant
 * ("Gaslamp Quarter" in the Gaslamp guide). Unknown names stay plain text.
 */
export function useGuideTargets(city: City | undefined, areas: CityArea[], ownArea?: string) {
  const places = new Map<string, Place>();
  if (city) {
    for (const p of [...city.places, ...cityStays(city), ...city.dayTrips]) {
      const k = slug(p.title);
      if (!places.has(k)) places.set(k, p);
    }
  }
  return (name: string): Target | undefined => {
    const area = areaNamed(
      areas.filter((a) => !a.hidden),
      name,
    );
    const place = places.get(slug(name));
    if (area && area.key !== ownArea && (area.curated || !place)) return { href: areaHref(area), area };
    if (place) return { href: placeHref(place) as Href, place };
    return undefined;
  };
}

/** Every place a guide names that we have a page for, in the order it names them (for a trip's sheet). */
export function useGuidePlaces(guide: Guide | null, city: City | undefined, areas: CityArea[], ownArea?: string): Place[] {
  const target = useGuideTargets(city, areas, ownArea);
  if (!guide || !city) return [];
  const out = new Map<string, Place>();
  for (const s of parseGuide(guide.body)) {
    for (const m of s.mentions) {
      const p = target(m)?.place;
      if (p && !out.has(p.key)) out.set(p.key, p);
    }
  }
  return [...out.values()];
}

/** The save for a guide: kept in My travel → Saved → Guides, and can be kept with a trip. */
export const guideHeart = (guide: Pick<Guide, 'key' | 'title'>, cityName: string, photoUrl?: string): Heartable => ({
  kind: 'guide',
  key: guide.key,
  name: guide.title,
  location: cityName,
  photoUrl,
});

/** What a section is about, from its heading, so it can offer the right cards and "all" link. */
type SectionKind = 'stay' | 'eat' | 'do' | 'day' | null;
function sectionKind(heading: string): SectionKind {
  if (/where to stay|staying/i.test(heading)) return 'stay';
  if (/eat|drink|food/i.test(heading)) return 'eat';
  if (/sample day|a day in|perfect day/i.test(heading)) return 'day';
  if (/see|things to do|sights/i.test(heading)) return 'do';
  return null;
}


const DAY_ICON: [RegExp, LineIconName][] = [
  [/early|morning|breakfast|sunrise/i, 'sunrise'],
  [/evening|night|sunset|dinner/i, 'moon'],
  [/midday|noon|lunch|afternoon/i, 'sun'],
];
const dayIcon = (label: string): LineIconName => {
  // "Late morning" is still morning; test in order of the words most likely to be unique.
  if (/evening|night/i.test(label)) return 'moon';
  if (/afternoon|midday|noon/i.test(label)) return 'sun';
  return DAY_ICON.find(([re]) => re.test(label))?.[1] ?? 'clock';
};

/** "breakfast in Little Italy" → "Breakfast in Little Italy": each stop reads as its own sentence. */
const capitalise = (t: string) => t.replace(/^(\s*)([a-z])/, (_, sp: string, c: string) => sp + c.toUpperCase());

/**
 * The photo for one stop of a sample day: the first place or neighbourhood it names that we have a page
 * for (linked), else a free photo of the first thing it names (Sunset Cliffs) without a link.
 */
function StopThumb({ names, target, cityName }: { names: string[]; target: (name: string) => Target | undefined; cityName: string }) {
  const known = names.map((n) => ({ n, t: target(n) })).find((x) => x.t?.place || x.t?.area);
  const name = known?.n ?? names[0];
  const to = known?.t;
  const photo = to?.place ? (
    <PlacePhoto place={to.place} id={to.place.key} height={72} />
  ) : to?.area ? (
    <AreaPhoto area={to.area} cityName={cityName} height={72} />
  ) : (
    <PlacePhoto place={{ title: name, location: cityName, category: 'activity', subtype: 'tour' }} height={72} />
  );
  if (!to) return <View style={styles.dayThumb}>{photo}</View>;
  return (
    <Link href={to.href} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={to.place?.title ?? to.area?.name ?? name} style={styles.dayThumb}>
        {photo}
      </Pressable>
    </Link>
  );
}

/**
 * A guide's "A sample day" as a vertical timeline, the same look as a city page's typical day: a time
 * icon on a thin line, the stop's text with its places linked, and a small photo of a place it names
 * (each stop a different one, so the day doesn't repeat a photo).
 * Lines are "- **Morning**: text"; paragraphs around them stay as the section's intro and closing.
 */
function DayTimeline({ blocks, target, cityName }: { blocks: GuideSection['blocks']; target: (name: string) => Target | undefined; cityName: string }) {
  const theme = useTheme();
  const stops = blocks.filter((b) => b.kind === 'li');
  const used = new Set<string>();
  return (
    <View style={{ marginVertical: Spacing.two }}>
      {stops.map((b, i) => {
        const label = b.spans[0]?.bold ? b.spans[0].text.replace(/:\s*$/, '') : '';
        const rest = label ? b.spans.slice(1) : [...b.spans];
        if (rest[0]) rest[0] = { ...rest[0], text: capitalise(rest[0].text.replace(/^:\s*/, '')) };
        const names = b.spans.map((sp) => sp.mention).filter((m): m is string => !!m && !used.has(slug(m)));
        // Prefer a name with a page of ours; remember it so a later stop shows something else.
        const pick = names.find((n) => target(n)?.place || target(n)?.area) ?? names[0];
        if (pick) used.add(slug(pick));
        const last = i === stops.length - 1;
        return (
          <View key={i} style={styles.dayRow}>
            <View style={styles.dayRail}>
              <View style={[styles.dayDot, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
                <LineIcon name={dayIcon(label)} color={theme.textSecondary} size={14} />
              </View>
              {!last ? <View style={[styles.dayLineV, { backgroundColor: theme.backgroundSelected }]} /> : null}
            </View>
            <View style={[styles.dayText, !last && { paddingBottom: Spacing.four }]}>
              {label ? (
                <ThemedText themeColor="textSecondary" style={styles.dayWhen}>
                  {label}
                </ThemedText>
              ) : null}
              <ThemedText style={styles.body}>
                <Spans spans={rest} target={target} />
              </ThemedText>
            </View>
            {pick ? <StopThumb names={[pick]} target={target} cityName={cityName} /> : null}
          </View>
        );
      })}
    </View>
  );
}

/** A neighbourhood guide's "All N…" links go to the neighbourhood's own View all pages. */
function areaMore(area: CityArea, kind: Exclude<SectionKind, null>, n: { stays: number; eats: number; sees: number }, shown: number) {
  if (kind === 'stay' && n.stays > shown) return { href: areaPageHref(area, 'stays'), label: `All ${n.stays} hotels in ${area.name}` };
  if (kind === 'eat' && n.eats > shown) return { href: areaPageHref(area, 'eat-and-drink'), label: `All ${n.eats} places to eat and drink in ${area.name}` };
  if (kind === 'do' && n.sees > shown) return { href: areaPageHref(area, 'see-and-do'), label: `All ${n.sees} things to see and do in ${area.name}` };
  return null;
}

/** A place a section names, as one quiet row: small photo, name and what it is, linked to its page. */
function MentionRow({ place }: { place: Place }) {
  const theme = useTheme();
  return (
    <Link href={placeHref(place)} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={place.title} style={StyleSheet.flatten([styles.mention, { borderColor: theme.backgroundSelected }])}>
        <View style={styles.mentionThumb}>
          <PlacePhoto place={place} id={place.key} height={56} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {place.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[kindOf(place).label, place.trips.length ? `in ${place.trips.length} trip${place.trips.length === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ')}
          </ThemedText>
        </View>
        <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
          View →
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** "## At a glance" holds the quick facts box, not a section of the article. */
const isGlance = (s: GuideSection) => /^at a glance$/i.test(s.heading);

/** Cards in the article's column sit two to a row, so a section shows an even number (up to six). */
const MAX_CARDS = 4;
const evenOut = <T,>(xs: T[]) => (xs.length > 1 && xs.length % 2 ? xs.slice(0, -1) : xs);

/**
 * A guide as an article: the standfirst, a byline, quick facts and contents, then each section with the
 * places it mentions as cards underneath, so every one is a tap from its page, a save or a booking.
 * On wide screens the facts and contents sit in a column on the right that stays in view while reading,
 * and the text keeps a comfortable line length. City guides also fill their stay, eat and see sections
 * with places from travellers' trips, and link to the city's full lists.
 */
export function GuideArticle({ guide, city, areas, ownArea }: { guide: Guide; city: City; areas: CityArea[]; ownArea?: string }) {
  const all = parseGuide(guide.body);
  const glance = all.find(isGlance);
  const sections = all.filter((s) => !isGlance(s));
  const target = useGuideTargets(city, areas, ownArea);
  const wide = useWindowDimensions().width >= 1000;
  const cityGuide = !ownArea;
  const shown = new Set<string>();
  // City guides give the 3rd card of their stay, eat and see rows to a featured business (see featured.tsx).
  const featuredStay = useFeatured(cityGuide ? city.key : undefined, 'stay');
  const featuredEat = useFeatured(cityGuide ? city.key : undefined, 'eat');
  const featuredDo = useFeatured(cityGuide ? city.key : undefined, 'do');
  const facts = glanceFacts(glance, cityGuide ? city : undefined);
  const contents = sections.filter((s) => s.heading);
  // Weather by month, for city guides with climate data: shown under "When to go".
  const climate = cityGuide ? climateFor(city.key) : undefined;

  // A neighbourhood guide fills its rows from the places travellers picked in that neighbourhood.
  const area = ownArea ? areas.find((a) => a.key === ownArea) : undefined;
  // (Not the neighbourhood itself as a "place": the Gaslamp guide doesn't suggest "Gaslamp Quarter" to eat.)
  const placesHere = cityGuide ? city.places : (area?.places ?? []).filter((p) => areaNamed(areas, p.title)?.key !== area?.key);
  const eats = placesHere.filter((p) => !p.operator && isEating(kindOf(p)));
  const sees = placesHere.filter((p) => !p.operator && !p.dayTrip && !isEating(kindOf(p)));
  const stays = cityGuide ? cityStays(city) : (area?.stays ?? []);

  // The month-by-month events row goes under an "Events" section, or under "When to go" in guides without one.
  const eventsSection = sections.find((s) => /events|festivals/i.test(s.heading)) ?? sections.find((s) => /when to go/i.test(s.heading));
  const stayId = sections.find((s) => sectionKind(s.heading) === 'stay')?.id;

  const article = sections.map((s) => {
    const kind = sectionKind(s.heading);
    const named = s.mentions.map((m) => target(m)?.place).filter((p): p is Place => !!p && !shown.has(p.key));
    // Where the writing names few places, travellers' own picks (in the city, or the neighbourhood) fill the row.
    const pool = kind === 'stay' ? stays : kind === 'eat' ? eats : [];
    const fill = named.length < 4 ? pool.filter((p) => !shown.has(p.key) && !named.some((n) => n.key === p.key)).slice(0, 4 - named.length) : [];
    // A sample day shows its places as thumbnails on the timeline, so no cards under it. Sections that
    // aren't about stays, food or sights ("The vibe", "A little history") list theirs as small rows.
    const compact = !kind;
    const cards = kind === 'day' ? [] : compact ? named.slice(0, MAX_CARDS) : evenOut([...named, ...fill].slice(0, MAX_CARDS));
    const featuredHere = !cityGuide ? [] : kind === 'stay' ? featuredStay : kind === 'eat' ? featuredEat : kind === 'do' ? featuredDo : [];
    const slotted = withFeatured(cards, featuredHere.filter((f) => !shown.has(f.key.slice(f.key.indexOf('/') + 1))), {
      all: kind === 'stay' ? stays : kind === 'eat' ? eats : sees,
      keepLength: true,
    });
    slotted.forEach(({ place }) => shown.add(place.key));
    const caption = fill.length ? (kind === 'stay' ? 'Hotels travellers stayed at' : named.length ? 'Named above, and where travellers went back to' : 'Where travellers went back to') : '';
    const more = !kind
      ? null
      : area
        ? areaMore(area, kind, { stays: stays.length, eats: eats.length, sees: sees.length }, cards.length)
        : kind === 'stay'
          ? {
              href: staysHref(city),
              label: stays.length > cards.length ? `All ${stays.length} hotels, with a map and live prices` : 'Hotels on a map, with live prices',
            }
          : kind === 'eat'
            ? eats.length > cards.length
              ? {
                  href: eatHref(city),
                  label: `All ${eats.length} places to eat and drink`,
                }
              : null
            : kind === 'do'
              ? sees.length > cards.length
                ? {
                    href: thingsHref(city),
                    label: `All ${sees.length} things to see and do`,
                  }
                : null
              : city.days.length
                ? {
                    href: daysHref(city),
                    label: `${city.days.length} real days out in ${city.name}, from travellers' trips`,
                  }
                : null;
    return (
      <View key={s.id || 'intro'} nativeID={s.id || undefined} style={styles.section} {...(s.heading ? ({ dataSet: { jump: s.heading } } as object) : null)}>
        {s.heading ? (
          <ThemedText type="subtitle" style={styles.heading}>
            {s.heading}
          </ThemedText>
        ) : null}
        {s.blocks.map((b, i) =>
          kind === 'day' && b.kind === 'li' ? (
            // The timeline is drawn once, where the first stop is; the other stops are part of it.
            s.blocks.findIndex((x) => x.kind === 'li') === i ? <DayTimeline key={i} blocks={s.blocks} target={target} cityName={city.name} /> : null
          ) : b.kind === 'li' ? (
            <View key={i} style={styles.li}>
              <ThemedText style={styles.body}>•</ThemedText>
              <ThemedText style={[styles.body, { flex: 1 }]}>
                <Spans spans={b.spans} target={target} />
              </ThemedText>
            </View>
          ) : (
            <ThemedText key={i} style={styles.body}>
              <Spans spans={b.spans} target={target} />
            </ThemedText>
          ),
        )}
        {climate && /when to go|weather|climate/i.test(s.heading) ? (
          <View nativeID="weather">
            <WeatherChart climate={climate} cityName={city.name} trips={city.monthCounts} />
          </View>
        ) : null}
        {cityGuide && /getting around/i.test(s.heading) ? (
          <CityCarLine cityKey={city.key} cityName={city.name} country={city.country} />
        ) : null}
        {cityGuide && s === eventsSection ? <GuideEvents cityKey={city.key} cityName={city.name} /> : null}
        {area && s === eventsSection ? <AreaEvents city={city} area={area} areas={areas} /> : null}
        {s === sections.find((x) => x.heading) ? cityGuide ? <CityCommunity city={city} /> : area ? <AreaCommunity area={area} areas={areas} cityName={city.name} /> : null : null}
        {cards.length && compact ? (
          <View style={styles.cards}>
            {cards.map((p) => (
              <MentionRow key={p.key} place={p} />
            ))}
          </View>
        ) : cards.length ? (
          <View style={styles.cards}>
            {caption ? (
              <ThemedText type="small" themeColor="textSecondary">
                {caption}
              </ThemedText>
            ) : null}
            <CardGrid wide={2}>
              {slotted.map(({ place: p, featured }) => (
                <PlaceCard key={p.key} place={p} featured={featured} />
              ))}
            </CardGrid>
          </View>
        ) : null}
        {more ? (
          <Link href={more.href as Href}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              {more.label} →
            </ThemedText>
          </Link>
        ) : null}
      </View>
    );
  });

  // The date and reading time sit in the quiet line under the cover (guideMeta), so the intro is just the lead.
  const intro = <ThemedText style={styles.dek}>{guide.dek}</ThemedText>;
  // In the side column one fact a line; over the article on smaller screens, two a line so it stays short.
  const glanceBox = facts.length || climate ? <Glance facts={facts} target={target} climate={climate} twoUp={!wide} stayId={stayId} /> : null;

  const footnote = (
    <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.three }}>
      We check these guides against official sources, but things change. Spotted something out of date?{' '}
      <Link href="/support">
        <ThemedText type="small" style={{ color: Accent }}>
          Tell us
        </ThemedText>
      </Link>
    </ThemedText>
  );

  return (
    <View style={styles.article}>
      <JumpMenu />
      {wide ? (
        // The side column starts level with the intro, so there's no gap above it.
        <View style={styles.columns}>
          <View style={[styles.measure, styles.main]}>
            {intro}
            {article}
            {footnote}
          </View>
          {/* At a glance scrolls away with the intro; only the contents stay in view while reading. */}
          <View style={styles.rail}>
            {glanceBox}
            {contents.length > 2 ? (
              <View style={Platform.OS === 'web' ? (styles.sticky as object) : null}>
                <Contents sections={contents} vertical />
              </View>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={styles.main}>
          {intro}
          {glanceBox}
          {contents.length > 2 ? <Contents sections={contents} /> : null}
          {article}
          {footnote}
        </View>
      )}
    </View>
  );
}

type Fact = { label: string; spans: Span[] };

/**
 * The quick facts: "- **Best time**: September and October" lines from the guide's "## At a glance",
 * and for a city, how long travellers stay, from their trips.
 */
function glanceFacts(glance: GuideSection | undefined, city?: City): Fact[] {
  const facts: Fact[] = [];
  for (const b of glance?.blocks ?? []) {
    const [first, ...rest] = b.spans;
    if (!first?.bold || first.mention) continue;
    const spans = rest.map((x, i) => (i === 0 ? { ...x, text: x.text.replace(/^\s*:\s*/, '') } : x)).filter((x) => x.text);
    facts.push({ label: first.text.replace(/:\s*$/, ''), spans });
  }
  const stay = city ? nightsRange(city.nights) : null;
  if (stay && city && city.nights.length >= 4 && !facts.some((f) => /how long|typical stay/i.test(f.label))) {
    facts.push({ label: 'Typical stay', spans: [{ text: stay }] });
  }
  return facts;
}

/** A quiet icon for a fact, from its label. */
function factIcon(label: string): LineIconName {
  if (/whale|festival|event/i.test(label)) return 'calendar';
  if (/best|when|season/i.test(label)) return 'sun';
  if (/fly|air|getting there/i.test(label)) return 'plane';
  if (/around|transport|trolley|metro/i.test(label)) return 'pin';
  if (/base|stay in|where to stay|neighbourhood/i.test(label)) return 'bed';
  if (/how long|typical stay|nights/i.test(label)) return 'moon';
  return 'info';
}

export const jumpTo = (id: string) => {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const el = document.getElementById(id);
  if (!el) return;
  // The page scrolls inside the app's own scroller, not the window. Scroll that box ourselves (some
  // browsers, Safari above all, don't reliably move a nested scroller with scrollIntoView), and stop
  // the heading a little short of the top so it isn't tucked under anything.
  let box: HTMLElement | null = el.parentElement;
  while (box && !(box.scrollHeight > box.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  const gap = 24;
  if (!box) {
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - gap });
    return;
  }
  const scroller = box;
  const from = scroller.scrollTop;
  const to = Math.max(0, el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + from - gap);
  // Our own short glide: the browser's smooth scroll on this box gets cancelled part-way (it did in Chrome
  // and Safari, so the links seemed to do nothing). Setting scrollTop each frame always arrives.
  const start = performance.now();
  const ms = 320;
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    const ease = 1 - Math.pow(1 - t, 3);
    scroller.scrollTop = from + (to - from) * ease;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

/** At a glance: one short line per fact, each with its icon, and the year's weather as tiny bars. */
function Glance({
  facts,
  target,
  climate,
  twoUp,
  stayId,
}: {
  facts: Fact[];
  target: (name: string) => Target | undefined;
  climate?: CityClimate;
  twoUp?: boolean;
  stayId?: string;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.boxTitle}>
        At a glance
      </ThemedText>
      <View style={styles.factGrid}>
        {facts.map((f) => (
          <View key={f.label} style={[styles.fact, twoUp && styles.half]}>
            <LineIcon name={factIcon(f.label)} color={theme.textSecondary} size={16} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.factLabel}>
                {f.label}
              </ThemedText>
              <ThemedText style={styles.factValue}>
                <Spans spans={f.spans} target={target} small />
              </ThemedText>
              {/* "Stay in" stays general; the guide's Where to stay section has the neighbourhoods. */}
              {stayId && factIcon(f.label) === 'bed' ? (
                <Pressable onPress={() => jumpTo(stayId)} accessibilityRole="link">
                  <ThemedText type="small" style={{ color: Accent }}>
                    Neighbourhoods ↓
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          </View>
        ))}
        {climate ? <GlanceWeather climate={climate} style={twoUp ? styles.half : undefined} /> : null}
      </View>
    </View>
  );
}

function GlanceWeather({ climate, style }: { climate: CityClimate; style?: object }) {
  const theme = useTheme();
  const highs = useHighsLabel(climate);
  return (
    <View style={[styles.fact, style]}>
      <LineIcon name="sun" color={theme.textSecondary} size={16} />
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.factLabel}>
          Weather
        </ThemedText>
        <WeatherSpark climate={climate} onPress={() => jumpTo('weather')} />
        <Pressable onPress={() => jumpTo('weather')} accessibilityRole="link">
          <ThemedText type="small" style={{ color: Accent }}>
            {highs} · by month ↓
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

function Spans({ spans, target, small }: { spans: Span[]; target: (name: string) => Target | undefined; small?: boolean }) {
  const base = small ? styles.smallText : styles.body;
  return (
    <>
      {spans.map((s, i) => {
        const to = s.mention ? target(s.mention) : undefined;
        const style = s.bold ? styles.bold : undefined;
        if (!to) return <Fragment key={i}>{s.bold ? <ThemedText style={[base, style]}>{s.text}</ThemedText> : s.text}</Fragment>;
        return (
          <Link key={i} href={to.href}>
            <ThemedText style={[base, style, styles.link]}>{s.text}</ThemedText>
          </Link>
        );
      })}
    </>
  );
}

/** The section being read: the last heading that has scrolled past the top 40% of the screen. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  const key = ids.join('|');
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !key) return;
    // The page scrolls inside the app's own scroller, not the window, so listen to every scroll (capture)
    // and read where each heading is now. Cheap: a dozen rects, at most once a frame.
    let frame = 0;
    const pick = () => {
      frame = 0;
      const els = key
        .split('|')
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => !!el);
      if (!els.length) return;
      let current = els[0].id;
      for (const el of els) if (el.getBoundingClientRect().top < window.innerHeight * 0.35) current = el.id;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(pick);
    };
    pick();
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [key]);
  return active;
}

/**
 * "In this guide", each heading jumping to its section on the web. A line of links over the article on
 * small screens; a list in the side column on wide ones, with the section being read marked.
 */
export function Contents({ sections, vertical }: { sections: Pick<GuideSection, 'id' | 'heading'>[]; vertical?: boolean }) {
  const theme = useTheme();
  const active = useActiveSection(vertical ? sections.map((s) => s.id) : []);
  const jump = jumpTo;
  if (vertical) {
    return (
      <View style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.boxTitle}>
          In this guide
        </ThemedText>
        <View>
          {sections.map((s) => {
            const on = s.id === active;
            return (
              <Pressable
                key={s.id}
                onPress={() => jump(s.id)}
                accessibilityRole="link"
                style={[styles.tocItem, { borderColor: on ? Accent : theme.backgroundSelected }]}>
                <ThemedText type="small" themeColor={on ? undefined : 'textSecondary'} style={on ? { fontWeight: '600' } : undefined}>
                  {s.heading}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.contents, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        In this guide
      </ThemedText>
      <View style={styles.contentsRow}>
        {sections.map((s) => (
          <Pressable key={s.id} onPress={() => jump(s.id)} accessibilityRole="link" hitSlop={4}>
            <ThemedText type="small" style={{ color: Accent }}>
              {s.heading}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/**
 * The end of a guide: keep it (Save, and Save to a trip), start a trip there, or go on to the city's
 * or neighbourhood's own page.
 */
export function GuideEnd({ heart, place, href, linkLabel }: { heart: Heartable; place: string; href: Href; linkLabel: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.end, { backgroundColor: theme.backgroundElement }]}>
      <View style={{ gap: 4 }}>
        <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
          Going to {place}?
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Save this guide to read again before you go, or keep it with a trip so everyone planning can use it.
        </ThemedText>
      </View>
      <View style={styles.endRow}>
        <HeartButton thing={heart} look="text" withLabel />
        <SaveToTripLink thing={heart} />
        <Link href={{ pathname: '/trips/new', params: { to: place } }}>
          <ThemedText type="small" style={{ fontWeight: '600', fontSize: 15 }}>
            ＋ Start a trip to {place}
          </ThemedText>
        </Link>
      </View>
      <Link href={href}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {linkLabel} →
        </ThemedText>
      </Link>
    </View>
  );
}

/** "Updated December 2026 · 4 min read", for the quiet line under a guide's cover. */
export const guideMeta = (guide: Guide) => [updatedLabel(guide.updated), `${readingMinutes(guide.body)} min read`].filter(Boolean).join(' · ');

/**
 * The guide's standfirst and a quiet link to it, for the top of an area or city page. Admins see a
 * "Write a guide" link where there isn't one yet.
 */
export function GuideTeaser({ guide, href, name, admin }: { guide: Guide | null; href: Href; name: string; admin?: boolean }) {
  if (!guide) {
    return admin ? (
      <Link href={href}>
        <ThemedText type="small" themeColor="textSecondary">
          ✎ Write a guide to {name}
        </ThemedText>
      </Link>
    ) : null;
  }
  return (
    <Link href={href}>
      <ThemedText type="smallBold" style={{ color: Accent }}>
        Read the {name} guide · {readingMinutes(guide.body)} min →
      </ThemedText>
    </Link>
  );
}

/**
 * Rewrite a guide, or write one where there isn't any. Saved whole in site_content (kind 'guide'), so
 * the change shows for everyone at once. "Back to the built-in version" drops the change.
 */
export function GuideEditor({ guideKey, name, onClose }: { guideKey: string; name: string; onClose: () => void }) {
  const theme = useTheme();
  const current = guideFor(guideKey, name, { includeHidden: true });
  const seed = GUIDE_SEEDS[guideKey] ?? COUNTRY_GUIDE_SEEDS[guideKey];
  const [title, setTitle] = useState(current?.title ?? `${name} travel guide`);
  const [dek, setDek] = useState(current?.dek ?? '');
  const [body, setBody] = useState(current?.body ?? TEMPLATE);
  const [hidden, setHidden] = useState(current?.hidden ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasEdits = !!contentEdits('guide')[guideKey];

  const save = async () => {
    if (!dek.trim()) return setError('Write a short intro (two or three lines).');
    if (!body.trim()) return setError('The guide is empty.');
    setBusy(true);
    setError(null);
    const now = new Date();
    const data: GuideEdit = {
      title: title.trim(),
      dek: dek.trim(),
      body: body.trim(),
      updated: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
    };
    if (hidden) data.hidden = true;
    try {
      await saveContent('guide', guideKey, data as Record<string, unknown>, `Guide ${name}`);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const reset = async () => {
    setBusy(true);
    try {
      await resetContent('guide', guideKey, `Guide ${name}`);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <EditSheet
      title={current ? `Edit the ${name} guide` : `Write a guide to ${name}`}
      note="Shows on its own page, with the intro and a link on the main page, for everyone."
      onClose={onClose}>
      <Field label="Title" value={title} onChangeText={setTitle} maxLength={120} />
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Intro</ThemedText>
        <TextInput
          value={dek}
          onChangeText={setDek}
          multiline
          maxLength={400}
          placeholder="Two or three lines on what it's like and who it suits."
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.textarea,
            {
              color: theme.text,
              borderColor: theme.backgroundSelected,
              minHeight: 80,
            },
          ]}
        />
      </View>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Guide</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          &quot;## At a glance&quot; with &quot;- **Label**: a few words&quot; lines makes the quick facts box (keep each one short, like &quot;Sep–Oct&quot;).
          &quot;## &quot; starts a section, a blank line a new paragraph, &quot;- &quot; a list line, **bold** is bold. [[Place name]] links a place or
          neighbourhood we have a page for and shows its card.
        </ThemedText>
        <TextInput
          value={body}
          onChangeText={setBody}
          multiline
          maxLength={18000}
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.textarea,
            {
              color: theme.text,
              borderColor: theme.backgroundSelected,
              minHeight: 360,
            },
          ]}
        />
      </View>
      <Row style={{ flexWrap: 'wrap' }}>
        <Segmented
          options={[{ value: 'shown', label: 'Shown' }, { value: 'hidden', label: 'Hidden' }]}
          value={hidden ? 'hidden' : 'shown'}
          onChange={(v) => setHidden(v === 'hidden')}
        />
      </Row>
      <ErrorText message={error} />
      <Row style={{ alignItems: 'center' }}>
        <Button label={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy} />
        {hasEdits ? (
          <Pressable onPress={reset} hitSlop={6} disabled={busy}>
            <ThemedText type="small" themeColor="textSecondary">
              {seed ? 'Back to the built-in version' : 'Delete this guide'}
            </ThemedText>
          </Pressable>
        ) : null}
      </Row>
    </EditSheet>
  );
}

/** A city's guide intro and link, for the top of the city page (nothing if it has no guide). */
export function GuideIntro({ city }: { city: Pick<City, 'key' | 'name'> }) {
  const admin = useAdmin();
  const guide = useGuide(guideKey(city.key), city.name);
  if (!guide && !admin) return null;
  return (
    <View style={{ gap: Spacing.two }}>
      {guide ? <ThemedText style={{ fontSize: 18, lineHeight: 28 }}>{guide.dek}</ThemedText> : null}
      <GuideTeaser guide={guide} href={guideHref(city.key)} name={city.name} admin={admin} />
    </View>
  );
}

/** Chips for the city's guide and its neighbourhoods' guides, leaving out the one being read. */
export function MoreGuides({ city, areas, skip }: { city: Pick<City, 'key' | 'name'>; areas: CityArea[]; skip?: string }) {
  const theme = useTheme();
  useContentVersion();
  const links: { key: string; label: string; href: Href }[] = [];
  if (skip && guideFor(guideKey(city.key), city.name)) links.push({ key: 'city', label: city.name, href: guideHref(city.key) });
  for (const a of areas) {
    if (a.key === skip || a.hidden || !guideFor(guideKey(city.key, a.key), a.name)) continue;
    links.push({ key: a.key, label: a.name, href: guideHref(city.key, a.key) });
  }
  if (!links.length) return null;
  return (
    <View style={{ gap: Spacing.three, marginTop: Spacing.four }}>
      <ThemedText type="subtitle">{skip ? `More ${city.name} guides` : `Neighbourhood guides`}</ThemedText>
      <View style={styles.chips}>
        {links.map((l) => (
          <Link key={l.key} href={l.href}>
            <ThemedText type="small" style={[styles.chip, { borderColor: theme.backgroundSelected }]}>
              {l.label}
            </ThemedText>
          </Link>
        ))}
      </View>
    </View>
  );
}

const TEMPLATE = `## At a glance
- **Best time**:
- **Getting there**:
- **Getting around**:
- **Where to base yourself**:

## The vibe and who it suits


## When to go


## Getting around


## Where to stay


## Eat and drink


## See and do
-

## A sample day
- **Morning**:
- **Afternoon**:
- **Evening**:

## Local tips
- `;

const styles = StyleSheet.create({
  article: { gap: Spacing.three, width: '100%' },
  // About 75 characters a line at 17px: easier to read than the page's full width.
  measure: { maxWidth: 720, width: '100%', gap: Spacing.three },
  main: { flex: 1, minWidth: 0, gap: Spacing.three },
  columns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.six,
  },
  rail: { width: 280, gap: Spacing.four, alignSelf: 'stretch' },
  sticky: { position: 'sticky' as 'relative', top: Spacing.four },
  box: { borderRadius: 14, padding: Spacing.three, gap: Spacing.three },
  boxTitle: { fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  tocItem: {
    borderLeftWidth: 2,
    paddingLeft: Spacing.three,
    paddingVertical: 6,
  },
  smallText: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  fact: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    width: '100%',
  },
  factGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.three },
  half: { width: '50%', paddingRight: Spacing.two },
  factLabel: { fontSize: 12, lineHeight: 15 },
  factValue: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  end: {
    borderRadius: 18,
    padding: Spacing.four,
    gap: Spacing.three,
    marginTop: Spacing.four,
  },
  endRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.four,
    rowGap: Spacing.two,
  },
  dek: { fontSize: 18, lineHeight: 29 },
  section: { gap: Spacing.three, marginTop: Spacing.three },
  heading: { fontSize: 24, lineHeight: 30 },
  body: { fontSize: 17, lineHeight: 28 },
  bold: { fontWeight: '700' },
  link: { color: Accent },
  li: { flexDirection: 'row', gap: Spacing.two, paddingLeft: Spacing.one },
  dayRow: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  dayRail: { width: 28, alignItems: 'center', alignSelf: 'stretch' },
  dayDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dayLineV: { flex: 1, width: StyleSheet.hairlineWidth, marginTop: 2 },
  dayText: { flex: 1, minWidth: 0, gap: 2 },
  dayWhen: { fontSize: 11, lineHeight: 16, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 5 },
  mention: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 12, padding: Spacing.two, maxWidth: 480 },
  mentionThumb: { width: 56, height: 56, borderRadius: 8, overflow: 'hidden' },
  dayThumb: { width: 72, height: 72, borderRadius: 12, overflow: 'hidden', flexShrink: 0 },
  cards: { marginTop: Spacing.one, gap: Spacing.two },
  contents: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: Spacing.three,
    gap: Spacing.two,
  },
  contentsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.four,
    rowGap: Spacing.two,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: Spacing.three,
    fontSize: 15,
    textAlignVertical: 'top',
  },
});
