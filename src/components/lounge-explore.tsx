import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airportPhoto, commonsUrl } from '@/lib/airport-guide';
import type { LoungeChip } from '@/lib/lounge-search';
import type { Airport } from '@/lib/lounges';

import { CardGrid } from './place-card';
import { ThemedText } from './themed-text';
import { Button, Chip } from './ui';
import { HScroll } from './hscroll';

export type { LoungeChip };

const CHIPS: { value: LoungeChip; label: string; wallet?: boolean }[] = [
  { value: 'all', label: 'All lounges' },
  { value: 'mine', label: '✓ Ones I can use', wallet: true },
  { value: 'card', label: 'Card lounges' },
  { value: 'premium', label: 'Business & first' },
  { value: 'airline', label: 'Airline clubs' },
  { value: 'pp', label: 'Priority Pass' },
];

/** Quick picks under the search box (Chip: dark when picked). Picking one lists every match worldwide. */
export function LoungeChips({ value, onChange, withWallet }: { value: LoungeChip; onChange: (v: LoungeChip) => void; withWallet: boolean }) {
  return (
    <HScroll contentContainerStyle={styles.chips}>
      {CHIPS.filter((c) => !c.wallet || withWallet).map((c) => (
        <Chip key={c.value} label={c.label} selected={value === c.value} onPress={() => onChange(value === c.value && c.value !== 'all' ? 'all' : c.value)} />
      ))}
    </HScroll>
  );
}

/** Search and chip results: a count, a way back, then the cards. */
export function LoungeBrowse({ count, onClear, children }: { count: number; onClear: () => void; children: React.ReactNode[] }) {
  return (
    <View style={{ gap: Spacing.three }}>
      <View style={styles.head}>
        <ThemedText type="smallBold" style={{ fontSize: 18, lineHeight: 24 }}>
          {count ? `${count} ${count === 1 ? 'lounge' : 'lounges'}` : 'No lounges match'}
        </ThemedText>
        <Pressable onPress={onClear} accessibilityRole="button">
          <ThemedText type="small" style={{ color: Accent }}>
            Clear search
          </ThemedText>
        </Pressable>
      </View>
      {count ? (
        <CardGrid wide={3}>{children}</CardGrid>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Try an airport code (JFK), a city (Tokyo), a card (Sapphire Reserve) or a kind of lounge (first class).
        </ThemedText>
      )}
    </View>
  );
}

/** For travellers with no cards in their wallet yet: the one thing that makes this page personal. */
export function WalletNudge({ signedIn }: { signedIn: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.nudge, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={styles.nudgeIcon}>💳</ThemedText>
      <View style={{ flex: 1, minWidth: 220, gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          See which lounges you can get into
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Add your credit cards, memberships and airline status, and every lounge you can use gets a green tick.
        </ThemedText>
      </View>
      <Button label={signedIn ? 'Add your cards' : 'Sign in to add cards'} variant="secondary" onPress={() => router.push(signedIn ? '/wallet' : '/sign-in')} />
    </View>
  );
}

/** An airport in the browse row: its photo, code and city, and how many lounges (and how many are yours). */
export function AirportTile({
  airport,
  lounges,
  yours,
  note,
  selected,
  onPress,
}: {
  airport: Airport;
  lounges: number;
  yours: number;
  note?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const photo = airportPhoto(airport.code);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${airport.city} ${airport.code}, ${lounges} lounges`}
      style={({ pressed }) => [styles.tile, { borderColor: selected ? theme.text : 'transparent', opacity: pressed ? 0.85 : 1 }]}>
      <View style={[styles.tilePhoto, { backgroundColor: theme.backgroundElement }]}>
        {photo ? (
          <Image source={{ uri: commonsUrl(photo, 500) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        ) : null}
        <View style={styles.shade} />
        <View style={styles.tileText}>
          <ThemedText style={styles.code}>{airport.code}</ThemedText>
          <ThemedText style={styles.city} numberOfLines={1}>
            {airport.city}
          </ThemedText>
        </View>
        {note ? (
          <View style={[styles.note, { backgroundColor: theme.background }]}>
            <ThemedText style={{ fontSize: 11, lineHeight: 14, fontWeight: '600' }}>{note}</ThemedText>
          </View>
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ paddingHorizontal: 2 }}>
        {lounges} {lounges === 1 ? 'lounge' : 'lounges'}
        {yours ? <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>{` · ${yours} for you`}</ThemedText> : null}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: Spacing.two, paddingVertical: 2 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  nudge: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, borderRadius: 16, padding: Spacing.three + 2, borderLeftWidth: 4, borderLeftColor: Accent },
  nudgeIcon: { fontSize: 28, lineHeight: 34 },
  tile: { gap: 6, borderWidth: 2, borderRadius: 16, padding: 2 },
  tilePhoto: { height: 110, borderRadius: 12, overflow: 'hidden', justifyContent: 'flex-end' },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.32)' },
  tileText: { padding: Spacing.two + 2 },
  code: { color: '#fff', fontSize: 22, lineHeight: 26, fontWeight: '800', letterSpacing: 0.5 },
  city: { color: '#fff', fontSize: 13, lineHeight: 17, fontWeight: '600' },
  note: { position: 'absolute', top: 8, right: 8, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
});

