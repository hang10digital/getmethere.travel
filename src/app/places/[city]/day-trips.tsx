import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { CityMissing, SubpageHead, ThingCard, useCity } from '@/components/city-ui';
import { FilterBar, MultiSelect } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { filterPlaces, GETTING_THERE, gettingThere, placeKeyOf, type Place } from '@/lib/discover';
import { geocode, type LatLng } from '@/lib/geocode';
import { placeTickets, ticketRank } from '@/lib/place-booking';
import { getPrefs, usePrefs } from '@/lib/prefs';
import { kindOf } from '@/lib/thing-kinds';

type Sort = 'picked' | 'added' | 'near' | 'az';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'picked', label: 'Recommended' },
  { value: 'added', label: 'In most trips' },
  { value: 'near', label: 'Nearest' },
  { value: 'az', label: 'A to Z' },
];

/** Round distance bands in the reader's unit: under 30 mi / 30–60 mi / 60+ mi, or 50 / 100 km. */
type Far = 'near' | 'mid' | 'far';
const BANDS = { mi: [30, 60], km: [50, 100] } as const;
const MI = 1.609344;
function bandsKm() {
  const unit = getPrefs().distance;
  const [a, b] = BANDS[unit];
  const k = unit === 'mi' ? MI : 1;
  return { unit, a, b, aKm: a * k, bKm: b * k };
}
function farOf(km: number): Far {
  const { aKm, bKm } = bandsKm();
  return km < aKm ? 'near' : km < bKm ? 'mid' : 'far';
}
function farLabel(f: Far) {
  const { unit, a, b } = bandsKm();
  return f === 'near' ? `Under ${a} ${unit}` : f === 'mid' ? `${a}–${b} ${unit}` : `${b}+ ${unit}`;
}

/** What kind of day out: the same kinds as See & do, with wine country named (wineries aren't a sight). */
function dayKind(p: Place): string {
  if (/\b(winer(y|ies)|vineyards?|wine country|wine tasting)\b/i.test(`${p.title} ${p.tips.map((t) => t.text).join(' ')}`)) return 'Wine country';
  const k = kindOf(p);
  return k.value === 'tours' ? 'Day out' : k.label;
}

/**
 * How long to give it: a hike, beach, viewpoint or garden close by is half a day; zoos, theme parks,
 * wine country and anything over an hour's drive take the day.
 */
type Length = 'half' | 'full';
function lengthOf(p: Place, km: number | undefined): Length {
  if (km !== undefined && km >= 80) return 'full';
  return ['hikes', 'beaches', 'views', 'parks'].includes(kindOf(p).value) && dayKind(p) !== 'Wine country' ? 'half' : 'full';
}
const LENGTH_LABEL: Record<Length, string> = { half: 'Half day', full: 'Full day' };

