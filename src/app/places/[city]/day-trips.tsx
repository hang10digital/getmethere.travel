import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { CityMissing, cityStyles, PlaceRow, SubpageHead, useCity } from '@/components/city-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { filterPlaces, GETTING_THERE, gettingThere, INTERESTS, type Place } from '@/lib/discover';
import { geocode, type LatLng } from '@/lib/geocode';
import { formatDistanceValue, formatShortDistance } from '@/lib/prefs';

type Sort = 'added' | 'near' | 'az';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'added', label: 'Most added' },
  { value: 'near', label: 'Nearest' },
  { value: 'az', label: 'A to Z' },
];

type Far = 'near' | 'mid' | 'far';
const DISTANCES: { value: Far; label: string; max: number }[] = [
  { value: 'near', label: '', max: 60 },
  { value: 'mid', label: '', max: 150 },
  { value: 'far', label: 'Further', max: Infinity },
];
const distanceLabel = (d: { value: Far; label: string }) =>
  d.value === 'near' ? `Under ${formatShortDistance(60)}` : d.value === 'mid' ? `${formatDistanceValue(60).value} to ${formatShortDistance(150)}` : d.label;
const farOf = (km: number): Far => DISTANCES.find((d) => km < d.max)!.value;

function kmBetween(a: LatLng, b: LatLng) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** Straight-line distance from the city to each day trip, looked up on the map. Unknown until found. */
function useDistances(cityName: string | undefined, places: Place[]) {
  const [km, setKm] = useState<Record<string, number>>({});
  const key = places.map((p) => p.location).join('|');
  useEffect(() => {
    if (!cityName) return;
    let live = true;
    (async () => {
      const home = await geocode(cityName);
      if (!home) return;
      const out: Record<string, number> = {};
      for (const p of places) {
        const at = await geocode(p.location);
        const d = at ? kmBetween(home, at) : undefined;
        // A day trip further than this is probably a different place with the same name.
        if (d !== undefined && d < 400) out[p.location] = Math.round(d);
      }
      if (live) setKm(out);
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityName, key]);
  return km;
}

/** Every day out from a city, with filters for what it is, how people get there, and how far. */
export default function DayTripsScreen() {
  const { city, loading, error } = useCity();
  const [interest, setInterest] = useState<string>();
  const [how, setHow] = useState<string>();
  const [far, setFar] = useState<Far>();
  const [sort, setSort] = useState<Sort>('added');
  const km = useDistances(city?.name, city?.dayTrips ?? []);

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const all = city.dayTrips;
  const interests = INTERESTS.filter((i) => all.some((p) => i.subtypes.includes(p.subtype)));
  const ways = GETTING_THERE.map((g) => g.label).filter((w) => all.some((p) => gettingThere(p).includes(w)));
  const known = Object.keys(km).length > 0;
  const distances = DISTANCES.filter((d) => all.some((p) => km[p.location] !== undefined && farOf(km[p.location]) === d.value));

  let trips = filterPlaces(all, interest, sort === 'az' ? 'az' : 'added').filter(
    (p) => (!how || gettingThere(p).includes(how)) && (!far || (km[p.location] !== undefined && farOf(km[p.location]) === far)),
  );
  if (sort === 'near') trips = [...trips].sort((a, b) => (km[a.location] ?? 9999) - (km[b.location] ?? 9999));

  return (
    <Screen>
      <SubpageHead
        city={city}
        title={`Day trips from ${city.name}`}
        note={`Places travellers went for the day while staying in ${city.name}.`}
      />

      <View style={{ gap: Spacing.three }}>
        {interests.length > 1 && (
          <FilterRow>
            <Pill label="Any kind" selected={!interest} onPress={() => setInterest(undefined)} />
            {interests.map((i) => (
              <Pill key={i.label} label={i.label} selected={interest === i.label} onPress={() => setInterest(interest === i.label ? undefined : i.label)} />
            ))}
          </FilterRow>
        )}
        {ways.length > 0 && (
          <FilterRow>
            <Pill label="Any way there" selected={!how} onPress={() => setHow(undefined)} />
            {ways.map((w) => (
              <Pill key={w} label={w === 'Tour' ? 'On a tour' : `By ${w.toLowerCase()}`} selected={how === w} onPress={() => setHow(how === w ? undefined : w)} />
            ))}
          </FilterRow>
        )}
        {distances.length > 1 && (
          <FilterRow>
            <Pill label="Any distance" selected={!far} onPress={() => setFar(undefined)} />
            {distances.map((d) => (
              <Pill key={d.value} label={distanceLabel(d)} selected={far === d.value} onPress={() => setFar(far === d.value ? undefined : d.value)} />
            ))}
          </FilterRow>
        )}
        <View style={cityStyles.sorts}>
          {SORTS.filter((o) => o.value !== 'near' || known).map((o) => (
            <Pressable key={o.value} onPress={() => setSort(o.value)} hitSlop={6}>
              <ThemedText type="small" themeColor={sort === o.value ? 'text' : 'textSecondary'} style={sort === o.value ? { fontWeight: '600' } : undefined}>
                {o.label}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      {trips.length === 0 ? (
        <ThemedText themeColor="textSecondary">No day trips like that yet.</ThemedText>
      ) : (
        <View style={{ gap: Spacing.three }}>
          {trips.map((p) => (
            <PlaceRow key={p.key} place={p} extra={km[p.location] !== undefined ? `About ${formatShortDistance(km[p.location])} away` : undefined} />
          ))}
        </View>
      )}
    </Screen>
  );
}
