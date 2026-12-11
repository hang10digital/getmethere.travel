import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AdminNav, ListRow, Tag } from '@/components/admin-ui';
import { Avatar } from '@/components/avatar';
import { FilterRow, Pill, SearchBox } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { ago, listUsers, type AdminUser, type UserFilter } from '@/lib/admin';
import { planById } from '@/lib/plans';

const FILTERS: { value: UserFilter; label: string }[] = [
  { value: 'all', label: 'Everyone' },
  { value: 'paid', label: 'Paid' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'admins', label: 'Admins' },
];
const PAGE = 50;

/** Every account: search by name or email, filter, and open one to manage it. */
export default function AdminUsers() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<UserFilter>('all');
  const [rows, setRows] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const key = `${search.trim()}|${filter}`;
  const loading = loadedKey !== key;

  useEffect(() => {
    let live = true;
    // Wait for typing to pause before searching.
    const t = setTimeout(() => {
      listUsers(search.trim(), filter, 0, PAGE).then(
        (r) => live && (setRows(r), setError(null), setLoadedKey(key)),
        (e: Error) => live && (setError(e.message), setLoadedKey(key)),
      );
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [search, filter, key]);

  const total = rows[0]?.total ?? 0;
  const more = async () => {
    try {
      const next = await listUsers(search.trim(), filter, rows.length, PAGE);
      setRows((r) => [...r, ...next]);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Screen wide>
      <AdminNav title="Users" />
      <SearchBox value={search} onChange={setSearch} placeholder="Search by name or email" />
      <FilterRow>
        {FILTERS.map((f) => (
          <Pill key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
        ))}
      </FilterRow>
      <ErrorText message={error} />
      <ThemedText type="small" themeColor="textSecondary">
        {loading ? 'Loading…' : `${total.toLocaleString()} ${total === 1 ? 'user' : 'users'}`}
      </ThemedText>
      <View>
        {rows.map((u, i) => (
          <Link key={u.id} href={`/admin/users/${u.id}`} asChild>
            <Pressable>
              <ListRow last={i === rows.length - 1}>
                <Avatar user={{ id: u.id, name: u.name, avatarUrl: u.avatar_url ?? undefined }} size={36} />
                <View style={{ flex: 1, gap: Spacing.half }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
                    <ThemedText type="smallBold">{u.name || 'No name'}</ThemedText>
                    {u.is_admin ? <Tag label="Admin" tone="accent" /> : null}
                    {u.suspended_at ? <Tag label="Suspended" tone="danger" /> : null}
                  </View>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {u.email}
                    {u.home_city ? ` · ${u.home_city}` : ''}
                  </ThemedText>
                </View>
                <View style={{ alignItems: 'flex-end', gap: Spacing.half }}>
                  <ThemedText type="small">
                    {planById(u.plan).name} · {u.trip_count} {u.trip_count === 1 ? 'trip' : 'trips'}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Joined {ago(u.created_at)} · seen {ago(u.last_sign_in_at)}
                  </ThemedText>
                </View>
              </ListRow>
            </Pressable>
          </Link>
        ))}
      </View>
      {rows.length < total && <Button label="Show more" variant="secondary" onPress={more} />}
    </Screen>
  );
}
