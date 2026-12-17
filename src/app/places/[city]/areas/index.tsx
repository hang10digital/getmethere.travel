import { useMemo, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';

import { AdminEditButton } from '@/components/admin-edit';
import { AreaEditor, areaHref, NeighbourhoodCard } from '@/components/area-ui';
import { AreasMap, type AreaPin } from '@/components/areas-map';
import { CityMissing, SubpageHead, useCity } from '@/components/city-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { AREA_TAGS, useCityAreas, type AreaTag, type CityArea } from '@/lib/areas';
import { usePlaceCoords } from '@/lib/place-coords';
import { usePageMeta } from '@/lib/page-meta';

/** Every neighbourhood of a city, with a "good for" filter, to help pick where to spend time or stay. */
export default function AreasScreen() {
  const { city, loading, error } = useCity();
  const areas = useCityAreas(city);
  const [tag, setTag] = useState<AreaTag>();
  const [adding, setAdding] = useState(false);
  const [view, setView] = useState<'cards' | 'map'>('cards');
  const { width } = useWindowDimensions();
  const onWeb = Platform.OS === 'web';
  const where = useAreaCoords(areas, city?.name ?? '', onWeb && view === 'map');
  usePageMeta(
    city
      ? {
          title: `Neighbourhoods in ${city.name}: where to stay and spend your days`,
          description: `What each part of ${city.name} is like and who it suits${areas.length ? `: ${areas.slice(0, 6).map((a) => a.name).join(', ')} and more` : ''}. See what travellers did there and where they stayed.`,
        }
      : null,
  );

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const tags = AREA_TAGS.filter((t) => areas.some((a) => a.tags.includes(t)));
  const shown = tag ? areas.filter((a) => a.tags.includes(tag)) : areas;

  return (
    <Screen>
      <SubpageHead
        city={city}
        title={`Neighbourhoods in ${city.name}`}
        note="What each part of town is like, and who it suits. Open one to see what travellers did and where they stayed there."
      />
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three }}>
        <AdminEditButton label="Add neighbourhood" onPress={() => setAdding(true)} />
        {onWeb && areas.length > 1 ? (
          <Segmented
            accessibilityLabel="Show neighbourhoods as"
            options={[
              { value: 'cards', label: 'Cards', icon: 'grid' },
              { value: 'map', label: 'Map', icon: 'map' },
            ]}
            value={view}
            onChange={setView}
          />
        ) : null}
      </View>
      {tags.length > 1 && (
        <FilterRow>
          <Pill label="Any" selected={!tag} onPress={() => setTag(undefined)} />
          {tags.map((t) => (
            <Pill key={t} label={t} selected={tag === t} onPress={() => setTag(tag === t ? undefined : t)} />
          ))}
        </FilterRow>
      )}
      {shown.length && view === 'map' && onWeb ? (
        <View style={{ gap: Spacing.two }}>
          <AreasMap
            pins={shown.flatMap((a): AreaPin[] => {
              const at = where[a.key];
              return at ? [{ key: a.key, name: a.name, at, href: areaHref(a) }] : [];
            })}
            height={width >= 960 ? 620 : Math.round(width * 1.2)}
            pending={shown.filter((a) => where[a.key] === undefined).length}
          />
          <ThemedText type="small" themeColor="textSecondary">
            Each dot marks the rough middle of a neighbourhood. Tap one to open it. Zoom out for the towns further away.
          </ThemedText>
        </View>
      ) : shown.length ? (
        <CardGrid>
          {shown.map((a) => (
            <NeighbourhoodCard key={a.key} area={a} cityName={city.name} full />
          ))}
        </CardGrid>
      ) : (
        <View style={{ gap: Spacing.two }}>
          <ThemedText themeColor="textSecondary">
            {areas.length
              ? 'No neighbourhood matches that. Try another.'
              : `We don't know ${city.name}'s neighbourhoods yet. They show up here as travellers name them in their plans, like "Dinner in Old Town".`}
          </ThemedText>
        </View>
      )}
      {adding ? <AreaEditor area={null} cityKey={city.key} onClose={() => setAdding(false)} /> : null}
    </Screen>
  );
}

/**
 * Roughly where each neighbourhood is, from OpenStreetMap: its name, then its other names ("Downtown &
 * Gaslamp" is found as "Gaslamp Quarter"). Undefined while looking, null when no name was found.
 */
function useAreaCoords(areas: CityArea[], town: string, enabled: boolean) {
  const names = useMemo(
    () =>
      areas.map((a) => {
        const own = a.name.includes('&') ? [] : [a.name];
        return [...own, ...a.aliases.filter((x) => x.length > 3)].slice(0, 3);
      }),
    [areas],
  );
  // All first names first, then the second tries, so every area gets a pin as soon as possible.
  const lookups = useMemo(() => {
    const out: { key: string; name: string; town: string }[] = [];
    for (let i = 0; i < 3; i++) names.forEach((ns, n) => ns[i] && out.push({ key: `${areas[n].key}#${i}`, name: ns[i], town }));
    return out;
  }, [names, areas, town]);
  const found = usePlaceCoords(lookups, enabled);
  const out: Record<string, { lat: number; lng: number } | null | undefined> = {};
  areas.forEach((a, n) => {
    let result: { lat: number; lng: number } | null | undefined = null;
    for (let i = 0; i < names[n].length; i++) {
      const f = found[`${a.key}#${i}`];
      if (f) {
        result = f.at;
        break;
      }
      if (f === undefined) {
        result = undefined;
        break;
      }
    }
    out[a.key] = result;
  });
  return out;
}
