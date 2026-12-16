import { useMemo, useState } from 'react';

import { AiAnswer, AiPicksHead, AiSearchBar, useAiSearch } from '@/components/ai-search';
import { CitySection } from '@/components/city-ui';
import { CountryTile } from '@/components/country-tile';
import { FilterBar, MoreFilters, MultiSelect, SearchBox, SearchDrop } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Grid, Screen } from '@/components/ui';
import { WorldTabs } from '@/components/world-tabs';
import { Spacing } from '@/constants/theme';
import { COUNTRIES } from '@/lib/countries';
import {
  attributesFor,
  BUDGETS,
  budgetSigns,
  ENGLISH,
  flightBand,
  flightHours,
  FLIGHT_TIMES,
  LANGUAGE_FILTERS,
  SIZES,
  speaks,
  TRIP_TYPES,
  VIBES,
} from '@/lib/country-attributes';
import { monthsLabel } from '@/lib/country-facts';
import { useCountries, type CountryEntry } from '@/lib/country-pages';
import { AI_JUDGE_MAX, type AiField } from '@/lib/discover-ai';
import { bestEntry } from '@/lib/entry-check';
import { MONTH_ORDER } from '@/lib/explore';
import { useHomeCode } from '@/lib/flight-home';
import { usePassports } from '@/lib/nationality';
import { usePageMeta } from '@/lib/page-meta';
import type { Continent } from '@/lib/places';

const CONTINENTS: Continent[] = ['Europe', 'Asia', 'North America', 'South America', 'Africa', 'Oceania'];

type Sort = 'popular' | 'az' | 'cheap' | 'near';
type Filters = {
  query: string;
  continent: string[];
  vibe: string[];
  month: string[];
  budget: string[];
  trip: string[];
  language: string[];
  size: string[];
  entry: string[];
  flight: string[];
};
const EMPTY: Filters = { query: '', continent: [], vibe: [], month: [], budget: [], trip: [], language: [], size: [], entry: [], flight: [] };
const KEYS = ['continent', 'vibe', 'month', 'budget', 'trip', 'language', 'size', 'entry', 'flight'] as const;
const MORE_KEYS = ['trip', 'language', 'size', 'entry', 'flight'] as const;

/** "English widely spoken" sits first in the Language filter; the rest are main languages. */
const WIDE = 'english-wide';
const LANGUAGE_OPTIONS = [{ value: WIDE, label: 'English widely spoken' }, ...LANGUAGE_FILTERS.map((l) => ({ value: l, label: l.replace(' (Mandarin)', '') }))];
const ENTRY_OPTIONS = [
  { value: 'free', label: 'No visa needed' },
  { value: 'arrival', label: 'Visa on arrival' },
  { value: 'permit', label: 'Quick online permit or e-visa' },
];
const opts = (values: readonly string[]) => values.map((v) => ({ value: v, label: v }));
const blank = (c: (typeof COUNTRIES)[number]): CountryEntry => ({ code: c.code, name: c.name, continent: c.continent, indexName: c.name, cities: [], trips: 0, monthCounts: [] });

/** Which entry group a passport holder falls in for a country, for the "Your passport" filter. */
function entryGroup(passports: string[], code: string): string | null {
  const a = bestEntry(passports, code);
  if (!a) return null;
  if (a.kind === 'free' || a.kind === 'home') return 'free';
  if (a.kind === 'arrival') return 'arrival';
  if (a.kind === 'eta' || a.kind === 'evisa') return 'permit';
  return null;
}

/**
 * Discover → World → Countries: every country travellers go to, most travelled first, by continent. Filters for
 * what a country is like (vibe, best month, budget, trip type, language, size, entry for your passport, flight
 * time from home) from country-attributes.ts, and the ✨ Ask AI switch, which sets the same filters and then
 * keeps only the countries that really fit. Browsing shows countries with cities in our index; searching or
 * filtering finds any country.
 */
