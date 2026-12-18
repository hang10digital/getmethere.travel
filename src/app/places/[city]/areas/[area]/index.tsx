import { JumpMenu } from '@/components/jump-menu';
import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { onPhotoText } from '@/components/photo-scrim';
import { HeroTop, heroUp } from '@/components/hero-top';
import { HeroFacts } from '@/components/hero-facts';
import { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { AdminEditButton, useAdmin } from '@/components/admin-edit';
import { Comments, VoteArrows } from '@/components/reviews';
import { PUBLIC_COMMENTS } from '@/lib/features';
import { AskTravellers } from '@/components/qa-ui';
import { areaHeartKey } from '@/lib/hearts';
import { AreaEditor, areaHeart, areaPageHref, useAreaVotes, AreaPhoto, AreaTags, areaHref, areasHref } from '@/components/area-ui';
import { CityMissing, CitySection, staysHref, ThingCard, useCity } from '@/components/city-ui';
import { ListCard, newListHref, useCityLists } from '@/components/list-ui';
import { GuideTeaser, guideHref } from '@/components/guide-ui';
import { useAreaFeatured, useAreaScope } from '@/components/area-scope';
import { withFeatured } from '@/components/featured';
import { CardGrid, cityHref, placeHeart, placeHref, PlaceCard } from '@/components/place-card';
import { StaysMap, type MapPin } from '@/components/stays-map';
import { heading, ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { SaveToTripLink } from '@/components/trip-save';
import { usePageTitle } from '@/lib/nav-trail';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useAreaPlaces, useCityAreas } from '@/lib/areas';
import { subtypeOf } from '@/lib/item-types';
import { citySlug } from '@/lib/discover';
import { isEating, kindLine, kindOf } from '@/lib/thing-kinds';
import { usePageMeta } from '@/lib/page-meta';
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
  usePageTitle(area?.name);
  const { places, stays, pending } = useAreaPlaces(city, areas, area);
  const [editing, setEditing] = useState(false);
  const wiki = useWiki(area && !area.blurb ? area.name : undefined, city?.name);
  const { lists } = useCityLists(city?.key);
  const votes = useAreaVotes(area);
  const scope = useAreaScope(city, areaParam);
  const featuredDo = useAreaFeatured(city, scope, 'do');
  const featuredEat = useAreaFeatured(city, scope, 'eat');
  const featuredStay = useAreaFeatured(city, scope, 'stay');
  const guide = useGuide(city && area ? guideKey(city.key, area.key) : undefined, area?.name ?? '');

  usePageMeta(
    city && area
      ? {
          title: `${area.name}, ${city.name}: what it's like, things to do and where to stay`,
          description: area.blurb ?? wiki?.summary ?? `What ${area.name} in ${city.name} is like, and what travellers did, ate and where they stayed there.`,
          image: area.photoUrl,
        }
      : null,
  );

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
  // Operators (a surf school, a cruise line) live under the city's Experiences, as on the city page.
  const see = places.filter((p) => !p.operator && !isEating(kindOf(p)));
  const eat = places.filter((p) => !p.operator && isEating(kindOf(p)));
  const summary = area.blurb ?? wiki?.summary;

  return (
    <Screen>
      <View style={heroUp}>
        <AreaPhoto area={area} cityName={city.name} height={300} credit />
        <HeroTop links={[{ label: `← ${city.name}`, href: cityHref(city) }, { label: 'All neighbourhoods', href: areasHref(city.key) }]} title={area.name} />
        <View style={styles.heroText}>
          <ThemedText {...heading(1)} style={styles.heroTitle} numberOfLines={2}>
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

      <View style={{ gap: Spacing.three }}>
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
        title={`See & do in ${area.name}`}
        note={pending ? 'Checking the map for more places here…' : see.length ? 'Places travellers went, most added first.' : undefined}
        more={see.length ? { href: areaPageHref(area, 'see-and-do'), label: see.length > PREVIEW ? `View all ${see.length}` : 'Filter' } : undefined}>
        {see.length ? (
          <CardGrid>
            {withFeatured(see.slice(0, PREVIEW), featuredDo, { all: see, keepLength: true }).map(({ place: p, featured }) => (
              <PlaceCard key={p.key} place={p} featured={featured} />
            ))}
          </CardGrid>
        ) : (
          <ThemedText themeColor="textSecondary">{pending ? 'Looking…' : `No places in ${area.name} in travellers' trips yet.`}</ThemedText>
        )}
      </CitySection>

      {eat.length > 0 && (
        <CitySection
          title={`Eat & drink in ${area.name}`}
          more={{ href: areaPageHref(area, 'eat-and-drink'), label: eat.length > PREVIEW ? `View all ${eat.length}` : 'Filter' }}>
          <CardGrid>
            {withFeatured(eat.slice(0, PREVIEW), featuredEat, { all: eat, keepLength: true }).map(({ place: p, featured }) => (
              <ThingCard key={p.key} place={p} kicker={kindLine(p)} featured={featured} />
            ))}
          </CardGrid>
        </CitySection>
      )}

      <CitySection
        title={`Where to stay in ${area.name}`}
        note={stays.length ? undefined : `No hotels here in travellers' trips yet. See live prices for every hotel in ${city.name}.`}
        more={
          stays.length
            ? { href: areaPageHref(area, 'stays'), label: stays.length > ROW ? `All ${stays.length} hotels in ${area.name}` : 'Map and live prices' }
            : { href: staysHref(city), label: `Hotels in ${city.name}` }
        }>
        {stays.length ? (
          <CardGrid>
            {withFeatured(stays.slice(0, ROW), featuredStay, { all: stays, keepLength: true }).map(({ place: p, featured }) => (
              <PlaceCard key={p.key} place={p} featured={featured} />
            ))}
          </CardGrid>
        ) : null}
      </CitySection>

      <CitySection
        title="Lists with places here"
        more={
          areaLists.length > ROW
            ? { href: { pathname: '/places/[city]/lists', params: { city: citySlug(city.key), area: area.key } } as Href, label: `View all ${areaLists.length}` }
            : { href: newListHref(city.key) as never, label: 'Make a list' }
        }>
        {areaLists.length ? (
          <CardGrid>
            {areaLists.slice(0, ROW).map((l) => (
              <ListCard key={l.id} list={l} />
            ))}
          </CardGrid>
        ) : (
          <ThemedText themeColor="textSecondary">No lists include {area.name} yet. Make one with your favourite spots.</ThemedText>
        )}
      </CitySection>

      {area.trips.length > 0 && (
        <CitySection
          title={`Trips that went to ${area.name}`}
          more={{ href: areaPageHref(area, 'trips'), label: area.trips.length > ROW ? `View all ${area.trips.length}` : 'Filter' }}>
          <TripGrid>
            {area.trips.slice(0, ROW).map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </TripGrid>
        </CitySection>
      )}

      {PUBLIC_COMMENTS && (
<CitySection title={`What travellers say about ${area.name}`} note="Vote it up or down and leave a tip for the next person.">
        <View style={{ width: "100%" }}>
          <Comments votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} what="neighbourhood" onSave={votes.save} onRemove={votes.remove} />
        </View>
      </CitySection>
)}

      <AskTravellers about={{ kind: 'area', key: areaHeartKey(city.key, area.key), name: area.name, cityKey: city.key, cityName: city.name }} />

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
      <JumpMenu />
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

/** Two rows of things to do and places to eat; one row of hotels, lists and trips. View all has the rest. */
const PREVIEW = 6;
const ROW = 3;

const styles = StyleSheet.create({
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', ...onPhotoText },
  kicker: { color: '#ffffff', fontSize: 14, fontWeight: '600', ...onPhotoText },
  summary: { fontSize: 18, lineHeight: 28 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderWidth: 1, borderColor: 'rgba(127,127,127,0.35)', borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6 },
});
