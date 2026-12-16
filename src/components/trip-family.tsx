import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FamilyFace } from '@/components/family-face';
import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { familyLabel, familySummary, useMyFamily, type FamilyMember, type useTripFamily } from '@/lib/family';
import { shortName } from '@/lib/profile';
import type { User } from '@/lib/types';

type TripFamily = ReturnType<typeof useTripFamily>;

/** A row of small family faces with "2 kids and a dog" beside them: the trip's side card and header. */
export function FamilyFaces({ family, size = 22, max = 5 }: { family: FamilyMember[]; size?: number; max?: number }) {
  if (!family.length) return null;
  return (
    <View style={{ flexDirection: 'row' }}>
      {family.slice(0, max).map((m, i) => (
        <View key={m.id} style={{ marginLeft: i ? -size / 4 : 0 }}>
          <FamilyFace member={m} size={size} ring="#ffffff" />
        </View>
      ))}
    </View>
  );
}

/**
 * Family on a trip, in the Who's going sheet: everyone's family members grouped by their person, and the
 * signed-in traveller's own family as chips to put on (or take off) the trip in one tap. They aren't
 * accounts, so there's no invite and no people-per-trip limit.
 */
export function TripFamilyPanel({
  tripFamily,
  people,
  me,
  isOwner,
  reminders,
  onError,
}: {
  tripFamily: TripFamily;
  /** Everyone on the trip, for "with Jess M.". */
  people: User[];
  me: User | null;
  isOwner: boolean;
  reminders?: string[];
  onError: (message: string | null) => void;
}) {
  const theme = useTheme();
  const mine = useMyFamily(me?.id);
  const [busy, setBusy] = useState<string | null>(null);
  const onTrip = new Set(tripFamily.list.map((m) => m.id));
  if (tripFamily.missingTable && !mine.list.length) return null;

  const run = async (id: string, fn: () => Promise<void>) => {
    setBusy(id);
    onError(null);
    try {
      await fn();
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const toggle = (m: FamilyMember) => run(m.id, () => (onTrip.has(m.id) ? tripFamily.remove(m.id) : tripFamily.add(m)));

  const byPerson = new Map<string, FamilyMember[]>();
  for (const m of tripFamily.list) byPerson.set(m.ownerId, [...(byPerson.get(m.ownerId) ?? []), m]);
  const nameOf = (id: string) => {
    if (id === me?.id) return 'you';
    const u = people.find((p) => p.id === id);
    return u ? shortName(u) : 'someone';
  };

  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.head}>
        Family coming{tripFamily.list.length ? ` · ${familySummary(tripFamily.list)}` : ''}
      </ThemedText>
      {[...byPerson].map(([owner, list]) => (
        <View key={owner} style={{ gap: Spacing.one }}>
          {list.map((m) => (
            <View key={m.id} style={styles.line}>
              <FamilyFace member={m} size={34} />
              <View style={{ flex: 1 }}>
                <ThemedText type="smallBold">{familyLabel(m)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {m.kind === 'pet' ? 'Pet' : m.kind === 'adult' ? 'Not on Getmethere' : 'Kid'} · with {nameOf(owner)}
                </ThemedText>
              </View>
              {owner === me?.id || isOwner ? (
                <Pressable
                  onPress={() => run(m.id, () => tripFamily.remove(m.id))}
                  disabled={busy === m.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Take ${m.name} off this trip`}
                  hitSlop={8}
                  style={({ pressed }) => [styles.remove, pressed && { backgroundColor: theme.backgroundSelected }]}>
                  <ThemedText type="small" themeColor="textSecondary">
                    ✕
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      ))}

      {me ? (
        mine.list.length ? (
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="small" themeColor="textSecondary">
              Your family: tap to bring them along. Kids share costs through you; pets just come along.
            </ThemedText>
            <Row>
              {mine.list.map((m) => (
                <Chip
                  key={m.id}
                  label={`${onTrip.has(m.id) ? '✓ ' : '+ '}${familyLabel(m)}`}
                  selected={onTrip.has(m.id)}
                  leading={<FamilyFace member={m} size={20} />}
                  onPress={() => (busy ? undefined : void toggle(m))}
                />
              ))}
            </Row>
            <Link href="/settings/travel" style={{ color: Accent, fontSize: 13, fontWeight: '600' }}>
              Edit your family
            </Link>
          </View>
        ) : mine.loaded && !mine.missingTable ? (
          <ThemedText type="small" themeColor="textSecondary">
            Travelling with kids or a pet?{' '}
            <Link href="/settings/travel" style={{ color: Accent, fontWeight: '600' }}>
              Add your family
            </Link>{' '}
            once on your profile, then put them on any trip in one tap.
          </ThemedText>
        ) : null
      ) : null}

      {reminders?.length ? (
        <View style={[styles.tips, { backgroundColor: theme.backgroundElement }]}>
          {reminders.map((r) => (
            <ThemedText key={r} type="small">
              • {r}
            </ThemedText>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4, fontSize: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  remove: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  tips: { borderRadius: 10, padding: Spacing.two, gap: 4 },
});
