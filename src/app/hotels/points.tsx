import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { IdeaTile, RewardsTile } from '@/components/award-ui';
import { CitySection } from '@/components/city-ui';
import { FilterBar, MultiSelect, SearchBox } from '@/components/explore-ui';
import { HotelAwardCard, HotelAwardRow, HyattChart, perkFor, PricingTile } from '@/components/hotel-award-card';
import { HotelTabs } from '@/components/hotel-tabs';
import { LineIcon } from '@/components/line-icon';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { PointsUpsell } from '@/components/upgrade-card';
import { Grid, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadWallet } from '@/lib/api';
import { AWARD_IDEAS } from '@/lib/award-ideas';
import { centsPerPoint, pricingOf, SAMPLE_AWARD_STAYS, STAY_VERDICT, stayVerdict, staySearchText, type AwardStay, type StayVerdict } from '@/lib/award-stays';
import { cityKeyOf } from '@/lib/discover';
import { townOf, useHomeCity } from '@/lib/hotel-search';
import { usePointsAccess } from '@/lib/plan-gates';
import { bookableWith, bookPaths } from '@/lib/points-deals';
import { rewardsById, rewardsPrograms, transfersInto, type RewardsProgram } from '@/lib/rewards';
import { selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import type { Wallet } from '@/lib/wallet';
import { usePageMeta } from '@/lib/page-meta';

const HOTEL_IDEAS = AWARD_IDEAS.filter((i) => i.cabin === 'Hotel');
const MINE = '_mine';
const POINT_BANDS = [
  { min: 0, max: 20000, label: 'Under 20k' },
  { min: 20000, max: 50000, label: '20k to 50k' },
  { min: 50000, max: 100000, label: '50k to 100k' },
  { min: 100000, max: Infinity, label: '100k+' },
];
const VALUE_OPTIONS: { value: StayVerdict; label: string; hint?: string }[] = [
  { value: 'great', label: STAY_VERDICT.great.label, hint: '30%+ over usual' },
  { value: 'good', label: STAY_VERDICT.good.label },
  { value: 'fair', label: STAY_VERDICT.fair.label },
  { value: 'cash', label: STAY_VERDICT.cash.label },
  { value: 'fixed', label: 'Fixed value', hint: 'ALL Accor' },
];
type Perk = 'freeNight' | 'freeNightMine' | 'chart' | 'allInclusive';
const PERK_OPTIONS: { value: Perk; label: string; hint?: string }[] = [
  { value: 'freeNight', label: '4th or 5th night free', hint: 'Marriott, Hilton, IHG' },
  { value: 'freeNightMine', label: 'Free night I qualify for', hint: 'From your status' },
  { value: 'chart', label: 'Award chart price', hint: 'Hyatt categories' },
  { value: 'allInclusive', label: 'All-inclusive' },
];
type Have = 'have' | 'transfer' | 'nearly';
const HAVE_OPTIONS: { value: Have; label: string; hint?: string }[] = [
  { value: 'have', label: 'I have enough', hint: 'In the program' },
  { value: 'transfer', label: 'Enough with transfers', hint: 'From card points' },
  { value: 'nearly', label: 'Nearly enough', hint: 'Within 20%' },
];
function haveFor(s: AwardStay, wallet: Wallet | null | undefined): Have | null {
  const paths = bookPaths(s.program, wallet);
  if (paths.some((p) => p.kind === 'held' && (p.have ?? 0) >= s.points)) return 'have';
  if (paths.some((p) => p.kind === 'transfer' && (p.have ?? 0) >= s.points)) return 'transfer';
  if (paths.some((p) => (p.have ?? 0) >= s.points * 0.8)) return 'nearly';
  return null;
}

type Sort = 'home' | 'value' | 'points' | 'luxury';
const byValue = (a: AwardStay, b: AwardStay) => centsPerPoint(b) - centsPerPoint(a);

/**
 * Explore → Hotels → Points: staying on points rather than cash. Real hotels with typical award prices
 * (samples until there's a hotel award feed), searchable by city or hotel and filtered by program
 * (incl. "Ones I can book" from the Wallet), points a night, value against cash, perks (4th/5th night
 * free, award chart, all-inclusive) and My points. Cards or a compact list. Under them, how each program
 * prices a free night, Hyatt's chart, the tricks that stretch hotel points and the card points that move in.
 */
function HotelPointsScreenBody() {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const wallet = useStore(selectMyWallet);
  useLoad(() => loadWallet(), user?.id ?? '');
  const home = useHomeCity();
  const homeKey = cityKeyOf(home) ?? '';
  const [query, setQuery] = useState('');
  const [programs, setPrograms] = useState<string[]>([]);
  const [band, setBand] = useState<number[]>([]);
  const [value, setValue] = useState<StayVerdict[]>([]);
  const [perks, setPerks] = useState<Perk[]>([]);
  const [have, setHave] = useState<Have[]>([]);
  const [view, setView] = useState<'cards' | 'list'>('cards');
  const [sort, setSort] = useState<Sort>('home');

  const hotelPrograms = rewardsPrograms('hotel');
  const nearHome = (s: AwardStay) => !!homeKey && cityKeyOf(s.metro ?? s.city) === homeKey;
  const sorts: { value: Sort; label: string; compare: (a: AwardStay, b: AwardStay) => number }[] = [
    ...(homeKey ? [{ value: 'home' as const, label: `${townOf(home)} first`, compare: (a: AwardStay, b: AwardStay) => Number(nearHome(b)) - Number(nearHome(a)) || byValue(a, b) }] : []),
    { value: 'value', label: 'Best value', compare: byValue },
    { value: 'points', label: 'Fewest points', compare: (a, b) => a.points - b.points },
    { value: 'luxury', label: 'Highest cash rate', compare: (a, b) => b.cash - a.cash },
  ];
  const activeSort = sorts.find((s) => s.value === sort) ?? sorts[0];
  const mine = useMemo(() => new Set(bookableWith(hotelPrograms.map((p) => p.id), wallet)), [hotelPrograms, wallet]);
  const hasBalances = !!wallet?.points.length;

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = SAMPLE_AWARD_STAYS.filter((s) => {
    const text = staySearchText(s, rewardsById(s.program)?.name);
    const perk = perkFor(s, wallet);
    return (
      words.every((w) => text.includes(w)) &&
      (!programs.length || programs.some((p) => (p === MINE ? mine.has(s.program) : p === s.program))) &&
      (!band.length || band.some((i) => s.points >= POINT_BANDS[i].min && s.points < POINT_BANDS[i].max)) &&
      (!value.length || value.includes(stayVerdict(s))) &&
      (!perks.length ||
        perks.every((k) =>
          k === 'freeNight' ? !!perk : k === 'freeNightMine' ? !!perk?.yours : k === 'chart' ? pricingOf(s) === 'chart' : !!s.allInclusive,
        )) &&
      (!have.length || have.includes(haveFor(s, wallet) as Have))
    );
  }).sort(activeSort.compare);

  const filtered = !!(query.trim() || programs.length || band.length || value.length || perks.length || have.length);
  const clear = () => {
    setQuery('');
    setPrograms([]);
    setBand([]);
    setValue([]);
    setPerks([]);
    setHave([]);
  };
  const shownCategories = new Set(results.map((s) => s.category).filter((c): c is string => !!c));
  const cards = [...new Map(hotelPrograms.flatMap((h) => transfersInto(h.id).map((t) => [t.from.id, t.from] as const))).values()];
  const programOptions = [
    ...(mine.size ? [{ value: MINE, label: 'Ones I can book', hint: `${mine.size}` }] : []),
    ...[...hotelPrograms]
      .sort((a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)))
      .map((r) => ({ value: r.id, label: r.name, hint: mine.has(r.id) ? 'Yours' : undefined })),
  ];

  return (
    <Screen>
      <HotelTabs active="points" />

      {/* Row one: search and the view switch. Row two: the filters, count and sort. */}
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <SearchBox compact value={query} onChange={setQuery} placeholder="Search a city or hotel" />
          <View style={styles.searchIcon} pointerEvents="none">
            <LineIcon name="search" color={theme.textSecondary} size={16} />
          </View>
        </View>
        <Segmented
          accessibilityLabel="View"
          value={view}
          onChange={setView}
          options={[
            { value: 'cards', label: 'Cards' },
            { value: 'list', label: 'List' },
          ]}
        />
      </View>
      <FilterBar count={results.length} noun={['hotel', 'hotels']} onClear={filtered ? clear : undefined} sorts={sorts} sort={activeSort.value} onSort={setSort}>
        <MultiSelect label="Program" values={programs} options={programOptions} onChange={setPrograms} />
        <MultiSelect label="Points a night" values={band} options={POINT_BANDS.map((b, i) => ({ value: i, label: b.label }))} onChange={setBand} />
        <MultiSelect label="Value" values={value} options={VALUE_OPTIONS} onChange={setValue} />
        <MultiSelect label="Perks" values={perks} options={PERK_OPTIONS} onChange={setPerks} />
        {hasBalances ? <MultiSelect label="My points" values={have} options={HAVE_OPTIONS} onChange={setHave} /> : null}
      </FilterBar>

      {results.length === 0 ? <ThemedText themeColor="textSecondary">No hotels match. Try another city or fewer filters.</ThemedText> : null}
      {view === 'cards' ? (
        <CardGrid>
          {results.map((s) => (
            <HotelAwardCard key={s.id} stay={s} wallet={wallet} sample />
          ))}
        </CardGrid>
      ) : (
        <View style={{ gap: Spacing.two }}>
          {results.map((s) => (
            <HotelAwardRow key={s.id} stay={s} wallet={wallet} sample />
          ))}
        </View>
      )}

      <CitySection title="How each program prices a free night" more={{ href: '/rewards', label: 'All rewards programs' }}>
        <Grid minWidth={260} max={3} rowGap={Spacing.three}>
          {hotelPrograms.map((r) => (
            <PricingTile key={r.id} p={r} wallet={wallet} />
          ))}
          <Link href="/rewards/tools/award-value" asChild>
            <Pressable style={StyleSheet.flatten([styles.hub, { backgroundColor: theme.backgroundElement }])}>
              <ThemedText type="smallBold">Is this stay worth the points? →</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Put in the cash rate and the points price, and see what each point gets you.
              </ThemedText>
            </Pressable>
          </Link>
        </Grid>
      </CitySection>

      <CitySection title="World of Hyatt award chart" note="Points a night for a standard room, since 20 May 2026. Categories on this page are highlighted.">
        <HyattChart mark={shownCategories} />
      </CitySection>

      <CitySection title="Ways to stretch hotel points" more={{ href: '/rewards/learn/hotel-points', label: 'Hotel points how-to' }}>
        <Grid minWidth={300} max={3} rowGap={Spacing.three}>
          {HOTEL_IDEAS.map((i) => (
            <IdeaTile key={i.id} idea={i} />
          ))}
        </Grid>
      </CitySection>

      <HotelProgramsSection />

      {cards.length ? (
        <CitySection title="Card points that move to hotels">
          <Grid minWidth={240} max={3}>
            {cards.map((r: RewardsProgram) => (
              <RewardsTile key={r.id} r={r} />
            ))}
          </Grid>
        </CitySection>
      ) : null}
      <View />
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' },
  search: { flexGrow: 1, flexBasis: 280, maxWidth: 560 },
  searchIcon: { position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' },
  hub: { borderRadius: 14, padding: Spacing.three, gap: 4, height: '100%' },
});

/** Hotel programs: free for everyone, as the old Guides tab was. */
function HotelProgramsSection() {
  return (
    <CitySection title="Hotel programs" note="How each program earns, what a free night costs, and what status gets you." more={{ href: '/rewards', label: 'All rewards programs' }}>
      <Grid minWidth={240} max={3}>
        {rewardsPrograms('hotel').map((r) => (
          <RewardsTile key={r.id} r={r} />
        ))}
      </Grid>
    </CitySection>
  );
}

/** Points tools come with Explorer and Jetsetter (src/lib/plan-gates.ts); everyone else sees what they'd get. */
export default function HotelPointsScreen() {
  usePageMeta({ title: 'Hotel stays on points', description: 'Hotel award stays you can book with points, with categories, perks and what each point is worth.' });
  const access = usePointsAccess();
  if (access) return <HotelPointsScreenBody />;
  return (
    <Screen>
      <HotelTabs active="points" intro="Stay on points instead of cash: where hotel points go furthest, how each program prices a night, and the tricks that stretch them." />
      {access === false ? <PointsUpsell /> : null}
      <HotelProgramsSection />
    </Screen>
  );
}
