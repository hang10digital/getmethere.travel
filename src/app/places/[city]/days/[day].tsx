import { usePageTitle } from '@/lib/nav-trail';
import { Link, useLocalSearchParams } from 'expo-router';
import { HeroTop, heroUp } from '@/components/hero-top';
import { HeroFacts } from '@/components/hero-facts';
import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { CityMissing, CitySection, dayHeart, DayPreview, daysHref, StopThumb, useCity } from '@/components/city-ui';
import { Comments, VoteArrows } from '@/components/reviews';
import { PUBLIC_COMMENTS } from '@/lib/features';
import { useContentVotes } from '@/hooks/use-content-votes';
import { dayHeartKey } from '@/lib/hearts';
import { DayMap, type DayPin } from '@/components/day-map';
import { cityHref } from '@/components/place-card';
import { SaveToTrip } from '@/components/save-to-trip';
import { SaveToTripLink } from '@/components/trip-save';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { kmBetween } from '@/lib/day-planner';
import { dayStop, legText, type DayStop } from '@/lib/day-stops';
import { dayPace } from '@/lib/day-title';
import { citySlug, type SampleDay } from '@/lib/discover';
import { usePlaceCoords } from '@/lib/place-coords';
import { formatTime, usePrefsVersion } from '@/lib/prefs';
import { selectUser, useStore } from '@/lib/store';
import { usePageMeta } from '@/lib/page-meta';

/**
 * One traveller's day in a city: a strip of its places' photos, then the stops in order with how far
 * each is from the last, beside a map of the route. Save the whole day to your trip.
 */
export default function SampleDayScreen() {
  const { day: raw } = useLocalSearchParams<{ day: string }>();
  const id = decodeURIComponent(raw ?? '');
  const { city, loading, error } = useCity();
  const day = city?.days.find((d) => d.id === id);
  usePageTitle(day?.title);
  usePageMeta(day ? { title: day.title, description: `${day.title}: a sample day, stop by stop, with times and tips from travellers.` } : null);
  const owner = useStore(selectUser(day?.trip.ownerId ?? ''), day?.trip.ownerId ?? '');
  const theme = useTheme();
  const { width } = useWindowDimensions();
  usePrefsVersion();

  const stops = useMemo(() => (day && city ? day.items.map((i) => dayStop(i, city.name)) : []), [day, city]);
  const lookups = useMemo(
    () => stops.filter((s) => s.place).map((s) => ({ key: s.item.id, name: s.name, town: s.item.details.location?.split(',')[0].trim() || city?.name || '' })),
    [stops, city],
  );
  const found = usePlaceCoords(lookups);
  // 👍/👎 and tips on the day itself: they decide which days rise on Discover → Sample days.
  const votes = useContentVotes('day', city && day ? dayHeartKey(city.key, day.id) : '');

  if (!city || !day) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const at = (s: DayStop) => found[s.item.id]?.at;
  const pins: DayPin[] = stops.flatMap((s, n) => (at(s) ? [{ n: n + 1, name: s.name, at: at(s)! }] : []));
  // Distance from the last stop we know the place of.
  const legs = stops.map((s, n) => {
    const here = at(s);
    const prev = n > 0 ? at(stops[n - 1]) : undefined;
    return here && prev ? legText(kmBetween(prev, here)) : undefined;
  });
  const placed = stops.filter((s, n) => s.place && stops.findIndex((x) => x.placeKey === s.placeKey) === n).slice(0, 3);
  const photos = placed.length ? placed : stops.slice(0, 3);
  const others = moreDays(city.days, day);
  const who = owner ? owner.name.split(' ')[0] : 'a traveller';
  const wide = width >= 900;

  const timeline = (
    <View>
      {stops.map((s, n) => (
        <Stop key={s.item.id} stop={s} n={n + 1} leg={legs[n + 1]} last={n === stops.length - 1} cityKey={city.key} small={width < 600} />
      ))}
    </View>
  );

  return (
    <Screen>
      <View style={heroUp}>
      <View style={styles.hero}>
        <View style={styles.mosaic}>
          {photos.length ? photos.map((s) => <StopThumb key={s.item.id} stop={s} height={260} radius={0} stockIdea />) : <View style={{ flex: 1, backgroundColor: theme.backgroundElement }} />}
        </View>
        <View style={styles.shade} pointerEvents="none" />
        <View style={styles.heroText} pointerEvents="none">
          <ThemedText style={styles.heroTitle} numberOfLines={2}>
            {day.title}
          </ThemedText>
        </View>
        <HeroTop links={[{ label: `← ${city.name}`, href: cityHref(city) }]} />
      </View>
      </View>
      <HeroFacts
        kicker={[formatDay(day.day), `${stops.length} stops`, dayPace(stops.length)].join(' · ')}
        votes={<VoteArrows votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} onSave={votes.save} onRemove={votes.remove} />}
        save={dayHeart(day)}
      />

      <View style={styles.bar}>
        <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
          From{' '}
          <Link href={`/trips/${day.trip.id}`}>
            <ThemedText type="small" style={{ color: Accent }}>
              {day.trip.title}
            </ThemedText>
          </Link>{' '}
          by {who}
        </ThemedText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.four }}>
          <SaveToTripLink thing={dayHeart(day)} />
          <SaveToTrip
            quiet
            label="Add its stops as ideas"
            places={day.items.map((i) => ({
              title: i.title,
              category: i.category,
              subtype: i.subtype,
              location: i.details.location ?? city.name,
              photoUrl: i.details.photoUrl,
            }))}
          />
        </View>
      </View>

      {wide ? (
        <View style={styles.columns}>
          <View style={{ flex: 3 }}>{timeline}</View>
          <View style={[{ flex: 2 }, styles.sticky]}>
            <DayMap pins={pins} height={420} />
          </View>
        </View>
      ) : (
        <>
          <DayMap pins={pins} height={220} />
          {timeline}
        </>
      )}

      {PUBLIC_COMMENTS && (
<CitySection title="Was it a good day?" note="Vote it up or down and leave a tip for the next person. The best days rise to the top of Sample days.">
        <Comments votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} what="day" onSave={votes.save} onRemove={votes.remove} />
      </CitySection>
)}

      {others.length > 0 && (
        <View style={{ gap: Spacing.three, marginTop: Spacing.two }}>
          <View style={styles.moreHead}>
            <ThemedText type="subtitle" style={{ fontSize: 20, lineHeight: 26 }}>
              More days in {city.name}
            </ThemedText>
            <Link href={daysHref(city)}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                All {city.days.length} →
              </ThemedText>
            </Link>
          </View>
          <Grid minWidth={260} max={3}>
            {others.map((d) => (
              <DayPreview key={d.id} day={d} />
            ))}
          </Grid>
        </View>
      )}
    </Screen>
  );
}

