import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ExploreTabs, FilterRow, Pill } from '@/components/explore-ui';
import { CardGrid, Photo } from '@/components/place-card';
import { Stars } from '@/components/stars';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLoad } from '@/hooks/use-load';
import { loadLoungeReviews } from '@/lib/api';
import { AIRPORTS, airportByCode, loungeDetails, loungesAt, loungesFor, ratingSummary } from '@/lib/lounges';
import { usePlacePhoto } from '@/lib/place-photos';
import { selectAllLoungeReviews, selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import { walletSize } from '@/lib/wallet';

/** Explore → Lounges: the lounges at an airport, and which ones your cards and status get you into. */
export default function LoungesScreen() {
  const params = useLocalSearchParams<{ airport?: string }>();
  const user = useStore(selectCurrentUser);
  const stored = useStore(selectMyWallet);
  const wallet = stored && walletSize(stored) > 0 ? stored : null;
  const home = user?.homeAirport && airportByCode(user.homeAirport) ? user.homeAirport : undefined;
  const code = (params.airport && airportByCode(params.airport) ? params.airport : (home ?? 'LAX')).toUpperCase();
  const [onlyMine, setOnlyMine] = useState(false);
  const theme = useTheme();
  const reviews = useStore(selectAllLoungeReviews);
  useLoad(() => loadLoungeReviews(loungesAt(code).map((l) => l.id)), code);

  const found = loungesFor(code, wallet)!;
  const photo = usePlacePhoto(`${found.airport.city} skyline`);
  const shown = found.lounges.filter((l) => !onlyMine || l.access.yours);
  const mine = found.lounges.filter((l) => l.access.yours).length;

  return (
    <Screen wide>
      <ExploreTabs active="lounges" intro="Airport lounges, and which ones your cards, memberships and airline status get you into." />

      <FilterRow>
        {AIRPORTS.map((a) => (
          <Pill key={a.code} label={a.code === home ? `${a.code} · home` : a.code} selected={a.code === code} onPress={() => router.setParams({ airport: a.code })} />
        ))}
      </FilterRow>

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
          {mine > 0 && <Pill label="Only mine" selected={onlyMine} onPress={() => setOnlyMine(!onlyMine)} />}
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
