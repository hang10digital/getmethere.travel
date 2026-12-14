import { Link } from 'expo-router';
import { useMemo } from 'react';

import { useAdmin } from '@/components/admin-edit';
import { areasHref } from '@/components/area-ui';
import { CityMissing } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Accent } from '@/constants/theme';
import { areaInTitle, areaNamed, useAreaPlaces, useCityAreas, type CityArea } from '@/lib/areas';
import type { FeaturedPlace } from '@/lib/business';
import type { City } from '@/lib/discover';
import { usePlaceCoords } from '@/lib/place-coords';

import { useFeatured, type FeaturedSection } from './featured';

/**
 * A neighbourhood's View all pages (its stays, see & do, eat & drink and trips) show the city pages' lists
 * for just that area. This finds the area by its slug and the places in it (by name, then the map), the
 * same way its page does. With no `areaKey`, it's the whole city and nothing is looked up.
 */
export function useAreaScope(city: City | undefined, areaKey: string | undefined) {
  const admin = useAdmin();
  const areas = useCityAreas(city, { includeHidden: !!areaKey && admin });
  const area = areaKey ? areas.find((a) => a.key === areaKey) : undefined;
  const { places, stays, pending, where } = useAreaPlaces(city, areas, area);
  return { areas, area, places, stays, pending, where, missing: !!areaKey && !!city && !area };
}

/** "We don't know that part of San Diego", for an area link that no longer matches one. */
export function AreaMissing({ city, loading, error }: { city: City | undefined; loading: boolean; error: string | null }) {
  return (
    <>
      <CityMissing loading={loading} error={error} />
      {city ? (
        <ThemedText themeColor="textSecondary">
          We don&apos;t know that part of {city.name}.{' '}
          <Link href={areasHref(city.key)}>
            <ThemedText style={{ color: Accent }}>See its neighbourhoods</ThemedText>
          </Link>
        </ThemedText>
      ) : null}
    </>
  );
}

/** "Downtown & Gaslamp, San Diego": how an area is named in page titles, so searches for either find it. */
export const areaPlace = (area: CityArea, city: City) => `${area.name}, ${city.name}`;

/**
 * The paying businesses that take Featured slots on a neighbourhood's pages: only ones located in that
 * neighbourhood, in the same random order as the city page. Where a business is: a traveller's plan or its
 * own name already puts it there, else its listed address, else where the map says it is. With no area
 * (the whole city) it is every paying business for the section, as before. Featured slots never change
 * the order of the organic list; they are filled in around it (withFeatured).
 */
export function useAreaFeatured(city: City | undefined, scope: ReturnType<typeof useAreaScope>, section: FeaturedSection): FeaturedPlace[] {
  const all = useFeatured(city?.key, section);
  const { area, areas } = scope;
  const here = useMemo(() => new Set([...scope.places, ...scope.stays].map((p) => `${p.cityKey}/${p.key}`)), [scope.places, scope.stays]);
  const elsewhere = useMemo(
    () => new Set(areas.filter((a) => a.key !== area?.key).flatMap((a) => [...a.places, ...a.stays]).map((p) => `${p.cityKey}/${p.key}`)),
    [areas, area],
  );
  const named = (f: FeaturedPlace) => areaNamed(areas, f.location ?? undefined) ?? areaInTitle(areas, f.name);
  // Not placed by a plan or by name: ask the map, once per business.
  const unsure = useMemo(() => (area ? all.filter((f) => !here.has(f.key) && !elsewhere.has(f.key) && !named(f)) : []), [all, area, here, elsewhere]); // eslint-disable-line react-hooks/exhaustive-deps
  const where = usePlaceCoords(
    useMemo(() => unsure.map((f) => ({ key: f.key, name: f.name, town: f.location ?? city?.name ?? '' })), [unsure, city]),
    !!area,
  );
  if (!area) return all;
  return all.filter((f) => {
    if (here.has(f.key)) return true;
    if (elsewhere.has(f.key)) return false;
    const n = named(f);
    if (n) return n.key === area.key;
    const names = where[f.key]?.areas ?? (where[f.key]?.area ? [where[f.key]!.area!] : []);
    for (const x of names) {
      const a = areaNamed(areas, x);
      if (a) return a.key === area.key;
    }
    return false;
  });
}
