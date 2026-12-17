import { StyleSheet, View } from 'react-native';

import { useStore, type State } from '@/lib/store';
import { shortName } from '@/lib/profile';
import type { ItineraryItem, User } from '@/lib/types';

import { Avatar } from './avatar';
import { HoverHint } from './hover-hint';
import { ThemedText } from './themed-text';

const selectUsers = (s: State) => s.users;
const selectTrips = (s: State) => s.trips;

/**
 * Who's doing a plan: small faces with a number ("3") when it's only some of the trip, or the group's
 * faces with "Everyone" when it's all of them. The names show on hover (and to screen readers). Nothing
 * on a trip with just one person. `column` is for List rows: label then faces, a fixed width, so the faces
 * of every row end at the same right edge.
 */
export function WhoFaces({ item, light, column, notEveryone, bare }: { item: ItineraryItem; light?: boolean; column?: boolean; /** Show nothing when it's everyone (tight rows on phones). */ notEveryone?: boolean; /** Faces only, no "Everyone" word (the number stays for some of the group). */ bare?: boolean }) {
  const users = useStore(selectUsers);
  const trips = useStore(selectTrips);
  const trip = trips.find((t) => t.id === item.tripId);
  const everyoneIds = trip ? [trip.ownerId, ...trip.memberIds] : [];
  const picked = (item.details.who ?? []).filter((id) => !trip || everyoneIds.includes(id));
  // Everyone ticked is the same as Everyone.
  const all = !picked.length || (!!trip && picked.length >= everyoneIds.length);
  // Ideas aren't on the plan yet, so "everyone" says nothing there.
  if (all && (everyoneIds.length < 2 || !item.day || notEveryone)) return null;
  const ids = all ? everyoneIds : picked;
  const people = ids.map((id) => users.find((u) => u.id === id)).filter((u): u is User => !!u);
  if (!people.length) return null;
  const names = people.map(shortName);
  const label = all ? 'Everyone' : String(people.length);
  const hint = all ? `Everyone: ${names.join(', ')}` : `Just ${names.join(', ')}`;
  return (
    <HoverHint label={hint} below align={column ? 'right' : 'left'} style={column ? styles.column : undefined}>
    <View style={[styles.row, column && styles.columnRow]}>
      {bare && all ? null : (
        <ThemedText type="small" themeColor={light ? undefined : 'textSecondary'} style={[{ fontSize: 12 }, column && styles.columnLabel, light && { color: '#ffffff' }]} numberOfLines={1}>
          {label}
        </ThemedText>
      )}
      <View style={[styles.faces, column && { width: 18 + 12 * 3, justifyContent: 'flex-end' }]}>
        {people.slice(0, 4).map((p, i) => (
          <View key={p.id} style={[styles.face, { marginLeft: i ? -6 : 0, borderColor: light ? 'rgba(255,255,255,0.9)' : 'transparent' }]}>
            <Avatar user={p} size={18} />
          </View>
        ))}
      </View>
    </View>
    </HoverHint>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  faces: { flexDirection: 'row' },
  column: { width: 18 + 12 * 3 + 64 + 6, alignItems: 'flex-end' },
  columnRow: { width: '100%' },
  columnLabel: { width: 64, textAlign: 'right' },
  face: { borderWidth: 1.5, borderRadius: 10 },
});
