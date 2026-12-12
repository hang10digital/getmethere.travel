import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CityMissing, SubpageHead, ThingCard, useCity } from '@/components/city-ui';
import { AreaCard, ExperienceTile, KindTabs, TicketCard } from '@/components/ideas-ui';
import { FilterBar, MultiSelect, Pill, SearchBox, ShowMore, usePaging } from '@/components/explore-ui';
import { placeHeart } from '@/components/place-card';
import { areaHref } from '@/components/area-ui';
import { areaNamed, useCityAreas, type CityArea } from '@/lib/areas';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { type City, placeKeyOf, placeMatches, type IdeaArea, type Place, type PlaceSort, type TimeOfDay } from '@/lib/discover';
import { CUISINES, cuisinesOf, kindLine, KINDS, KINDS_OF_INTEREST, kindNamed, kindOf, type KindGroup } from '@/lib/thing-kinds';
import { audioToursUrl, openPartner, ticketsUrl } from '@/lib/affiliate';
import { placeTickets, ticketRank } from '@/lib/place-booking';
import { KIND_LABEL, moreTickets } from '@/lib/ticket-catalog';
import { experienceGroups, SECTIONS, type ExpGroup, type ExpSection } from '@/lib/experience-types';
import { useTheme } from '@/hooks/use-theme';
import { loadThingCosts, requestThingStats } from '@/lib/api';
import { byVotes, thingId, type ThingStats } from '@/lib/hearts';
import { isSupabaseConfigured } from '@/lib/supabase';
import { selectThingStats, useStore } from '@/lib/store';
import {
  COST_OPTIONS,
  costLabel,
  PARTY_OPTIONS,
  placeFacts,
  QUICK_OPTIONS,
  quickMatch,
  SEASON_OPTIONS,
  type CostBand,
  type Facts,
  type Party,
  type Quick,
  type Season,
} from '@/lib/thing-filters';

const TIMES: { value: TimeOfDay; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
];
type Sort = PlaceSort | 'picked' | 'top' | 'hearts' | 'cheap';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'picked', label: 'Recommended' },
  { value: 'top', label: 'Top rated' },
  { value: 'added', label: 'In most trips' },
  { value: 'hearts', label: 'Most hearted' },
  { value: 'cheap', label: 'Cheapest first' },
  { value: 'time', label: 'Time of day' },
  { value: 'az', label: 'A to Z' },
];
type View_ = KindGroup | 'experiences' | 'ideas';
const VIEWS: View_[] = ['do', 'eat', 'experiences', 'ideas'];

const TIME_ORDER: Record<string, number> = { morning: 0, afternoon: 1, evening: 2, 'full day': 3 };

/**
 * Every thing to do in a city, in four tabs (src/lib/plan-kind.ts):
 * - See & do and Eat & drink: real places, somewhere you can show up at yourself (museums, the zoo,
 *   beaches, restaurants), one listing each, in a photo grid with filters. Tickets are a button on a place.
 * - Experiences: what you book with an operator at a set time (tours, cruises, lessons), however
 *   travellers wrote them, with the operators and partners' offers.
 * - Ideas: loose plans by part of town, pointing at the places travellers picked there.
 */
