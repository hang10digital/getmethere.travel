import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { CreateUserPanel } from '@/components/admin-create-user';
import { AdminNav, Tag } from '@/components/admin-ui';
import { Avatar } from '@/components/avatar';
import { FilterBar, MultiSelect, SearchBox, SingleSelect, type Option } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ago, formatDate, listUsersTable, type AdminUserRow, type UserQuery } from '@/lib/admin';
import { downloadCsv, today, toCsv } from '@/lib/admin-tools';
import { PLANS, planById } from '@/lib/plans';

type SortKey = UserQuery['sortKey'];
const PAGE = 50;
const MIN_WIDTH = 900;

const EMPTY: Omit<UserQuery, 'search' | 'sortKey' | 'sortDir'> = {
  plans: [],
  statuses: [],
  kinds: [],
  joinedDays: 0,
  seen: 'any',
  trips: 'any',
  city: '',
};

const COLUMNS: { key: SortKey; label: string; flex: number; align?: 'right'; first: 'asc' | 'desc' }[] = [
  { key: 'name', label: 'Name', flex: 1.5, first: 'asc' },
  { key: 'email', label: 'Email', flex: 2.2, first: 'asc' },
  { key: 'plan', label: 'Plan', flex: 0.8, first: 'desc' },
  { key: 'trips', label: 'Trips', flex: 0.6, align: 'right', first: 'desc' },
  { key: 'followers', label: 'Followers', flex: 0.8, align: 'right', first: 'desc' },
  { key: 'city', label: 'Home city', flex: 1.3, first: 'asc' },
  { key: 'joined', label: 'Joined', flex: 1, first: 'desc' },
  { key: 'seen', label: 'Last seen', flex: 1, first: 'desc' },
];

const SORTS: Option<string>[] = [
  { value: 'joined:desc', label: 'Newest first' },
  { value: 'joined:asc', label: 'Oldest first' },
  { value: 'seen:desc', label: 'Recently seen' },
  { value: 'trips:desc', label: 'Most trips' },
  { value: 'followers:desc', label: 'Most followers' },
  { value: 'name:asc', label: 'Name A to Z' },
  { value: 'email:asc', label: 'Email A to Z' },
  { value: 'plan:desc', label: 'Highest plan' },
  { value: 'city:asc', label: 'Home city A to Z' },
];

const JOINED: Option<number>[] = [
  { value: 0, label: 'Any time' },
  { value: 7, label: 'Last 7 days' },
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 3 months' },
  { value: 365, label: 'Last year' },
];
const SEEN: Option<UserQuery['seen']>[] = [
  { value: 'any', label: 'Any time' },
  { value: 'day', label: 'Today' },
  { value: 'week', label: 'Last 7 days' },
  { value: 'month', label: 'Last 30 days' },
  { value: 'stale', label: 'Not in 30 days' },
  { value: 'never', label: 'Never seen' },
];
const TRIPS: Option<UserQuery['trips']>[] = [
  { value: 'any', label: 'Any' },
  { value: 'yes', label: 'Has trips' },
  { value: 'no', label: 'No trips' },
];

