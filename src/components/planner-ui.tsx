import { Image } from '@/components/image';
import { useProVisible } from '@/lib/site-settings';
import { LinearGradient } from 'expo-linear-gradient';
import { type Href, Redirect, router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, coverGradient, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { curatedCover } from '@/lib/city-photos';
import { isPro, PRICE_LEVELS, type PlannerCard as Planner } from '@/lib/pro';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

import { Avatar } from './avatar';
import { ThemedText } from './themed-text';

type Who = Pick<Planner, 'userId' | 'name' | 'avatarUrl' | 'logoUrl' | 'headshotUrl'>;

/** The planner's own cover, else a hand-picked photo of the first destination we have one for. */
export function plannerCover(p: Pick<Planner, 'coverUrl' | 'destinations' | 'basedIn'>): string | undefined {
  if (p.coverUrl) return p.coverUrl;
  for (const d of [...p.destinations, p.basedIn ?? '']) {
    const key = d.split(',')[0].trim().toLowerCase();
    const c = key ? curatedCover(key) : null;
    if (c) return c.url;
  }
  return undefined;
}

export const priceLabel = (level?: number) => PRICE_LEVELS.find((l) => l.value === level);

/** A wide photo with a soft dark fade at the bottom, or the planner's own colours when there's no photo. */
export function PlannerCover({ planner, height, radius = 20, children }: { planner: Planner; height: number; radius?: number; children?: React.ReactNode }) {
  const url = plannerCover(planner);
  return (
    <View style={[styles.cover, { height, borderRadius: radius }]}>
      <LinearGradient colors={coverGradient(planner.userId)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.55)']} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

/** The person: their headshot, else their profile photo or initials. White ring so it sits on a photo. */
export function PlannerFace({ planner, size = 96 }: { planner: Who; size?: number }) {
  const theme = useTheme();
  const url = planner.headshotUrl || planner.avatarUrl;
  return (
    <View style={[styles.face, { width: size + 8, height: size + 8, borderRadius: size, backgroundColor: theme.background }]}>
      {planner.headshotUrl ? (
        <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" />
      ) : (
        <Avatar user={{ id: planner.userId, name: planner.name, avatarUrl: planner.avatarUrl }} size={size} />
      )}
    </View>
  );
}

/** The business logo on a white tile. Nothing when there's no logo. */
export function PlannerLogo({ planner, size = 56 }: { planner: Who; size?: number }) {
  const theme = useTheme();
  if (!planner.logoUrl) return null;
  return (
    <View style={[styles.logo, { width: size * 1.6, height: size, borderColor: theme.backgroundSelected }]}>
      <Image source={{ uri: planner.logoUrl }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
    </View>
  );
}

/** One planner in Find a travel planner: photo, face, name, where they're based, what they plan. */
export function PlannerCard({ planner }: { planner: Planner }) {
  const theme = useTheme();
  const price = priceLabel(planner.priceLevel);
  const facts = [price ? `${price.label} ${price.hint}` : '', planner.yearsPlanning ? `${planner.yearsPlanning} yrs planning` : '', planner.languages.length > 1 ? planner.languages.join(', ') : '']
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      onPress={() => router.push(`/planners/${planner.userId}`)}
      accessibilityRole="link"
      style={({ pressed }) => [styles.card, { borderColor: theme.backgroundSelected, backgroundColor: theme.background, opacity: pressed ? 0.92 : 1 }]}>
      <PlannerCover planner={planner} height={150} radius={0}>
        {planner.logoUrl ? (
          <View style={styles.cardLogo}>
            <PlannerLogo planner={planner} size={34} />
          </View>
        ) : null}
      </PlannerCover>
      <View style={styles.cardFace}>
        <PlannerFace planner={planner} size={64} />
      </View>
      <View style={styles.cardBody}>
        <ThemedText type="smallBold" style={{ fontSize: 18 }} numberOfLines={1}>
          {planner.businessName || planner.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[planner.businessName ? planner.name : '', planner.basedIn].filter(Boolean).join(' · ')}
        </ThemedText>
        {planner.tagline ? (
          <ThemedText type="small" numberOfLines={2} style={{ marginTop: 2 }}>
            {planner.tagline}
          </ThemedText>
        ) : null}
        {planner.destinations.length ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            📍 {planner.destinations.join(', ')}
          </ThemedText>
        ) : null}
        {facts ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
            {facts}
          </ThemedText>
        ) : null}
        {planner.specialties.length ? <Tags items={planner.specialties.slice(0, 3)} small /> : null}
      </View>
    </Pressable>
  );
}

export function Tags({ items, small }: { items: string[]; small?: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.tags}>
      {items.map((s) => (
        <View key={s} style={[styles.tag, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="small" style={small ? { fontSize: 12 } : undefined}>
            {s}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { overflow: 'hidden', width: '100%' },
  findCard: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, borderRadius: 18, padding: Spacing.four },
  face: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logo: { borderRadius: 10, borderWidth: 1, overflow: 'hidden', padding: 4, backgroundColor: '#ffffff' },
  card: { borderWidth: 1, borderRadius: 20, overflow: 'hidden', height: '100%' },
  cardLogo: { position: 'absolute', top: Spacing.two, right: Spacing.two },
  cardFace: { marginTop: -36, marginLeft: Spacing.three },
  cardBody: { padding: Spacing.three, paddingTop: Spacing.one, gap: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one + 2, marginTop: 2 },
  tag: { borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: 3 },
});

/**
 * The way into the planner directory now that it isn't a Discover tab: a quiet banner ("Rather have a
 * person plan it?") at the foot of Trips, and a one-line link on the AI planner.
 */
export function FindPlannerLink({ compact }: { compact?: boolean }) {
  const proOn = useProVisible();
  const theme = useTheme();
  if (!proOn) return null;
  if (compact)
    return (
      <Pressable onPress={() => router.push('/planners')} accessibilityRole="link" hitSlop={6} style={{ alignSelf: 'flex-start' }}>
        <ThemedText type="small" themeColor="textSecondary">
          Rather have a person plan it? <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>Find a travel planner →</ThemedText>
        </ThemedText>
      </Pressable>
    );
  return (
    <Pressable onPress={() => router.push('/planners')} accessibilityRole="link" style={[styles.findCard, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={{ fontSize: 34 }}>🧭</ThemedText>
      {/* At least 200 wide so the words never stack a letter at a time; the link drops under it on phones. */}
      <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          Rather have a person plan it?
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Independent travel planners build your trip with you. You react with 👍 and 👎 through a private link, no account needed.
        </ThemedText>
      </View>
      <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
        Find a travel planner →
      </ThemedText>
    </Pressable>
  );
}

/**
 * Wraps /pro and /planners pages while the Professional plan is hidden (PRO_VISIBLE in src/lib/pro-flag.ts):
 * people already on the plan see the page as before, everyone else is sent to `elsewhere`.
 */
export function HiddenUnlessPro({ elsewhere, children }: { elsewhere: Href; children: ReactNode }) {
  const proOn = useProVisible();
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (proOn) return <>{children}</>;
  if (!authReady) return null;
  if (!user || !isPro(user.plan)) return <Redirect href={elsewhere} />;
  return <>{children}</>;
}