export default function ThingsToDoScreen() {
  const params = useLocalSearchParams<Record<string, string | undefined>>();
  // Old links: ?view=places (with ?group=eat for food) is now the See & do or Eat & drink tab.
  const [view, setView] = useState<View_>(VIEWS.includes(params.view as View_) ? (params.view as View_) : params.group === 'eat' ? 'eat' : 'do');
  const { city, loading, error } = useCity();
  const [query, setQuery] = useState(params.q ?? '');
  // Old links said ?interest=Food%20%26%20drink: read those as kinds.
  const [kind, setKind] = useState<string[]>([...list(params.kind), ...list(params.interest).flatMap((i) => KINDS_OF_INTEREST[i] ?? [])]);
  const [cuisine, setCuisine] = useState<string[]>(list(params.cuisine));
  const [time, setTime] = useState<TimeOfDay[]>(list(params.time) as TimeOfDay[]);
  const [cost, setCost] = useState<CostBand[]>(list(params.cost).map(Number).filter((n) => n >= 0 && n <= 3) as CostBand[]);
  const [area, setArea] = useState<string[]>(list(params.area));
  const [who, setWho] = useState<Party[]>(list(params.who) as Party[]);
  const [when, setWhen] = useState<Season[]>(list(params.when) as Season[]);
  const [quick, setQuick] = useState<Quick[]>(list(params.pick) as Quick[]);
  const [extras, setExtras] = useState<string[]>(list(params.more));
  const [sort, setSort] = useState<Sort>(SORTS.some((x) => x.value === params.sort) ? (params.sort as Sort) : 'picked');
  const [panel, setPanel] = useState(false);
  const [section, setSection] = useState<ExpSection | ''>(SECTIONS.some((x) => x.value === params.type) ? (params.type as ExpSection) : '');
  const [ideaTime, setIdeaTime] = useState<TimeOfDay | ''>(TIMES.some((x) => x.value === params.at) ? (params.at as TimeOfDay) : '');
  const group: KindGroup = view === 'eat' ? 'eat' : 'do';

  // Keep the filters in the link, so a filtered list can be shared or come back to.
  useEffect(() => {
    const t = setTimeout(() => {
      router.setParams({
        view: view === 'do' ? undefined : view,
        q: query || undefined,
        interest: undefined,
        group: undefined,
        kind: join(kind),
        cuisine: join(cuisine),
        time: join(time),
        cost: join(cost),
        area: join(area),
        who: join(who),
        when: join(when),
        pick: join(quick),
        more: join(extras),
        sort: sort === 'picked' ? undefined : sort,
        type: view === 'experiences' && section ? section : undefined,
        at: view === 'ideas' && ideaTime ? ideaTime : undefined,
      });
    }, 300);
    return () => clearTimeout(t);
  }, [view, query, kind, cuisine, time, cost, area, who, when, quick, extras, sort, section, ideaTime]);

  // Operators (Flagship Cruises, a surf school) are listed under Experiences instead.
  const everywhere = useMemo(() => (city?.places ?? []).filter((p) => !p.operator), [city]);
  const cityAreas = useCityAreas(city);
  const facts = usePlaceFacts(everywhere, city?.key ?? '', city?.name ?? '', cityAreas);

  const kinds = useMemo(() => new Map(everywhere.map((p) => [p.key, kindOf(p)])), [everywhere]);
  const cuisines = useMemo(() => new Map(everywhere.map((p) => [p.key, cuisinesOf(p)])), [everywhere]);
  const eatCount = everywhere.filter((p) => kinds.get(p.key)!.group === 'eat').length;
  const doCount = everywhere.length - eatCount;
  const all = useMemo(() => everywhere.filter((p) => kinds.get(p.key)!.group === group), [everywhere, kinds, group]);
  const places = all
    .filter((p) => {
      const f = facts.get(p.key)!;
      return (
        placeMatches(p, query) &&
        (!kind.length || kind.includes(kinds.get(p.key)!.value)) &&
        (!cuisine.length || cuisine.some((c) => cuisines.get(p.key)!.includes(c))) &&
        (!time.length || (p.timeOfDay && time.includes(p.timeOfDay))) &&
        (!cost.length || (f.cost && cost.includes(f.cost.band))) &&
        (!area.length || (f.area && area.includes(f.area))) &&
        (!who.length || who.some((w) => f.parties.has(w))) &&
        (!when.length || when.some((w) => f.seasons.has(w))) &&
        quick.every((q) => quickMatch(q, p, f)) &&
        (!extras.includes('tips') || p.tips.length > 0) &&
        (!extras.includes('popular') || f.trips > 1) &&
        (!extras.includes('tickets') || f.ticketed)
      );
    })
    .sort(sorter(sort, facts));
  const filterKey = `${query}|${view}|${kind}|${cuisine}|${time}|${cost}|${area}|${who}|${when}|${quick}|${extras}|${sort}`;
  const { page, more, shown, total } = usePaging(places, filterKey, 24);

  if (!city) {
    return (
      <Screen>
        <CityMissing loading={loading} error={error} />
      </Screen>
    );
  }

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (text: string) => words.every((w) => text.toLowerCase().includes(w));
  const areas = city.ideas
    .map((a): IdeaArea => ({ ...a, ideas: a.ideas.filter((i) => !ideaTime || i.timeOfDay === ideaTime) }))
    .map((a): IdeaArea => (!words.length || hit(a.name ?? '') ? a : { ...a, ideas: a.ideas.filter((i) => hit(`${i.title} ${i.tips.map((t) => t.text).join(' ')}`)) }))
    .filter((a) => a.ideas.length);
  const ideaTimes = TIMES.filter((t) => city.ideas.some((a) => a.ideas.some((i) => i.timeOfDay === t.value)));
  const ideaCount = city.ideas.reduce((n, a) => n + a.ideas.length, 0);
  // Real Tiqets products no trip has yet: booked as experiences of their own.
  // Entry tickets are for somewhere you go, so they sit under See & do; tours, cruises and passes are experiences.
  const bookable = moreTickets(city.key);
  const found = (p: (typeof bookable)[number]) => !words.length || hit(`${p.title} ${p.provider} ${KIND_LABEL[p.kind]}`);
  const entries = bookable.filter((p) => p.kind === 'entry' && found(p));
  // Travellers' experiences and partners' tours as one list, near-duplicates as options on one card.
  const allGroups = experienceGroups(city.experiences, bookable, city.key);
  const groupText = (g: ExpGroup) =>
    [g.name, ...g.offers.map((o) => `${o.title} ${o.provider}`), ...(g.exp ? [...g.exp.ideas.map((i) => `${i.title} ${i.tips.map((t) => t.text).join(' ')}`), ...g.exp.places.map((p) => p.title)] : [])].join(' ');
  const groups = allGroups.filter((g) => !words.length || hit(groupText(g)));
  const sections = SECTIONS.map((x) => ({ ...x, list: groups.filter((g) => g.section === x.value) })).filter((x) => x.list.length);
  const expCount = allGroups.length;
  const placeCount = everywhere.length;
  const note = [
    `${placeCount} ${placeCount === 1 ? 'place' : 'places'}`,
    expCount ? `${expCount} ${expCount === 1 ? 'experience' : 'experiences'}` : '',
    ideaCount ? `${ideaCount} loose ${ideaCount === 1 ? 'idea' : 'ideas'}` : '',
  ].filter(Boolean);
  const tabs = [
    { value: 'do' as const, label: 'See & do', count: doCount },
    ...(eatCount ? [{ value: 'eat' as const, label: 'Eat & drink', count: eatCount }] : []),
    ...(expCount ? [{ value: 'experiences' as const, label: 'Experiences', count: expCount }] : []),
    ...(ideaCount ? [{ value: 'ideas' as const, label: 'Ideas', count: ideaCount }] : []),
  ];

  // Only offer what would find something here, with how many each would find.
  const count = (test: (p: Place, f: Facts) => boolean) => all.filter((p) => test(p, facts.get(p.key)!)).length;
  const hint = (n: number) => `${n} ${n === 1 ? 'place' : 'places'}`;
  const kindCounts = new Map<string, number>();
  for (const p of all) kindCounts.set(kinds.get(p.key)!.value, (kindCounts.get(kinds.get(p.key)!.value) ?? 0) + 1);
  const kindOptions = KINDS.filter((k) => kindCounts.has(k.value)).sort((a, b) => kindCounts.get(b.value)! - kindCounts.get(a.value)!);
  const cuisineOptions = group === 'do' ? [] : CUISINES.map((c) => ({ ...c, n: all.filter((p) => cuisines.get(p.key)!.includes(c.value)).length })).filter((c) => c.n);
  // Switching between See & do and Eat & drink keeps the filters that still make sense.
  const pickView = (v: View_) => {
    setView(v);
    if (v === 'do' || v === 'eat') {
      setKind((ks) => ks.filter((k) => kindNamed(k)?.group === v));
      if (v === 'do') setCuisine([]);
    }
  };
  const times = TIMES.filter((t) => all.some((p) => p.timeOfDay === t.value));
  const costs = COST_OPTIONS.map((o) => ({ ...o, n: count((_p, f) => f.cost?.band === o.value) })).filter((o) => o.n);
  const areaCounts = new Map<string, number>();
  for (const f of facts.values()) if (f.area) areaCounts.set(f.area, (areaCounts.get(f.area) ?? 0) + 1);
  const areaOptions = [...areaCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const parties = PARTY_OPTIONS.map((o) => ({ ...o, n: count((_p, f) => f.parties.has(o.value)) })).filter((o) => o.n);
  const seasons = SEASON_OPTIONS.map((o) => ({ ...o, n: count((_p, f) => f.seasons.has(o.value)) })).filter((o) => o.n);
  const quicks = QUICK_OPTIONS.filter((o) => quick.includes(o.value) || count((p, f) => quickMatch(o.value, p, f)) > 0);
  const filtered = !!(query || kind.length || cuisine.length || time.length || cost.length || area.length || who.length || when.length || quick.length || extras.length);
  const clear = () => {
    setQuery('');
    setKind([]);
    setCuisine([]);
    setTime([]);
    setCost([]);
    setArea([]);
    setWho([]);
    setWhen([]);
    setQuick([]);
    setExtras([]);
  };
  const inPanel = quick.length + who.length + when.length + time.length + extras.length;
  const toggle = <V,>(set: (f: (vs: V[]) => V[]) => void, v: V) => set((vs) => (vs.includes(v) ? vs.filter((x) => x !== v) : [...vs, v]));
  const noun: [string, string] = group === 'eat' ? ['place to eat or drink', 'places to eat or drink'] : ['place', 'places'];

  return (
    <Screen>
      <SubpageHead city={city} title={`Things to do in ${city.name}`} note={`${listWords(note)} from travellers' trips, with tickets where you can book ahead.`} />

      <PartnerStrip city={city.name} country={city.country} />

      {tabs.length > 1 && <KindTabs tabs={tabs} active={view} onChange={pickView} />}

      {view === 'experiences' ? (
        <>
          <SearchBox value={query} onChange={setQuery} placeholder="Search tours, cruises and lessons" />
          <ThemedText themeColor="textSecondary">Things you book with someone who runs them, at a set time. The ones travellers did come first.</ThemedText>
          {sections.length > 1 ? (
            <View style={kindStyles.wrap}>
              <Pill label={`All ${groups.length}`} selected={!section} onPress={() => setSection('')} />
              {sections.map((x) => (
                <Pill key={x.value} label={`${x.label} ${x.list.length}`} selected={section === x.value} onPress={() => setSection(section === x.value ? '' : x.value)} />
              ))}
            </View>
          ) : null}
          {sections
            .filter((x) => !section || x.value === section)
            .map((x) => (
              <View key={x.value} style={{ gap: Spacing.three, marginTop: Spacing.two }}>
                <View style={{ gap: 2 }}>
                  <ThemedText type="subtitle" style={{ fontSize: 22 }}>
                    {x.label}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {x.note}
                  </ThemedText>
                </View>
                <Grid minWidth={260} max={3} rowGap={Spacing.four}>
                  {x.list.map((g) => (
                    <ExperienceTile key={g.key} group={g} city={city} />
                  ))}
                </Grid>
              </View>
            ))}
          {!groups.length ? <Nothing city={city.name} onClear={() => setQuery('')} /> : null}
        </>
      ) : view === 'ideas' ? (
        <>
          <SearchBox value={query} onChange={setQuery} placeholder="Search ideas and neighbourhoods" />
          <ThemedText themeColor="textSecondary">
            Not sure where to go yet? These are the loose plans travellers made, like dinner in Little Italy, by neighbourhood, with the places they picked.
          </ThemedText>
          {ideaTimes.length > 1 ? (
            <View style={kindStyles.wrap}>
              <Pill label="Any time" selected={!ideaTime} onPress={() => setIdeaTime('')} />
              {ideaTimes.map((t) => (
                <Pill key={t.value} label={t.label} selected={ideaTime === t.value} onPress={() => setIdeaTime(ideaTime === t.value ? '' : t.value)} />
              ))}
            </View>
          ) : null}
          <IdeaList list={areas} city={city} onClear={() => { setQuery(''); setIdeaTime(''); }} />
        </>
      ) : (
      <>
      <View style={{ gap: Spacing.three, zIndex: 5 }}>
        <SearchBox value={query} onChange={setQuery} placeholder={group === 'eat' ? 'Search restaurants, bars and tips' : 'Search names and tips'} />
        <FilterBar count={places.length} noun={noun} onClear={filtered ? clear : undefined} sorts={SORTS} sort={sort} onSort={setSort}>
          {kindOptions.length > 1 ? (
            <MultiSelect label="Kind" values={kind} options={kindOptions.map((k) => ({ value: k.value, label: k.label, hint: hint(kindCounts.get(k.value)!) }))} onChange={setKind} />
          ) : null}
          {cuisineOptions.length ? (
            <MultiSelect label="Cuisine" values={cuisine} options={cuisineOptions.map((c) => ({ value: c.value, label: c.label, hint: hint(c.n) }))} onChange={setCuisine} />
          ) : null}
          {costs.length ? (
            <MultiSelect
              label="Cost"
              values={cost}
              options={costs.map((o) => ({ value: o.value, label: o.label, hint: `${o.hint} · ${o.n}` }))}
              onChange={setCost}
            />
          ) : null}
          {areaOptions.length > 1 ? (
            <MultiSelect label="Area" values={area} options={areaOptions.map(([a, n]) => ({ value: a, label: a, hint: hint(n) }))} onChange={setArea} />
          ) : null}
          <MoreButton count={inPanel} open={panel} onPress={() => setPanel((o) => !o)} />
        </FilterBar>
        {panel ? (
          <FilterPanel
            onDone={() => setPanel(false)}
            sections={[
              { title: 'Quick picks', options: quicks.map((o) => ({ label: o.label, on: quick.includes(o.value), toggle: () => toggle(setQuick, o.value) })) },
              { title: 'Who goes', options: parties.map((o) => ({ label: o.label, on: who.includes(o.value), toggle: () => toggle(setWho, o.value) })) },
              {
                title: 'When travellers went',
                options: seasons.length > 1 ? seasons.map((o) => ({ label: o.label, on: when.includes(o.value), toggle: () => toggle(setWhen, o.value) })) : [],
              },
              { title: 'Time of day', options: times.map((o) => ({ label: o.label, on: time.includes(o.value), toggle: () => toggle(setTime, o.value) })) },
              {
                title: 'Also',
                options: [
                  { value: 'popular', label: 'In more than one trip' },
                  { value: 'tips', label: 'Has travellers’ tips' },
                  { value: 'tickets', label: 'Tickets you can book' },
                ].map((o) => ({ label: o.label, on: extras.includes(o.value), toggle: () => toggle(setExtras, o.value) })),
              },
            ]}
          />
        ) : null}
        {cost.length || sort === 'cheap' ? (
          <ThemedText type="small" themeColor="textSecondary">
            Costs are per person: what travellers paid, or a guess from the kind of place where nobody has said yet.
          </ThemedText>
        ) : null}
      </View>

      {places.length === 0 ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText themeColor="textSecondary">Nothing like that in {city.name} trips yet.</ThemedText>
          <Pressable onPress={clear}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Clear filters
            </ThemedText>
          </Pressable>
        </View>
      ) : (
        <>
          <Grid minWidth={260} max={3} rowGap={Spacing.four}>
            {page.map((p) => {
              const t = ticketsOf(p);
              return (
                <ThingCard
                  key={p.key}
                  place={p}
                  kicker={kindLine(p)}
                  book={t ? { label: t.label, url: t.url, source: 'city' } : undefined}
                  cost={costLabel(facts.get(p.key)?.cost) || undefined}
                  photoHeight={220}
                />
              );
            })}
          </Grid>
          <ShowMore shown={shown} total={total} noun="places" onPress={more} />
        </>
      )}
      {group === 'do' && entries.length > 0 && (
        <View style={{ gap: Spacing.three, marginTop: Spacing.three }}>
          <ThemedText type="subtitle" style={{ fontSize: 22 }}>
            More to see in {city.name}
          </ThemedText>
          <ThemedText themeColor="textSecondary">Sights with tickets on Tiqets that aren&apos;t in travellers&apos; trips yet.</ThemedText>
          <Grid minWidth={260} max={3} rowGap={Spacing.three}>
            {entries.map((p) => (
              <TicketCard key={p.id} product={p} city={city} />
            ))}
          </Grid>
        </View>
      )}
      </>
      )}
    </Screen>
  );
}

