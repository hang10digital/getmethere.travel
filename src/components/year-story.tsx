import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BadgeMedal } from '@/components/badge-ui';
import { Image } from '@/components/image';
import { worldSvg } from '@/components/world-map';
import { Accent, Spacing } from '@/constants/theme';
import { countryByCode, flag } from '@/lib/countries';
import { formatRange } from '@/lib/dates';
import { formatDistanceValue } from '@/lib/prefs';
import type { ItineraryItem, User } from '@/lib/types';
import { WORLD_HEIGHT, WORLD_WIDTH } from '@/lib/world-map-data';
import type { YearInTravel } from '@/lib/year-in-travel';

import type { StorySlide } from './photo-reel';
import { ThemedText } from './themed-text';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const EARTH_KM = 40_075;
const MOON_KM = 384_400;
const n = (v: number) => v.toLocaleString('en-US');
const plural = (v: number, one: string, many = `${one}s`) => `${n(v)} ${v === 1 ? one : many}`;
const names = (codes: string[]) => {
  const list = codes.map((c) => countryByCode(c)?.name ?? c);
  return list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : (list[0] ?? '');
};

/** A screen's words: a small line, a big number or phrase, and a line or two under it. */
function Words({ kicker, big, sub, children, top }: { kicker: string; big: string; sub?: string; children?: ReactNode; top?: boolean }) {
  return (
    <View style={[styles.words, top && styles.wordsTop]} pointerEvents="none">
      <ThemedText style={styles.kicker}>{kicker}</ThemedText>
      <ThemedText style={[styles.big, big.length > 14 && styles.bigLong]}>{big}</ThemedText>
      {sub ? <ThemedText style={styles.sub}>{sub}</ThemedText> : null}
      {children}
    </View>
  );
}

/** Kilometres flown as something you can picture. */
function distanceFact(km: number): string {
  const laps = km / EARTH_KM;
  if (km >= MOON_KM * 0.5) return `That’s ${Math.round((km / MOON_KM) * 100)}% of the way to the Moon.`;
  if (laps >= 1) return `That’s ${laps.toFixed(1)} times around the world.`;
  if (laps >= 0.05) return `That’s ${Math.round(laps * 100)}% of the way around the world.`;
  return `About ${Math.max(1, Math.round(km / 4))} hours of driving, if you’d gone by road.`;
}

/**
 * Year in travel as a story (Spotify Wrapped style): one fact per screen over a photo from that year,
 * built from the same numbers as the page. Screens without anything to say are left out.
 */
