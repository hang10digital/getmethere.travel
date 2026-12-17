import { Link, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { localCities } from '@/lib/api';
import type { CityArea } from '@/lib/areas';
import { cityKeyOf, citySlug, type City } from '@/lib/discover';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';

import { areaPageHref } from '@/lib/page-links';
import { ThemedText } from './themed-text';

/**
 * Below this many people a number isn't shown at all: small counts say little, look thin, and get
 * closer to pointing at someone. The database applies the same floor (city_community_stats), so a
 * low count never leaves the server.
 */
export const COMMUNITY_FLOOR = 10;
/** A city's rank is only worth saying near the top. */
const RANK_SHOWN = 20;

export type CityCommunityStats = {
  /** People (trip owners and members who were going) on trips here that have ended. */
  visited: number | null;
  /** People on trips here that haven't started yet. */
  planning: number | null;
  /** Members whose home city is this one. */
  locals: number | null;
  /** Where the city ranks by `visited` among every city on getmethere. */
  rank: number | null;
};

const floor = (n: number) => (n >= COMMUNITY_FLOOR ? n : null);

/** Without the live database (demo mode): the same counts from the public trips in the app. */
function localStats(cityKey: string, users: { id: string; homeCity?: string }[]): CityCommunityStats {
  const today = new Date().toISOString().slice(0, 10);
  const visitedBy = new Map<string, number>();
  let planning = 0;
  for (const c of localCities()) {
    const been = new Set<string>();
    const going = new Set<string>();
    for (const t of c.trips) {
      if (!t.startDate) continue;
      const people = [t.ownerId, ...t.memberIds];
      for (const p of people) ((t.endDate ?? t.startDate) < today ? been : t.startDate >= today ? going : been).add(p);
    }
    visitedBy.set(c.key, been.size);
    if (c.key === cityKey) planning = going.size;
  }
  const visited = visitedBy.get(cityKey) ?? 0;
  const rank = 1 + [...visitedBy.values()].filter((n) => n > visited).length;
  return {
    visited: floor(visited),
    planning: floor(planning),
    locals: floor(users.filter((u) => cityKeyOf(u.homeCity) === cityKey).length),
    rank: visited >= COMMUNITY_FLOOR && rank <= RANK_SHOWN ? rank : null,
  };
}

const cache = new Map<string, Promise<CityCommunityStats | null>>();

function loadStats(cityKey: string): Promise<CityCommunityStats | null> {
  if (!supabase) return Promise.resolve(null);
  let p = cache.get(cityKey);
  if (!p) {
    p = Promise.resolve(supabase.rpc('city_community_stats', { p_city: cityKey })).then(
      ({ data, error }) => {
        // Quietly nothing until city-community.sql has been run.
        const r = !error && Array.isArray(data) ? (data[0] as Record<string, number | null> | undefined) : undefined;
        if (!r) return null;
        return { visited: r.visited ?? null, planning: r.planning ?? null, locals: r.locals ?? null, rank: r.visit_rank != null && r.visit_rank <= RANK_SHOWN ? r.visit_rank : null };
      },
      () => null,
    );
    cache.set(cityKey, p);
    setTimeout(() => cache.delete(cityKey), 10 * 60 * 1000);
  }
  return p;
}

/** How many getmethere members have been to a city, are planning to go, and live there, and its rank. */
export function useCityCommunity(city: Pick<City, 'key'>): CityCommunityStats | null {
  const users = useStore((s) => s.users);
  const [live, setLive] = useState<CityCommunityStats | null>(null);
  useEffect(() => {
    let on = true;
    void loadStats(city.key).then((s) => on && setLive(s));
    return () => {
      on = false;
    };
  }, [city.key]);
  if (!supabase) return localStats(city.key, users);
  return live;
}

const fmt = (n: number) => n.toLocaleString();

type Stat = { value: string; label: string };

function StatsStrip({ title, items, link }: { title: string; items: Stat[]; link?: { href: Href | string; label: string } }) {
  const theme = useTheme();
  if (!items.length) return null;
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.title}>
        {title}
      </ThemedText>
      <View style={styles.row}>
        {items.map((it) => (
          <View key={it.label} style={styles.stat}>
            <ThemedText style={styles.value}>{it.value}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {it.label}
            </ThemedText>
          </View>
        ))}
      </View>
      {link ? (
        <Link href={link.href as Href}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            {link.label} →
          </ThemedText>
        </Link>
      ) : null}
    </View>
  );
}

