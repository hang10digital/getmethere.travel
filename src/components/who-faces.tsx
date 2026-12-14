import { StyleSheet, View } from 'react-native';

import { useStore, type State } from '@/lib/store';
import { shortName } from '@/lib/profile';
import type { ItineraryItem, User } from '@/lib/types';

import { Avatar } from './avatar';
import { ThemedText } from './themed-text';

const selectUsers = (s: State) => s.users;

/** "Only some of us": small faces and first names of who's doing a plan. Nothing when it's everyone. */
export function WhoFaces({ item, light }: { item: ItineraryItem; light?: boolean }) {
  const users = useStore(selectUsers);
  const ids = item.details.who ?? [];
  if (!ids.length) return null;
  const people = ids.map((id) => users.find((u) => u.id === id)).filter((u): u is User => !!u);
  if (!people.length) return null;
  const names = people.map(shortName);
  const label = names.length <= 3 ? names.join(', ') : `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
  return (
    <View style={styles.row} accessibilityLabel={`Just ${names.join(', ')}`}>
      <View style={styles.faces}>
        {people.slice(0, 4).map((p, i) => (
          <View key={p.id} style={[styles.face, { marginLeft: i ? -6 : 0, borderColor: light ? 'rgba(255,255,255,0.9)' : 'transparent' }]}>
            <Avatar user={p} size={18} />
          </View>
        ))}
      </View>
      <ThemedText type="small" themeColor={light ? undefined : 'textSecondary'} style={[{ fontSize: 12 }, light && { color: '#ffffff' }]} numberOfLines={1}>
        Just {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  faces: { flexDirection: 'row' },
  face: { borderWidth: 1.5, borderRadius: 10 },
});
