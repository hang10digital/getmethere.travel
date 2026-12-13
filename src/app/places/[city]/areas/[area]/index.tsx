import { Link, useLocalSearchParams } from 'expo-router';
import { HeroFacts } from '@/components/hero-facts';
import { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { AdminEditButton, useAdmin } from '@/components/admin-edit';
import { Comments, VoteArrows } from '@/components/reviews';
import { AreaEditor, areaHeart, useAreaVotes, AreaPhoto, AreaTags, areaHref, areasHref } from '@/components/area-ui';
import { CityMissing, CitySection, staysHref, useCity } from '@/components/city-ui';
import { ListCard, newListHref, useCityLists } from '@/components/list-ui';
import { GuideTeaser, guideHref } from '@/components/guide-ui';
import { CardGrid, cityHref, placeHeart, placeHref, PlaceCard } from '@/components/place-card';
import { StaysMap, type MapPin } from '@/components/stays-map';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { SaveToTripLink } from '@/components/trip-save';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useAreaPlaces, useCityAreas } from '@/lib/areas';
import { subtypeOf } from '@/lib/item-types';
import { usePlaceCoords } from '@/lib/place-coords';
import { wikiInfo, type WikiInfo } from '@/lib/place-info';
import { guideKey, useGuide } from '@/lib/guides';

/**
 * One neighbourhood: what it's like, what travellers do there, where they stay, lists and trips that
 * include it, and a map. Places are matched by name at once and by map address as lookups come in.
 */
