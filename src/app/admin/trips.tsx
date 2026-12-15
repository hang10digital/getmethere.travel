import { Image } from '@/components/image';
import { Link } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Action, AdminNav, ListRow, Tag } from '@/components/admin-ui';
import { FilterRow, Pill, SearchBox } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ago, deleteTrip, listTrips, setTripFeatured, setTripHidden, type AdminTrip, type TripFilter } from '@/lib/admin';

const FILTERS: { value: TripFilter; label: string }[] = [
  { value: 'public', label: 'Public' },
  { value: 'featured', label: 'Featured' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'private', label: 'Private and unlisted' },
  { value: 'all', label: 'All' },
];
const PAGE = 50;

/** Moderate trips: feature the best public ones on Discover, hide ones that break the rules, or delete. */
export default function AdminTrips() {
  const theme = useTheme();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<TripFilter>('public');
  const [rows, setRows] = useState<AdminTrip[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const key = `${search.trim()}|${filter}`;
  const loading = loadedKey !== key;

  const load = useCallback(
    (offset = 0) =>
      listTrips(search.trim(), filter, 0, Math.max(PAGE, offset)).then(
        (r) => (setRows(r), setError(null), setLoadedKey(key)),
        (e: Error) => (setError(e.message), setLoadedKey(key)),
      ),
    [search, filter, key],
  );

  useEffect(() => {
    const t = setTimeout(() => load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  /** Runs an action, then reloads the rows already on screen. */
  const run = (fn: () => Promise<void>) => async () => {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
    await load(rows.length);
  };

  const total = rows[0]?.total ?? 0;

  return (
    <Screen>
      <AdminNav
        title="Trips"
        intro="Featured trips show first on Discover. Hidden trips disappear for everyone except the people planning them."
      />
      <SearchBox value={search} onChange={setSearch} placeholder="Search by trip or traveller" />
      <FilterRow>
        {FILTERS.map((f) => (
          <Pill key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
        ))}
      </FilterRow>
      <ErrorText message={error} />
      <ThemedText type="small" themeColor="textSecondary">
        {loading ? 'Loading…' : `${total.toLocaleString()} ${total === 1 ? 'trip' : 'trips'}`}
      </ThemedText>
      <View>
        {rows.map((t, i) => {
          const listed = t.visibility !== 'private' && !t.hidden_at && !t.owner_suspended;
          return (
            <ListRow key={t.id} last={i === rows.length - 1}>
              <View style={[styles.thumb, { backgroundColor: theme.backgroundElement }]}>
                {t.cover_url ? <Image source={{ uri: t.cover_url }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
              </View>
              <View style={{ flex: 1, gap: Spacing.half }}>
                <View style={styles.titleRow}>
                  {listed ? (
                    <Link href={`/trips/${t.id}`} asChild>
                      <Pressable>
                        <ThemedText type="smallBold">{t.title}</ThemedText>
                      </Pressable>
                    </Link>
                  ) : (
                    <ThemedText type="smallBold">{t.title}</ThemedText>
                  )}
                  {t.visibility !== 'public' ? <Tag label={t.visibility} /> : null}
                  {t.featured_at ? <Tag label="Featured" tone="accent" /> : null}
                  {t.hidden_at ? <Tag label="Hidden" tone="danger" /> : null}
                  {t.owner_suspended ? <Tag label="Owner suspended" tone="danger" /> : null}
                </View>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  <Link href={`/admin/users/${t.owner_id}`}>
                    <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
                      {t.owner_name || 'No name'}
                    </ThemedText>
                  </Link>
                  {` · ${t.item_count} items · ${t.like_count} likes · ${t.copy_count} copies · ${ago(t.created_at)}`}
                  {t.hidden_reason ? ` · hidden: ${t.hidden_reason}` : ''}
                </ThemedText>
              </View>
              <Row style={{ gap: Spacing.three, alignItems: 'center' }}>
                {t.visibility === 'public' && !t.hidden_at ? (
                  <Action label={t.featured_at ? 'Unfeature' : 'Feature'} tone="accent" onPress={run(() => setTripFeatured(t.id, !t.featured_at))} />
                ) : null}
                <Action
                  label={t.hidden_at ? 'Unhide' : 'Hide'}
                  confirm={t.hidden_at ? undefined : 'Tap again to hide'}
                  onPress={run(() => setTripHidden(t.id, !t.hidden_at))}
                />
                <Action label="Delete" tone="danger" confirm="Tap again to delete" onPress={run(() => deleteTrip(t.id))} />
              </Row>
            </ListRow>
          );
        })}
      </View>
      {rows.length < total && <Button label="Show more" variant="secondary" onPress={() => load(rows.length + PAGE)} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 56, height: 56, borderRadius: Spacing.two, overflow: 'hidden' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
});