export default function CountriesScreen() {
  usePageMeta({ title: 'Country travel guides', description: 'Travel guides for every country: when to go, the cities to visit, entry rules for your passport, money, language and plugs.' });
  const { countries, loading, error } = useCountries();
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [sort, setSort] = useState<Sort>('popular');
  const home = useHomeCode();
  const { codes: passports } = usePassports();
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }));

  const all = useMemo(() => {
    const has = new Set(countries.map((c) => c.code));
    return [...countries, ...COUNTRIES.filter((c) => !has.has(c.code) && c.code !== 'AQ').map(blank)];
  }, [countries]);

  const hoursOf = useMemo(() => {
    const m = new Map<string, number>();
    if (home) for (const c of all) {
      const h = flightHours(home, c.code);
      if (h != null) m.set(c.code, h);
    }
    return m;
  }, [all, home]);

  /** The countries that pass these filters, sorted. Used by the page and by the AI's relevance check. */
  const apply = (f: Filters, s: Sort): CountryEntry[] => {
    const q = f.query.trim().toLowerCase();
    const filtering = !!q || KEYS.some((k) => f[k].length);
    const base = filtering ? all : countries;
    const months = f.month.map((m) => MONTH_ORDER.indexOf(m) + 1);
    const out = base.filter((c) => {
      const a = attributesFor(c.code);
      if (q && !c.name.toLowerCase().includes(q)) return false;
      if (f.continent.length && !f.continent.includes(c.continent)) return false;
      if (!a) return !KEYS.some((k) => k !== 'continent' && f[k].length);
      if (f.vibe.length && !f.vibe.some((v) => a.vibes.includes(v as never))) return false;
      if (months.length && !months.some((m) => a.best.includes(m))) return false;
      if (f.budget.length && !f.budget.includes(String(a.budget))) return false;
      if (f.trip.length && !f.trip.some((t) => a.trips.includes(t as never))) return false;
      if (f.size.length && !f.size.includes(a.size)) return false;
      if (f.language.length && !f.language.some((l) => (l === WIDE ? a.english === 'w' : speaks(c.code, l)))) return false;
      if (f.entry.length) {
        const g = passports.length ? entryGroup(passports, c.code) : null;
        if (!g || !f.entry.includes(g)) return false;
      }
      if (f.flight.length) {
        const h = hoursOf.get(c.code);
        if (h == null || !f.flight.includes(flightBand(h))) return false;
      }
      return true;
    });
    const budget = (c: CountryEntry) => attributesFor(c.code)?.budget ?? 9;
    const far = (c: CountryEntry) => hoursOf.get(c.code) ?? 99;
    if (s === 'az') out.sort((a, b) => a.name.localeCompare(b.name));
    else if (s === 'cheap') out.sort((a, b) => budget(a) - budget(b) || b.trips - a.trips);
    else if (s === 'near') out.sort((a, b) => far(a) - far(b));
    else out.sort((a, b) => b.trips - a.trips || b.cities.length - a.cities.length || a.name.localeCompare(b.name));
    return out;
  };
  const shown = apply(filters, sort);
  const filtered = !!filters.query.trim() || KEYS.some((k) => filters[k].length);

  const sorts: { value: Sort; label: string }[] = [
    { value: 'popular', label: 'Most trips' },
    { value: 'cheap', label: 'Cheapest first' },
    ...(home ? [{ value: 'near' as const, label: 'Shortest flight' }] : []),
    { value: 'az', label: 'A to Z' },
  ];

  const more = [
    { key: 'trip' as const, title: 'Good for', options: TRIP_TYPES.map((t) => ({ value: t.value, label: t.label })) },
    { key: 'language' as const, title: 'Language', options: LANGUAGE_OPTIONS },
    { key: 'size' as const, title: 'Size', options: SIZES.map((s) => ({ value: s.value, label: `${s.label} · ${s.hint}` })) },
    {
      key: 'entry' as const,
      title: 'Your passport',
      hint: passports.length ? 'Entry rules for your passport (Settings → Travel info). Check before you book.' : undefined,
      options: passports.length ? ENTRY_OPTIONS : [],
    },
    { key: 'flight' as const, title: `Flight from ${home ?? 'home'}`, hint: 'Rough non-stop flying time to the nearest main airport.', options: home ? FLIGHT_TIMES.map((f) => ({ value: f.value, label: f.label })) : [] },
  ];

  // ✨ AI search: the question becomes these same filters, then a stronger model keeps the countries that fit.
  const aiFields: AiField[] = [
    { key: 'query', label: 'Country name', kind: 'text', hint: 'Only for a country name the traveller typed; leave empty otherwise', get: () => filters.query, set: (v) => set('query', v) },
    { key: 'continent', label: 'Continent', kind: 'multi', options: opts(CONTINENTS), get: () => filters.continent, set: (v) => set('continent', v) },
    { key: 'vibe', label: 'Vibe', kind: 'multi', options: VIBES.map((v) => ({ value: v.value, label: v.label })), hint: 'Landscapes the country is known for (any of)', get: () => filters.vibe, set: (v) => set('vibe', v) },
    { key: 'month', label: 'Best month', kind: 'multi', options: opts(MONTH_ORDER), hint: 'Months the country is at its best', get: () => filters.month, set: (v) => set('month', v) },
    { key: 'budget', label: 'Budget', kind: 'multi', options: BUDGETS.map((b) => ({ value: b.value, label: `${b.label} (${b.hint})` })), hint: 'Day-to-day cost on the ground, not flights', get: () => filters.budget, set: (v) => set('budget', v) },
    ...more
      .filter((m) => m.options.length)
      .map((m): AiField => ({ key: m.key, label: m.title, kind: 'multi', options: m.options, hint: m.hint, get: () => filters[m.key], set: (v) => set(m.key, v) })),
  ];
  const describe = (c: CountryEntry) => {
    const a = attributesFor(c.code);
    if (!a) return `${c.name} (${c.continent})`;
    const h = hoursOf.get(c.code);
    return [
      `${c.name} (${c.continent})`,
      `budget ${budgetSigns(a.budget)}`,
      ENGLISH[a.english],
      `vibes: ${a.vibes.map((v) => VIBES.find((x) => x.value === v)?.label).join(', ')}`,
      `good for: ${a.trips.map((t) => TRIP_TYPES.find((x) => x.value === t)?.label).join(', ')}`,
      a.best.length ? `best ${monthsLabel(a.best)}` : '',
      `${SIZES.find((s) => s.value === a.size)!.label.toLowerCase()} country`,
      h != null ? `about ${Math.round(h)}h flight from ${home}` : '',
      c.trips ? `${c.trips} trips` : '',
    ]
      .filter(Boolean)
      .join(' · ');
  };
  const ai = useAiSearch<Sort, CountryEntry>({
    page: 'countries',
    fields: aiFields,
    sorts,
    sort,
    setSort,
    judge: {
      noun: 'countries',
      load: async (v, s) => {
        const next = { ...EMPTY };
        for (const k of KEYS) next[k] = Array.isArray(v[k]) ? (v[k] as string[]) : [];
        next.query = typeof v.query === 'string' ? v.query : '';
        return apply(next, s as Sort).slice(0, AI_JUDGE_MAX);
      },
      id: (c) => c.code,
      label: describe,
    },
  });
  const fit = ai.matchedItems;

  const grouped = sort === 'popular' && !filters.query.trim();
  const groups = grouped
    ? CONTINENTS.map((ct) => ({ title: ct, list: shown.filter((c) => c.continent === ct) })).filter((g) => g.list.length)
    : [{ title: filtered ? `${shown.length} ${shown.length === 1 ? 'country' : 'countries'}` : 'Countries', list: shown }];
  const tile = (c: CountryEntry, note?: string) => <CountryTile key={c.code} country={c} flight={hoursOf.get(c.code)} home={home} note={note} />;

  return (
    <Screen>
      <WorldTabs active="countries" intro="Every country travellers go to: when to go, its cities, and what you need before you go." />
      <FilterBar
        search={
          <AiSearchBar
            ai={ai}
            placeholder="Ask: warm, cheap beach countries in February"
            ideas={['Warm, cheap beach countries in February', 'Easy first trip abroad where English is spoken', 'Honeymoon islands under 6 hours away', 'Snowy mountains and great food in Europe']}
            renderOff={(toggle) => (
              <>
                <SearchDrop label="Search" value={filters.query} onClear={() => set('query', '')}>
                  {(close) => <SearchBox compact autoFocus value={filters.query} onChange={(q) => set('query', q)} placeholder="Search a country" onSubmit={close} />}
                </SearchDrop>
                {toggle}
              </>
            )}
          />
        }
        count={fit ? fit.length : shown.length}
        noun={['country', 'countries']}
        onClear={filtered ? () => setFilters(EMPTY) : undefined}
        sorts={sorts}
        sort={sort}
        onSort={setSort}>
        <MultiSelect label="Continent" values={filters.continent} options={opts(CONTINENTS)} onChange={(v) => set('continent', v)} />
        <MultiSelect label="Vibe" values={filters.vibe} options={VIBES.map((v) => ({ value: v.value, label: v.label }))} onChange={(v) => set('vibe', v)} />
        <MultiSelect label="Best in" values={filters.month} options={opts(MONTH_ORDER)} onChange={(v) => set('month', v)} />
        <MultiSelect label="Budget" values={filters.budget} options={BUDGETS.map((b) => ({ value: b.value, label: b.label, hint: b.hint }))} onChange={(v) => set('budget', v)} />
        <MoreFilters
          sections={more.map((m) => ({ title: m.title, hint: m.hint, options: m.options, values: filters[m.key], onChange: (v) => set(m.key, v) }))}
          onClear={() => setFilters((f) => ({ ...f, ...Object.fromEntries(MORE_KEYS.map((k) => [k, []])) }))}
        />
      </FilterBar>

      <AiAnswer ai={ai} />
      {error ? <ErrorText message={error} /> : null}
      {loading ? <ThemedText themeColor="textSecondary">Loading countries…</ThemedText> : null}
      {fit ? (
        <>
          <AiPicksHead ai={ai} noun="countries" />
          <Grid minWidth={240} max={4} rowGap={Spacing.three}>
            {fit.map((c) => tile(c, ai.whyOf(c.code) ? `✨ ${ai.whyOf(c.code)}` : undefined))}
          </Grid>
          {!fit.length ? <ThemedText themeColor="textSecondary">No country fits that question. Try asking it another way.</ThemedText> : null}
        </>
      ) : (
        <>
          {!loading && !shown.length ? (
            <ThemedText themeColor="textSecondary">{filters.query.trim() && !KEYS.some((k) => filters[k].length) ? `No country matches “${filters.query}”.` : 'No country matches all of these. Try fewer filters.'}</ThemedText>
          ) : null}
          {groups.map((g) => (
            <CitySection key={g.title} title={g.title}>
              <Grid minWidth={240} max={4} rowGap={Spacing.three}>
                {g.list.map((c) => tile(c))}
              </Grid>
            </CitySection>
          ))}
        </>
      )}
    </Screen>
  );
}

