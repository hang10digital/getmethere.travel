import { useState } from 'react';
import { View } from 'react-native';

import { AdminEditButton } from '@/components/admin-edit';
import { AreaEditor, NeighbourhoodCard } from '@/components/area-ui';
import { CityMissing, SubpageHead, useCity } from '@/components/city-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { AREA_TAGS, useCityAreas, type AreaTag } from '@/lib/areas';

/** Every neighbourhood of a city, with a "good for" filter, to help pick where to spend time or stay. */
export default function AreasScreen() {
  const { city, loading, error } = useCity();
  const areas = useCityAreas(city);
  const [tag, setTag] = useState<AreaTag>();
  const [adding, setAdding] = useState(false);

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
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <AdminEditButton label="Add neighbourhood" onPress={() => setAdding(true)} />
      </View>
      {tags.length > 1 && (
        <FilterRow>
          <Pill label="Any" selected={!tag} onPress={() => setTag(undefined)} />
          {tags.map((t) => (
            <Pill key={t} label={t} selected={tag === t} onPress={() => setTag(tag === t ? undefined : t)} />
          ))}
        </FilterRow>
      )}
      {shown.length ? (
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
