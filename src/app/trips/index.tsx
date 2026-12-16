import { YearInTravelBanner } from '@/components/year-banner';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { FilterBar, SearchBox, ShowMore, usePaging } from '@/components/explore-ui';
import { NextTrip } from '@/components/next-trip';
import { NothingSaved, useSavedShelves, type Entry, type TravelGroup } from '@/components/liked-things';
import { filterVotes, useMyVotes, type VoteFilter } from '@/components/my-votes';
import { CardGrid } from '@/components/place-card';
import { HoverHint } from '@/components/hover-hint';
import { LineIcon, type LineIconName } from '@/components/line-icon';
import { Shelf } from '@/components/shelf';
import { ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Button, Card, Chip, ErrorText, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { EMPTY_FILTERS, tripFacts } from '@/lib/explore';
import { useLoad } from '@/hooks/use-load';
import { loadItemsFor, loadMyTrips, loadUnreadComments, setRsvp, updateTrip } from '@/lib/api';
import { memberOf, ROLE_LABEL, RSVP_CHOICES, RSVP_LABEL } from '@/lib/group';
import { canCreateTrip, planById } from '@/lib/plans';
import { selectAuthReady, selectCurrentUser, selectMyTripsAll, selectOwnedTripCount, selectUnread, selectUnreadMentions, useStore } from '@/lib/store';
import { tripStage, type TripStage } from '@/lib/trip-stage';
import type { ItineraryItem, Trip } from '@/lib/types';
import { WelcomeCard } from '@/components/welcome-ui';
import { useNavMode } from '@/components/main-nav';
import { useTripSearch } from '@/hooks/use-cities';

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
  votes: [
    { value: 'date', label: 'Recently voted' },
    { value: 'name', label: 'Name' },
    { value: 'place', label: 'Place' },
  ],
};

const VOTE_FILTERS: { value: VoteFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'up', label: '▲ Upvoted' },
  { value: 'down', label: '▼ Downvoted' },
];

/** Today as YYYY-MM-DD in the traveller's own time zone. */
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Trips by stage (lib/trip-stage.ts): Upcoming = booked (nearest first), Planning = dates but nothing booked
 * (nearest first), Dreaming = no dates yet (newest first), Past (newest first). Owners can pin a stage.
 */
