import { Link, Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { usePhone } from '@/components/explore-ui';
import { LineIcon } from '@/components/line-icon';
import { EmptyNotes, NotificationRow } from '@/components/notifications-ui';
import { ThemedText } from '@/components/themed-text';
import { Chip, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePageMeta } from '@/lib/page-meta';
import { groupOf, markRead, useNotifications, type NoteGroup } from '@/lib/notifications';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

const FILTERS: { value: NoteGroup | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'alerts', label: 'Fares & flights' },
  { value: 'trips', label: 'Trips' },
  { value: 'people', label: 'People' },
];

/**
 * Travel → Alerts: everything the 🔔 has told you, newest first, with filters and Mark all read. Managing the
 * alerts themselves (fare deals, points seats, flight day, price watch) is a tap away on /alerts (the ⚙ button).
 */
export default function NotificationsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const router = useRouter();
  const theme = useTheme();
  const phone = usePhone();
  usePageMeta({ title: 'Alerts' });
  const { list, unread, missingTable } = useNotifications(user?.id);
  const [filter, setFilter] = useState<NoteGroup | 'all'>('all');
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const all = list ?? [];
  const shown = all.filter((n) => filter === 'all' || groupOf(n.kind) === filter);
  const count = (g: NoteGroup | 'all') => (g === 'all' ? all.length : all.filter((n) => groupOf(n.kind) === g).length);
  const go = (href: string) => router.push(href as never);

  return (
    <Screen>
      <View style={styles.head}>
        <View style={styles.titleRow}>
          <ThemedText type="subtitle" style={{ fontSize: 30, lineHeight: 36 }}>
            Alerts
          </ThemedText>
          {unread ? (
            <View style={styles.unread}>
              <ThemedText style={styles.unreadText}>{`${unread} new`}</ThemedText>
            </View>
          ) : null}
        </View>
        <View style={styles.headLinks}>
          {unread ? (
            <Pressable onPress={() => void markRead()} hitSlop={8}>
              <ThemedText type="small" style={{ color: Accent }}>
                Mark all read
              </ThemedText>
            </Pressable>
          ) : null}
          <Link href="/alerts" asChild>
            <Pressable
              hitSlop={6}
              accessibilityRole="link"
              accessibilityLabel="Manage your alerts"
              {...({ title: 'Manage your alerts' } as object)}
              style={StyleSheet.flatten([styles.manage, { borderColor: theme.backgroundSelected }])}>
              <LineIcon name="settings" color={theme.text} size={16} />
              {phone ? null : <ThemedText type="small">Manage alerts</ThemedText>}
            </Pressable>
          </Link>
        </View>
      </View>

      {missingTable ? (
        <ThemedText type="small" themeColor="textSecondary">
          Notifications need a database update first: run notifications.sql in the Supabase SQL Editor.
        </ThemedText>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.chips}>
        {FILTERS.map((f) => {
          const n = count(f.value);
          return <Chip key={f.value} label={n && list ? `${f.label} ${n}` : f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />;
        })}
      </ScrollView>

      <View style={[styles.list, { borderColor: theme.backgroundSelected }, phone ? styles.listPhone : null]}>
        {list === null ? null : shown.length ? (
          shown.map((n, i) => <NotificationRow key={n.id} note={n} shade={i % 2 === 1} onGo={go} />)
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
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  unread: { backgroundColor: Accent, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  unreadText: { color: '#ffffff', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  headLinks: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  manage: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chips: { flexDirection: 'row', gap: Spacing.two },
  list: { borderWidth: 1, borderRadius: 14, overflow: 'hidden', borderTopWidth: 0 },
  // Phones: no outer box (the fares inside were a second one); rows run to the page edges' padding.
  listPhone: { borderWidth: 0, borderRadius: 0, marginHorizontal: -Spacing.three },
});