export default function AreaScreen() {
  const { area: areaParam } = useLocalSearchParams<{ area: string }>();
  const { city, loading, error } = useCity();
  const admin = useAdmin();
  const areas = useCityAreas(city, { includeHidden: admin });
  const area = areas.find((a) => a.key === areaParam);
  const { places, stays, pending } = useAreaPlaces(city, areas, area);
  const [editing, setEditing] = useState(false);
  const wiki = useWiki(area && !area.blurb ? area.name : undefined, city?.name);
  const { lists } = useCityLists(city?.key);
  const votes = useAreaVotes(area);
  const guide = useGuide(city && area ? guideKey(city.key, area.key) : undefined, area?.name ?? '');

  const all = useMemo(() => [...places, ...stays], [places, stays]);
  const where = usePlaceCoords(useMemo(() => all.map((p) => ({ key: p.key, name: p.title, town: p.location })), [all]), !!area);

  if (!city || !area) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
        {city && !area ? (
          <ThemedText themeColor="textSecondary">
            We don&apos;t know that part of {city.name}.{' '}
            <Link href={areasHref(city.key)}>
              <ThemedText style={{ color: Accent }}>See its neighbourhoods</ThemedText>
            </Link>
          </ThemedText>
        ) : null}
      </Screen>
    );
  }

  const keys = new Set(all.map((p) => placeHeart(p).key));
  const areaLists = lists.filter((l) => l.items.some((i) => keys.has(i.placeKey)));
  const pins: MapPin[] = all.flatMap((p) => {
    const at = where[p.key]?.at;
    return at ? [{ key: p.key, name: p.title, label: subtypeOf(p.category, p.subtype).icon, at, href: placeHref(p) }] : [];
  });
  const others = areas.filter((a) => a.key !== area.key && !a.hidden);
  const summary = area.blurb ?? wiki?.summary;

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        <Link href={cityHref(city)}>
          <ThemedText type="small" themeColor="textSecondary">
            ← {city.name}
          </ThemedText>
        </Link>
        {'  ·  '}
        <Link href={areasHref(city.key)}>
          <ThemedText type="small" themeColor="textSecondary">
            All neighbourhoods
          </ThemedText>
        </Link>
      </ThemedText>

      <View>
        <AreaPhoto area={area} cityName={city.name} height={300} credit />
        <View style={styles.heroText}>
          <ThemedText style={styles.heroTitle} numberOfLines={2}>
            {area.name}
          </ThemedText>
        </View>
      </View>
      <HeroFacts
        kicker={`Neighbourhood in ${city.name}`}
        votes={<VoteArrows votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} onSave={votes.save} onRemove={votes.remove} />}
        trips={area.trips.length}
        save={areaHeart(area, city.name)}
      />

      <View style={{ gap: Spacing.three, maxWidth: 820 }}>
        {area.hidden ? (
          <ThemedText type="small" style={{ color: '#D93F3F' }}>
            Hidden: only admins see this area.
          </ThemedText>
        ) : null}
        {summary ? <ThemedText style={styles.summary}>{summary}</ThemedText> : null}
        {!area.blurb && wiki ? (
          <ThemedText type="small" themeColor="textSecondary">
            From{' '}
            <Link href={wiki.link as never} target="_blank">
              <ThemedText type="small" style={{ color: Accent }}>
                Wikipedia
              </ThemedText>
            </Link>
          </ThemedText>
        ) : null}
        <GuideTeaser guide={guide} href={guideHref(city.key, area.key)} name={area.name} admin={admin} />
        <AreaTags tags={area.tags} max={8} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three }}>
          <SaveToTripLink thing={areaHeart(area, city.name)} />
          <AdminEditButton label="Edit area" onPress={() => setEditing(true)} />
        </View>
      </View>

      {Platform.OS === 'web' && pins.length > 0 && <StaysMap pins={pins} height={360} pending={pending} />}

      <CitySection
        title={`Things to do in ${area.name}`}
        note={pending ? 'Checking the map for more places here…' : places.length ? 'Places travellers went, most added first.' : undefined}>
        {places.length ? (
          <CardGrid>
            {places.slice(0, 9).map((p) => (
              <PlaceCard key={p.key} place={p} />
            ))}
          </CardGrid>
        ) : (
          <ThemedText themeColor="textSecondary">{pending ? 'Looking…' : `No places in ${area.name} in travellers' trips yet.`}</ThemedText>
        )}
      </CitySection>

      {stays.length > 0 && (
        <CitySection title={`Where to stay in ${area.name}`} more={{ href: staysHref(city), label: `All hotels in ${city.name}` }}>
          <CardGrid>
            {stays.slice(0, 6).map((p) => (
              <PlaceCard key={p.key} place={p} />
            ))}
          </CardGrid>
        </CitySection>
      )}

      <CitySection
        title="Lists with places here"
        more={{ href: newListHref(city.key) as never, label: 'Make a list' }}>
        {areaLists.length ? (
          <CardGrid>
            {areaLists.slice(0, 6).map((l) => (
              <ListCard key={l.id} list={l} />
            ))}
          </CardGrid>
        ) : (
          <ThemedText themeColor="textSecondary">No lists include {area.name} yet. Make one with your favourite spots.</ThemedText>
        )}
      </CitySection>

      {area.trips.length > 0 && (
        <CitySection title={`Trips that went to ${area.name}`}>
          <TripGrid>
            {area.trips.slice(0, 6).map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </TripGrid>
        </CitySection>
      )}

      <CitySection title={`What travellers say about ${area.name}`} note="Vote it up or down and leave a tip for the next person.">
        <View style={{ maxWidth: 720 }}>
          <Comments votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} what="neighbourhood" onSave={votes.save} onRemove={votes.remove} />
        </View>
      </CitySection>

      {others.length > 0 && (
        <CitySection title={`Other parts of ${city.name}`}>
          <View style={styles.chips}>
            {others.map((a) => (
              <Link key={a.key} href={areaHref(a)}>
                <ThemedText type="small" style={styles.chip}>
                  {a.name}
                </ThemedText>
              </Link>
            ))}
          </View>
        </CitySection>
      )}

      {editing ? <AreaEditor area={area} cityKey={city.key} onClose={() => setEditing(false)} /> : null}
    </Screen>
  );
}

/** Wikipedia's article on the area, for areas we have no summary of our own for. */
function useWiki(name: string | undefined, town: string | undefined) {
  const [info, setInfo] = useState<{ key: string; info: WikiInfo | null } | null>(null);
  const key = `${name}|${town}`;
  useEffect(() => {
    if (!name) return;
    let live = true;
    void wikiInfo(name, town).then((i) => live && setInfo({ key, info: i }));
    return () => {
      live = false;
    };
  }, [key, name, town]);
  return info?.key === key ? info.info : null;
}

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800' },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', opacity: 0.92 },
  summary: { fontSize: 18, lineHeight: 28 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderWidth: 1, borderColor: 'rgba(127,127,127,0.35)', borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6 },
});