function groupTrips(trips: Trip[], items: ItineraryItem[], today = localToday()) {
  const upcoming: Trip[] = [];
  const planning: Trip[] = [];
  const drafts: Trip[] = [];
  const past: Trip[] = [];
  const stages = new Map<string, TripStage>();
  for (const t of trips) {
    const stage = tripStage(t, items, today);
    stages.set(t.id, stage);
    (stage === 'booked' ? upcoming : stage === 'planning' ? planning : stage === 'past' ? past : drafts).push(t);
  }
  // A trip pinned to Booked or Planning may have no dates yet: those go last.
  const byStart = (a: Trip, b: Trip) => (a.startDate ?? '9999').localeCompare(b.startDate ?? '9999');
  upcoming.sort(byStart);
  planning.sort(byStart);
  past.sort((a, b) => (b.endDate ?? b.startDate!).localeCompare(a.endDate ?? a.startDate!));
  drafts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { upcoming, planning, drafts, past, stages };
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
 * My trips (the Trips item in the main navigation): one page. Your trips first (invites, upcoming, no dates yet, past), then a Saved section with
 * everything you've bookmarked, by kind. Each group is one sideways row with ‹ › and "View all"; View all
 * shows the whole group as a grid with a sort. One search box finds trips and saves by name or place.
 */
export default function MyTravelScreen() {
  const params = useLocalSearchParams<{ tab?: string; show?: string; sort?: string; votes?: string }>();
  // Old links (?tab=saved, /saved) land on the Saved section further down the page.
  const wantsSaved = params.tab === 'saved' && !params.show;
  const show = params.show ?? '';
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 700;
  const navMode = useNavMode();
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const allTrips = useStore(selectMyTripsAll);
  const trips = allTrips.filter((t) => !t.archived);
  const archived = allTrips.filter((t) => t.archived);
  const owned = useStore(selectOwnedTripCount);
  const { loading, error } = useLoad(loadMyTrips, user?.id ?? '');
  const users = useStore((s) => s.users);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  // New chat messages on each trip, shown on its card.
  useLoad(loadUnreadComments, user?.id ?? '');
  // Plans on each trip: what's booked sets its stage, and the cards show where it goes.
  const tripIds = allTrips.map((t) => t.id).join(',');
  useLoad(() => loadItemsFor(allTrips.map((t) => t.id)), tripIds);
  const snapshot = useStore((s) => s);
  const allItems = snapshot.items;
  const saved = useSavedShelves();
  const savedReady = saved.length > 0;
  // Everything you've voted up or down, below Saved, with an Upvoted / Downvoted filter.
  const myVotes = useMyVotes();
  const voteFilter: VoteFilter = params.votes === 'up' || params.votes === 'down' ? params.votes : 'all';
  const votesGroup = filterVotes(myVotes.group, voteFilter);
  useEffect(() => {
    if (!wantsSaved || !authReady) return;
    const t = setTimeout(() => scrollToId('saved'), 300);
    return () => clearTimeout(t);
  }, [wantsSaved, authReady, savedReady]);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const go = (next: { show?: string; sort?: string; votes?: VoteFilter }) => {
    const votes = next.votes ?? voteFilter;
    router.setParams({ tab: '', show: next.show ?? '', sort: next.sort ?? '', votes: votes === 'all' ? '' : votes });
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };

  const plan = planById(user.plan);
  const canCreate = canCreateTrip(user.plan, owned);
  // Trips someone added you to that you haven't answered yet come first.
  const invites = trips.filter((t) => memberOf(t, user.id)?.rsvp === 'invited');
  const today = localToday();
  const { upcoming, planning, drafts, past, stages } = groupTrips(trips.filter((t) => !invites.includes(t)), allItems, today);
  const nameOf = (id?: string) => users.find((u) => u.id === id)?.name.split(' ')[0] ?? 'Someone';
  const noteRow = (t: Trip) => {
    const unread = selectUnread(t.id)(snapshot);
    const mentioned = selectUnreadMentions(t.id)(snapshot);
    const mine = t.ownerId === user.id;
    const m = memberOf(t, user.id);
    const vis: [LineIconName, string, string] =
      t.visibility === 'public' ? ['globe', 'Public', 'Public: anyone can find this trip'] : t.visibility === 'unlisted' ? ['link', 'Link only', 'Anyone with the link can see this trip'] : ['lock', 'Private', 'Private: only you and the people you invite'];
    const people = t.memberIds.length + 1;
    return (
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap', gap: 10, minWidth: 0, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap', gap: 10, minWidth: 0, flexShrink: 1, overflow: 'hidden' }}>
        {mine ? (
          <NoteChip icon={vis[0]} text={vis[1]} label={vis[2]} />
        ) : (
          <NoteChip icon="luggage" text={`${nameOf(t.ownerId)}'s trip`} label={m ? `${nameOf(t.ownerId)}'s trip · ${RSVP_LABEL[m.rsvp]} · ${ROLE_LABEL[m.role].toLowerCase()}` : "You're co-planning this trip"} />
        )}
        {!mine && m ? <NoteChip icon={null} text={`${RSVP_LABEL[m.rsvp]} · ${ROLE_LABEL[m.role].toLowerCase()}`} label="Your reply and role" /> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap', gap: 10, flexShrink: 0 }}>
        {mine || m ? <NoteChip icon="users" text={`${people}`} label={`${people} ${people === 1 ? 'person' : 'people'}`} fixed /> : null}
        {unread ? <NoteChip icon="chat" text={mentioned ? `@you · ${unread}` : `${unread}`} label={`${unread} new ${unread === 1 ? 'comment' : 'comments'}${mentioned ? ', you were mentioned' : ''}`} fixed accent /> : null}
        </View>
      </View>
    );
  };
  const tripEntry = (t: Trip, node?: React.ReactNode): Entry => ({
    id: t.id,
    name: t.title,
    where: t.destination ?? '',
    date: t.startDate ?? '',
    added: t.createdAt,
    node: node ?? <TripCard key={t.id} trip={t} stage={stages.get(t.id)} noteNode={noteRow(t)} facts={tripFacts(t, allItems.filter((i) => i.tripId === t.id))} />,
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
  const archivedCard = (t: Trip) => (
    <View key={t.id} style={{ gap: Spacing.two }}>
      <TripCard trip={t} noteNode={noteRow(t)} facts={tripFacts(t, allItems.filter((i) => i.tripId === t.id))} />
      {t.ownerId === user.id ? <Chip label="Unarchive" onPress={() => updateTrip(t.id, { archived: false }).catch((e: Error) => setRsvpError(e.message))} /> : null}
    </View>
  );
  const mine: TravelGroup[] = [
    { value: 'invites', label: 'Invites', title: "You're invited", entries: invites.map((t) => tripEntry(t, inviteCard(t))) },
    { value: 'upcoming', label: 'Upcoming', title: 'Upcoming', hint: 'Booked: at least one flight or stay is marked ✓ Booked.', entries: upcoming.map((t) => tripEntry(t)) },
    { value: 'planning', label: 'Planning', title: 'Planning', hint: 'Dates set, nothing booked yet. Mark a flight or stay ✓ Booked and it moves up to Upcoming.', entries: planning.map((t) => tripEntry(t)) },
    { value: 'drafts', label: 'Dreaming', title: 'Dreaming', hint: 'No dates yet. Give it dates (Trip settings) or add a flight or stay and it moves up to Planning.', entries: drafts.map((t) => tripEntry(t)) },
    { value: 'past', label: 'Past', title: 'Past trips', entries: past.map((t) => tripEntry(t)) },
    { value: 'archived', label: 'Archived', title: 'Archived', hint: 'Put away from your shelves. They still count towards your trip limit, profile numbers and badges.', entries: archived.map((t) => tripEntry(t, archivedCard(t))) },
  ].filter((g) => g.entries.length > 0);

  const voteGroups = myVotes.group.entries.length ? [votesGroup] : [];
  const all = [...mine, ...saved, ...voteGroups];
  const current = all.find((g) => g.value === show);
  const currentIsVotes = current?.value === 'votes';
  const currentIsSaved = !!current && saved.includes(current);
  const sorts = currentIsVotes ? SORTS.votes : currentIsSaved ? SORTS.saved : SORTS.trips;
  const sort = sorts.some((s) => s.value === params.sort) ? params.sort! : 'date';
  const total = (list: TravelGroup[]) => list.reduce((n, g) => n + g.entries.length, 0);
  const filter = (list: TravelGroup[]) => list.map((g) => ({ ...g, entries: arrange(g.entries, query, current ? sort : 'date') }));
  const shownMine = filter(mine);
  const shownSaved = filter(saved);
  const shownVotes = filter(voteGroups);
  const shownCurrent = current ? [...shownMine, ...shownSaved, ...shownVotes].find((g) => g.value === current.value)! : null;
  const matches = total(shownMine) + total(shownSaved) + total(shownVotes);
  const isTrips = (g: TravelGroup) => g.value !== 'votes' && (!saved.includes(g) || g.value === 'trips');
  const voteCount = myVotes.group.entries.length;
  const savedCount = total(saved);
  const tripCount = total(mine);
  const searching = !!query.trim();
  const shelves = (list: TravelGroup[], titles?: (g: TravelGroup) => string) =>
    list.map((g) => (
      <View key={g.value} nativeID={`mt-${g.value}`}>
        <Shelf title={titles ? titles(g) : g.title} hint={g.hint} onViewAll={() => go({ show: g.value })}>
          {g.entries.map((e) => e.node)}
        </Shelf>
      </View>
    ));

  // The next (or current) trip leads the page; the Upcoming row then holds the ones after it.
  // A trip happening now leads, booked or not; otherwise the next booked trip, else the next one being planned.
  const dated = (list: Trip[]) => list.filter((t) => !!t.startDate);
  const nextTrip =
    !current && !searching
      ? [...dated(upcoming), ...dated(planning)].find((t) => t.startDate! <= today) ?? dated(upcoming)[0] ?? dated(planning)[0]
      : undefined;
  const mineShelves = nextTrip
    ? shownMine.map((g) =>
        g.entries.some((e) => e.id === nextTrip.id)
          ? { ...g, title: g.value === 'upcoming' ? 'Also coming up' : g.title, entries: g.entries.filter((e) => e.id !== nextTrip.id) }
          : g,
      )
    : shownMine;
  const jumps = [
    ...shownMine.filter((g) => g.value !== 'archived').map((g) => ({ id: `mt-${g.value}`, label: g.label, n: g.entries.length })),
    ...(savedCount ? [{ id: 'saved', label: 'Saved', n: total(shownSaved) }] : []),
    ...(voteCount ? [{ id: 'votes', label: 'Votes', n: searching ? total(shownVotes) : voteCount }] : []),
    ...shownMine.filter((g) => g.value === 'archived').map((g) => ({ id: `mt-${g.value}`, label: g.label, n: g.entries.length })),
  ].filter((j) => j.n > 0);

  return (
    <Screen>
      {current ? (
        // View all: a slim header (back, title, count, hint), the search, then one row of filters, count and sort.
        <View style={{ gap: Spacing.three, zIndex: 5 }}>
          <ThemedText type="small" themeColor="textSecondary" onPress={() => go({})} accessibilityRole="link">
            ← My trips
          </ThemedText>
          <View style={{ gap: 4 }}>
            <Row style={{ alignItems: 'baseline', gap: Spacing.two }}>
              <ThemedText type="subtitle" style={{ fontSize: 30, lineHeight: 36 }}>
                {current.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {current.entries.length}
              </ThemedText>
            </Row>
            {current.hint ? (
              <ThemedText type="small" themeColor="textSecondary">
                {current.hint}
              </ThemedText>
            ) : null}
          </View>
          <SearchBox value={query} onChange={setQuery} placeholder={`Search ${current.title.toLowerCase()} by name or place`} />
          <FilterBar count={shownCurrent!.entries.length} noun={isTrips(current) ? ['trip', 'trips'] : currentIsVotes ? ['vote', 'votes'] : ['save', 'saves']}
            sorts={sorts} sort={sort} onSort={(s) => go({ show: current.value, sort: s })}>
            {currentIsVotes ? (
              <VoteFilterChips value={voteFilter} ups={myVotes.ups} downs={myVotes.downs} onChange={(v) => go({ show: 'votes', sort: params.sort, votes: v })} />
            ) : null}
          </FilterBar>
        </View>
      ) : (
      <View style={styles.header}>
        <View style={{ gap: 4, flexShrink: 1 }}>
          <ThemedText type="subtitle" style={{ fontSize: 30, lineHeight: 36 }}>
            My trips
          </ThemedText>
          {!current && jumps.length > 0 ? (
            <View style={styles.jumps}>
              {jumps.map((j, i) => (
                <ThemedText key={j.id} type="small" themeColor="textSecondary">
                  {i > 0 ? '·  ' : ''}
                  <ThemedText type="small" style={{ fontWeight: '600' }} themeColor="text" onPress={() => scrollToId(j.id, true)} accessibilityRole="link">
                    {j.label}
                  </ThemedText>{' '}
                  {j.n}
                </ThemedText>
              ))}
            </View>
          ) : null}
        </View>
        <View style={[styles.headerEnd, narrow && { width: '100%' }]}>
          {!current && (tripCount > 0 || savedCount > 0 || voteCount > 0) ? (
            <View style={[styles.searchSlot, narrow && { width: '100%' }]}>
              <SearchBox compact value={query} onChange={setQuery} placeholder="Search trips and saves" />
            </View>
          ) : null}
          <Button label="✨ Plan with AI" variant="secondary" onPress={() => router.push(canCreate ? '/trips/ai' : '/pricing')} />
          {/* Wide screens have + New trip in the header, phones the + tab, so the page only repeats it on phones. */}
          {navMode !== 'tabs' ? null : <Button label="New trip" onPress={() => router.push(canCreate ? '/trips/new' : plan.id === 'free' ? '/pricing' : '/trips')}
            disabled={!canCreate && plan.id !== 'free'} />}
        </View>
      </View>
      )}
      {!current && plan.tripLimit !== null && owned >= plan.tripLimit - Math.min(5, Math.ceil(plan.tripLimit * 0.2)) && (
        <ThemedText type="small" themeColor="textSecondary">
          {owned} of {plan.tripLimit} trips used.{' '}
          {!canCreate && (plan.id === 'free' ? 'Upgrade for more room.' : 'Delete an old trip to add another, or get in touch if you need more.')}
        </ThemedText>
      )}
      <ErrorText message={error} />

      {current ? null : <WelcomeCard />}
      {current ? null : nextTrip ? (
        <NextTrip trip={nextTrip} stage={stages.get(nextTrip.id)} today={today} items={allItems.filter((i) => i.tripId === nextTrip.id)} />
      ) : null}
      {current ? null : <YearInTravelBanner trips={allTrips} />}

      <ErrorText message={rsvpError} />

      {current ? (
        <FullGroup key={`${current.value}:${sort}:${query}:${voteFilter}`} group={shownCurrent!} trips={isTrips(current)} noun={currentIsVotes ? 'votes' : undefined} />
      ) : (
        <>
          {trips.length === 0 && !loading && (
            <Card>
              <ThemedText>No trips yet. Start one, or copy a trip you like from Get inspired below.</ThemedText>
            </Card>
          )}
          {shelves(mineShelves.filter((g) => g.value !== 'archived'))}
          {searching ? null : <GetInspired />}

          {(!searching || total(shownSaved) > 0) && (
            <View nativeID="saved" style={[styles.savedHead, { borderTopColor: theme.backgroundSelected }, !total(mineShelves.filter((g) => g.value !== 'archived')) && !nextTrip && styles.savedHeadAlone]}>
              <Row style={{ alignItems: 'baseline', gap: Spacing.two }}>
                <ThemedText type="subtitle" style={{ fontSize: 24, lineHeight: 30 }}>
                  Saved
                </ThemedText>
                {savedCount > 0 ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {searching ? total(shownSaved) : savedCount}
                  </ThemedText>
                ) : null}
                {savedCount > 0 ? (
                  <ThemedText type="smallBold" style={{ color: Accent, marginLeft: 'auto' }} onPress={() => router.push('/saved')} accessibilityRole="link">
                    View all {savedCount} →
                  </ThemedText>
                ) : null}
              </Row>
              {saved.length > 0 ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Everything you&apos;ve bookmarked to come back to: other travellers&apos; trips, guides, places and more.
                </ThemedText>
              ) : (
                <NothingSaved />
              )}
            </View>
          )}
          {/* Each saved kind's View all opens All saved, filtered to that kind. */}
          {shownSaved.map((g) => (
            <View key={g.value} nativeID={`mt-${g.value}`}>
              <Shelf title={g.label} hint={g.hint} onViewAll={() => router.push(`/saved?kind=${g.value}`)}>
                {g.entries.map((e) => e.node)}
              </Shelf>
            </View>
          ))}

          {voteCount > 0 && (!searching || total(shownVotes) > 0) ? (
            <View nativeID="votes" style={[styles.savedHead, { borderTopColor: theme.backgroundSelected }]}>
              <Row style={{ alignItems: 'baseline', gap: Spacing.two }}>
                <ThemedText type="subtitle" style={{ fontSize: 24, lineHeight: 30 }}>
                  Your votes
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {searching ? total(shownVotes) : voteCount}
                </ThemedText>
              </Row>
              <ThemedText type="small" themeColor="textSecondary">
                Everything you&apos;ve voted up or down.
                {myVotes.counted ? '' : ' New accounts’ votes start counting toward scores after a week and a trip or a few saves.'}
              </ThemedText>
              <VoteFilterChips value={voteFilter} ups={myVotes.ups} downs={myVotes.downs} onChange={(v) => go({ votes: v })} />
            </View>
          ) : null}
          {shownVotes.map((g) => (
            <View key={g.value}>
              {g.entries.length ? (
                <Shelf title={voteFilter === 'up' ? 'Upvoted' : voteFilter === 'down' ? 'Downvoted' : 'Upvoted and downvoted'} onViewAll={() => go({ show: 'votes' })}>
                  {g.entries.map((e) => e.node)}
                </Shelf>
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  {voteFilter === 'up' ? 'No upvotes yet.' : 'No downvotes yet.'}
                </ThemedText>
              )}
            </View>
          ))}
          {/* Archived trips sit at the very bottom: put away, but still here. */}
          {shelves(mineShelves.filter((g) => g.value === 'archived'))}
        </>
      )}

      {searching && (current ? !shownCurrent!.entries.length : !matches) ? (
        <ThemedText themeColor="textSecondary">
          Nothing matches “{query.trim()}”.{' '}
          <ThemedText style={{ color: Accent }} onPress={() => setQuery('')}>
            Clear search
          </ThemedText>
        </ThemedText>
      ) : null}

      {!current && (
        <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.two }}>
          Flight alerts are coming soon: tell us where you&apos;d like to go and we&apos;ll let you know when fares from your home airport drop.
        </ThemedText>
      )}
    </Screen>
  );
}