/** A rough drive: the straight line plus a quarter for the roads, at highway speed (about a minute a km). */
function driveTime(km: number) {
  const min = Math.max(10, Math.round((km * 1.25 * 60) / 75 / 5) * 5);
  if (min < 60) return `${min} min drive`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h} h${m ? ` ${m} min` : ''} drive`;
}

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

const ticketsOf = (p: Place) => placeTickets({ placeKey: placeKeyOf(p.title, p.location) });

/**
 * Every day out from a city, laid out like See & do: one filter bar (kind, distance, how long, getting
 * there) with a sort menu, then a grid of photo cards. Each card says what it is, where, how long to give
 * it and the drive; ones you can book tickets for come first.
 */
export default function DayTripsScreen() {
  usePrefs(); // Distances follow the reader's miles/km.
  const { city, loading, error } = useCity();
  const [kinds, setKinds] = useState<string[]>([]);
  const [fars, setFars] = useState<Far[]>([]);
  const [lengths, setLengths] = useState<Length[]>([]);
  const [ways, setWays] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('picked');
  const km = useDistances(city?.name, city?.dayTrips ?? []);

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const all = city.dayTrips;
  const kmOf = (p: Place) => km[p.location];
  const count = <V,>(of: (p: Place) => V | undefined, v: V) => all.filter((p) => of(p) === v).length;
  const hint = (n: number) => `${n} ${n === 1 ? 'day trip' : 'day trips'}`;

  const kindOptions = [...new Set(all.map(dayKind))].map((k) => ({ value: k, label: k, hint: hint(count(dayKind, k)) })).sort((a, b) => count(dayKind, b.value) - count(dayKind, a.value));
  const farOfPlace = (p: Place) => (kmOf(p) !== undefined ? farOf(kmOf(p)!) : undefined);
  const farOptions = (['near', 'mid', 'far'] as Far[]).filter((f) => count(farOfPlace, f) > 0).map((f) => ({ value: f, label: farLabel(f), hint: hint(count(farOfPlace, f)) }));
  const lengthOfPlace = (p: Place) => lengthOf(p, kmOf(p));
  const lengthOptions = (['half', 'full'] as Length[]).filter((l) => count(lengthOfPlace, l) > 0).map((l) => ({ value: l, label: LENGTH_LABEL[l], hint: hint(count(lengthOfPlace, l)) }));
  const wayOptions = GETTING_THERE.map((g) => g.label)
    .filter((w) => all.some((p) => gettingThere(p).includes(w)))
    .map((w) => ({ value: w, label: w === 'Tour' ? 'On a tour' : `By ${w.toLowerCase()}`, hint: hint(all.filter((p) => gettingThere(p).includes(w)).length) }));

  let trips = filterPlaces(all, undefined, sort === 'az' ? 'az' : 'added').filter(
    (p) =>
      (!kinds.length || kinds.includes(dayKind(p))) &&
      (!fars.length || fars.includes(farOfPlace(p)!)) &&
      (!lengths.length || lengths.includes(lengthOfPlace(p))) &&
      (!ways.length || ways.some((w) => gettingThere(p).includes(w))),
  );
  if (sort === 'near') trips = [...trips].sort((a, b) => (kmOf(a) ?? 9999) - (kmOf(b) ?? 9999));
  if (sort === 'picked') trips = [...trips].sort((a, b) => ticketRank(ticketsOf(b)) - ticketRank(ticketsOf(a)));
  const filtered = kinds.length + fars.length + lengths.length + ways.length > 0;
  const clear = () => {
    setKinds([]);
    setFars([]);
    setLengths([]);
    setWays([]);
  };

  return (
    <Screen>
      <SubpageHead city={city} title={`Day trips from ${city.name}`} note={`Places travellers went for the day while staying in ${city.name}.`} />

      <View style={{ zIndex: 5 }}>
        <FilterBar
          count={trips.length}
          noun={['day trip', 'day trips']}
          onClear={filtered ? clear : undefined}
          sorts={SORTS.filter((o) => o.value !== 'near' || Object.keys(km).length > 0)}
          sort={sort}
          onSort={setSort}>
          {kindOptions.length > 1 ? <MultiSelect label="Kind" values={kinds} options={kindOptions} onChange={setKinds} /> : null}
          {farOptions.length > 1 ? <MultiSelect label="Distance" values={fars} options={farOptions} onChange={setFars} /> : null}
          {lengthOptions.length > 1 ? <MultiSelect label="How long" values={lengths} options={lengthOptions} onChange={setLengths} /> : null}
          {wayOptions.length > 1 ? <MultiSelect label="Getting there" values={ways} options={wayOptions} onChange={setWays} /> : null}
        </FilterBar>
      </View>

      {trips.length === 0 ? (
        <ThemedText themeColor="textSecondary">No day trips like that yet.</ThemedText>
      ) : (
        <Grid minWidth={260} max={3} rowGap={Spacing.four}>
          {trips.map((p) => {
            const d = kmOf(p);
            const length = lengthOfPlace(p);
            const t = ticketsOf(p);
            return (
              <ThingCard
                key={p.key}
                // The icon row's clock says "Give it a full day"; a half day shows no clock.
                place={{ ...p, timeOfDay: length === 'full' ? 'full day' : undefined }}
                kicker={[dayKind(p), p.location].join(' · ')}
                meta={[LENGTH_LABEL[length], d !== undefined ? driveTime(d) : undefined].filter(Boolean).join(' · ')}
                book={t ? { label: t.label, url: t.url, source: 'city' } : undefined}
              />
            );
          })}
        </Grid>
      )}
    </Screen>
  );
}
