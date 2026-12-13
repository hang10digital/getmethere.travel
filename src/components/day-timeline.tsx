import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { dayHref, StopThumb } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { type SampleDay } from '@/lib/discover';
import { dayStop, type DayStop } from '@/lib/day-stops';
import { formatTime, usePrefsVersion } from '@/lib/prefs';
import { selectUser, useStore } from '@/lib/store';

const STOPS = 7;

/**
 * A day as a card: who and when, then each stop down a line with its time and a small photo.
 * `highlight` picks out the stops at one place (on that place's own page), and keeps them in view
 * when the day is longer than the card shows.
 */
export function DayTimeline({ day, cityName, highlight }: { day: SampleDay; cityName: string; highlight?: (item: SampleDay['items'][number]) => boolean }) {
  const theme = useTheme();
  usePrefsVersion();
  const owner = useStore(selectUser(day.trip.ownerId), day.trip.ownerId);
  let stops = day.items.slice(0, STOPS);
  if (highlight) {
    const at = day.items.findIndex(highlight);
    // The place comes late in a long day: show the stops around it instead of the first ones.
    if (at >= STOPS) stops = day.items.slice(Math.max(0, at - (STOPS - 2)), at + 2).slice(0, STOPS);
  }
  const first = day.items.indexOf(stops[0]);
  const rest = day.items.length - first - stops.length;
  return (
    <Link href={dayHref(day)} asChild>
      <Pressable style={StyleSheet.flatten([styles.card, { borderColor: theme.backgroundSelected }])}>
        <View style={styles.head}>
          {owner ? <Avatar user={owner} size={32} /> : null}
          <View style={{ flex: 1 }}>
            <ThemedText type="smallBold" numberOfLines={1}>
              {day.title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {[formatDay(day.day), `${day.items.length} stops`, owner?.name.split(' ')[0]].filter(Boolean).join(' · ')}
            </ThemedText>
          </View>
        </View>
        <View>
          {first > 0 && (
            <ThemedText type="small" themeColor="textSecondary" style={{ marginLeft: 76, marginBottom: Spacing.one }}>
              {first} earlier {first === 1 ? 'stop' : 'stops'}
            </ThemedText>
          )}
          {stops.map((item, i) => (
            <Stop key={item.id} stop={dayStop(item, cityName)} last={i === stops.length - 1 && !rest} here={!!highlight?.(item)} />
          ))}
          {rest > 0 && (
            <ThemedText type="small" themeColor="textSecondary" style={{ marginLeft: 76 }}>
              + {rest} more
            </ThemedText>
          )}
        </View>
        <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
          See the day →
        </ThemedText>
      </Pressable>
    </Link>
  );
}

function Stop({ stop, last, here }: { stop: DayStop; last: boolean; here?: boolean }) {
  const theme = useTheme();
  const item = stop.item;
  return (
    <View style={styles.stop}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.time}>
        {item.time ? formatTime(item.time) : ''}
      </ThemedText>
      <View style={styles.rail}>
        <View style={[styles.dot, stop.idea ? { borderWidth: 1.5, borderColor: Accent } : { backgroundColor: Accent }, here && styles.hereDot]} />
        {!last && <View style={[styles.line, { backgroundColor: theme.backgroundSelected }]} />}
      </View>
      <View style={[styles.stopBody, here && [styles.here, { backgroundColor: theme.backgroundElement }]]}>
        <StopThumb stop={stop} width={44} height={44} />
        <View style={{ flex: 1 }}>
          <ThemedText type="small" style={{ fontWeight: here ? '800' : '600' }} numberOfLines={1}>
            {stop.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
            {here ? 'This place' : stop.doing ? `${stop.doing} · ${stop.label}` : stop.label}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: Spacing.three, gap: Spacing.three, height: '100%' },
  head: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  stop: { flexDirection: 'row', alignItems: 'stretch', minHeight: 54 },
  time: { width: 56, textAlign: 'right', fontSize: 12, paddingTop: 2 },
  rail: { width: 20, alignItems: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, marginTop: 6 },
  hereDot: { width: 13, height: 13, borderRadius: 7, marginTop: 4 },
  line: { width: 2, flex: 1, marginTop: 2 },
  stopBody: { flex: 1, flexDirection: 'row', gap: Spacing.two, paddingBottom: Spacing.two },
  here: { borderRadius: 12, padding: 6, marginBottom: Spacing.one, marginTop: -6, borderLeftWidth: 3, borderLeftColor: Accent },
});
