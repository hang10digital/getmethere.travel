import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ExploreTabs, FilterPanel, Select } from '@/components/explore-ui';
import { CardGrid, Photo } from '@/components/place-card';
import { LoungeCard, LoungeShelf } from '@/components/lounge-card';
import { Stars } from '@/components/stars';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLoad } from '@/hooks/use-load';
import { loadLoungeReviews } from '@/lib/api';
import { accessTo, AIRPORTS, airportByCode, LOUNGES, loungeDetails, loungeKind, loungesFor, ratingSummary } from '@/lib/lounges';
import { usePlacePhoto } from '@/lib/place-photos';
import { selectAllLoungeReviews, selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import { walletSize } from '@/lib/wallet';

type LoungeSort = 'rated' | 'az' | 'terminal';
const LOUNGE_SORTS: { value: LoungeSort; label: string }[] = [
  { value: 'rated', label: 'Yours, then top rated' },
  { value: 'terminal', label: 'By terminal' },
  { value: 'az', label: 'A to Z' },
];
const RATINGS = [4, 4.5].map((n) => ({ value: n, label: `${n}+ stars` }));

/** Explore → Lounges: the lounges at an airport, and which ones your cards and status get you into. */
export default function LoungesScreen() {
  const params = useLocalSearchParams<{ airport?: string }>();
  const user = useStore(selectCurrentUser);
  const stored = useStore(selectMyWallet);
  const wallet = stored && walletSize(stored) > 0 ? stored : null;
  const home = user?.homeAirport && airportByCode(user.homeAirport) ? user.homeAirport : undefined;
  const code = (params.airport && airportByCode(params.airport) ? params.airport : (home ?? 'LAX')).toUpperCase();
  const [onlyMine, setOnlyMine] = useState(false);
  const [kind, setKind] = useState<string>();
  const [minRating, setMinRating] = useState<number>();
  const [sort, setSort] = useState<LoungeSort>('rated');
  const [showFilters, setShowFilters] = useState(true);
  const theme = useTheme();
  const reviews = useStore(selectAllLoungeReviews);
  // Every lounge's ratings: the shelves span all airports.
  useLoad(() => loadLoungeReviews(LOUNGES.map((l) => l.id)), 'all');

  const found = loungesFor(code, wallet)!;
  const photo = usePlacePhoto(`${found.airport.city} skyline`);
  const rated = (id: string) => ratingSummary(reviews?.[id] ?? [])?.average ?? 0;
  const kinds = [...new Set(found.lounges.map((l) => loungeDetails(l.lounge).kindLabel))].sort();
  const shown = found.lounges
    .filter(
      (l) =>
        (!onlyMine || l.access.yours) &&
        (!kind || loungeDetails(l.lounge).kindLabel === kind) &&
        (!minRating || rated(l.lounge.id) >= minRating),
    )
    .sort((a, b) =>
      sort === 'az'
        ? a.lounge.name.localeCompare(b.lounge.name)
        : sort === 'terminal'
          ? a.lounge.terminal.localeCompare(b.lounge.terminal)
          : Number(!!b.access.yours) - Number(!!a.access.yours) || rated(b.lounge.id) - rated(a.lounge.id),
    );
  const activeCount = [onlyMine, kind, minRating].filter(Boolean).length;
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
  const luxury = LOUNGES.filter((l) => ['premium', 'centurion', 'chase'].includes(loungeKind(l))).sort(
    (a, b) => Number(loungeKind(b) === 'premium') - Number(loungeKind(a) === 'premium'),
  );

  return (
    <Screen wide>
      <ExploreTabs active="lounges" intro="Airport lounges, and which ones your cards, memberships and airline status get you into." />

      <LoungeShelf title="Lounges you can use" hint="With your cards, memberships and status.">
        {yours.map((l) => (
          <LoungeCard key={l.id} lounge={l} reviews={all(l.id)} note={l.airport === home ? 'Home airport' : undefined} />
        ))}
      </LoungeShelf>
      <LoungeShelf title="Top rated by travellers">
        {topRated.map((l) => (
          <LoungeCard key={l.id} lounge={l} reviews={all(l.id)} />
        ))}
      </LoungeShelf>
      <LoungeShelf title="Luxury lounges" hint="First class lounges, business class flagships and the best card lounges.">
        {luxury.map((l) => (
          <LoungeCard key={l.id} lounge={l} reviews={all(l.id)} note={loungeKind(l) === 'premium' ? 'Business & first' : undefined} />
        ))}
      </LoungeShelf>

      <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
        Browse by airport
      </ThemedText>
      <FilterPanel
        open={showFilters}
        onToggle={() => setShowFilters(!showFilters)}
        activeCount={activeCount}
        count={shown.length}
        noun={['lounge', 'lounges']}
        onClear={
          activeCount
            ? () => {
                setOnlyMine(false);
                setKind(undefined);
                setMinRating(undefined);
              }
            : undefined
        }
        sorts={LOUNGE_SORTS}
        sort={sort}
        onSort={setSort}>
        <Select
          label="Airport"
          value={code}
          options={AIRPORTS.map((a) => ({ value: a.code, label: `${a.code} · ${a.city}${a.code === home ? ' (home)' : ''}` }))}
          onChange={(v) => v && router.setParams({ airport: v })}
        />
        <Select label="Type" any="Any type" value={kind} options={kinds.map((k) => ({ value: k, label: k }))} onChange={setKind} />
        <Select label="Rating" any="Any rating" value={minRating} options={RATINGS} onChange={setMinRating} />
        {wallet ? (
          <Select
            label="Access"
            any="All lounges"
            value={onlyMine ? 'mine' : undefined}
            options={[{ value: 'mine', label: 'Ones I can use' }]}
            onChange={(v) => setOnlyMine(!!v)}
          />
        ) : null}
      </FilterPanel>

      <View>
        <Photo id={code} url={photo?.url} icon="🛋️" height={220} />
        <View style={styles.overlay}>
          <ThemedText style={styles.kicker}>
            {found.airport.city} · {code}
          </ThemedText>
          <ThemedText style={styles.title}>{found.airport.name}</ThemedText>
        </View>
      </View>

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

      <CardGrid wide={2}>
        {shown.map(({ lounge, access }) => {
          const rating = ratingSummary(reviews?.[lounge.id] ?? []);
          return (
            <Link key={lounge.id} href={`/lounges/${lounge.id}`} asChild>
              <Pressable style={StyleSheet.flatten([styles.card, { borderColor: access.yours ? Accent : theme.backgroundSelected }])}>
                <View style={styles.head}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                      {lounge.name}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {lounge.terminal} · {loungeDetails(lounge).kindLabel}
                    </ThemedText>
                  </View>
                  {access.yours ? (
                    <View style={styles.badge}>
                      <ThemedText type="small" style={styles.badgeText}>
                        You&apos;re in
                      </ThemedText>
                    </View>
                  ) : null}
                </View>
                {rating ? (
                  <View style={styles.rating}>
                    <Stars value={rating.average} size={14} />
                    <ThemedText type="small" themeColor="textSecondary">
                      {rating.average.toFixed(1)} · {rating.count} {rating.count === 1 ? 'rating' : 'ratings'}
                    </ThemedText>
                  </View>
                ) : null}
                {access.yours ? (
                  <ThemedText type="small">
                    With {access.yours}
                    {access.condition ? `, ${access.condition}` : ''}
                  </ThemedText>
                ) : null}
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                  Who gets in: {access.rules}
                </ThemedText>
                <ThemedText type="small" style={{ color: Accent }}>
                  See the lounge →
                </ThemedText>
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
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.9 },
  title: { color: '#ffffff', fontSize: 26, lineHeight: 32, fontWeight: '800' },
  rating: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.one, height: '100%' },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  badge: { backgroundColor: AccentTint, borderRadius: 6, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  badgeText: { color: Accent, fontSize: 12, fontWeight: '700' },
});
