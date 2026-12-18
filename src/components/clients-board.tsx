import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { loadItemsFor, loadMyTrips } from '@/lib/api';
import { bestLink, type ClientLink, isPro, linkStatus, loadClientActivity, loadClients, type PlannerClient } from '@/lib/pro';
import { selectCurrentUser, useStore, type State } from '@/lib/store';
import { STAGE_LABEL, tripStage } from '@/lib/trip-stage';
import type { ItineraryItem, Trip } from '@/lib/types';

import { StatusPill } from './client-ui';
import { ThemedText } from './themed-text';
import { shortRange } from './trip-card';
import { TripCover } from './trip-cover';

const selectOwned = (s: State) => s.trips.filter((t) => t.ownerId === s.currentUserId);
const selectAllItems = (s: State) => s.items;

/**
 * Everything the Clients pages show: the planner's clients, the trips they own marked for each client,
 * and each trip's client links and unread feedback. Reloads when the page comes back into view.
 */
export function useClientBoard() {
  const user = useStore(selectCurrentUser);
  const owned = useStore(selectOwned, user?.id ?? '');
  const items = useStore(selectAllItems);
  const [clients, setClients] = useState<PlannerClient[] | null>(null);
  const [links, setLinks] = useState<ClientLink[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);

  // Only planners have clients: signed out or on another plan there's nothing to load (the page shows sign-in or the upgrade).
  const pro = isPro(user?.plan);
  const reload = useCallback(async () => {
    setError(null);
    if (!pro) return;
    try {
      const [list] = await Promise.all([loadClients(), loadMyTrips()]);
      setClients(list);
    } catch (e) {
      setClients([]);
      setError((e as Error).message);
    }
  }, [pro]);
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const clientTrips = owned.filter((t) => t.clientId);
  const ids = clientTrips.map((t) => t.id).sort().join(',');
  useFocusEffect(
    useCallback(() => {
      if (!ids) return;
      const tripIds = ids.split(',');
      void loadItemsFor(tripIds).catch(() => undefined);
      loadClientActivity(tripIds)
        .then((r) => {
          setLinks(r.links);
          setUnread(r.unread);
        })
        .catch(() => undefined);
    }, [ids]),
  );

  const tripsOf = (clientId: string) =>
    clientTrips
      .filter((t) => t.clientId === clientId)
      .sort((a, b) => (b.startDate ?? b.createdAt).localeCompare(a.startDate ?? a.createdAt));
  const linkOf = (tripId: string) => bestLink(links.filter((l) => l.tripId === tripId));
  return { user, clients, owned, items, tripsOf, linkOf, unread, error, reload, setClients };
}

/** The trip a client list leads with: the next one coming up, else the latest. */
export function leadTrip(trips: Trip[], today: string): Trip | undefined {
  const upcoming = trips.filter((t) => (t.endDate ?? '9999') >= today).sort((a, b) => (a.startDate ?? '9999').localeCompare(b.startDate ?? '9999'));
  return upcoming[0] ?? trips[0];
}

/** One client trip: cover, name, dates, stage, where the client link stands, and new feedback. */
export function ClientTripRow({ trip, items, link, unread }: { trip: Trip; items: ItineraryItem[]; link?: ClientLink; unread?: number }) {
  const theme = useTheme();
  const today = new Date().toISOString().slice(0, 10);
  const stage = tripStage(trip, items, today);
  const status = link ? linkStatus(link) : null;
  return (
    <Pressable
      onPress={() => router.push(`/trips/${trip.id}`)}
      accessibilityRole="link"
      style={({ pressed }) => [styles.tripRow, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
      <TripCover trip={trip} height={64} style={styles.thumb} />
      <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {trip.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[trip.startDate && trip.endDate ? shortRange(trip.startDate, trip.endDate) : 'No dates yet', STAGE_LABEL[stage]].join(' · ')}
        </ThemedText>
        <View style={styles.statusRow}>
          {status ? <StatusPill status={status} small /> : <StatusPill status={{ key: 'new', label: 'No client link yet' }} small />}
          {status?.detail && status.key !== 'new' ? (
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }} numberOfLines={1}>
              {status.detail}
            </ThemedText>
          ) : null}
        </View>
      </View>
      {unread ? <NewBadge n={unread} /> : null}
    </Pressable>
  );
}

export function NewBadge({ n }: { n: number }) {
  return (
    <View style={[styles.badge, { backgroundColor: AccentTint }]}>
      <ThemedText type="small" style={{ color: '#0B5D52', fontWeight: '700', fontSize: 12 }}>
        {n} new
      </ThemedText>
    </View>
  );
}

/** A round initial for a client (they have no profile photo). */
export function ClientInitial({ name, size = 44 }: { name: string; size?: number }) {
  const letters = name
    .replace(/^the\s+/i, '')
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (
    <View style={[styles.initial, { width: size, height: size, borderRadius: size / 2 }]}>
      <ThemedText style={{ color: '#ffffff', fontWeight: '800', fontSize: size * 0.38, lineHeight: size * 0.5 }}>{letters || '?'}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  tripRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderTopWidth: 1, paddingVertical: Spacing.two, borderRadius: 4 },
  thumb: { width: 88, borderRadius: 10, overflow: 'hidden' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  badge: { borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  initial: { backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
});
