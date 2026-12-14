import { Spacing } from '@/constants/theme';
import { citySlug, cityKeyOf, type City } from '@/lib/discover';
import { selectUser, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

import { PersonRow } from './person-row';
import { Grid } from './ui';

/** The page listing everyone who's shared a trip through a city. */
export const peopleHref = (c: Pick<City, 'key'>) => `/places/${citySlug(c.key)}/people` as const;

/**
 * Travellers with public trips in a city (trip owners only: people added to someone's trip didn't choose to
 * be shown). Whoever went most first; then locals and visitors mixed, so it isn't all one or the other.
 * `note` is each person's grey line: "Lives in San Diego · 4 trips here", "From Seattle · Went Jun 2026".
 */
export function useCityPeople(city: City) {
  const byOwner = new Map<string, { trips: number; last?: string }>();
  for (const t of city.trips) {
    const o = byOwner.get(t.ownerId) ?? { trips: 0 };
    o.trips++;
    if (t.startDate && (!o.last || t.startDate > o.last)) o.last = t.startDate;
    byOwner.set(t.ownerId, o);
  }
  const ids = [...byOwner.keys()];
  const users = useStore((s) => ids.map((id) => selectUser(id)(s)).filter((u): u is NonNullable<typeof u> => !!u), ids.join('|'));
  const local = (homeCity?: string) => !!homeCity && cityKeyOf(homeCity) === city.key;
  const ranked = [...users].sort((a, b) => byOwner.get(b.id)!.trips - byOwner.get(a.id)!.trips);
  const locals = ranked.filter((u) => local(u.homeCity));
  const visitors = ranked.filter((u) => !local(u.homeCity));
  const people: User[] = [];
  while (locals.length || visitors.length) {
    const next = visitors.length && (!locals.length || people.length % 2 === 1) ? visitors.shift()! : locals.shift()!;
    people.push(next);
  }
  const note = (u: User) => {
    const o = byOwner.get(u.id)!;
    const when = o.last ? new Date(`${o.last}T00:00:00`).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : undefined;
    return [local(u.homeCity) ? `Lives in ${city.name}` : u.homeCity ? `From ${u.homeCity}` : undefined, o.trips > 1 ? `${o.trips} trips here` : when ? `Went ${when}` : undefined]
      .filter(Boolean)
      .join(' · ');
  };
  const isLocal = (u: User) => local(u.homeCity);
  return { people, note, isLocal };
}

/** People in rows of up to three, each with Follow. */
export function PeopleGrid({ people, note }: { people: User[]; note: (u: User) => string }) {
  return (
    <Grid minWidth={300} max={3} gap={Spacing.five} rowGap={0}>
      {people.map((u) => (
        <PersonRow key={u.id} person={u} note={note(u)} />
      ))}
    </Grid>
  );
}
