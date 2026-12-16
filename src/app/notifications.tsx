import { Link, Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EmptyNotes, NotificationRow } from '@/components/notifications-ui';
import { ThemedText } from '@/components/themed-text';
import { Chip, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { groupOf, markRead, useNotifications, type NoteGroup } from '@/lib/notifications';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

const FILTERS: { value: NoteGroup | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'alerts', label: 'Alerts' },
  { value: 'trips', label: 'Trips' },
  { value: 'people', label: 'People' },
];

/** Everything the 🔔 has told you, newest first, with filters and Mark all read. */
export default function NotificationsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const router = useRouter();
  const theme = useTheme();
  const { list, unread, missingTable } = useNotifications(user?.id);
  const [filter, setFilter] = useState<NoteGroup | 'all'>('all');
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const shown = (list ?? []).filter((n) => filter === 'all' || groupOf(n.kind) === filter);
  const go = (href: string) => router.push(href as never);

  return (
    <Screen>
      <View style={styles.head}>
        <View style={{ gap: 2 }}>
          <ThemedText type="subtitle">Notifications</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {list === null ? 'Loading…' : unread ? `${unread} unread` : 'All caught up'}
          </ThemedText>
        </View>
        <View style={styles.headLinks}>
          {unread ? (
            <Pressable onPress={() => void markRead()} hitSlop={8}>
              <ThemedText type="small" style={{ color: Accent }}>
                Mark all read
              </ThemedText>
            </Pressable>
          ) : null}
          <Link href="/settings/notifications" asChild>
            <Pressable hitSlop={8}>
              <ThemedText type="small" style={{ color: Accent }}>
                Manage fare alerts
              </ThemedText>
            </Pressable>
          </Link>
        </View>
      </View>

      {missingTable ? (
        <ThemedText type="small" themeColor="textSecondary">
          Notifications need a database update first: run notifications.sql in the Supabase SQL Editor.
        </ThemedText>
      ) : null}

      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Chip key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
        ))}
      </View>

      <View style={[styles.list, { borderColor: theme.backgroundSelected }]}>
        {list === null ? null : shown.length ? (
          shown.map((n) => <NotificationRow key={n.id} note={n} onGo={go} />)
        ) : filter === 'all' ? (
          <EmptyNotes onGo={go} />
        ) : (
          <ThemedText type="small" themeColor="textSecondary" style={{ padding: Spacing.three }}>
            Nothing here yet.
          </ThemedText>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: Spacing.two },
  headLinks: { flexDirection: 'row', gap: Spacing.four, alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  list: { borderWidth: 1, borderRadius: 16, overflow: 'hidden', borderTopWidth: 0 },
});