/**
 * "San Diego on getmethere": a small strip of our own numbers (been, planning, locals, rank), each shown
 * only when it clears the floor. Nothing at all when none do.
 */
export function CityCommunity({ city }: { city: Pick<City, 'key' | 'name'> }) {
  const stats = useCityCommunity(city);
  if (!stats) return null;
  const items: Stat[] = [];
  if (stats.visited != null) items.push({ value: fmt(stats.visited), label: 'getmethere travellers have been' });
  if (stats.planning != null) items.push({ value: fmt(stats.planning), label: 'are planning a trip here' });
  if (stats.locals != null) items.push({ value: fmt(stats.locals), label: `members call ${city.name} home` });
  if (stats.rank != null) items.push({ value: `#${stats.rank}`, label: 'most visited city on getmethere' });
  return (
    <StatsStrip
      title={`${city.name} on getmethere`}
      items={items}
      link={stats.visited != null ? { href: `/places/${citySlug(city.key)}/people`, label: "See who's been" } : undefined}
    />
  );
}

/**
 * People on a set of public trips who have been (the trip has ended) and who are going (it hasn't started):
 * owners and everyone on the trip.
 */
function peopleOn(trips: CityArea['trips'], today: string) {
  const been = new Set<string>();
  const going = new Set<string>();
  for (const t of trips) {
    if (!t.startDate) continue;
    for (const p of [t.ownerId, ...t.memberIds]) {
      if ((t.endDate ?? t.startDate) < today) been.add(p);
      else if (t.startDate > today) going.add(p);
    }
  }
  return { been: been.size, going: going.size };
}

/**
 * The same strip for a neighbourhood, from the public trips that spent time there (the city's people
 * page lists them anyway): been, planning, and its rank among the city's neighbourhoods. Same floor.
 */
export function AreaCommunity({ area, areas, cityName }: { area: CityArea; areas: CityArea[]; cityName: string }) {
  const today = new Date().toISOString().slice(0, 10);
  const counts = areas.filter((a) => !a.hidden).map((a) => ({ key: a.key, ...peopleOn(a.trips, today) }));
  const mine = counts.find((c) => c.key === area.key) ?? peopleOn(area.trips, today);
  const items: Stat[] = [];
  if (mine.been >= COMMUNITY_FLOOR) items.push({ value: fmt(mine.been), label: `getmethere travellers have spent time here` });
  if (mine.going >= COMMUNITY_FLOOR) items.push({ value: fmt(mine.going), label: 'are planning to go' });
  const rank = 1 + counts.filter((c) => c.been > mine.been).length;
  if (mine.been >= COMMUNITY_FLOOR && rank <= 10) items.push({ value: `#${rank}`, label: `most visited neighbourhood in ${cityName}` });
  return <StatsStrip title={`${area.name} on getmethere`} items={items} link={items.length ? { href: areaPageHref(area, 'trips'), label: 'See their trips' } : undefined} />;
}

const styles = StyleSheet.create({
  box: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: Spacing.three, gap: Spacing.three, marginTop: Spacing.two },
  title: { fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.five, rowGap: Spacing.three },
  stat: { minWidth: 130, flexBasis: 130, flexGrow: 1, gap: 2 },
  value: { fontSize: 28, lineHeight: 32, fontWeight: '800' },
});