/** "Filters · 3": opens the panel with the rest of the filters, so the bar stays one row. */
function MoreButton({ count, open, onPress }: { count: number; open: boolean; onPress: () => void }) {
  const theme = useTheme();
  const active = count > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      style={[
        panelStyles.button,
        { borderColor: active ? Accent : open ? theme.textSecondary : theme.backgroundSelected, backgroundColor: active ? AccentTint : theme.background },
      ]}>
      <ThemedText type="small" style={active ? { color: Accent, fontWeight: '600' } : undefined}>
        {active ? `More filters · ${count}` : 'More filters'}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 10 }}>
        {open ? '▲' : '▼'}
      </ThemedText>
    </Pressable>
  );
}

type PanelSection = { title: string; options: { label: string; on: boolean; toggle: () => void }[] };

/** The rest of the filters, as chips in a few labelled rows. Sections with nothing to pick are left out. */
function FilterPanel({ sections, onDone }: { sections: PanelSection[]; onDone: () => void }) {
  const theme = useTheme();
  return (
    <View style={[panelStyles.panel, { borderColor: theme.backgroundSelected }]}>
      {sections
        .filter((s) => s.options.length)
        .map((s) => (
          <View key={s.title} style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">{s.title}</ThemedText>
            <View style={kindStyles.wrap}>
              {s.options.map((o) => (
                <Pill key={o.label} label={o.label} selected={o.on} onPress={o.toggle} />
              ))}
            </View>
          </View>
        ))}
      <Pressable onPress={onDone} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          Done
        </ThemedText>
      </Pressable>
    </View>
  );
}

