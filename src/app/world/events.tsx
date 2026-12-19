import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AiAnswer, AiPicksHead, AiSearchBar, useAiSearch } from '@/components/ai-search';
import { CitySection } from '@/components/city-ui';
import { EventCard, eventPlaceLabel } from '@/components/event-ui';
import { FilterBar, MultiSelect, SearchBox, SearchDrop } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { Shelf } from '@/components/shelf';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { WorldTabs } from '@/components/world-tabs';
import {
  EVENT_KINDS,
  EVENT_SIZES,
  eventKind,
  eventSize,
  inMonth,
  nextDatesLabel,
  nextOccurrence,
  OCCASIONS,
  todayIso,
  upcoming,
  useAllEvents,
  type CityEvent,
} from '@/lib/city-events';
import { COUNTRIES, flag } from '@/lib/countries';
import { AI_JUDGE_MAX, type AiField } from '@/lib/discover-ai';
import { MONTH_ORDER } from '@/lib/explore';
import { nameTier } from '@/lib/name-rank';
import { usePageMeta } from '@/lib/page-meta';
import type { Continent } from '@/lib/places';
import { LookGroup } from '@/components/look-group';

const CONTINENTS: Continent[] = ['Europe', 'Asia', 'North America', 'South America', 'Africa', 'Oceania'];
const CONTINENT_OF = new Map(COUNTRIES.map((c) => [c.code, c.continent]));
const COUNTRY_NAME = new Map(COUNTRIES.map((c) => [c.code, c.name]));
const continentOf = (e: CityEvent) => (e.country ? CONTINENT_OF.get(e.country) : undefined);

type Sort = 'soon' | 'big' | 'az';
type Filters = { query: string; size: string[]; month: string[]; continent: string[]; kind: string[]; occasion: string[]; country: string[] };
/** The page opens on the world's biggest; the Size filter widens it to each city's own events. */
const START: Filters = { query: '', size: ['world'], month: [], continent: [], kind: [], occasion: [], country: [] };
const KEYS = ['month', 'continent', 'kind', 'occasion', 'country'] as const;
const SORTS: { value: Sort; label: string }[] = [
  { value: 'soon', label: 'Coming up' },
  { value: 'big', label: 'Biggest first' },
  { value: 'az', label: 'A to Z' },
];
const opts = (values: readonly string[]) => values.map((v) => ({ value: v, label: v }));

/**
 * Explore → Events: every checked event we have, the world list (Mardi Gras, Rio Carnival, Lunar New Year,
 * Holi, Oktoberfest...) and each city's own (San Diego's 51), in one place. It opens on the world's biggest;
 * the Size filter widens it to big city events, local highlights and smaller favourites. Occasions (New Year's
 * Eve, Christmas markets, carnival...) group the same moment across cities as rows. Coming up first, with
 * month, continent, country, kind and occasion filters, and the ✨ Ask AI switch, which sets the same filters
 * and keeps the events that really fit.
 */
