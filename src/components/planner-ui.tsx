import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { PlannerCard as Planner } from '@/lib/pro';

import { Avatar } from './avatar';
import { ThemedText } from './themed-text';

/** The planner's logo when they have one, else their profile photo or initials. */
export function PlannerMark({ planner, size = 56 }: { planner: Pick<Planner, 'userId' | 'name' | 'avatarUrl' | 'logoUrl'>; size?: number }) {
  const theme = useTheme();
  if (planner.logoUrl)
    return (
      <View style={[styles.logo, { width: size, height: size, borderColor: theme.backgroundSelected, backgroundColor: '#ffffff' }]}>
        <Image source={{ uri: planner.logoUrl }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
      </View>
    );
  return <Avatar user={{ id: planner.userId, name: planner.name, avatarUrl: planner.avatarUrl }} size={size} />;
}

/** One planner in Find a travel planner. */
export function PlannerCard({ planner }: { planner: Planner }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push(`/planners/${planner.userId}`)}
      accessibilityRole="link"
      style={({ pressed }) => [styles.card, { borderColor: theme.backgroundSelected, backgroundColor: pressed ? theme.backgroundElement : theme.background }]}>
      <View style={styles.head}>
        <PlannerMark planner={planner} />
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold" style={{ fontSize: 17 }} numberOfLines={1}>
            {planner.businessName || planner.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[planner.businessName ? planner.name : '', planner.basedIn].filter(Boolean).join(' · ')}
          </ThemedText>
        </View>
      </View>
      {planner.tagline ? (
        <ThemedText type="small" numberOfLines={2}>
          {planner.tagline}
        </ThemedText>
      ) : null}
      {planner.destinations.length ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          📍 {planner.destinations.join(', ')}
        </ThemedText>
      ) : null}
      {planner.specialties.length ? (
        <View style={styles.tags}>
          {planner.specialties.slice(0, 4).map((s) => (
            <View key={s} style={[styles.tag, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" style={{ fontSize: 12 }}>
                {s}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

export function Tags({ items }: { items: string[] }) {
  const theme = useTheme();
  return (
    <View style={styles.tags}>
      {items.map((s) => (
        <View key={s} style={[styles.tag, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="small">{s}</ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: Spacing.three, gap: Spacing.two, height: '100%' },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  logo: { borderRadius: 12, borderWidth: 1, overflow: 'hidden', padding: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one + 2 },
  tag: { borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: 3 },
});