const panelStyles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 7 },
  panel: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.three },
});

/** A thing to do's tickets link, with any admin fix applied. */
const ticketsOf = (p: Place) => placeTickets({ placeKey: placeKeyOf(p.title, p.location) });

function IdeaList({ list, city, onClear }: { list: IdeaArea[]; city: City; onClear: () => void }) {
  const areas = useCityAreas(city);
  if (!list.length) return <Nothing city={city.name} onClear={onClear} />;
  return (
    <Grid minWidth={300} max={2} rowGap={Spacing.three}>
      {list.map((a) => {
        const ca = areaNamed(areas, a.name);
        return <AreaCard key={a.key} area={a} city={city} cityArea={ca} href={ca ? areaHref(ca) : undefined} photo />;
      })}
    </Grid>
  );
}

function Nothing({ city, onClear }: { city: string; onClear: () => void }) {
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText themeColor="textSecondary">Nothing like that in {city} trips yet.</ThemedText>
      <Pressable onPress={onClear}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          Clear search
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** "a,b" from a link, as a list. */
const list = (v: string | undefined) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);
const join = (v: (string | number)[]) => (v.length ? v.join(',') : undefined);

const NO_STATS: Record<string, ThingStats> = {};

/**
 * What the filters know about each place: cost (travellers' prices from thing_costs.sql, else a guess),
 * who went and when, locals, hearts and trips (thing_stats), tickets and area. By place.key.
 */
