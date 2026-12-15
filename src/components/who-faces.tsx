import { StyleSheet, View } from 'react-native';

import { useStore, type State } from '@/lib/store';
import { shortName } from '@/lib/profile';
import type { ItineraryItem, User } from '@/lib/types';

import { Avatar } from './avatar';
import { ThemedText } from './themed-text';

const selectUsers = (s: State) => s.users;
const selectTrips = (s: State) => s.trips;

/**
 * Who's doing a plan: small faces with "Just Ana R., Sam C." when it's only some of the trip, or the
 * group's faces with "Everyone" when it's all of them. Nothing on a trip with just one person.
 */
export function WhoFaces({ item, light }: { item: ItineraryItem; light?: boolean }) {
  const users = useStore(selectUsers);
  const trips = useStore(selectTrips);
  const trip = trips.find((t) => t.id === item.tripId);
  const everyoneIds = trip ? [trip.ownerId, ...trip.memberIds] : [];
  const picked = (item.details.who ?? []).filter((id) => !trip || everyoneIds.includes(id));
  // Everyone ticked is the same as Everyone.
  const all = !picked.length || (!!trip && picked.length >= everyoneIds.length);
  // Ideas aren't on the plan yet, so "everyone" says nothing there.
  if (all && (everyoneIds.length < 2 || !item.day)) return null;
  const ids = all ? everyoneIds : picked;
  const people = ids.map((id) => users.find((u) => u.id === id)).filter((u): u is User => !!u);
  if (!people.length) return null;
  const names = people.map(shortName);
  const label = all ? 'Everyone' : `Just ${names.length <= 3 ? names.join(', ') : `${names.slice(0, 2).join(', ')} +${names.length - 2}`}`;
  return (
    <View style={styles.row} accessibilityLabel={all ? `Everyone: ${names.join(', ')}` : `Just ${names.join(', ')}`}>
      <View style={styles.faces}>
        {people.slice(0, 4).map((p, i) => (
          <View key={p.id} style={[styles.face, { marginLeft: i ? -6 : 0, borderColor: light ? 'rgba(255,255,255,0.9)' : 'transparent' }]}>
            <Avatar user={p} size={18} />
          </View>
        ))}
      </View>
      <ThemedText type="small" themeColor={light ? undefined : 'textSecondary'} style={[{ fontSize: 12 }, light && { color: '#ffffff' }]} numberOfLines={1}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  faces: { flexDirection: 'row' },
  face: { borderWidth: 1.5, borderRadius: 10 },
});
