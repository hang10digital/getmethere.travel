import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ILLUSTRATIONS, TRAVEL_PHOTOS } from '@/lib/avatars';

/** A grid of the built-in profile pictures: our travel illustrations and a set of destination photos. */
export function AvatarLibrary({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  const theme = useTheme();
  const [tab, setTab] = useState<'art' | 'photos'>(TRAVEL_PHOTOS.some((p) => p.id === value) ? 'photos' : 'art');
  const list = tab === 'art' ? ILLUSTRATIONS : TRAVEL_PHOTOS;
  return (
    <View style={[styles.panel, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.tabs}>
        <Chip label="Illustrations" selected={tab === 'art'} onPress={() => setTab('art')} />
        <Chip label="Travel photos" selected={tab === 'photos'} onPress={() => setTab('photos')} />
      </View>
      <View style={styles.grid}>
        {list.map((a) => {
          const on = a.id === value;
          return (
            <Pressable
              key={a.id}
              onPress={() => onPick(a.id)}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              accessibilityState={{ selected: on }}
              style={styles.cell}>
              <View style={[styles.ring, { borderColor: on ? Accent : 'transparent' }]}>
                <Image source={a.source ?? { uri: a.id }} style={[styles.thumb, { backgroundColor: theme.backgroundSelected }]} contentFit="cover" transition={150} />
              </View>
              <ThemedText type="small" themeColor={on ? undefined : 'textSecondary'} numberOfLines={1} style={styles.label}>
                {a.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      {tab === 'photos' ? (
        <ThemedText type="small" themeColor="textSecondary">
          Photos from Unsplash.
        </ThemedText>
      ) : null}
    </View>
  );
}

const SIZE = 64;
const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.three },
  tabs: { flexDirection: 'row', gap: Spacing.two },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  cell: { width: SIZE + 18, alignItems: 'center', gap: 4 },
  ring: { borderWidth: 3, borderRadius: SIZE, padding: 2 },
  thumb: { width: SIZE, height: SIZE, borderRadius: SIZE / 2 },
  label: { fontSize: 11, textAlign: 'center' },
});
