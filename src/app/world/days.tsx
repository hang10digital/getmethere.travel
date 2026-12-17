import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DayPreview } from '@/components/city-ui';
import { AiAnswer, AiPicksHead, AiSearchBar, PickWhy, useAiSearch } from '@/components/ai-search';
import { FilterBar, MultiSelect, ShowMore } from '@/components/explore-ui';
import { usePagedSearch, WhereField } from '@/components/library-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { WorldTabs } from '@/components/world-tabs';
import { ErrorText, Screen } from '@/components/ui';
import { useDebounced } from '@/hooks/use-debounced';
import { CITY_STYLES, type SampleDay } from '@/lib/discover';
import { DAY_WHO, searchDays, type DayPace, type DaySearch, type DayTime, type LibrarySort } from '@/lib/discover-search';
import { BUDGETS, MONTH_ORDER, STYLE_ICONS } from '@/lib/explore';
import { usePageMeta } from '@/lib/page-meta';
import { AI_JUDGE_MAX, type AiField } from '@/lib/discover-ai';
import { Spacing } from '@/constants/theme';
import { LookGroup } from '@/components/look-group';

const SORTS: { value: LibrarySort; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'newest', label: 'Newest' },
];
const PACES: { value: DayPace; label: string }[] = [
  { value: 'easy', label: 'Easy (2 or 3 stops)' },
  { value: 'full', label: 'Full (4 or 5)' },
  { value: 'packed', label: 'Packed (6 or more)' },
];
const TIMES: { value: DayTime; label: string }[] = [
  { value: 'early', label: 'Early start (before 9)' },
  { value: 'late', label: 'Late start (from noon)' },
  { value: 'evening', label: 'Out after 8pm' },
];
const WHO_LABEL: Record<(typeof DAY_WHO)[number], string> = { Family: 'Families', Romantic: 'Couples', Friends: 'Friends', Solo: 'Solo' };
const WHO_OPTIONS = DAY_WHO.map((w) => ({ value: w as string, label: `${STYLE_ICONS[w]} ${WHO_LABEL[w]}` }));
const BUDGET_OPTIONS = BUDGETS.map((b) => ({ value: String(b.value), label: `${b.label} · ${b.hint}` }));
const MONTH_OPTIONS = MONTH_ORDER.map((m) => ({ value: m as string, label: m }));
const dayKey = (d: SampleDay) => `${d.cityKey}|${d.id}`;
const STYLE_OPTIONS = CITY_STYLES.map((s) => ({ value: s as string, label: s }));