/** Three other days to try next: from other trips, with titles unlike this one and each other. */
function moreDays(days: SampleDay[], day: SampleDay): SampleDay[] {
  const out: SampleDay[] = [];
  for (const d of days) {
    if (out.length >= 3) break;
    if (d.trip.id === day.trip.id || d.title === day.title || out.some((x) => x.title === d.title || x.trip.id === d.trip.id)) continue;
    out.push(d);
  }
  return out;
}

/** A stop: time and number down a line on the left, then a small photo, the place, what it is, and the tip. */
function Stop({ stop: s, n, leg, last, cityKey, small }: { stop: DayStop; n: number; leg?: string; last: boolean; cityKey: string; small?: boolean }) {
  const theme = useTheme();
  const href = s.placeKey ? (`/places/${citySlug(cityKey)}/${s.placeKey}` as const) : undefined;
  const meta = [s.label, s.area && !s.name.includes(s.area) ? s.area : undefined].filter(Boolean).join(' · ');
  const body = (
    <View style={styles.stopRow}>
      <StopThumb stop={s} width={small ? 64 : 112} height={small ? 64 : 84} radius={12} />
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: small ? 15 : 17, lineHeight: small ? 20 : 22 }}>
          {s.name}
        </ThemedText>
        {s.doing ? (
          <ThemedText type="small" style={{ fontWeight: '600' }}>
            {s.doing}
          </ThemedText>
        ) : null}
        {meta ? (
          <ThemedText type="small" themeColor="textSecondary">
            {meta}
          </ThemedText>
        ) : null}
        {s.item.details.notes ? (
          <ThemedText type="small" style={{ fontStyle: 'italic', marginTop: 2 }}>
            “{s.item.details.notes}”
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
  return (
    <View style={styles.stop}>
      <View style={styles.rail}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.time}>
          {s.item.time ? formatTime(s.item.time) : ''}
        </ThemedText>
        <View style={[styles.num, s.idea ? { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: Accent } : { backgroundColor: Accent }]}>
          <ThemedText style={[styles.numText, s.idea && { color: Accent }]}>{n}</ThemedText>
        </View>
        {!last && <View style={[styles.line, { backgroundColor: theme.backgroundSelected }]} />}
      </View>
      <View style={styles.stopBody}>
        {href ? <Link href={href}>{body}</Link> : body}
        {leg ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.leg}>
            ↓ {leg}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 18, overflow: 'hidden', height: 260 },
  mosaic: { flexDirection: 'row', gap: 2, height: 260 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 160, backgroundImage: 'linear-gradient(to top, rgba(0,0,0,.6), rgba(0,0,0,0))' } as object,
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 32, lineHeight: 38, fontWeight: '800' },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', opacity: 0.92 },
  bar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.three },
  columns: { flexDirection: 'row', gap: Spacing.five, alignItems: 'flex-start' },
  sticky: { position: 'sticky', top: Spacing.four } as object,
  moreHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.three },
  stop: { flexDirection: 'row', gap: Spacing.three },
  rail: { width: 60, alignItems: 'center', gap: Spacing.one },
  time: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  num: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#ffffff', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  line: { width: 2, flex: 1, minHeight: 20 },
  stopBody: { flex: 1, paddingBottom: Spacing.four },
  stopRow: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  leg: { fontSize: 12, marginTop: Spacing.two },
});
