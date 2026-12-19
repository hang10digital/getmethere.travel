import { Link, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Image } from './image';
import { LineIcon } from './line-icon';
import { heading, ThemedText } from './themed-text';
import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { loadPlaceFamily, type PlaceFamilyRow } from '@/lib/api';
import { citySlug } from '@/lib/discover';

const hrefOf = (r: PlaceFamilyRow) => `/places/${citySlug(r.city_key)}/${r.slug}` as Href;

function useFamily(placeKey: string) {
  const [got, setGot] = useState<{ key: string; rows: PlaceFamilyRow[] }>({ key: '', rows: [] });
  useEffect(() => {
    let live = true;
    loadPlaceFamily(placeKey).then((rows) => live && setGot({ key: placeKey, rows }));
    return () => {
      live = false;
    };
  }, [placeKey]);
  return got.key === placeKey ? got.rows : [];
}

/**
 * One page per landmark (Mark, 2026-12-19): a row that is a way of visiting a landmark ("Eiffel Tower summit")
 * links back to it, and the landmark lists its ways to visit.
 */
export function PlaceFamily({ placeKey }: { placeKey: string }) {
  const theme = useTheme();
  const rows = useFamily(placeKey);
  const parent = rows.find((r) => r.role === 'parent');
  const parts = rows.filter((r) => r.role === 'part');
  if (!parent && !parts.length) return null;
  return (
    <View style={{ gap: Spacing.three }}>
      {parent ? (
        <ThemedText type="small" themeColor="textSecondary">
          A way to visit{' '}
          <Link href={hrefOf(parent)}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {parent.name} →
            </ThemedText>
          </Link>
        </ThemedText>
      ) : null}
      {parts.length ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="subtitle" {...heading(2)}>
            Ways to visit
          </ThemedText>
          {parts.map((p) => (
            <Link key={p.slug} href={hrefOf(p)}>
              <View style={[styles.row, { borderColor: theme.backgroundSelected }]}>
                {p.photo_url ? (
                  <Image source={{ uri: p.photo_url }} style={styles.thumb} alt="" />
                ) : (
                  <View style={[styles.thumb, styles.icon, { backgroundColor: theme.backgroundElement }]}>
                    <LineIcon name="tag" size={18} color={theme.textSecondary} />
                  </View>
                )}
                <ThemedText style={{ flex: 1, fontWeight: '600' }}>{p.name}</ThemedText>
                <LineIcon name="chevronRight" size={16} color={theme.textSecondary} />
              </View>
            </Link>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.two, borderWidth: 1, borderRadius: Radius.control },
  thumb: { width: 48, height: 48, borderRadius: 8 },
  icon: { alignItems: 'center', justifyContent: 'center' },
});
