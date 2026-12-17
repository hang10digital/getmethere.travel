import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AREA_SEEDS } from '@/lib/areas-data';
import { curatedCover, useCityCover } from '@/lib/city-photos';
import { cityKeyOf, slug, type City } from '@/lib/discover';
import { guideFor, readingMinutes } from '@/lib/guides';
import { GUIDE_SEEDS } from '@/lib/guides-data';
import { learnCover, learnMinutes } from '@/lib/rewards-learn';
import { useStockPhoto } from '@/lib/stock-photos';
import { COMPARE_GROUPS, compareTopicOf, HOWTO_GROUPS, howtoPath, type TravelHowto } from '@/lib/travel-howtos';
import { STAGE_LABEL, type TripStage } from '@/lib/trip-stage';
import type { ItineraryItem, Trip } from '@/lib/types';

import { guideHref } from './guide-ui';
import { HomeTripCover } from './home-cards';
import { LineIcon, type LineIconName } from './line-icon';
import { countdown } from './next-trip';
import { onPhotoText, PhotoScrim } from './photo-scrim';
import { ThemedText } from './themed-text';
import { shortRange } from './trip-card';
import { STAGE_TONE } from './trip-stage-pill';
import { newsCoverUrl } from '@/components/news-ui';
import { NEWS_TAGS, newsDate, newsPath, type NewsPost } from '@/lib/news-data';

// ---- The slider at the top of Home -------------------------------------------------------------------

export type Slide = {
  key: string;
  /** Small caps line over the title: "CITY GUIDE · 6 MIN READ". */
  kicker: string;
  title: string;
  sub: string;
  cta: string;
  href: Href;
  /** The photo, when we have one. */
  photo?: string;
  /** Else a city to find a cover for (its hand-picked photo, then Wikipedia, then a stock photo). */
  city?: string;
};

const SLIDE_MS = 7000;

/** A city's cover for a slide, by name: its hand-picked photo first, then what the city page would show. */
function useNamedCityCover(name: string | undefined): string | undefined {
  const key = cityKeyOf(name);
  const curated = key ? curatedCover(key) : null;
  const city = !curated && key ? ({ key, name: name!.split(',')[0].trim(), trips: [], places: [], ideas: [], experiences: [], dayTrips: [], stays: [], nights: [] } as unknown as City) : null;
  const cover = useCityCover(city);
  const stock = useStockPhoto(!name || curated || cover ? null : `${name.split(',')[0]} city`);
  return curated?.url ?? cover?.url ?? stock?.url;
}

function SlidePhoto({ slide }: { slide: Slide }) {
  const cityUrl = useNamedCityCover(slide.photo ? undefined : slide.city);
  const url = slide.photo ?? cityUrl;
  return url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} /> : null;
}

/**
 * The top of Home: a big photo slider of what's worth a look right now (a guide, an event near home, the
 * best fare from home, a trip people like, the AI Planner). It moves on by itself every few seconds,
 * stops while the pointer is over it, and has dots and arrows to pick a slide (or swipe on touch screens).
 */
