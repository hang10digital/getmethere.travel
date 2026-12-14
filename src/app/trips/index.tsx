import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FilterBar, FilterRow, Pill, SearchBox, ShowMore, usePaging } from '@/components/explore-ui';
import { NothingSaved, useSavedShelves, type Entry, type TravelGroup } from '@/components/liked-things';
import { CardGrid } from '@/components/place-card';
import { Shelf } from '@/components/shelf';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Button, Card, Chip, ErrorText, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadMyTrips, loadUnreadComments, setRsvp } from '@/lib/api';
import { memberOf, ROLE_LABEL, RSVP_CHOICES, RSVP_LABEL } from '@/lib/group';
import { canCreateTrip, planById } from '@/lib/plans';
import { selectAuthReady, selectCurrentUser, selectMyTrips, selectOwnedTripCount, selectUnread, selectUnreadMentions, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';

type Tab = 'trips' | 'saved';

const SORTS = {
  trips: [
    { value: 'date', label: 'Trip date' },
    { value: 'added', label: 'Recently added' },
    { value: 'name', label: 'Name' },
  ],
  saved: [
    { value: 'date', label: 'Recently saved' },
    { value: 'name', label: 'Name' },
    { value: 'place', label: 'Place' },
  ],
};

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

/** Lowercase and without accents, so "sao" finds "São Paulo". */
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** The entries that match the search, in the chosen order ('date' keeps each group's own order). */
function arrange(entries: Entry[], query: string, sort: string) {
  const q = fold(query.trim());
  const found = q ? entries.filter((e) => fold(`${e.name} ${e.where}`).includes(q)) : entries;
  if (sort === 'name') return [...found].sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'place') return [...found].sort((a, b) => a.where.localeCompare(b.where) || a.name.localeCompare(b.name));
  if (sort === 'added') return [...found].sort((a, b) => (b.added ?? '').localeCompare(a.added ?? ''));
  return found;
}

/**
 * My travel: two tabs. Trips (invites, upcoming, no dates yet, past) and Saved (everything you've
 * bookmarked, by kind). Each kind is one sideways row with ‹ › and "View all"; picking a kind (a pill or
 * View all) shows all of it as a grid with a sort. One search box finds things by name or place.
 */
export default function MyTravelScreen() {
  const params = useLocalSearchParams<{ tab?: string; show?: string; sort?: string }>();
  const tab: Tab = params.tab === 'saved' ? 'saved' : 'trips';
  const show = params.show ?? '';
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const trips = useStore(selectMyTrips);
  const owned = useStore(selectOwnedTripCount);
  const { loading, error } = useLoad(loadMyTrips, user?.id ?? '');
  const users = useStore((s) => s.users);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  // New chat messages on each trip, shown on its card.
  useLoad(loadUnreadComments, user?.id ?? '');
  const snapshot = useStore((s) => s);
  const saved = useSavedShelves();
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const go = (next: { tab?: Tab; show?: string; sort?: string }) =>
    router.setParams({ tab: next.tab ?? tab, show: next.show ?? '', sort: next.sort ?? '' });

  const plan = planById(user.plan);
  const canCreate = canCreateTrip(user.plan, owned);
  // Trips someone added you to that you haven't answered yet come first.
  const invites = trips.filter((t) => memberOf(t, user.id)?.rsvp === 'invited');
  const { upcoming, drafts, past } = groupTrips(trips.filter((t) => !invites.includes(t)));
  const nameOf = (id?: string) => users.find((u) => u.id === id)?.name.split(' ')[0] ?? 'Someone';
  const baseNote = (t: Trip) => {
    if (t.ownerId === user.id) {
      const n = t.memberIds.length;
      const vis = t.visibility === 'public' ? 'Public' : t.visibility === 'unlisted' ? 'Anyone with the link' : 'Private';
      return n ? `${vis} · ${n + 1} people` : vis;
    }
    const m = memberOf(t, user.id);
    return m ? `${nameOf(t.ownerId)}'s trip · ${RSVP_LABEL[m.rsvp]} · ${ROLE_LABEL[m.role].toLowerCase()}` : "You're co-planning this trip";
  };
  const note = (t: Trip) => {
    const unread = selectUnread(t.id)(snapshot);
    const mentioned = selectUnreadMentions(t.id)(snapshot);
    const base = baseNote(t);
    if (mentioned) return `💬 @you · ${unread} new · ${base}`;
    return unread ? `💬 ${unread} new · ${base}` : base;
  };
  const tripEntry = (t: Trip, node?: React.ReactNode): Entry => ({
    id: t.id,
    name: t.title,
    where: t.destination ?? '',
    date: t.startDate ?? '',
    added: t.createdAt,
    node: node ?? <TripCard key={t.id} trip={t} note={note(t)} />,
  });
  const inviteCard = (t: Trip) => {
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
  };
  const mine: TravelGroup[] = [
    { value: 'invites', label: 'Invites', title: "You're invited", entries: invites.map((t) => tripEntry(t, inviteCard(t))) },
    { value: 'upcoming', label: 'Upcoming', title: 'Upcoming', entries: upcoming.map((t) => tripEntry(t)) },
    { value: 'drafts', label: 'No dates yet', title: 'No dates yet', hint: "Trips you're still dreaming up. Add a flight or a stay and they move up to Upcoming.", entries: drafts.map((t) => tripEntry(t)) },
    { value: 'past', label: 'Past', title: 'Past trips', entries: past.map((t) => tripEntry(t)) },
  ].filter((g) => g.entries.length > 0);

  const groups = tab === 'trips' ? mine : saved;
  const current = groups.find((g) => g.value === show);
  const sorts = SORTS[tab];
  const sort = sorts.some((s) => s.value === params.sort) ? params.sort! : 'date';
  const total = (list: TravelGroup[]) => list.reduce((n, g) => n + g.entries.length, 0);
  const shown = groups.map((g) => ({ ...g, entries: arrange(g.entries, query, current ? sort : 'date') }));
  const matches = total(shown);
  const isTrips = (g: TravelGroup) => tab === 'trips' || g.value === 'trips';

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <ThemedText type="subtitle" style={{ fontSize: 30, lineHeight: 36 }}>
          My travel
        </ThemedText>
        <Row style={{ gap: Spacing.two }}>
          <Button label="✨ Plan with AI" variant="secondary" onPress={() => router.push(canCreate ? '/trips/ai' : '/pricing')} />
          <Button label="New trip" onPress={() => router.push(canCreate ? '/trips/new' : plan.id === 'free' ? '/pricing' : '/trips')}
            disabled={!canCreate && plan.id !== 'free'} />
        </Row>
      </Row>
      {plan.tripLimit !== null && owned >= plan.tripLimit - Math.min(5, Math.ceil(plan.tripLimit * 0.2)) && (
        <ThemedText type="small" themeColor="textSecondary">
          {owned} of {plan.tripLimit} trips used.{' '}
          {!canCreate && (plan.id === 'free' ? 'Upgrade for more room.' : 'Delete an old trip to add another, or get in touch if you need more.')}
        </ThemedText>
      )}
      <ErrorText message={error} />

      <View style={styles.tabs} accessibilityRole="tablist">
        {(
          [
            { value: 'trips', label: 'Trips', count: total(mine) },
            { value: 'saved', label: 'Saved', count: total(saved) },
          ] as const
        ).map((t) => (
          <Pressable key={t.value} onPress={() => go({ tab: t.value })} accessibilityRole="tab" accessibilityState={{ selected: tab === t.value }}
            style={[styles.tab, tab === t.value && { borderBottomColor: Accent }]}>
            <ThemedText type="subtitle" themeColor={tab === t.value ? 'text' : 'textSecondary'} style={[styles.tabText, tab !== t.value && styles.off]}>
              {t.label}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t.count}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      {groups.length > 0 && (
        <View style={{ gap: Spacing.three, zIndex: 5 }}>
          <SearchBox value={query} onChange={setQuery} placeholder={tab === 'trips' ? 'Search your trips by name or place' : 'Search saves by name or place'} />
          {groups.length > 1 && (
            <FilterRow>
              <Pill label="All" selected={!current} onPress={() => go({})} />
              {shown.filter((g) => g.entries.length > 0 || g.value === current?.value).map((g) => (
                <Pill key={g.value} label={`${g.label} ${g.entries.length}`} selected={current?.value === g.value} onPress={() => go({ show: g.value })} />
              ))}
            </FilterRow>
          )}
          {current && (
            <FilterBar count={shown.find((g) => g.value === current.value)!.entries.length} noun={isTrips(current) ? ['trip', 'trips'] : ['save', 'saves']}
              sorts={sorts} sort={sort} onSort={(s) => go({ show: current.value, sort: s })} />
          )}
        </View>
      )}

      {tab === 'trips' && trips.length === 0 && !loading && (
        <Card>
          <ThemedText>No trips yet. Start one, or copy a trip from Discover.</ThemedText>
        </Card>
      )}
      {tab === 'saved' && saved.length === 0 && <NothingSaved />}
      <ErrorText message={rsvpError} />

      {current ? (
        <FullGroup key={`${current.value}:${sort}:${query}`} group={shown.find((g) => g.value === current.value)!} trips={isTrips(current)} />
      ) : (
        shown.map((g) => (
          <Shelf key={g.value} title={g.title} hint={g.hint} onViewAll={() => go({ show: g.value })}>
            {g.entries.map((e) => e.node)}
          </Shelf>
        ))
      )}

      {query.trim() && groups.length > 0 && (current ? !shown.find((g) => g.value === current.value)!.entries.length : !matches) ? (
        <ThemedText themeColor="textSecondary">
          Nothing matches “{query.trim()}”.{' '}
          <ThemedText style={{ color: Accent }} onPress={() => setQuery('')}>
            Clear search
          </ThemedText>
        </ThemedText>
      ) : null}

      {tab === 'trips' && !current && (
        <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.two }}>
          Flight alerts are coming soon: tell us where you&apos;d like to go and we&apos;ll let you know when fares from your home airport drop.
        </ThemedText>
      )}
    </Screen>
  );
}

/** Everything in one group as a grid, a page at a time. */
function FullGroup({ group, trips }: { group: TravelGroup; trips: boolean }) {
  const { page, more, shown, total } = usePaging(group.entries, group.value, 24);
  if (!total) return null;
  const nodes = page.map((e) => e.node);
  return (
    <View style={{ gap: Spacing.three }}>
      {group.hint ? (
        <ThemedText type="small" themeColor="textSecondary">
          {group.hint}
        </ThemedText>
      ) : null}
      {trips ? <TripGrid>{nodes}</TripGrid> : <CardGrid>{nodes}</CardGrid>}
      <ShowMore shown={shown} total={total} noun={trips ? 'trips' : 'saves'} onPress={more} />
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: Spacing.five, alignItems: 'flex-end' },
  tab: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two, paddingBottom: Spacing.two, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabText: { fontSize: 22, lineHeight: 28 },
  off: { opacity: 0.6 },
});