function usePlaceFacts(places: Place[], cityKey: string, cityName: string, areas: CityArea[]) {
  const keys = useMemo(() => places.map((p) => placeHeart(p).key), [places]);
  const [costs, setCosts] = useState<Record<string, { band: number }>>({});
  const keyList = keys.join('|');
  useEffect(() => {
    let live = true;
    for (const k of keys) requestThingStats('place', k);
    loadThingCosts(keys).then((c) => live && setCosts(c));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyList]);
  const users = useStore((s) => s.users);
  const stats = useStore((s) => (isSupabaseConfigured ? (s.thingStats ?? NO_STATS) : demoStats(s, keys)), isSupabaseConfigured ? '' : keyList);
  return useMemo(() => {
    const byId = new Map(users.map((u) => [u.id, u]));
    // The city's neighbourhoods (src/lib/areas.ts) decide a place's area where they know it.
    const areaOf = new Map<string, string>();
    for (const a of areas) for (const p of a.places) if (!areaOf.has(p.key)) areaOf.set(p.key, a.name);
    const out = new Map<string, Facts>();
    places.forEach((p, i) => {
      const k = keys[i];
      const st = stats[thingId('place', k)];
      const f = placeFacts(p, { cityKey, cityName, owner: (id) => byId.get(id) ?? null, known: costs[k], hearts: st?.hearts, trips: st?.trips, ups: st?.ups, downs: st?.downs, ticketed: !!ticketsOf(p) });
      out.set(p.key, { ...f, area: areaOf.get(p.key) ?? f.area });
    });
    return out;
  }, [places, keys, stats, users, costs, cityKey, cityName, areas]);
}