export function yearStorySlides({ y, user, self, items }: { y: YearInTravel; user: User; self: boolean; items: ItineraryItem[] }): StorySlide[] {
  const s = y.summary;
  const first = user.name.split(' ')[0];
  const you = self ? 'You' : first;
  const your = self ? 'Your' : `${first}’s`;
  const ids = new Set(y.trips.map((t) => t.id));
  const covers = y.trips.map((t) => t.coverUrl).filter((u): u is string => !!u?.startsWith('http'));
  const planPhotos = items
    .filter((i) => ids.has(i.tripId) && i.day && i.details.photoUrl?.startsWith('http'))
    .sort((a, b) => (a.day ?? '').localeCompare(b.day ?? ''))
    .map((i) => i.details.photoUrl!);
  const photos = [...new Set([...covers, ...planPhotos])];
  // Each screen gets its own photo while there are enough, then they repeat.
  let next = 0;
  const photo = () => (photos.length ? photos[next++ % photos.length] : undefined);
  const slides: StorySlide[] = [];

  slides.push({
    key: 'intro',
    photo: photo(),
    tint: '#0f1a1d',
    ms: 3500,
    body: (
      <View style={styles.intro} pointerEvents="none">
        <ThemedText style={styles.kicker}>{your} year in travel</ThemedText>
        <ThemedText style={styles.year}>{y.year}</ThemedText>
        <ThemedText style={styles.sub}>Tap to go on, hold to pause.</ThemedText>
      </View>
    ),
  });

  slides.push({
    key: 'trips',
    photo: photo(),
    dim: true,
    body: (
      <Words kicker={`In ${y.year} ${self ? 'you' : first} went on`} big={plural(y.trips.length, 'trip')}>
        <View style={styles.list}>
          {y.trips.slice(0, 6).map((t) => (
            <ThemedText key={t.id} style={styles.listLine} numberOfLines={1}>
              {t.coverEmoji || '✈️'} {t.title}
            </ThemedText>
          ))}
          {y.trips.length > 6 ? <ThemedText style={styles.listLine}>and {y.trips.length - 6} more</ThemedText> : null}
        </View>
      </Words>
    ),
  });

  const busiest = [...y.months].sort((a, b) => b.nights - a.nights)[0];
  if (y.nights) {
    slides.push({
      key: 'nights',
      photo: photo(),
      dim: true,
      body: (
        <Words
          kicker={`${you} spent`}
          big={plural(y.nights, 'night')}
          sub={`away from home. That’s ${y.awayPercent}% of the year.${busiest?.nights ? ` ${MONTH_NAMES[busiest.month - 1]} was the busiest, with ${plural(busiest.nights, 'night')} away.` : ''}`}>
          <View style={styles.months}>
            {y.months.map((m) => (
              <View key={m.month} style={styles.monthCol}>
                <View style={[styles.monthBar, { height: 6 + Math.round((m.nights / Math.max(1, busiest?.nights ?? 1)) * 70), opacity: m.nights ? 1 : 0.25 }]} />
                <ThemedText style={styles.monthLetter}>{MONTH_NAMES[m.month - 1][0]}</ThemedText>
              </View>
            ))}
          </View>
        </Words>
      ),
    });
  }

  if (s.countries.length) {
    const svg = worldSvg(new Set(s.countries), s.pins, 'rgba(255,255,255,0.22)', Accent, '#0f1a1d', '#ffffff').replace(/<title>[^<]*<\/title>/g, '');
    slides.push({
      key: 'countries',
      tint: '#0f1a1d',
      body: (
        <Words
          kicker={`${you} visited`}
          big={plural(s.unCountries || s.countries.length, 'country', 'countries')}
          sub={y.newCountries.length ? `First time in ${names(y.newCountries)}!` : names(s.countries)}>
          <ThemedText style={styles.flags}>{s.countries.map(flag).join(' ')}</ThemedText>
          <Image
            source={{ uri: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` }}
            style={{ width: '100%', aspectRatio: WORLD_WIDTH / WORLD_HEIGHT, marginTop: Spacing.three }}
            contentFit="contain"
          />
          {s.cities ? <ThemedText style={styles.sub}>{plural(s.cities, 'city', 'cities')} along the way.</ThemedText> : null}
        </Words>
      ),
    });
  }

  if (s.km >= 50) {
    const d = formatDistanceValue(s.km);
    const longFlight = s.facts.find((f) => f.key === 'flight');
    slides.push({
      key: 'miles',
      photo: photo(),
      dim: true,
      body: (
        <Words kicker={`${you} flew`} big={`${d.value} ${d.unit}`} sub={`${plural(s.flights, 'flight')}. ${distanceFact(s.km)}`}>
          {longFlight ? (
            <ThemedText style={styles.sub}>
              Longest flight: {longFlight.value} ({longFlight.sub?.split(' · ')[0]})
            </ThemedText>
          ) : null}
        </Words>
      ),
    });
  }

  if (y.longest?.startDate) {
    const t = y.longest;
    const days = Math.round((Date.parse(t.endDate ?? t.startDate!) - Date.parse(t.startDate!)) / 86_400_000) + 1;
    slides.push({
      key: 'longest',
      photo: t.coverUrl?.startsWith('http') ? t.coverUrl : photo(),
      body: (
        <Words kicker={`${your} longest trip`} big={t.title} sub={`${plural(days, 'day')} · ${formatRange(t.startDate!, t.endDate ?? t.startDate!)}`} top />
      ),
    });
  }

  // Fun facts: favourite airline, farthest from home.
  const airline = s.facts.find((f) => f.key === 'airline');
  const farthest = s.facts.find((f) => f.key === 'farthest');
  if (airline || farthest) {
    slides.push({
      key: 'facts',
      photo: photo(),
      dim: true,
      body: (
        <View style={styles.words} pointerEvents="none">
          <ThemedText style={styles.kicker}>Fun facts</ThemedText>
          {farthest ? (
            <View style={styles.fact}>
              <ThemedText style={styles.factLabel}>Farthest from home</ThemedText>
              <ThemedText style={styles.factValue}>{farthest.value}</ThemedText>
              <ThemedText style={styles.sub}>{farthest.sub}</ThemedText>
            </View>
          ) : null}
          {airline ? (
            <View style={styles.fact}>
              <ThemedText style={styles.factLabel}>Favourite airline</ThemedText>
              <ThemedText style={styles.factValue}>{airline.value}</ThemedText>
              <ThemedText style={styles.sub}>{airline.sub}</ThemedText>
            </View>
          ) : null}
        </View>
      ),
    });
  }

  if (y.badges.length) {
    slides.push({
      key: 'badges',
      tint: '#13262a',
      body: (
        <Words kicker={`${you} earned`} big={plural(y.badges.length, 'badge')} sub={y.badges.length > 6 ? `Here are ${self ? 'your' : 'the'} latest six.` : undefined}>
          <View style={styles.badges}>
            {y.badges.slice(-6).map((b) => (
              <View key={b.key} style={styles.badge}>
                <BadgeMedal icon={b.icon} metal={b.metal} size={64} />
                <ThemedText style={styles.badgeName} numberOfLines={2}>
                  {b.name}
                </ThemedText>
              </View>
            ))}
          </View>
        </Words>
      ),
    });
  }

  if (photos.length >= 3) {
    slides.push({
      key: 'montage',
      tint: '#0f1a1d',
      ms: 4500,
      body: (
        <View style={styles.montageWrap} pointerEvents="none">
          <ThemedText style={[styles.kicker, { textAlign: 'center' }]}>{y.year} in pictures</ThemedText>
          <View style={styles.montage}>
            {photos.slice(0, 9).map((p, i) => (
              <Image key={p} source={{ uri: p }} style={[styles.tile, i % 4 === 0 && styles.tileTilt]} contentFit="cover" />
            ))}
          </View>
        </View>
      ),
    });
  }

  return slides;
}

/** Words stay readable over a bright photo. */
const shadow = { textShadowColor: 'rgba(0,0,0,0.55)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 };

const styles = StyleSheet.create({
  intro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four, gap: Spacing.two },
  year: { color: '#fff', fontSize: 120, lineHeight: 124, fontWeight: '800', letterSpacing: -4 },
  words: { flex: 1, justifyContent: 'center', paddingHorizontal: Spacing.four, paddingTop: 80, paddingBottom: Spacing.five, gap: Spacing.two },
  wordsTop: { justifyContent: 'flex-end', paddingBottom: Spacing.six },
  kicker: { ...shadow, color: '#5fe0cb', fontSize: 15, lineHeight: 20, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 2 },
  big: { ...shadow, color: '#fff', fontSize: 64, lineHeight: 68, fontWeight: '800', letterSpacing: -1 },
  bigLong: { fontSize: 40, lineHeight: 46, letterSpacing: 0 },
  sub: { ...shadow, color: '#e4ecea', fontSize: 18, lineHeight: 26, fontWeight: '500' },
  list: { gap: Spacing.one, marginTop: Spacing.two },
  listLine: { ...shadow, color: '#fff', fontSize: 18, lineHeight: 26, fontWeight: '600' },
  months: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: Spacing.four, height: 100 },
  monthCol: { flex: 1, alignItems: 'center', gap: 4 },
  monthBar: { width: '100%', borderRadius: 4, backgroundColor: Accent },
  monthLetter: { color: '#b9c8c4', fontSize: 12, lineHeight: 16 },
  flags: { fontSize: 30, lineHeight: 40 },
  fact: { gap: 2, marginTop: Spacing.three },
  factLabel: { ...shadow, color: '#b9c8c4', fontSize: 14, lineHeight: 20, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  factValue: { ...shadow, color: '#fff', fontSize: 34, lineHeight: 40, fontWeight: '800' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.three },
  badge: { width: 92, alignItems: 'center', gap: Spacing.one },
  badgeName: { color: '#fff', fontSize: 12, lineHeight: 16, fontWeight: '700', textAlign: 'center' },
  montageWrap: { flex: 1, justifyContent: 'center', padding: Spacing.three, paddingTop: 80, gap: Spacing.three },
  montage: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  tile: { width: '31%', aspectRatio: 3 / 4, borderRadius: 10 },
  tileTilt: { transform: [{ rotate: '-2deg' }] },
});
