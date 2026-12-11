import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ExploreTabs, FilterBar, MultiSelect, SingleSelect } from '@/components/explore-ui';
import { CardGrid } from '@/components/place-card';
import { LoungeCard, LoungeShelf } from '@/components/lounge-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLoad } from '@/hooks/use-load';
import { loadLoungeReviews } from '@/lib/api';
import { accessTo, AIRPORTS, airportByCode, LOUNGES, loungeDetails, loungesFor, ratingSummary } from '@/lib/lounges';
import { selectAllLoungeReviews, selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import { walletSize } from '@/lib/wallet';

type LoungeSort = 'rated' | 'az' | 'terminal';
const LOUNGE_SORTS: { value: LoungeSort; label: string }[] = [
  { value: 'rated', label: 'Yours, then top rated' },
  { value: 'terminal', label: 'By terminal' },
  { value: 'az', label: 'A to Z' },
];
type RatingBand = 'top' | 'good' | 'mixed' | 'none';
const RATINGS: { value: RatingBand; label: string }[] = [
  { value: 'top', label: '4.5 stars and up' },
  { value: 'good', label: '4 to 4.5 stars' },
  { value: 'mixed', label: 'Under 4 stars' },
  { value: 'none', label: 'Not rated yet' },
];
const bandOf = (avg: number): RatingBand => (!avg ? 'none' : avg >= 4.5 ? 'top' : avg >= 4 ? 'good' : 'mixed');

/** Explore → Lounges: the lounges at an airport, and which ones your cards and status get you into. */
export default function LoungesScreen() {
  const params = useLocalSearchParams<{ airport?: string }>();
  const user = useStore(selectCurrentUser);
  const stored = useStore(selectMyWallet);
  const wallet = stored && walletSize(stored) > 0 ? stored : null;
  const home = user?.homeAirport && airportByCode(user.homeAirport) ? user.homeAirport : undefined;
  const code = (params.airport && airportByCode(params.airport) ? params.airport : (home ?? 'LAX')).toUpperCase();
  const [onlyMine, setOnlyMine] = useState(false);
  const [kind, setKind] = useState<string[]>([]);
  const [rating, setRating] = useState<RatingBand[]>([]);
  const [sort, setSort] = useState<LoungeSort>('rated');
  const theme = useTheme();
  const reviews = useStore(selectAllLoungeReviews);
  // Every lounge's ratings: the shelves span all airports.
  useLoad(() => loadLoungeReviews(LOUNGES.map((l) => l.id)), 'all');

  const found = loungesFor(code, wallet)!;
  const rated = (id: string) => ratingSummary(reviews?.[id] ?? [])?.average ?? 0;
  const kinds = [...new Set(found.lounges.map((l) => loungeDetails(l.lounge).kindLabel))].sort();
  const shown = found.lounges
    .filter(
      (l) =>
        (!onlyMine || l.access.yours) &&
        (!kind.length || kind.includes(loungeDetails(l.lounge).kindLabel)) &&
        (!rating.length || rating.includes(bandOf(rated(l.lounge.id)))),
    )
    .sort((a, b) =>
      sort === 'az'
        ? a.lounge.name.localeCompare(b.lounge.name)
        : sort === 'terminal'
          ? a.lounge.terminal.localeCompare(b.lounge.terminal)
          : Number(!!b.access.yours) - Number(!!a.access.yours) || rated(b.lounge.id) - rated(a.lounge.id),
    );
  const activeCount = [onlyMine, kind.length, rating.length].filter(Boolean).length;
  const mine = found.lounges.filter((l) => l.access.yours).length;

  // Shelves across every airport: yours (home airport first), top rated, and the most luxurious.
  const all = (id: string) => reviews?.[id] ?? [];
  const yours = wallet
    ? LOUNGES.filter((l) => accessTo(l, wallet).yours).sort((a, b) => Number(b.airport === home) - Number(a.airport === home))
    : [];
  const topRated = LOUNGES.map((l) => ({ l, r: ratingSummary(all(l.id)) }))
    .filter((x) => x.r)
    .sort((a, b) => b.r!.average - a.r!.average || b.r!.count - a.r!.count)
    .slice(0, 10)
    .map((x) => x.l);

  return (
    <Screen>
      <ExploreTabs active="lounges" intro="Airport lounges, and which ones your cards, memberships and airline status get you into." />

      <LoungeShelf title="Lounges you can use">
        {yours.map((l) => (
          <LoungeCard key={l.id} lounge={l} reviews={all(l.id)} note={l.airport === home ? 'Home' : undefined} />
        ))}
      </LoungeShelf>
      <LoungeShelf title="Top rated by travellers">
        {topRated.map((l) => (
          <LoungeCard key={l.id} lounge={l} reviews={all(l.id)} />
        ))}
      </LoungeShelf>

      <ThemedText type="smallBold" style={{ fontSize: 18, lineHeight: 24 }}>
        Browse by airport
      </ThemedText>
      <FilterBar
        count={shown.length}
        noun={['lounge', 'lounges']}
        onClear={
          activeCount
            ? () => {
                setOnlyMine(false);
                setKind([]);
                setRating([]);
              }
            : undefined
        }
        sorts={LOUNGE_SORTS}
        sort={sort}
        onSort={setSort}>
        <SingleSelect
          label="Airport"
          value={code}
          options={AIRPORTS.map((a) => ({ value: a.code, label: `${a.code} · ${a.city}${a.code === home ? ' (home)' : ''}` }))}
          onChange={(v) => router.setParams({ airport: v })}
        />
        <MultiSelect label="Type" values={kind} options={kinds.map((k) => ({ value: k, label: k }))} onChange={setKind} />
        <MultiSelect label="Rating" values={rating} options={RATINGS} onChange={setRating} />
        {wallet ? (
          <MultiSelect label="Access" values={onlyMine ? ['mine'] : []} options={[{ value: 'mine', label: 'Ones I can use' }]} onChange={(v) => setOnlyMine(v.length > 0)} />
        ) : null}
      </FilterBar>

      {wallet ? (
        <View style={styles.bar}>
          <ThemedText type="small" themeColor="textSecondary">
            {mine ? `You can use ${mine} of ${found.lounges.length} lounges here` : `None of the ${found.lounges.length} lounges here match your wallet`}
          </ThemedText>
        </View>
      ) : (
        <Link href={user ? '/wallet' : '/sign-in'}>
          <ThemedText type="small" style={{ color: Accent }}>
            {user ? 'Add your cards and memberships to see which lounges you can use →' : 'Sign in and add your cards to see which lounges you can use →'}
          </ThemedText>
        </Link>
      )}

      <CardGrid wide={3}>
        {shown.map(({ lounge, access }) => {
          const rating = ratingSummary(reviews?.[lounge.id] ?? []);
          return (
            <Link key={lounge.id} href={`/lounges/${lounge.id}`} asChild>
              <Pressable style={StyleSheet.flatten([styles.card, { borderColor: access.yours ? Accent : theme.backgroundSelected }])}>
                <View style={styles.head}>
                  <ThemedText type="smallBold" style={{ fontSize: 15, flex: 1 }} numberOfLines={1}>
                    {lounge.name}
                  </ThemedText>
                  {access.yours ? (
                    <ThemedText type="small" style={styles.yours}>
                      You&apos;re in
                    </ThemedText>
                  ) : null}
                </View>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {[lounge.terminal, loungeDetails(lounge).kindLabel, rating ? `★ ${rating.average.toFixed(1)}` : null].filter(Boolean).join(' · ')}
                </ThemedText>
                {access.yours ? (
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    With {access.yours}
                  </ThemedText>
                ) : null}
              </Pressable>
            </Link>
          );
        })}
      </CardGrid>

      <ThemedText type="small" themeColor="textSecondary">
        A starter guide to major airports. Guest rules, visit limits and hours change often, so check with the lounge before you go.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  card: { borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4, gap: 2, height: '100%' },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  yours: { color: Accent, fontSize: 12, fontWeight: '700' },
});
