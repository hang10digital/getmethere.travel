import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { CityMissing, SubpageHead, useCity } from '@/components/city-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { ListCard, newListHref, useCityLists } from '@/components/list-ui';
import { CardGrid, placeHeart } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCityAreas } from '@/lib/areas';

/** Every list for a city, filterable by the neighbourhood its places are in. */
export default function CityListsScreen() {
  const { city, loading, error } = useCity();
  const { lists } = useCityLists(city?.key);
  const areas = useCityAreas(city);
  // ?area=<slug> from a neighbourhood page's View all.
  const params = useLocalSearchParams<{ area?: string }>();
  const [area, setArea] = useState<string | undefined>(params.area);

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  // Each neighbourhood's place keys, to match lists that include any of them.
  const keysOf = new Map(areas.map((a) => [a.key, new Set([...a.places, ...a.stays].map((p) => placeHeart(p).key))]));
  const inArea = (key: string) => lists.filter((l) => l.items.some((i) => keysOf.get(key)?.has(i.placeKey)));
  const withLists = areas.filter((a) => inArea(a.key).length > 0);
  const shown = area ? inArea(area) : lists;

  return (
    <Screen>
      <SubpageHead city={city} title={`Lists for ${city.name}`} note="Favourite spots, ranked and explained by travellers and locals." />
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <Link href={newListHref(city.key)}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            ＋ Make a list
          </ThemedText>
        </Link>
      </View>
      {withLists.length > 0 && (
        <FilterRow>
          <Pill label="Whole city" selected={!area} onPress={() => setArea(undefined)} />
          {withLists.map((a) => (
            <Pill key={a.key} label={a.name} selected={area === a.key} onPress={() => setArea(area === a.key ? undefined : a.key)} />
          ))}
        </FilterRow>
      )}
      {shown.length ? (
        <CardGrid>
          {shown.map((l) => (
            <ListCard key={l.id} list={l} />
          ))}
        </CardGrid>
      ) : (
        <View style={{ gap: Spacing.two }}>
          <ThemedText themeColor="textSecondary">{loading ? 'Loading lists…' : `No lists for ${city.name} yet. Make the first one.`}</ThemedText>
        </View>
      )}
    </Screen>
  );
}