/** Scrolls the page to a section by its id (web only; sections have ids there). */
function scrollToId(id: string, smooth = false) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  document.getElementById(id)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
}

/** All / ▲ Upvoted N / ▼ Downvoted N, for Your votes. */
function VoteFilterChips({ value, ups, downs, onChange }: { value: VoteFilter; ups: number; downs: number; onChange: (v: VoteFilter) => void }) {
  return (
    <Row style={{ gap: Spacing.two }}>
      {VOTE_FILTERS.map((f) => (
        <Chip
          key={f.value}
          label={f.value === 'up' ? `${f.label} ${ups}` : f.value === 'down' ? `${f.label} ${downs}` : f.label}
          selected={value === f.value}
          onPress={() => onChange(f.value)}
        />
      ))}
    </Row>
  );
}

/** Everything in one group as a grid, a page at a time. */
function FullGroup({ group, trips, noun }: { group: TravelGroup; trips: boolean; noun?: string }) {
  const { page, more, shown, total } = usePaging(group.entries, group.value, 24);
  if (!total) return null;
  const nodes = page.map((e) => e.node);
  return (
    <View style={{ gap: Spacing.three }}>
      {trips ? <TripGrid>{nodes}</TripGrid> : <CardGrid>{nodes}</CardGrid>}
      <ShowMore shown={shown} total={total} noun={noun ?? (trips ? 'trips' : 'saves')} onPress={more} />
    </View>
  );
}

