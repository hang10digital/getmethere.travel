import { useState } from 'react';

import { CityMissing, SubpageHead, useCity } from '@/components/city-ui';
import { PeopleGrid, useCityPeople } from '@/components/city-people';
import { FilterRow, Pill } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { usePageTitle } from '@/lib/nav-trail';
import type { City } from '@/lib/discover';

/** Everyone who's shared a trip through a city, locals and visitors, with Follow (the city page shows six). */
export default function CityPeopleScreen() {
  const { city, loading, error } = useCity();
  usePageTitle(city ? `Who's visited ${city.name}` : undefined);
  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }
  return <People city={city} />;
}

function People({ city }: { city: City }) {
  const { people, note, isLocal } = useCityPeople(city);
  const [who, setWho] = useState<'all' | 'locals' | 'visitors'>('all');
  const locals = people.filter(isLocal);
  const shown = who === 'locals' ? locals : who === 'visitors' ? people.filter((u) => !isLocal(u)) : people;
  return (
    <Screen>
      <SubpageHead city={city} title={`Who's visited ${city.name}`} note="Travellers who shared their trips here. Follow them to see where they go next." />
      {locals.length > 0 && locals.length < people.length ? (
        <FilterRow>
          <Pill label={`Everyone ${people.length}`} selected={who === 'all'} onPress={() => setWho('all')} />
          <Pill label={`Locals ${locals.length}`} selected={who === 'locals'} onPress={() => setWho('locals')} />
          <Pill label={`Visitors ${people.length - locals.length}`} selected={who === 'visitors'} onPress={() => setWho('visitors')} />
        </FilterRow>
      ) : null}
      {shown.length ? (
        <PeopleGrid people={shown} note={note} />
      ) : (
        <ThemedText themeColor="textSecondary">No one has shared a trip through {city.name} yet.</ThemedText>
      )}
    </Screen>
  );
}