/** Every account as a table: sort by any column, filter like the rest of the site, open one to manage it. */
export default function AdminUsers() {
  const theme = useTheme();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(EMPTY);
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'joined', dir: 'desc' });
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [made, setMade] = useState(0);
  const [exporting, setExporting] = useState(false);

  /** Every user matching the current search and filters, as a CSV file (200 at a time from the database). */
  const exportCsv = async () => {
    setExporting(true);
    setError(null);
    try {
      const q: UserQuery = { ...filters, search: search.trim(), sortKey: sort.key, sortDir: sort.dir };
      const all: AdminUserRow[] = [];
      for (let off = 0; off < 100000; off += 200) {
        const batch = await listUsersTable(q, off, 200);
        all.push(...batch);
        if (batch.length < 200) break;
      }
      downloadCsv(
        `getmethere-users-${today()}.csv`,
        toCsv(
          ['Name', 'Email', 'Plan', 'Trips', 'Followers', 'Home city', 'Joined', 'Last seen', 'Admin', 'Suspended', 'Sample', 'Id'],
          all.map((u) => [u.name, u.email, planById(u.plan).name, u.trip_count, u.follower_count, u.home_city, u.created_at?.slice(0, 10), u.last_sign_in_at?.slice(0, 10), u.is_admin ? 'yes' : '', u.suspended_at ? 'yes' : '', u.is_sample ? 'yes' : '', u.id]),
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  const set = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(0);
  };
  const filtered = JSON.stringify(filters) !== JSON.stringify(EMPTY);
  const key = JSON.stringify([search.trim(), filters, sort, page, made]);
  const loading = loadedKey !== key;

  useEffect(() => {
    let live = true;
    // Wait for typing to pause before asking the database.
    const t = setTimeout(() => {
      const q: UserQuery = { ...filters, search: search.trim(), sortKey: sort.key, sortDir: sort.dir };
      listUsersTable(q, page * PAGE, PAGE).then(
        (r) => live && (setRows(r), setError(null), setLoadedKey(key)),
        (e: Error) => live && (setError(e.message), setLoadedKey(key)),
      );
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [search, filters, sort, page, key]);

  const total = rows[0]?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const clickHeader = (c: (typeof COLUMNS)[number]) => {
    setSort((s) => (s.key === c.key ? { key: c.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: c.key, dir: c.first }));
    setPage(0);
  };
  const sortValue = `${sort.key}:${sort.dir}`;
  // The Sort menu lists the common orders; a header click can pick another, shown as "Custom".
  const sortOptions = SORTS.some((o) => o.value === sortValue) ? SORTS : [...SORTS, { value: sortValue, label: 'By column' }];

  return (
    <Screen>
      <AdminNav title="Users" />
      {creating ? (
        <CreateUserPanel onClose={() => setCreating(false)} onCreated={() => setMade((n) => n + 1)} />
      ) : (
        <View style={{ flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' }}>
          <Button label="Create user" icon="+" variant="secondary" onPress={() => setCreating(true)} />
          <Button label={exporting ? 'Exporting…' : 'Download CSV'} icon="↓" variant="tertiary" disabled={exporting} onPress={() => void exportCsv()} />
        </View>
      )}
      <SearchBox
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(0);
        }}
        placeholder="Search by name or email"
      />
      <FilterBar
        count={total}
        noun={['user', 'users']}
        onClear={
          filtered
            ? () => {
                setFilters(EMPTY);
                setPage(0);
              }
            : undefined
        }
        sorts={sortOptions}
        sort={sortValue}
        onSort={(v) => {
          const [k, d] = v.split(':');
          setSort({ key: k as SortKey, dir: d as 'asc' | 'desc' });
          setPage(0);
        }}>
        <MultiSelect
          label="Plan"
          values={filters.plans}
          options={PLANS.map((p) => ({ value: p.id, label: p.name }))}
          onChange={(v) => set('plans', v)}
        />
        <MultiSelect
          label="Status"
          values={filters.statuses}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'suspended', label: 'Suspended' },
          ]}
          onChange={(v) => set('statuses', v)}
        />
        <MultiSelect
          label="Account"
          values={filters.kinds}
          options={[
            { value: 'real', label: 'Real users' },
            { value: 'sample', label: 'Sample users' },
            { value: 'admin', label: 'Admins' },
          ]}
          onChange={(v) => set('kinds', v)}
        />
        <SingleSelect label="Joined" value={filters.joinedDays} options={JOINED} onChange={(v) => set('joinedDays', v)} />
        <SingleSelect label="Last seen" value={filters.seen} options={SEEN} onChange={(v) => set('seen', v)} />
        <SingleSelect label="Trips" value={filters.trips} options={TRIPS} onChange={(v) => set('trips', v)} />
        <TextInput
          value={filters.city}
          onChangeText={(v) => set('city', v)}
          placeholder="Home city"
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel="Home city filter"
          style={{
            color: theme.text,
            borderWidth: 1,
            borderRadius: 999,
            borderColor: filters.city ? Accent : theme.backgroundSelected,
            paddingHorizontal: Spacing.three,
            paddingVertical: Spacing.one + 3,
            minWidth: 120,
            fontSize: 14,
          }}
        />
      </FilterBar>
      <ErrorText message={error} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flex: 1, minWidth: MIN_WIDTH, width: '100%', opacity: loading ? 0.5 : 1 }}>
          <View style={{ flexDirection: 'row', gap: Spacing.three, paddingVertical: Spacing.two, borderBottomWidth: 1, borderColor: theme.backgroundSelected }}>
            {COLUMNS.map((c) => {
              const on = sort.key === c.key;
              return (
                <Pressable
                  key={c.key}
                  onPress={() => clickHeader(c)}
                  accessibilityRole="button"
                  accessibilityLabel={`Sort by ${c.label}`}
                  style={{ flex: c.flex, flexDirection: 'row', gap: 4, justifyContent: c.align === 'right' ? 'flex-end' : 'flex-start' }}>
                  <ThemedText type="small" themeColor={on ? 'text' : 'textSecondary'} style={on ? { fontWeight: '600' } : undefined}>
                    {c.label}
                    {on ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          {rows.map((u) => (
            <Pressable
              key={u.id}
              onPress={() => router.push(`/admin/users/${u.id}`)}
              accessibilityRole="link"
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Spacing.three,
                  paddingVertical: Spacing.two + 2,
                  borderBottomWidth: 1,
                  borderColor: theme.backgroundElement,
                },
                hovered && { backgroundColor: theme.backgroundElement },
              ]}>
              <View style={{ flex: COLUMNS[0].flex, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minWidth: 0 }}>
                <Avatar user={{ id: u.id, name: u.name, avatarUrl: u.avatar_url ?? undefined }} size={28} />
                <ThemedText type="smallBold" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {u.name || 'No name'}
                </ThemedText>
                {u.is_admin ? <Tag label="Admin" tone="accent" /> : null}
                {u.suspended_at ? <Tag label="Suspended" tone="danger" /> : null}
              </View>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: COLUMNS[1].flex }}>
                {u.email}
              </ThemedText>
              <ThemedText type="small" numberOfLines={1} style={{ flex: COLUMNS[2].flex }}>
                {planById(u.plan).name}
              </ThemedText>
              <ThemedText type="small" style={{ flex: COLUMNS[3].flex, textAlign: 'right' }}>
                {u.trip_count}
              </ThemedText>
              <ThemedText type="small" style={{ flex: COLUMNS[4].flex, textAlign: 'right' }}>
                {u.follower_count}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: COLUMNS[5].flex }}>
                {u.home_city || '–'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: COLUMNS[6].flex }}>
                {formatDate(u.created_at)}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: COLUMNS[7].flex }}>
                {ago(u.last_sign_in_at)}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      {!loading && rows.length === 0 && !error && (
        <ThemedText themeColor="textSecondary">No users match. Try fewer filters.</ThemedText>
      )}

      {total > PAGE && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.three }}>
          <Button label="Previous" variant="secondary" disabled={page === 0} onPress={() => setPage(page - 1)} />
          <ThemedText type="small" themeColor="textSecondary">
            {page * PAGE + 1}–{Math.min(total, (page + 1) * PAGE)} of {total.toLocaleString('en-US')}
          </ThemedText>
          <Button label="Next" variant="secondary" disabled={page + 1 >= pages} onPress={() => setPage(page + 1)} />
        </View>
      )}
    </Screen>
  );
}