/** Discover → Sample days: real days from travellers' trips in every city, most saved first. */
export default function DiscoverDaysScreen() {
  usePageMeta({ title: 'Sample days from real trips', description: 'Real days from travellers’ itineraries, stop by stop, in every city. Add any of them to your trip.' });
  // ?to=Japan (from a country page's "View all") starts with that place in the To box.
  const params = useLocalSearchParams<{ to?: string }>();
  const [to, setTo] = useState(params.to ?? '');
  const [styles, setStyles] = useState<string[]>([]);
  const [paces, setPaces] = useState<DayPace[]>([]);
  const [months, setMonths] = useState<string[]>([]);
  const [who, setWho] = useState<string[]>([]);
  const [budgets, setBudgets] = useState<string[]>([]);
  const [times, setTimes] = useState<DayTime[]>([]);
  const [sort, setSort] = useState<LibrarySort>('popular');
  const where = useDebounced(to);
  const search: DaySearch = { to: where.trim(), styles, paces, months, who, budgets, times, sort };
  const found = usePagedSearch<SampleDay>(JSON.stringify(search), async (offset, limit) => {
    const r = await searchDays(search, offset, limit);
    return { rows: r.days, total: r.total };
  });
  const filtered = !!(to || styles.length || paces.length || months.length || who.length || budgets.length || times.length);
  // ✨ AI search: the question becomes Where and the filters below.
  const aiFields: AiField[] = [
    { key: 'to', label: 'Where', kind: 'text', hint: 'One city, country or continent, or one word that is in the day ("museums", "hike"). One place or word only', get: () => to, set: setTo },
    { key: 'style', label: 'Style', kind: 'multi', options: STYLE_OPTIONS, get: () => styles, set: setStyles },
    { key: 'pace', label: 'Pace', kind: 'multi', options: PACES, get: () => paces, set: (v) => setPaces(v as DayPace[]) },
    { key: 'month', label: 'Month', kind: 'multi', options: MONTH_OPTIONS, get: () => months, set: setMonths },
    { key: 'who', label: 'Who it suits', kind: 'multi', options: WHO_OPTIONS, hint: 'Only when the question says who is going', get: () => who, set: setWho },
    { key: 'budget', label: 'Budget', kind: 'multi', options: BUDGET_OPTIONS, hint: 'The trip budget. Only when the question asks about cost', get: () => budgets, set: setBudgets },
    { key: 'time', label: 'Time of day', kind: 'multi', options: TIMES, get: () => times, set: (v) => setTimes(v as DayTime[]) },
  ];
  const ai = useAiSearch<LibrarySort, SampleDay>({
    page: 'days',
    fields: aiFields,
    sorts: SORTS,
    sort,
    setSort,
    judge: {
      noun: 'days',
      load: async (v, s) => {
        const arr = (k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []);
        const r = await searchDays(
          {
            to: typeof v.to === 'string' ? v.to.trim() : '',
            styles: arr('style'),
            paces: arr('pace') as DayPace[],
            months: arr('month'),
            who: arr('who'),
            budgets: arr('budget'),
            times: arr('time') as DayTime[],
            sort: s as LibrarySort,
          },
          0,
          AI_JUDGE_MAX,
        );
        return r.days;
      },
      id: dayKey,
      label: (d) => [d.title, `in ${d.cityKey}`, `stops: ${d.items.slice(0, 8).map((i) => i.title).join(', ')}`].join(' · '),
    },
  });
  // While the AI's answer is showing, only the days that really fit, best picks first.
  const fit = ai.matchedItems;

  return (
    <Screen>
      <LookGroup>
      <WorldTabs active="days" intro="One real day in a place, stop by stop, from travellers' trips. Add any of them to yours." />
      <FilterBar
        search={
          <AiSearchBar
            ai={ai}
            placeholder="Ask: an easy food day in Lisbon"
            ideas={['An easy food day in Lisbon', 'A family day out in San Diego', 'A late start and a night out in Tokyo']}
            renderOff={(toggle) => <WhereField value={to} onChange={setTo} accessory={toggle} />}
          />
        }
        count={fit ? fit.length : found.total}
        noun={['day', 'days']}
        onClear={
          filtered
            ? () => {
                setTo('');
                setStyles([]);
                setPaces([]);
                setMonths([]);
                setWho([]);
                setBudgets([]);
                setTimes([]);
              }
            : undefined
        }
        sorts={SORTS}
        sort={sort}
        onSort={setSort}>
        <MultiSelect label="Month" values={months} options={MONTH_OPTIONS} onChange={setMonths} />
        <MultiSelect label="Style" values={styles} options={STYLE_OPTIONS} onChange={setStyles} />
        <MultiSelect label="Who it suits" values={who} options={WHO_OPTIONS} onChange={setWho} />
        <MultiSelect label="Time of day" values={times} options={TIMES} onChange={(v) => setTimes(v as DayTime[])} />
        <MultiSelect label="Pace" values={paces} options={PACES} onChange={(v) => setPaces(v as DayPace[])} />
        <MultiSelect label="Budget" values={budgets} options={BUDGET_OPTIONS} onChange={setBudgets} />
      </FilterBar>
      <AiAnswer ai={ai} />
      <ErrorText message={found.error} />
      {!fit && !found.loading && found.total === 0 && (
        <ThemedText themeColor="textSecondary">{filtered ? 'No days like that yet. Try a wider place, or fewer filters.' : 'No sample days yet.'}</ThemedText>
      )}
      {fit ? (
        <>
          <AiPicksHead ai={ai} noun="days" />
          <CardGrid>
            {fit.map((d) => (
              <View key={dayKey(d)} style={{ flex: 1, gap: Spacing.one }}>
                {ai.whyOf(dayKey(d)) ? <PickWhy why={ai.whyOf(dayKey(d))!} /> : null}
                <DayPreview day={d} showCity />
              </View>
            ))}
          </CardGrid>
          {!fit.length ? <ThemedText themeColor="textSecondary">Nothing here fits that question. Try asking it another way.</ThemedText> : null}
        </>
      ) : (
        <>
          <CardGrid>
            {found.rows.map((d) => (
              <DayPreview key={dayKey(d)} day={d} showCity />
            ))}
          </CardGrid>
          <ShowMore shown={found.rows.length} total={found.total} noun="days" onPress={found.more} />
        </>
      )}
      </LookGroup>
    </Screen>
  );
}
