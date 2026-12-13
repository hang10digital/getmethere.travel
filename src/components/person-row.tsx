import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { User } from '@/lib/types';

import { Avatar } from './avatar';
import { FollowButton } from './follow-button';
import { ThemedText } from './themed-text';

/** One traveller in a list: photo, name, a short line about them, and Follow (or another quiet `action`). */
export function PersonRow({ person, note, onError, action }: { person: User; note?: string; onError?: (m: string) => void; action?: ReactNode }) {
  const theme = useTheme();
  const line = note ?? [person.homeCity, (person.travelStyles ?? []).slice(0, 2).join(', ')].filter(Boolean).join(' · ');
  return (
    <View style={[styles.row, { borderColor: theme.backgroundElement }]}>
      <Link href={`/people/${person.id}`} asChild>
        <Pressable style={styles.who}>
          <Avatar user={person} size={52} />
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText type="smallBold" numberOfLines={1}>
              {person.name}
            </ThemedText>
            {line ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {line}
              </ThemedText>
            ) : null}
          </View>
        </Pressable>
      </Link>
      {action ?? <FollowButton userId={person.id} onError={onError} variant="quiet" />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.three, borderBottomWidth: 1 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