/** Demo mode has no thing_stats(): work the totals out from the demo store. */
function demoStats(s: Parameters<ReturnType<typeof selectThingStats>>[0], keys: string[]) {
  const out: Record<string, ThingStats> = {};
  for (const k of keys) {
    const st = selectThingStats('place', k)(s);
    if (st) out[thingId('place', k)] = st;
  }
  return out;
}

/** "a, b and c" */
const listWords = (w: string[]) => (w.length < 2 ? (w[0] ?? '') : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`);

function sorter(sort: Sort, facts: Map<string, Facts>) {
  // Recommended: things with real tickets first, then the most added (buildCities' order).
  if (sort === 'picked') return (a: Place, b: Place) => ticketRank(ticketsOf(b)) - ticketRank(ticketsOf(a));
  const f = (p: Place) => facts.get(p.key)!;
  if (sort === 'top') return (a: Place, b: Place) => byVotes(f(a), f(b)) || f(b).trips - f(a).trips;
  if (sort === 'added') return (a: Place, b: Place) => f(b).trips - f(a).trips;
  if (sort === 'hearts') return (a: Place, b: Place) => f(b).hearts - f(a).hearts || f(b).trips - f(a).trips;
  if (sort === 'cheap') return (a: Place, b: Place) => (f(a).cost?.band ?? 9) - (f(b).cost?.band ?? 9);
  if (sort === 'az') return (a: Place, b: Place) => a.title.localeCompare(b.title);
  if (sort === 'time') return (a: Place, b: Place) => (TIME_ORDER[a.timeOfDay ?? ''] ?? 4) - (TIME_ORDER[b.timeOfDay ?? ''] ?? 4) || (a.usualTime ?? '').localeCompare(b.usualTime ?? '');
  return () => 0; // buildCities already ranks by how many trips include them
}

/**
 * Bookable things beyond what travellers listed: tickets and attractions (Tiqets) and self-guided
 * audio tours (WeGoTrip) for the whole city. Partner links, so they earn a commission.
 */
function PartnerStrip({ city, country }: { city: string; country?: string }) {
  const theme = useTheme();
  const where = country ? `${city} ${country}` : city;
  const cards = [
    { icon: '🎟️', title: 'Tickets and attractions', note: `Skip-the-line entry in ${city}`, url: ticketsUrl(city) },
    { icon: '🎧', title: 'Audio tours', note: 'Self-guided, on your phone', url: audioToursUrl(where) },
  ];
  return (
    <View style={partner.row}>
      {cards.map((c) => (
        <Pressable
          key={c.title}
          onPress={() => openPartner(c.url, 'city')}
          accessibilityRole="link"
          style={({ pressed }) => [partner.card, { backgroundColor: theme.backgroundElement }, pressed && { opacity: 0.7 }]}>
          <ThemedText style={{ fontSize: 22, lineHeight: 28 }}>{c.icon}</ThemedText>
          <View style={{ flex: 1 }}>
            <ThemedText type="smallBold">{c.title} ↗</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {c.note}
            </ThemedText>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const partner = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  card: { flexGrow: 1, flexBasis: 260, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
});

const kindStyles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
