import { Link, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { onPhotoText } from '@/components/photo-scrim';
import { CityMissing, useCity } from '@/components/city-ui';
import { CardStats } from '@/components/card-stats';
import { areaHref } from '@/components/area-ui';
import { EventCard, eventAsPlan, eventHeart, eventsHref } from '@/components/event-ui';
import { useThingStats } from '@/components/heart-button';
import { HeroTop, heroUp } from '@/components/hero-top';
import { PhotoCredit } from '@/components/photo-credit';
import { cityHref, CardGrid, Photo } from '@/components/place-card';
import { SaveToTrip } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { Button, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openExternal } from '@/lib/award-ideas';
import { areaNamed, useCityAreas } from '@/lib/areas';
import { bySoonest, costLabel, eventKind, eventSlug, occurrences, rangeLabel, todayIso, useCityEvents } from '@/lib/city-events';
import { citySlug, placeId } from '@/lib/discover';
import { usePageMeta } from '@/lib/page-meta';
import { SomethingWrong } from '@/components/something-wrong';

/** "Dec 14, 2026" from a YYYY-MM-DD date. */
function longDate(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

const hostOf = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];

/** One event's page: when it's next on, what it is, where, what it costs, the official site and our source. */
export default function EventScreen() {
  const { city, loading, error } = useCity();
  const { event: slugParam } = useLocalSearchParams<{ event: string }>();
  const { events, loading: loadingEvents } = useCityEvents(city?.key);
  const areas = useCityAreas(city);
  const theme = useTheme();
  const e = events.find((x) => eventSlug(x) === slugParam);
  const heart = e && city ? eventHeart(e, city.name) : null;
  const stats = useThingStats('event', heart?.key ?? '');
  usePageMeta(e && city ? { title: `${e.name} · ${city.name}`, description: e.summary, image: e.photoUrl } : null);

  if (!city || !e || !heart) {
    return (
      <Screen>
        {city && !loadingEvents ? (
          <ThemedText themeColor="textSecondary">
            We couldn&apos;t find that event.{' '}
            <Link href={eventsHref(city.key)}>
              <ThemedText style={{ color: Accent }}>See all events in {city.name}</ThemedText>
            </Link>
          </ThemedText>
        ) : (
          <CityMissing loading={loading || loadingEvents} error={error} />
        )}
      </Screen>
    );
  }

  const today = todayIso();
  const next = occurrences(e, today).filter((o) => o.end >= today).slice(0, Math.max(2, e.runs.length * 2));
  const kind = eventKind(e.kind);
  const area = areaNamed(areas, e.area);
  const plan = eventAsPlan(e, city.name);
  // One link per site (two pages of sandiego.org read as one source).
  const sources = e.sources.filter((s, i) => e.sources.findIndex((x) => hostOf(x) === hostOf(s)) === i);
  const others = bySoonest(events.filter((x) => x.id !== e.id && (x.kind === e.kind || x.area === e.area))).slice(0, 3);
  const placeLinkHref = e.placeTitle
    ? {
        pathname: '/places/[city]/[place]' as const,
        params: { city: citySlug(e.location ?? city.key), place: placeId(e.placeTitle), name: e.placeTitle, cat: 'activity', where: e.location ?? city.name },
      }
    : null;

  return (
    <Screen>
      <View style={heroUp}>
        <Photo id={e.id} url={e.photoUrl} icon={kind.icon} height={340} now hero />
        <HeroTop
          links={[
            { label: `← ${city.name}`, href: cityHref(city) },
            { label: 'All events', href: eventsHref(city.key) },
          ]}
          title={e.name}
        />
        <View style={styles.heroText}>
          <ThemedText style={styles.kicker}>
            {kind.icon} {kind.label}
          </ThemedText>
          <ThemedText style={styles.heroTitle} numberOfLines={2}>
            {e.name}
          </ThemedText>
        </View>
        <PhotoCredit credit={e.photoCredit} link={e.photoLink} />
      </View>

      <View style={styles.facts}>
        <ThemedText type="small" themeColor="textSecondary">
          {e.when}
          {costLabel(e) ? ` · ${costLabel(e)}` : ''}
        </ThemedText>
        <CardStats stats={stats} save={heart} votable={false} />
      </View>

      <View style={[styles.when, { borderColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">Next dates</ThemedText>
        {next.map((o) => (
          <ThemedText key={o.start} type="small">
            {rangeLabel(o)}, {o.start.slice(0, 4)}
            <ThemedText type="small" themeColor="textSecondary">
              {o.announced ? '  ·  announced' : '  ·  usual dates, not yet announced'}
            </ThemedText>
          </ThemedText>
        ))}
        <View style={styles.actions}>
          <View style={{ minWidth: 180 }}>
            <SaveToTrip place={plan.place} tip={plan.tip} look="button" label="+ Add to trip" />
          </View>
          {e.officialUrl ? <Button label={`Official site ↗`} variant="secondary" onPress={() => openExternal(e.officialUrl!)} /> : null}
        </View>
      </View>

      <ThemedText style={{ fontSize: 17, lineHeight: 26 }}>{e.summary}</ThemedText>

      <View style={{ gap: Spacing.two }}>
        {e.venue ? (
          <ThemedText>
            <ThemedText type="smallBold">Where: </ThemedText>
            {e.venue}
            {e.location ? `, ${e.location}` : ''}
          </ThemedText>
        ) : null}
        {area || placeLinkHref ? (
          <View style={styles.links}>
            {area ? (
              <Link href={areaHref(area)}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  About {area.name} →
                </ThemedText>
              </Link>
            ) : null}
            {placeLinkHref && e.placeTitle ? (
              <Link href={placeLinkHref}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  {e.placeTitle} →
                </ThemedText>
              </Link>
            ) : null}
          </View>
        ) : null}
        {e.costNote ? (
          <ThemedText>
            <ThemedText type="smallBold">Cost: </ThemedText>
            {e.costNote}
          </ThemedText>
        ) : null}
      </View>

      <ThemedText type="small" themeColor="textSecondary">
        {e.lastChecked ? `Checked ${longDate(e.lastChecked)}` : 'Not checked yet'}
        {sources.length ? ' against ' : ''}
        {sources.map((s, i) => (
          <ThemedText key={s} type="small" style={{ color: Accent }} onPress={() => openExternal(s)}>
            {i > 0 ? ', ' : ''}
            {hostOf(s)}
          </ThemedText>
        ))}
        . Dates can change, so check the official site before you book.
      </ThemedText>

      {others.length ? (
        <View style={{ gap: Spacing.three, marginTop: Spacing.two }}>
          <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
            More in {city.name}
          </ThemedText>
          <CardGrid>
            {others.map((x) => (
              <EventCard key={x.id} event={x} cityName={city.name} />
            ))}
          </CardGrid>
        </View>
      ) : null}
      <SomethingWrong record={{ kind: 'event', key: e.id, label: `${e.name}, ${city.name}` }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 36, lineHeight: 42, fontWeight: '800', ...onPhotoText },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', ...onPhotoText },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: Spacing.four, rowGap: Spacing.two, marginTop: -Spacing.two },
  when: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.one },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.two, alignItems: 'center' },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
});