export default function WorldEventsScreen() {
  usePageMeta({ title: 'The world’s biggest events', description: 'Carnivals, festivals, holidays and seasons worth planning a trip around, with their next dates.' });
  const { events, loading } = useAllEvents();
  // ?country=BR (from a country page) opens on that country's events, every size.
  const { country: countryParam } = useLocalSearchParams<{ country?: string }>();
  const [filters, setFilters] = useState<Filters>(() => {
    const code = String(countryParam ?? '').toUpperCase();
    return COUNTRY_NAME.has(code) ? { ...START, size: [], country: [code] } : START;
  });
  const [sort, setSort] = useState<Sort>('soon');
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }));
  const today = todayIso();

  /** The events that pass these filters, sorted. Used by the page and by the AI's relevance check. */
  const apply = (f: Filters, s: Sort): CityEvent[] => {
    const q = f.query.trim().toLowerCase();
    const months = f.month.map((m) => MONTH_ORDER.indexOf(m) + 1).filter((m) => m > 0);
    const list = events.filter((e) => {
      if (!nextOccurrence(e, today)) return false; // past, and the next edition isn't announced yet
      if (f.size.length && !f.size.includes(eventSize(e))) return false;
      if (q && ![e.name, e.cityName ?? e.cityKey, COUNTRY_NAME.get(e.country ?? '') ?? '', e.location ?? ''].some((x) => x.toLowerCase().includes(q))) return false;
      if (f.continent.length && !f.continent.includes(continentOf(e) ?? '')) return false;
      if (f.country.length && !f.country.includes(e.country ?? '')) return false;
      if (f.kind.length && !f.kind.includes(e.kind)) return false;
      if (f.occasion.length && !f.occasion.includes(e.occasion ?? '')) return false;
      if (months.length && !months.some((m) => inMonth(e, m, today))) return false;
      return true;
    });
    const rank = (e: CityEvent) => (e.world ? 4 : e.fame);
    const sorted =
      s === 'az'
        ? [...list].sort((a, b) => a.name.localeCompare(b.name))
        : s === 'big'
          ? upcoming(list, list.length, today).sort((a, b) => rank(b) - rank(a))
          : upcoming(list, list.length, today);
    if (!q) return sorted;
    // Events named for the search, or in a city or country of that name, before events found only by their venue.
    const named = (e: CityEvent) =>
      [e.name, e.cityName ?? e.cityKey, COUNTRY_NAME.get(e.country ?? '') ?? ''].some((x) => nameTier(x, q) < 4);
    return [...sorted.filter(named), ...sorted.filter((e) => !named(e))];
  };
  const shown = apply(filters, sort);

  const isStart = !filters.query.trim() && filters.size.join() === 'world' && KEYS.every((k) => !filters[k].length);
  const filtered = !isStart;
  const anyOn = !!filters.query.trim() || !!filters.size.length || KEYS.some((k) => filters[k].length);
  const kinds = EVENT_KINDS.filter((k) => events.some((e) => e.kind === k.value));
  const occasions = OCCASIONS.filter((o) => events.some((e) => e.occasion === o.value));
  const countries = [...new Set(events.map((e) => e.country).filter(Boolean) as string[])].sort((a, b) => (COUNTRY_NAME.get(a) ?? a).localeCompare(COUNTRY_NAME.get(b) ?? b));
  const countryOptions = countries.map((c) => ({ value: c, label: `${flag(c)} ${COUNTRY_NAME.get(c) ?? c}` }));
  const sizeOptions = EVENT_SIZES.map((s) => ({ value: s.value, label: s.label, hint: s.hint }));

  // ✨ AI search: the question becomes these same filters, then a stronger model keeps the events that fit.
  const aiFields: AiField[] = [
    { key: 'query', label: 'Event, city or country name', kind: 'text', hint: 'Only for a name the traveller typed; leave empty otherwise', get: () => filters.query, set: (v) => set('query', v) },
    { key: 'size', label: 'Size', kind: 'multi', options: sizeOptions.map(({ value, label, hint }) => ({ value, label: `${label} (${hint})` })), hint: "Keep the world's biggest unless they ask for local or smaller events or name a city", get: () => filters.size, set: (v) => set('size', v) },
    { key: 'month', label: 'Month', kind: 'multi', options: opts(MONTH_ORDER), hint: 'Months it is on (any of)', get: () => filters.month, set: (v) => set('month', v) },
    { key: 'continent', label: 'Continent', kind: 'multi', options: opts(CONTINENTS), get: () => filters.continent, set: (v) => set('continent', v) },
    { key: 'country', label: 'Country', kind: 'multi', options: countryOptions, get: () => filters.country, set: (v) => set('country', v) },
    { key: 'kind', label: 'Kind', kind: 'multi', options: kinds.map((k) => ({ value: k.value, label: k.label })), get: () => filters.kind, set: (v) => set('kind', v) },
    { key: 'occasion', label: 'Occasion', kind: 'multi', options: occasions.map((o) => ({ value: o.value, label: o.label })), hint: 'The same moment in many cities', get: () => filters.occasion, set: (v) => set('occasion', v) },
  ];
  const describe = (e: CityEvent) =>
    [
      e.name,
      eventPlaceLabel(e).replace(/^\S+ /, ''),
      continentOf(e) ?? '',
      nextDatesLabel(e, today),
      eventKind(e.kind).label,
      EVENT_SIZES.find((s) => s.value === eventSize(e))!.label,
      e.occasion ? (OCCASIONS.find((o) => o.value === e.occasion)?.label ?? '') : '',
      e.summary.slice(0, 160),
    ]
      .filter(Boolean)
      .join(' · ');
  const ai = useAiSearch<Sort, CityEvent>({
    page: 'events',
    fields: aiFields,
    sorts: SORTS,
    sort,
    setSort,
    judge: {
      noun: 'events',
      load: async (v, s) => {
        const next: Filters = { ...START, size: [] };
        for (const k of [...KEYS, 'size'] as const) next[k] = Array.isArray(v[k]) ? (v[k] as string[]) : [];
        next.query = typeof v.query === 'string' ? v.query : '';
        return apply(next, s as Sort).slice(0, AI_JUDGE_MAX);
      },
      id: (e) => e.id,
      label: describe,
    },
  });
  const fit = ai.matchedItems;

  // The opening view reads like a calendar: what's on soon, the occasions shared by many cities, then later.
  const soonEnd = `${Number(today.slice(0, 4)) + (Number(today.slice(5, 7)) > 9 ? 1 : 0)}-${String(((Number(today.slice(5, 7)) + 2) % 12) + 1).padStart(2, '0')}-01`;
  const startOf = (e: CityEvent) => nextOccurrence(e, today)?.start ?? '9999';
  const calendar = sort === 'soon' && isStart;
  const groups = calendar
    ? [
        { title: 'On now and coming up', list: shown.filter((e) => startOf(e) < soonEnd) },
        { title: 'Later in the year', list: shown.filter((e) => startOf(e) >= soonEnd) },
      ].filter((g) => g.list.length)
    : [{ title: filtered ? `${shown.length} ${shown.length === 1 ? 'event' : 'events'}` : 'Events', list: shown }];
  // Occasion rows take every size, so San Diego's Christmas lights sit beside Nuremberg's market.
  const occasionRows = calendar
    ? occasions
        .map((o) => ({ ...o, list: upcoming(events.filter((e) => e.occasion === o.value && nextOccurrence(e, today)), 12, today) }))
        .filter((o) => o.list.length >= 2)
        .sort((a, b) => startOf(a.list[0]).localeCompare(startOf(b.list[0])))
    : [];

  const grid = (list: CityEvent[], note?: (e: CityEvent) => string | undefined) => (
    <CardGrid>
      {list.map((e) => (
        <EventCard key={e.id} event={e} showPlace note={note?.(e)} />
      ))}
    </CardGrid>
  );

  return (
    <Screen>
      <LookGroup>
      <WorldTabs active="events" intro="The world's biggest festivals, carnivals and seasons worth planning a trip around, with their next dates. Widen the size to see each city's own events." />
      <FilterBar
        search={
          <AiSearchBar
            ai={ai}
            placeholder="Ask: festivals in Asia this spring"
            ideas={["Where to spend New Year's Eve", 'Festivals in Asia this spring', 'Big events in Europe in summer', 'Carnivals in February']}
            renderOff={(toggle) => (
              <>
                <SearchDrop label="Search" value={filters.query} onClear={() => set('query', '')}>
                  {(close) => <SearchBox compact autoFocus value={filters.query} onChange={(q) => set('query', q)} placeholder="Search an event, city or country" onSubmit={close} />}
                </SearchDrop>
                {toggle}
              </>
            )}
          />
        }
        count={fit ? fit.length : shown.length}
        noun={['event', 'events']}
        // Clear all really clears: every size, no filters, Coming up. (Resetting to the World's biggest start
        // looked like it did nothing.) It shows while any filter is on, the opening World's biggest included.
        onClear={
          anyOn || sort !== 'soon'
            ? () => {
                setFilters({ ...START, size: [] });
                setSort('soon');
              }
            : undefined
        }
        sorts={SORTS}
        sort={sort}
        onSort={setSort}>
        <MultiSelect label="Size" values={filters.size} options={sizeOptions} onChange={(v) => set('size', v)} />
        <MultiSelect label="Month" values={filters.month} options={opts(MONTH_ORDER)} onChange={(v) => set('month', v)} />
        <MultiSelect label="Continent" values={filters.continent} options={opts(CONTINENTS)} onChange={(v) => set('continent', v)} />
        <MultiSelect label="Country" values={filters.country} options={countryOptions} onChange={(v) => set('country', v)} />
        <MultiSelect label="Kind" values={filters.kind} options={kinds.map((k) => ({ value: k.value, label: `${k.icon} ${k.label}` }))} onChange={(v) => set('kind', v)} />
        {occasions.length ? <MultiSelect label="Occasion" values={filters.occasion} options={occasions.map((o) => ({ value: o.value, label: `${o.icon} ${o.label}` }))} onChange={(v) => set('occasion', v)} /> : null}
      </FilterBar>

      <AiAnswer ai={ai} />
      {loading ? <ThemedText themeColor="textSecondary">Loading events…</ThemedText> : null}
      {fit ? (
        <>
          <AiPicksHead ai={ai} noun="events" />
          {grid(fit, (e) => (ai.whyOf(e.id) ? `✨ ${ai.whyOf(e.id)}` : undefined))}
          {!fit.length ? <ThemedText themeColor="textSecondary">No event fits that question. Try asking it another way.</ThemedText> : null}
        </>
      ) : (
        <>
          {!loading && !events.length ? <ThemedText themeColor="textSecondary">Events are on their way.</ThemedText> : null}
          {!loading && events.length > 0 && !shown.length ? <ThemedText themeColor="textSecondary">No event matches all of these. Try a bigger size or fewer filters.</ThemedText> : null}
          {groups.slice(0, 1).map((g) => (
            <CitySection key={g.title} title={g.title}>
              {grid(g.list)}
            </CitySection>
          ))}
          {occasionRows.map((o) => (
            <Shelf key={o.value} title={`${o.icon} ${o.title}`} hint={`${o.list.length} events, every size`} itemWidth={280}>
              {o.list.map((e) => (
                <EventCard key={e.id} event={e} showPlace />
              ))}
            </Shelf>
          ))}
          {groups.slice(1).map((g) => (
            <CitySection key={g.title} title={g.title}>
              {grid(g.list)}
            </CitySection>
          ))}
        </>
      )}
      {shown.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          Dates come from each event&apos;s official site or a reference calendar. Ones shown as usual dates follow the event&apos;s pattern until they&apos;re announced, so check before you book.
        </ThemedText>
      ) : null}
      </LookGroup>
    </Screen>
  );
}
