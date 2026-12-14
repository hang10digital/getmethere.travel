import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AdminNav, ListRow } from '@/components/admin-ui';
import { FilterRow, Pill, SearchBox } from '@/components/explore-ui';
import { StatusTag, UnreadDot } from '@/components/support-ui';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { ago } from '@/lib/admin';
import { adminTickets, topicLabel, unreadForAdmin, type SupportTicket, type TicketFilter } from '@/lib/support';

const FILTERS: { value: TicketFilter; label: string }[] = [
  { value: 'open', label: 'Needs reply' },
  { value: 'answered', label: 'Answered' },
  { value: 'closed', label: 'Closed' },
  { value: 'all', label: 'All' },
];

/** Support inbox: every request, waiting ones first, newest activity at the top. */
export default function AdminSupport() {
  const [filter, setFilter] = useState<TicketFilter>('open');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<SupportTicket[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const key = `${filter}|${search.trim()}`;

  useEffect(() => {
    let live = true;
    const t = setTimeout(
      () =>
        adminTickets(filter, search).then(
          (r) => live && (setRows(r), setError(null), setLoadedKey(key)),
          (e: Error) => live && (setError(e.message), setLoadedKey(key)),
        ),
      search ? 250 : 0,
    );
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [filter, search, key]);

  const loading = loadedKey !== key;

  return (
    <Screen>
      <AdminNav title="Support" intro="Requests from the Help & support page. Replies show on the person’s request page; email will follow once it’s connected." />
      <SearchBox value={search} onChange={setSearch} placeholder="Search by subject, name, email or #number" />
      <FilterRow>
        {FILTERS.map((f) => (
          <Pill key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
        ))}
      </FilterRow>
      <ErrorText message={error} />
      {loading ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      ) : !rows.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          {filter === 'open' && !search ? 'All caught up. Nothing is waiting on a reply.' : 'No requests here.'}
        </ThemedText>
      ) : null}
      <View>
        {rows.map((t, i) => (
          <Link key={t.id} href={`/admin/support/${t.id}`} asChild>
            <Pressable>
              <ListRow last={i === rows.length - 1}>
                <View style={styles.dotCol}>{unreadForAdmin(t) ? <UnreadDot /> : null}</View>
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {t.priority ? <ThemedText type="smallBold" style={{ color: Accent }}>Priority · </ThemedText> : null}
                    {t.subject}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    #{t.number} · {t.name}
                    {t.user_id ? '' : ' (no account)'} · {topicLabel(t.topic)}
                  </ThemedText>
                </View>
                <StatusTag status={t.status} admin />
                <ThemedText type="small" themeColor="textSecondary" style={styles.when}>
                  {ago(t.last_message_at)}
                </ThemedText>
              </ListRow>
            </Pressable>
          </Link>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dotCol: { width: 8, marginRight: -Spacing.one },
  when: { minWidth: 64, textAlign: 'right' },
});
