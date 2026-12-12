import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { LikedThings } from '@/components/liked-things';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Button, Card, Chip, ErrorText, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadMyTrips, loadUnreadComments, setRsvp } from '@/lib/api';
import { memberOf, ROLE_LABEL, RSVP_CHOICES, RSVP_LABEL } from '@/lib/group';
import { canCreateTrip, planById } from '@/lib/plans';
import { selectAuthReady, selectCurrentUser, selectMyTrips, selectOwnedTripCount, selectUnread, selectUnreadMentions, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';

/** Today as YYYY-MM-DD in the traveller's own time zone. */
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Upcoming (and ongoing) trips nearest first, trips with no dates yet, and past trips newest first. */
function groupTrips(trips: Trip[], today = localToday()) {
  const upcoming: Trip[] = [];
  const drafts: Trip[] = [];
  const past: Trip[] = [];
  for (const t of trips) {
    const end = t.endDate ?? t.startDate;
    if (!t.startDate || !end) drafts.push(t);
    else if (end < today) past.push(t);
    else upcoming.push(t);
  }
  upcoming.sort((a, b) => a.startDate!.localeCompare(b.startDate!));
  past.sort((a, b) => (b.endDate ?? b.startDate!).localeCompare(a.endDate ?? a.startDate!));
  drafts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { upcoming, drafts, past };
}

/**
 * My Travel: your trips (upcoming nearest first, then ones with no dates yet, then past trips), then
 * everything you've hearted: trips, hotels, places and lounges.
 */
export default function MyTravelScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const trips = useStore(selectMyTrips);
  const owned = useStore(selectOwnedTripCount);
  const { loading, error } = useLoad(loadMyTrips, user?.id ?? '');
  const users = useStore((s) => s.users);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  // New chat messages on each trip, shown on its card.
  useLoad(loadUnreadComments, user?.id ?? '');
  const snapshot = useStore((s) => s);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const plan = planById(user.plan);
  const canCreate = canCreateTrip(user.plan, owned);
  // Trips someone added you to that you haven't answered yet come first.
  const invites = trips.filter((t) => memberOf(t, user.id)?.rsvp === 'invited');
  const { upcoming, drafts, past } = groupTrips(trips.filter((t) => !invites.includes(t)));
  const nameOf = (id?: string) => users.find((u) => u.id === id)?.name.split(' ')[0] ?? 'Someone';
  const note = (t: Trip) => {
    const unread = selectUnread(t.id)(snapshot);
    const mentioned = selectUnreadMentions(t.id)(snapshot);
    const base = baseNote(t);
    if (mentioned) return `💬 @you · ${unread} new · ${base}`;
    return unread ? `💬 ${unread} new · ${base}` : base;
  };
  const baseNote = (t: Trip) => {
    if (t.ownerId === user.id) {
      const n = t.memberIds.length;
      const vis = t.visibility === 'public' ? 'Public' : t.visibility === 'unlisted' ? 'Anyone with the link' : 'Private';
      return n ? `${vis} · ${n + 1} people` : vis;
    }
    const m = memberOf(t, user.id);
    return m ? `${nameOf(t.ownerId)}'s trip · ${RSVP_LABEL[m.rsvp]} · ${ROLE_LABEL[m.role].toLowerCase()}` : "You're co-planning this trip";
  };
  const grid = (list: Trip[]) => (
    <TripGrid>
      {list.map((t) => (
        <TripCard key={t.id} trip={t} note={note(t)} />
      ))}
    </TripGrid>
  );

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <ThemedText type="subtitle" style={{ fontSize: 30, lineHeight: 36 }}>
          My travel
        </ThemedText>
        <Button label="New trip" onPress={() => router.push(canCreate ? '/trips/new' : plan.id === 'free' ? '/pricing' : '/trips')}
          disabled={!canCreate && plan.id !== 'free'} />
      </Row>
      {plan.tripLimit !== null && owned >= plan.tripLimit - 5 && (
        <ThemedText type="small" themeColor="textSecondary">
          {owned} of {plan.tripLimit} trips used.{' '}
          {!canCreate && (plan.id === 'free' ? 'Upgrade for more room.' : 'Delete an old trip to add another, or get in touch if you need more.')}
        </ThemedText>
      )}
      <ErrorText message={error} />
      {invites.length > 0 && (
        <Section title="You're invited">
          <TripGrid>
            {invites.map((t) => {
              const m = memberOf(t, user.id)!;
              return (
                <View key={t.id} style={{ gap: Spacing.two }}>
                  <TripCard trip={t} note={`${nameOf(m.invitedBy ?? t.ownerId)} invited you · ${ROLE_LABEL[m.role].toLowerCase()}`} />
                  <Row>
                    {RSVP_CHOICES.map((c) => (
                      <Chip key={c.value} label={c.label} onPress={() => setRsvp(t.id, c.value).catch((e: Error) => setRsvpError(e.message))} />
                    ))}
                  </Row>
                </View>
              );
            })}
          </TripGrid>
          <ErrorText message={rsvpError} />
        </Section>
      )}
      {loading && trips.length === 0 ? null : trips.length === 0 ? (
        <Card>
          <ThemedText>No trips yet. Start one, or copy a trip from Discover.</ThemedText>
        </Card>
      ) : (
        <>
          {upcoming.length > 0 && <Section title="Upcoming">{grid(upcoming)}</Section>}
          {drafts.length > 0 && (
            <Section title="No dates yet" hint="Trips you're still dreaming up. Add a flight or a stay and they move up to Upcoming.">
              {grid(drafts)}
            </Section>
          )}
          {past.length > 0 && <Section title="Past trips">{grid(past)}</Section>}
        </>
      )}

      <LikedThings />

      <Section title="Flight alerts" hint="Coming soon: tell us where you'd like to go and we'll let you know when fares from your home airport drop.">
        {null}
      </Section>
    </Screen>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.two, marginTop: Spacing.two }}>
      <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
        {title}
      </ThemedText>
      {hint ? (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}
