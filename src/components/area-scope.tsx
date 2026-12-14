import { Link } from 'expo-router';

import { useAdmin } from '@/components/admin-edit';
import { areasHref } from '@/components/area-ui';
import { CityMissing } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Accent } from '@/constants/theme';
import { useAreaPlaces, useCityAreas, type CityArea } from '@/lib/areas';
import type { City } from '@/lib/discover';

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