// bleedTop: only when the slider is the first thing on the page (Home on phones). Under section
// tabs it must keep its top gap, or it slides up over the tabs.
export function HomeSlider({ slides, bleedTop = false }: { slides: Slide[]; bleedTop?: boolean }) {
  const { width } = useWindowDimensions();
  const phone = width < 640;
  // Below ~900px there's no room for the text and a button + arrows side by side: the button becomes a
  // link line under the text and the dots move up to the top corner.
  const compact = width < 900;
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const index = n ? at % n : 0;
  useEffect(() => {
    if (paused || n < 2) return;
    const t = setTimeout(() => setAt((i) => (i + 1) % n), SLIDE_MS);
    return () => clearTimeout(t);
  }, [at, paused, n]);
  // Swipe left/right with a finger (phones, tablets). A swipe that moved the slider must not also open
  // the slide's link, so the click that follows it is swallowed.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swipedAt = useRef(0);
  if (!n) return null;
  const go = (d: number) => setAt((i) => (i + d + n) % n);
  const current = slides[index];
  const point = (e: { nativeEvent: { pageX?: number; pageY?: number; changedTouches?: ArrayLike<{ pageX: number; pageY: number }> } }) => {
    const t = e.nativeEvent.changedTouches?.[0];
    return { x: t?.pageX ?? e.nativeEvent.pageX ?? 0, y: t?.pageY ?? e.nativeEvent.pageY ?? 0 };
  };
  const swipe = {
    onTouchStart: (e: Parameters<typeof point>[0]) => {
      touch.current = point(e);
      setPaused(true);
    },
    onTouchEnd: (e: Parameters<typeof point>[0]) => {
      const from = touch.current;
      touch.current = null;
      setPaused(false);
      if (!from || n < 2) return;
      const to = point(e);
      const dx = to.x - from.x;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(to.y - from.y) * 1.5) {
        swipedAt.current = Date.now();
        go(dx < 0 ? 1 : -1);
      }
    },
    onTouchCancel: () => {
      touch.current = null;
      setPaused(false);
    },
  };
  const web =
    Platform.OS === 'web'
      ? ({
          onMouseEnter: () => setPaused(true),
          onMouseLeave: () => setPaused(false),
          onClickCapture: (e: { preventDefault: () => void; stopPropagation: () => void }) => {
            if (Date.now() - swipedAt.current < 400) {
              e.preventDefault();
              e.stopPropagation();
            }
          },
        } as object)
      : {};
  const height = width >= 1080 ? 460 : width >= 720 ? 400 : 340;
  return (
    <View
      // Vertical page scrolling stays with the browser; sideways moves are ours.
      style={[styles.slider, phone && styles.sliderPhone, phone && bleedTop && styles.sliderBleedTop, { height }, Platform.OS === 'web' ? ({ touchAction: 'pan-y' } as object) : null]}
      // Pause while the pointer is over it (web), so nobody loses a slide mid-read; swipe to move.
      {...web}
      {...swipe}
      accessibilityRole="none"
      accessibilityLabel="Featured">
      {slides.map((s, i) => (
        <View
          key={s.key}
          style={[StyleSheet.absoluteFill, { opacity: i === index ? 1 : 0, zIndex: i === index ? 1 : 0 }, Platform.OS === 'web' ? ({ transition: 'opacity 600ms ease' } as object) : null]}
          pointerEvents={i === index ? 'auto' : 'none'}
          accessibilityElementsHidden={i !== index}>
          <LinearGradient colors={['#0B5D73', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <SlidePhoto slide={s} />
          <PhotoScrim strong reach={compact ? 0.8 : 0.7} />
          <Link href={s.href} asChild>
            <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={`${s.title}. ${s.cta}`} />
          </Link>
          {/* The text sits low, inside the darkest part of the shade. The button lives beside the arrows
              (desktop) or becomes a short link line (phone), so it doesn't push the words up the photo. */}
          <View
            style={[styles.slideText, compact ? styles.slideTextPhone : { maxWidth: Math.min(620, width * 0.56) }]}
            pointerEvents="box-none">
            <ThemedText style={styles.slideKicker} numberOfLines={1}>
              {s.kicker.toUpperCase()}
            </ThemedText>
            <ThemedText style={[styles.slideTitle, phone && { fontSize: 28, lineHeight: 33 }]} numberOfLines={2}>
              {s.title}
            </ThemedText>
            {/* Phones keep it to the label, the title and the link: the blurb made four lines too many. */}
            {!phone ? (
              <ThemedText style={styles.slideSub} numberOfLines={2}>
                {s.sub}
              </ThemedText>
            ) : null}
            {compact ? (
              <Link href={s.href} asChild>
                <Pressable style={{ alignSelf: 'flex-start' }} hitSlop={8} accessibilityRole="link">
                  <ThemedText style={styles.slideLink}>{s.cta} →</ThemedText>
                </Pressable>
              </Link>
            ) : null}
          </View>
        </View>
      ))}
      <View style={[styles.controls, compact && styles.controlsPhone]} pointerEvents="box-none">
        {!compact ? (
          <Link href={current.href} asChild>
            <Pressable style={styles.slideCta} accessibilityRole="link">
              <ThemedText style={styles.slideCtaText}>{current.cta} →</ThemedText>
            </Pressable>
          </Link>
        ) : null}
        {n > 1 ? (
          <View style={styles.pager}>
            {!compact ? (
              <Pressable onPress={() => go(-1)} style={styles.arrow} accessibilityRole="button" accessibilityLabel="Previous">
                <LineIcon name="chevronLeft" size={16} color="#ffffff" />
              </Pressable>
            ) : null}
            <View style={[styles.dots, compact && styles.dotsPhone]}>
              {slides.map((s, i) => (
                <Pressable
                  key={s.key}
                  onPress={() => setAt(i)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Slide ${i + 1} of ${n}: ${s.title}`}
                  accessibilityState={{ selected: i === index }}
                  style={[styles.dot, i === index && styles.dotOn]}
                />
              ))}
            </View>
            {!compact ? (
              <Pressable onPress={() => go(1)} style={styles.arrow} accessibilityRole="button" accessibilityLabel="Next">
                <LineIcon name="chevronRight" size={16} color="#ffffff" />
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

// ---- Your trips, small -------------------------------------------------------------------------------

/**
 * Your trips as a compact strip on Home (My travel has the big version): a thumbnail, when, the name and
 * its stage, for the next few trips.
 */
export function TripStrip({ trips, items, today, stages }: { trips: Trip[]; items: ItineraryItem[]; today: string; stages: Map<string, TripStage> }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const across = width >= 900 ? 3 : width >= 600 ? 2 : 1;
  return (
    <View style={styles.strip}>
      {trips.slice(0, across).map((t) => {
        const stage = stages.get(t.id);
        const when = t.startDate ? countdown(t, today) : null;
        const tone = stage ? STAGE_TONE[stage] : null;
        return (
          <Link key={t.id} href={`/trips/${t.id}`} asChild>
            <Pressable
              style={StyleSheet.flatten([styles.mini, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }])}
              accessibilityLabel={t.title}>
              <View style={styles.miniThumb}>
                <HomeTripCover trip={t} items={items} height={64} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <ThemedText type="small" style={{ color: Accent, fontWeight: '700', fontSize: 12, lineHeight: 16 }} numberOfLines={1}>
                  {when ? (when.now ? 'Happening now' : `${when.big === 'Tomorrow' ? 'Tomorrow' : `In ${when.big}`}`) : t.roughMonth ? 'Rough dates' : 'No dates yet'}
                  {t.startDate ? (
                    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                      {`  ·  ${shortRange(t.startDate, t.endDate ?? t.startDate)}`}
                    </ThemedText>
                  ) : null}
                </ThemedText>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {t.title}
                </ThemedText>
                {stage && tone ? (
                  <View style={styles.miniStage}>
                    <View style={[styles.stageDot, { backgroundColor: tone.dot }]} />
                    <ThemedText type="small" style={{ color: tone.fg, fontSize: 12, lineHeight: 16, fontWeight: '600' }}>
                      {STAGE_LABEL[stage]}
                    </ThemedText>
                  </View>
                ) : null}
              </View>
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

// ---- Quick ways in ----------------------------------------------------------------------------------

const DOORS: { icon: LineIconName; label: string; hint: string; href: Href }[] = [
  { icon: 'plane', label: 'Flight deals', hint: 'Cheap fares from home', href: '/flights' },
  { icon: 'bed', label: 'Hotels', hint: 'Stays and prices', href: '/hotels' },
  { icon: 'wallet', label: 'Points & miles', hint: 'Award deals and guides', href: '/flights/points' },
  { icon: 'globe', label: 'Explore', hint: 'Countries, cities, trips, guides', href: '/world' },
  { icon: 'lightbulb', label: 'AI Planner', hint: 'A whole trip in a minute', href: '/trips/ai' },
];

/** A row of plain tiles into the big sections of the site, like a travel site's front page. */
export function QuickDoors() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const narrow = width < 640;
  // Phones: one row that scrolls sideways, a bit over two tiles in view so the next one peeks out.
  const tileW = Math.round((Math.min(width, 640) - Spacing.four * 2 - Spacing.two * 2) / 2.2);
  const tiles = DOORS.map((d) => (
    <Link key={d.label} href={d.href} asChild>
      <Pressable
        style={StyleSheet.flatten([styles.door, narrow && [styles.doorNarrow, { width: tileW, flexBasis: 'auto', flexGrow: 0 }], { borderColor: theme.backgroundSelected, backgroundColor: theme.background }])}>
        <View style={[styles.doorIcon, { backgroundColor: theme.backgroundElement }]}>
          <LineIcon name={d.icon} size={18} color={theme.text} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {d.label}
          </ThemedText>
          {!narrow ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12, lineHeight: 16 }}>
              {d.hint}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
    </Link>
  ));
  if (narrow)
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.doorsScroll} contentContainerStyle={styles.doorsRow}>
        {tiles}
      </ScrollView>
    );
  return <View style={styles.doors}>{tiles}</View>;
}

// ---- Guides ------------------------------------------------------------------------------------------

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export type GuideEntry = { key: string; cityKey: string; areaKey?: string; name: string; cityName: string };

/** Every written guide (city and neighbourhood), with the names to show. Ones in `first` cities lead. */
export function guideEntries(first: string[] = []): GuideEntry[] {
  const list = Object.keys(GUIDE_SEEDS).map((key) => {
    const [cityKey, areaKey] = key.split('|');
    const cityName = titleCase(cityKey);
    const area = areaKey ? (AREA_SEEDS[cityKey] ?? []).find((a) => slug(a.name) === areaKey) : undefined;
    return { key, cityKey, areaKey, cityName, name: area ? area.name : cityName };
  });
  const rank = (g: GuideEntry) => (first.includes(g.cityKey) ? 0 : 1) + (g.areaKey ? 0.5 : 0);
  return list.filter((g) => guideFor(g.key, g.name)).sort((a, b) => rank(a) - rank(b));
}

/** A guide as a card: photo, "City guide · 6 min read", its title and the first lines of its intro. */
export function GuideCard({ entry }: { entry: GuideEntry }) {
  const guide = guideFor(entry.key, entry.name);
  const cityPhoto = useNamedCityCover(entry.areaKey ? undefined : entry.cityName);
  const areaPhoto = useStockPhoto(entry.areaKey ? `${entry.name} ${entry.cityName}` : null);
  if (!guide) return null;
  const url = entry.areaKey ? areaPhoto?.url : cityPhoto;
  return (
    <Link href={guideHref(entry.cityKey, entry.areaKey)} asChild>
      <Pressable style={{ gap: Spacing.two }} accessibilityLabel={guide.title}>
        <View style={styles.guidePhoto}>
          <LinearGradient colors={['#0B5D73', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16, fontWeight: '600' }}>
          {entry.areaKey ? `Neighbourhood guide · ${entry.cityName}` : 'City guide'} · {readingMinutes(guide.body)} min read
        </ThemedText>
        <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }} numberOfLines={1}>
          {guide.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {guide.dek}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** A travel how-to as a card, same shape as GuideCard: photo, "Before you go · 4 min read", title, blurb. */
export function HowtoCard({ howto }: { howto: TravelHowto }) {
  const group = COMPARE_GROUPS.includes(howto.group) ? `Compare ${compareTopicOf(howto).title.toLowerCase()}` : (HOWTO_GROUPS.find((g) => g.id === howto.group)?.title ?? 'How-to');
  return (
    <Link href={howtoPath(howto) as Href} asChild>
      <Pressable style={{ gap: Spacing.two }} accessibilityLabel={howto.title}>
        <View style={styles.guidePhoto}>
          <LinearGradient colors={['#0f4a44', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Image source={{ uri: learnCover(howto, 960) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16, fontWeight: '600' }}>
          {group} · {learnMinutes(howto)} min read
        </ThemedText>
        <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }} numberOfLines={1}>
          {howto.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {howto.blurb}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** A travel news post on the Home "Travel news" shelf. */
export function NewsCard({ post }: { post: NewsPost }) {
  return (
    <Link href={newsPath(post) as Href} asChild>
      <Pressable style={{ gap: Spacing.two }} accessibilityLabel={post.title}>
        <View style={styles.guidePhoto}>
          <LinearGradient colors={['#1d2a30', '#3a4f5a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Image source={{ uri: newsCoverUrl(post) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16, fontWeight: '600' }}>
          {newsDate(post)} · {NEWS_TAGS[post.tags[0]]}
        </ThemedText>
        <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }} numberOfLines={2}>
          {post.title}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  slider: { borderRadius: 24, overflow: 'hidden', backgroundColor: '#1d2a30' },
  // Phones: edge to edge and up to the header (Home has no greeting there).
  sliderPhone: { borderRadius: 0, marginHorizontal: -Spacing.four },
  sliderBleedTop: { marginTop: -Spacing.four },
  slideText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.five, paddingBottom: Spacing.four + 2, gap: Spacing.two },
  // Phones and tablets: full width, dots moved to the top corner so the words can sit right at the bottom.
  slideTextPhone: { padding: Spacing.four, paddingBottom: Spacing.four - 2, gap: 6 },
  slideKicker: { color: '#ffffff', fontSize: 12, lineHeight: 16, fontWeight: '800', letterSpacing: 1.3, ...onPhotoText },
  slideTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', ...onPhotoText },
  slideSub: { color: '#ffffff', fontSize: 16, lineHeight: 23, fontWeight: '500', ...onPhotoText },
  slideLink: { color: '#ffffff', fontSize: 14, lineHeight: 20, fontWeight: '800', marginTop: 2, textDecorationLine: 'underline', ...onPhotoText },
  slideCta: { backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  slideCtaText: { color: '#10302a', fontSize: 15, lineHeight: 20, fontWeight: '700' },
  controls: { position: 'absolute', right: Spacing.five, bottom: Spacing.four + 6, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, zIndex: 5 },
  controlsPhone: { right: Spacing.three, top: Spacing.three, bottom: 'auto' },
  pager: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  arrow: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  // A small dark pill behind the dots up top, where there's no shade.
  dotsPhone: { backgroundColor: 'rgba(0,0,0,0.32)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotOn: { width: 20, backgroundColor: '#ffffff' },
  strip: { flexDirection: 'row', gap: Spacing.three },
  mini: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 16, padding: Spacing.two },
  miniThumb: { width: 64, height: 64, borderRadius: 12, overflow: 'hidden' },
  miniStage: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  stageDot: { width: 7, height: 7, borderRadius: 4 },
  doors: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  door: { flexGrow: 1, flexBasis: 170, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
  doorNarrow: { flexBasis: 140, paddingHorizontal: Spacing.two + 2 },
  // Bleeds to the screen edges so tiles scroll out of view, not into the page margin.
  doorsScroll: { marginHorizontal: -Spacing.four, flexGrow: 0 },
  doorsRow: { gap: Spacing.two, paddingHorizontal: Spacing.four },
  doorIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  guidePhoto: { height: 170, borderRadius: 16, overflow: 'hidden' },
});
