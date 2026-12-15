import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FilterBar, MultiSelect, SingleSelect } from '@/components/explore-ui';
import { FlightTabs } from '@/components/flight-tabs';
import { CardGrid } from '@/components/place-card';
import { LoungeCard, LoungeShelf } from '@/components/lounge-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airportHref } from '@/lib/airport-guide';
import { accessTo, AIRPORTS, airportByCode, LOUNGES, loungeDetails, loungesFor } from '@/lib/lounges';
import { selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import { walletSize } from '@/lib/wallet';
import { usePageMeta } from '@/lib/page-meta';

type LoungeSort = 'yours' | 'az' | 'terminal';
const LOUNGE_SORTS: { value: LoungeSort; label: string }[] = [
  { value: 'yours', label: 'Yours first' },
  { value: 'terminal', label: 'By terminal' },
  { value: 'az', label: 'A to Z' },
];
/** Explore → Flights → Lounges: the lounges at an airport, and which ones your cards and status get you into. */
export default function LoungesScreen() {
  usePageMeta({ title: 'Airport lounges', description: 'Airport lounges by airport: who gets in with which card, status or ticket, hours and what travellers say.' });
  const params = useLocalSearchParams<{ airport?: string }>();
  const user = useStore(selectCurrentUser);
  const stored = useStore(selectMyWallet);
  const wallet = stored && walletSize(stored) > 0 ? stored : null;
  const home = user?.homeAirport && airportByCode(user.homeAirport) ? user.homeAirport : undefined;
  const code = (params.airport && airportByCode(params.airport) ? params.airport : (home ?? 'LAX')).toUpperCase();
  const [onlyMine, setOnlyMine] = useState(false);
  const [kind, setKind] = useState<string[]>([]);
  const [sort, setSort] = useState<LoungeSort>('yours');
  const theme = useTheme();

  const found = loungesFor(code, wallet)!;
  const kinds = [...new Set(found.lounges.map((l) => loungeDetails(l.lounge).kindLabel))].sort();
  const shown = found.lounges
    .filter(
      (l) =>
        (!onlyMine || l.access.yours) &&
        (!kind.length || kind.includes(loungeDetails(l.lounge).kindLabel)),
    )
    .sort((a, b) =>
      sort === 'az'
        ? a.lounge.name.localeCompare(b.lounge.name)
        : sort === 'terminal'
          ? a.lounge.terminal.localeCompare(b.lounge.terminal)
          : Number(!!b.access.yours) - Number(!!a.access.yours) || a.lounge.name.localeCompare(b.lounge.name),
    );
  const activeCount = [onlyMine, kind.length].filter(Boolean).length;
  const mine = found.lounges.filter((l) => l.access.yours).length;

  // Shelves across every airport: yours (home airport first) and the most luxurious.
  const yours = wallet
    ? LOUNGES.filter((l) => accessTo(l, wallet).yours).sort((a, b) => Number(b.airport === home) - Number(a.airport === home))
    : [];

  return (
    <Screen>
      <FlightTabs active="lounges" intro="Airport lounges, and which ones your cards, memberships and airline status get you into." />

      <LoungeShelf title="Lounges you can use">
        {yours.map((l) => (
          <LoungeCard key={l.id} lounge={l} note={l.airport === home ? 'Home' : undefined} />
        ))}
      </LoungeShelf>

      <View style={styles.bar}>
        <ThemedText type="smallBold" style={{ fontSize: 18, lineHeight: 24 }}>
          Browse by airport
        </ThemedText>
        <View style={{ flexDirection: 'row', gap: Spacing.three }}>
          <Link href={airportHref(code)}>
            <ThemedText type="small" style={{ color: Accent }}>
              About {code} →
            </ThemedText>
          </Link>
          <Link href="/flights/airports">
            <ThemedText type="small" style={{ color: Accent }}>
              All airports →
            </ThemedText>
          </Link>
        </View>
      </View>
      <FilterBar
        count={shown.length}
        noun={['lounge', 'lounges']}
        onClear={
          activeCount
            ? () => {
                setOnlyMine(false);
                setKind([]);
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
                  {[lounge.terminal, loungeDetails(lounge).kindLabel].join(' · ')}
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
