import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { CityMissing, SubpageHead, useCity } from '@/components/city-ui';
import { EventCard } from '@/components/event-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { EVENT_KINDS, MONTHS_SHORT, occurrences, todayIso, useCityEvents, type CityEvent, type Occurrence } from '@/lib/city-events';
import { MONTH_ORDER } from '@/lib/explore';
import { usePageMeta } from '@/lib/page-meta';

/** One event's edition in a month of the coming year. */
type Slot = { event: CityEvent; occurrence: Occurrence };

/**
 * Every signature event in a city (/places/<city>/events), by month for the coming year, with a month
 * picker for "what's on when we go", and kind and free filters.
 */
export default function CityEventsScreen() {
  const { city, loading, error } = useCity();
  const { events, loading: loadingEvents } = useCityEvents(city?.key);
  // ?month=7 opens on July (the guide's month-by-month row links here).
  const { month: monthParam } = useLocalSearchParams<{ month?: string }>();
  const [month, setMonth] = useState<number | undefined>(() => {
    const m = Number(monthParam);
    return m >= 1 && m <= 12 ? m : undefined;
  });
  const [kind, setKind] = useState<string>();
  const [free, setFree] = useState(false);
  usePageMeta(city ? { title: `Events in ${city.name}`, description: `Festivals, parades and the big days ${city.name} is known for, month by month.` } : null);

  const today = todayIso();
  // The coming 12 months, starting with this one.
  const months = useMemo(() => {
    const [y, m] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))];
    return Array.from({ length: 12 }, (_, i) => {
      const mm = ((m - 1 + i) % 12) + 1;
      const yy = y + Math.floor((m - 1 + i) / 12);
      return { month: mm, year: yy, key: `${yy}-${String(mm).padStart(2, '0')}` };
    });
  }, [today]);

  // Each month's events: an event shows in every month it runs in (whale season in Dec, Jan, Feb and Mar).
  const byMonth = useMemo(() => {
    const out = new Map<string, Slot[]>();
    const end = `${months[11].key}-31`;
    for (const e of events) {
      if (kind && e.kind !== kind) continue;
      if (free && e.cost !== 'free' && e.cost !== 'mixed') continue;
      for (const o of occurrences(e, today)) {
        if (o.end < today || o.start > end) continue;
        for (const m of months) {
          const [first, last] = [`${m.key}-01`, `${m.key}-31`];
          if (o.start <= last && o.end >= first) {
            const list = out.get(m.key) ?? [];
            if (!list.some((s) => s.event.id === e.id)) list.push({ event: e, occurrence: o });
            out.set(m.key, list);
          }
        }
      }
    }
    // Starting that month first, then the bigger draw; long seasons already under way go last.
    for (const [key, list] of out) {
      list.sort((a, b) => {
        const started = (s: Slot) => (s.occurrence.start < `${key}-01` ? 1 : 0);
        return started(a) - started(b) || a.occurrence.start.localeCompare(b.occurrence.start) || b.event.fame - a.event.fame;
      });
    }
    return out;
  }, [events, kind, free, months, today]);

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const kinds = EVENT_KINDS.filter((k) => events.some((e) => e.kind === k.value));
  const shown = months.filter((m) => (!month || m.month === month) && (byMonth.get(m.key)?.length ?? 0) > 0);

  return (
    <Screen>
      <SubpageHead
        city={city}
        title={`Events in ${city.name}`}
        note={`The festivals, parades and big days ${city.name} is known for. Dates follow each event's usual pattern until they're announced, so check the official site before you book.`}
      />
      <View style={{ gap: Spacing.two }}>
        <FilterRow>
          <Pill label="Any month" selected={!month} onPress={() => setMonth(undefined)} />
          {months.map((m) => (
            <Pill key={m.key} label={MONTHS_SHORT[m.month - 1]} selected={month === m.month} onPress={() => setMonth(month === m.month ? undefined : m.month)} />
          ))}
        </FilterRow>
        {kinds.length > 1 && (
          <FilterRow>
            <Pill label="Free to go" selected={free} onPress={() => setFree(!free)} />
            {kinds.map((k) => (
              <Pill key={k.value} label={`${k.icon} ${k.label}`} selected={kind === k.value} onPress={() => setKind(kind === k.value ? undefined : k.value)} />
            ))}
          </FilterRow>
        )}
      </View>

      {shown.map((m) => (
        <View key={m.key} style={{ gap: Spacing.three, marginTop: Spacing.two }}>
          <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
            {MONTH_ORDER[m.month - 1]}
            {m.year !== Number(today.slice(0, 4)) ? ` ${m.year}` : ''}
          </ThemedText>
          <CardGrid>
            {byMonth.get(m.key)!.map((s) => (
              <EventCard key={s.event.id} event={s.event} cityName={city.name} occurrence={s.occurrence} />
            ))}
          </CardGrid>
        </View>
      ))}

      {!shown.length && !loadingEvents ? (
        <ThemedText themeColor="textSecondary">
          {events.length
            ? `Nothing on our list${month ? ` in ${MONTH_ORDER[month - 1]}` : ''} with those filters. Try another month or clear a filter.`
            : `We haven't added ${city.name}'s events yet.`}
        </ThemedText>
      ) : null}
    </Screen>
  );
}