/** One icon + short text in a trip card's first line. Shrinks and truncates; `fixed` ones stay whole. */
function NoteChip({ icon, text, label, fixed, accent }: { icon: LineIconName | null; text: string; label: string; fixed?: boolean; accent?: boolean }) {
  const theme = useTheme();
  const color = accent ? Accent : theme.textSecondary;
  return (
    <HoverHint label={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: fixed ? 0 : 1, minWidth: 0 }}>
      {icon ? <LineIcon name={icon} color={color} size={14} /> : null}
      <ThemedText type="small" style={{ color, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>
        {text}
      </ThemedText>
    </HoverHint>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three, zIndex: 5 },
  headerEnd: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  searchSlot: { width: 240, maxWidth: '100%' },
  jumps: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.two, rowGap: 2 },
  savedHeadAlone: { borderTopWidth: 0, paddingTop: 0, marginTop: 0 },
  savedHead: { gap: 4, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.four, marginTop: Spacing.two },
});

/** Other travellers' trips under your own (what Discover → Trips used to be), so planning and inspiration share one home. */
function GetInspired() {
  const { trips, facts } = useTripSearch({ filters: EMPTY_FILTERS, sort: 'popular' }, 12);
  if (!trips.length) return null;
  return (
    <View nativeID="inspired">
      <Shelf title="Get inspired" hint="Trips other travellers love. Copy any and make it yours." more={{ href: '/discover/trips', label: 'All trips' }}>
        {trips.map((trip) => (
          <TripCard key={trip.id} trip={trip} facts={facts.get(trip.id)} note={facts.get(trip.id)?.places[0] ?? ''} />
        ))}
      </Shelf>
    </View>
  );
}
