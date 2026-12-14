import { usePageTitle } from '@/lib/nav-trail';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { BudgetView } from '@/components/budget-view';
import { CalendarView } from '@/components/calendar-view';
import { type CostDraft, ItemForm } from '@/components/item-form';
import { ItemRow } from '@/components/item-row';
import { AddHere, EditableRow } from '@/components/edit-controls';
import { CompactRow, DayHeader, ItemSheet, PhotoDay, SpanMarkerRow, TypeFilter, type TypeFilterValue, useItineraryView, ViewSwitch } from '@/components/itinerary-views';
import { PlannerAvatars, ShareSheet } from '@/components/share-sheet';
import { PrintTrip } from '@/components/print-trip';
import { isTripOngoing, TodayView } from '@/components/today-view';
import { ThemedText } from '@/components/themed-text';
import { TripCover } from '@/components/trip-cover';
import { TripAuthorBar } from '@/components/trip-author';
import { TripOverview } from '@/components/trip-overview';
import { TripMap } from '@/components/trip-map';
import { TripFiles } from '@/components/trip-files';
import { Button, Card, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Accent, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LIMITS } from '@/lib/limits';
import { daysBetween, daysUntil, formatDay, formatRange } from '@/lib/dates';
import { scheduleOn } from '@/lib/suggest-day';
import { flightDealItems } from '@/lib/deals';
import { DayPicker } from '@/components/day-picker';
import { ResourceSheet } from '@/components/resource-sheet';
import { TripResources } from '@/components/trip-resources-ui';
import { removeTripResource, sampleDaySource, useTripResources, type TripResource } from '@/lib/trip-resources';
import { useLoad } from '@/hooks/use-load';
import {
  addItem,
  copyTrip,
  deleteItem,
  deleteTrip,
  loadTrip,
  PlanLimitError,
  updateItem,
  loadComments,
  setRsvp,
  updateTrip,
  watchComments,
  watchTrip,
} from '@/lib/api';
import { type SpanMarker, spanMarkers } from '@/lib/essentials';
import { itemInput, moveToDay, nextFreeTime } from '@/lib/reorder';
import { itemTime } from '@/lib/item-types';
import { useTripAttachments } from '@/lib/attachments';
import { formatMoney, setItemCost, summarize, tripCurrency, useRates, useTripBudget, type ItemCost } from '@/lib/budget';
import { TripPhotosProvider, useTripPhotos } from '@/lib/place-photos';
import { pickAndUploadPhoto } from '@/lib/photos';
import { getPrefs, usePrefs } from '@/lib/prefs';
import { groupSummary, headcount, isOnTrip, memberOf, RSVP_CHOICES } from '@/lib/group';
import { clearPendingEmailInvite, openInviteEmail, takePendingEmailInvite } from '@/lib/invite-email';
import { TripChat } from '@/components/trip-chat';
import { TripAssistant } from '@/components/trip-assistant';
import { EmailImports, EmailInboxCard } from '@/components/email-import';
import { useEmailImports } from '@/lib/email-import';
import { CoverPicker } from '@/components/cover-picker';
import { canEditTrip, getState, selectComments, selectUnread, selectUnreadMentions, selectAuthReady, selectCurrentUser, selectItems, selectTrip, selectUser, useStore } from '@/lib/store';
import type { ItineraryItem, User } from '@/lib/types';

type Tab = 'itinerary' | 'ideas' | 'chat' | 'assistant' | 'files' | 'budget' | 'settings';
type Filter = TypeFilterValue;

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = useStore(selectTrip(id), id);
  usePageTitle(trip?.title);
  const items = useStore(selectItems(id), id);
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const owner = useStore(selectUser(trip?.ownerId ?? ''), trip?.ownerId ?? '');
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [chosenTab, setTab] = useState<Tab | null>(null);
  const [sharing, setSharing] = useState(false);
  const [savedView, setView] = useItineraryView();
  const { itineraryView: defaultView } = usePrefs();
  const [openId, setOpenId] = useState<string | null>(null);
  // An item opened from a stay's night or check-out line, in any view.
  const [sheetId, setSheetId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const [titleSaved, setTitleSaved] = useState(false);
  const [online, setOnline] = useState<string[]>([]);
  const isPlanner = !!trip && canEditTrip(trip, user?.id ?? null);
  // Owner or anyone added to the trip (planners and viewers): sees it even when private, and who's going.
  const onTrip = !!trip && isOnTrip(trip, user?.id);
  const myMembership = trip ? memberOf(trip, user?.id) : undefined;
  const [mineOnly, setMineOnly] = useState(false);
  const [emailInvite, setEmailInvite] = useState(() => takePendingEmailInvite(id));
  const people = useStore(
    (s) =>
      trip
        ? [trip.ownerId, ...trip.memberIds].map((uid) => s.users.find((u) => u.id === uid)).filter((u): u is User => !!u)
        : [],
    trip ? [trip.ownerId, ...trip.memberIds].join(',') : '',
  );
  // Co-planners see each other's changes as they happen, and who else has the trip open.
  useEffect(() => (onTrip ? watchTrip(id, setOnline) : undefined), [id, onTrip]);
  // Trip chat: private to the people on the trip. Loaded up front for the unread count and per-plan counts.
  useLoad(() => (onTrip ? loadComments(id) : Promise.resolve()), `${id}:${onTrip}`);
  useEffect(() => (onTrip ? watchComments(id) : undefined), [id, onTrip]);
  const comments = useStore(selectComments(id), id);
  const unread = useStore(selectUnread(id), id);
  const unreadMentions = useStore(selectUnreadMentions(id), id);
  const [chatAbout, setChatAbout] = useState<string | null>(null);
  // Tickets and files are private to planners: nothing is fetched for anyone else.
  const attachments = useTripAttachments(id, isPlanner);
  const filesFor = (itemId: string) => (isPlanner ? attachments.filter((a) => a.itemId === itemId) : undefined);
  // Prices are private to planners too.
  const money = useTripBudget(id, isPlanner);
  // Saved for this trip (guides, neighbourhoods, days, cities): only for the people on it.
  const resources = useTripResources(id, onTrip);
  // Plans from forwarded booking emails, waiting for a planner to add them.
  const emailImports = useEmailImports(id, isPlanner);
  const costFor = (itemId: string) => (isPlanner ? money.costs.find((c) => c.itemId === itemId) : undefined);
  const currency = tripCurrency(money.budget, money.costs);
  // New prices: the trip's budget currency if one was set, else the traveller's own (profile preferences).
  const newPriceCurrency = money.budget?.currency ?? getPrefs().currency;
  const saveCost = (itemId: string, cost: CostDraft) => {
    const had = money.costs.some((c) => c.itemId === itemId);
    // Leave things alone when there was no price and none was typed (and before budget.sql is run).
    if (!cost && !had) return Promise.resolve();
    return setItemCost(id, itemId, cost);
  };
  // Costs split across everyone going (and maybes) unless the budget says otherwise.
  const travellers = money.budget?.travellers ?? (trip ? headcount(trip) : 1);
  const rates = useRates(currency, isPlanner && money.costs.some((c) => c.currency !== currency));
  // One photo per stay and activity across the trip: nothing repeats, and the cover counts.
  const photos = useTripPhotos(items, trip?.coverUrl);
  // Wide screens get a side column with the trip's figures, route and people.
  const wide = useWindowDimensions().width >= 1000;
  const theme = useTheme();
  const [filter, setFilter] = useState<Filter>('all');
  const [adding, setAdding] = useState(false);
  // Edit mode: + on each day, and move / edit / delete on every plan, right in the feed.
  const [editMode, setEditMode] = useState(false);
  // What the trip looked like when editing started, so Cancel can put it back. Deletes wait for Done.
  const [snapshot, setSnapshot] = useState<{ items: ItineraryItem[]; costs: ItemCost[] } | null>(null);
  const [pendingDeletes, setPendingDeletes] = useState<string[]>([]);
  const [addDefaults, setAddDefaults] = useState<{ day: string | null; time?: string }>({ day: null });
  const [coverBusy, setCoverBusy] = useState(false);
  // Moving an idea onto the itinerary: the idea whose day is being picked, then the last move (for Undo).
  const [schedulingId, setSchedulingId] = useState<string | null>(null);
  const [moved, setMoved] = useState<{ before: ItineraryItem; day: string } | null>(null);
  // Copying a saved sample day onto a day: its stops once loaded, then what was added (for Undo).
  const [copyLoading, setCopyLoading] = useState<string | null>(null);
  const [copyingDay, setCopyingDay] = useState<{ resource: TripResource; stops: ItineraryItem[] } | null>(null);
  const [copied, setCopied] = useState<{ ids: string[]; day: string; what?: string } | null>(null);
  // A saved guide, neighbourhood, city or sample day opened in a sheet, to add its places without leaving.
  const [openResource, setOpenResource] = useState<TripResource | null>(null);
  useEffect(() => {
    if (!moved && !copied) return;
    const t = setTimeout(() => {
      setMoved(null);
      setCopied(null);
    }, 8000);
    return () => clearTimeout(t);
  }, [moved, copied]);
  // Reload when the signed-in user changes: a private trip only becomes visible once its planner is signed in.
  const { loading } = useLoad(() => loadTrip(id), `${id}:${authReady}:${user?.id ?? ''}`);

  const canView = trip && (trip.visibility !== 'private' || isOnTrip(trip, user?.id));
  if (!trip && (loading || !authReady)) return null;
  if (!trip || !canView) {
    return (
      <Screen>
        <ThemedText type="subtitle">Trip not found</ThemedText>
        <ThemedText themeColor="textSecondary">It may be private, or it was deleted.</ThemedText>
      </Screen>
    );
  }

  const editable = canEditTrip(trip, user?.id ?? null);
  const tab: Tab = chosenTab ?? 'itinerary';
  // During the trip, open straight to today's plan unless they picked a view before.
  const hasDays = !!trip.startDate;
  const itineraryView = (savedView === 'day' && !hasDays ? null : savedView) ?? (isTripOngoing(trip) ? 'day' : defaultView === 'day' && !hasDays ? 'photos' : defaultView);
  // Undated ideas can't be shown day by day.
  // Ideas have no dates, so they can't go day by day, on a calendar or on the route map.
  const editing = editable && editMode && (tab === 'itinerary' || tab === 'ideas');
  // Editing lays every plan out as a compact row with its controls, whatever view was picked.
  const view = editing ? 'list' : tab === 'ideas' && ['day', 'calendar', 'map'].includes(itineraryView) ? 'photos' : itineraryView;
  // These views lay out the whole trip themselves, without day headings or filters.
  const ownLayout = view === 'day' || view === 'map';
  const dayLabel = hasDays && tab === 'itinerary' ? (isTripOngoing(trip) ? 'Today' : 'Day by day') : undefined;
  const isOwner = user?.id === trip.ownerId;
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate) : [];
  const countdown = trip.startDate ? daysUntil(trip.startDate) : null;
  // Group trips: "Just my plans" hides what only other people in the group are doing.
  const isGroup = trip.memberIds.length > 0;
  const hasSplitPlans = items.some((i) => i.details.who?.length);
  const mine = (i: ItineraryItem) => !mineOnly || !i.details.who?.length || (!!user && i.details.who.includes(user.id));
  // While editing, show everything, so moving a plan never jumps over hidden ones.
  const shown = editing ? items.filter((i) => !pendingDeletes.includes(i.id)) : items.filter((i) => (filter === 'all' || i.category === filter) && mine(i));
  const ideas = shown.filter((i) => !i.day);
  const ideaCount = items.filter((i) => !i.day).length;
  const byTime = (a: ItineraryItem, b: ItineraryItem) => itemTime(a).localeCompare(itemTime(b));

  const priced = isPlanner && money.costs.length ? summarize(items, money.costs, currency, travellers, rates) : null;
  const budgetLabel = priced?.total ? formatMoney(priced.total, currency) : null;

  const run = (action: () => Promise<unknown>) => action().catch((e: Error) => setError(e.message));
  // Planners get "Move to itinerary" on each idea, outside edit mode (edit mode has its own controls).
  const schedule = editable && !editing ? (i: ItineraryItem) => setSchedulingId(i.id) : undefined;
  const scheduling = items.find((i) => i.id === schedulingId && !i.day);
  const moveIdea = (idea: ItineraryItem, day: string) => {
    setSchedulingId(null);
    run(async () => {
      await updateItem(trip.id, idea.id, scheduleOn(idea, day));
      setMoved({ before: idea, day });
    });
  };
  const undoMove = () => {
    if (!moved) return;
    const { before } = moved;
    setMoved(null);
    run(() => updateItem(trip.id, before.id, itemInput(before)));
  };
  // A saved sample day: load the public trip it came from, then pick which day its stops go on.
  const startCopyDay = (r: TripResource) => {
    const src = sampleDaySource(r.key);
    if (!src) return;
    setCopyLoading(r.key);
    run(async () => {
      try {
        await loadTrip(src.tripId);
        const stops = selectItems(src.tripId)(getState())
          .filter((i) => i.day === src.day && (i.category === 'activity' || i.category === 'other'))
          .sort(byTime);
        if (!stops.length) throw new Error(`${r.name} isn't public any more, so its stops can't be copied.`);
        setCopyingDay({ resource: r, stops });
      } finally {
        setCopyLoading(null);
      }
    });
  };
  const copyDayTo = (day: string) => {
    if (!copyingDay) return;
    const { stops } = copyingDay;
    setCopyingDay(null);
    run(async () => {
      const ids: string[] = [];
      for (const s of stops) {
        const d = s.details;
        ids.push(
          await addItem(trip.id, {
            category: s.category,
            subtype: s.subtype,
            title: s.title,
            day,
            time: s.time,
            // The plan itself, not the other traveller's notes, bookings or group.
            details: {
              location: d.location,
              photoUrl: d.photoUrl,
              googlePlaceId: d.googlePlaceId,
              everyday: d.everyday,
              endTime: d.endTime,
              placeName: d.placeName,
              idea: d.idea,
            },
          }),
        );
      }
      setMoved(null);
      setCopied({ ids, day });
    });
  };
  // A saved fare: its flights (out, and back for a round trip) onto the itinerary on the fare's dates.
  const addFareFlights = (r: TripResource) => {
    if (!r.fare) return;
    const fare = r.fare;
    run(async () => {
      const ids: string[] = [];
      for (const item of flightDealItems(fare)) ids.push(await addItem(trip.id, item));
      setMoved(null);
      setCopied({ ids, day: fare.depart, what: ids.length > 1 ? 'Added the flights, out on' : 'Added the flight on' });
    });
  };
  const undoCopy = () => {
    if (!copied) return;
    const { ids } = copied;
    setCopied(null);
    run(async () => {
      for (const itemId of ids) await deleteItem(trip.id, itemId);
    });
  };
  const commentsOn = (itemId: string) => comments.filter((c) => c.itemId === itemId).length;
  const commentOn = (itemId: string) => {
    setChatAbout(itemId);
    setTab('chat');
  };

  const changeCover = () =>
    run(async () => {
      setCoverBusy(true);
      try {
        const url = await pickAndUploadPhoto('covers');
        if (url) await updateTrip(trip.id, { coverUrl: url });
      } finally {
        setCoverBusy(false);
      }
    });

  const renderItem = (item: ItineraryItem, opts: { open?: boolean; badge?: string } = {}) =>
    editingId === item.id ? (
      <ItemForm
        key={item.id}
        initial={item}
        cost={costFor(item.id)}
        defaultCurrency={newPriceCurrency}
        group={people}
        attachments={filesFor(item.id)}
        onCancel={() => setEditingId(null)}
        onSave={async (input, cost) => {
          await updateItem(trip.id, item.id, input);
          await saveCost(item.id, cost);
          setEditingId(null);
        }}
      />
    ) : (
      <ItemRow
        key={item.id}
        item={item}
        defaultOpen={opts.open}
        badge={opts.badge}
        attachments={filesFor(item.id)}
        cost={costFor(item.id)}
        comments={commentsOn(item.id)}
        onComment={onTrip ? () => commentOn(item.id) : undefined}
        onEdit={editable ? () => setEditingId(item.id) : undefined}
        onDelete={editable ? () => run(() => deleteItem(trip.id, item.id)) : undefined}
        onSchedule={schedule && !item.day ? () => schedule(item) : undefined}
      />
    );

  // One group of items (a day, or the ideas) in the chosen layout. Editing always uses the full form.
  const renderGroup = (group: ItineraryItem[]) => {
    const editingHere = group.find((i) => i.id === editingId);
    if (editing) {
      return (
        <View>
          {group.map((i) => {
            if (i.id === editingId) return <View key={i.id} style={{ marginVertical: Spacing.two }}>{renderItem(i)}</View>;
            const dayIndex = i.day ? days.indexOf(i.day) : -1;
            return (
              <EditableRow
                key={i.id}
                item={i}
                canUp={dayIndex > 0}
                canDown={dayIndex >= 0 && dayIndex < days.length - 1}
                upLabel={`Move ${i.title} to the day before`}
                downLabel={`Move ${i.title} to the next day`}
                onMove={i.day ? (dir) => move(i, dir) : undefined}
                onEdit={() => setEditingId(i.id)}
                onDelete={() => setPendingDeletes((d) => [...d, i.id])}
                onOpen={() => setSheetId(i.id)}
              />
            );
          })}
        </View>
      );
    }
    if (view === 'photos') {
      return (
        <>
          <PhotoDay items={group.filter((i) => i.id !== editingId)} onOpen={(i) => setOpenId(i.id)} onSchedule={schedule} />
          {editingHere ? renderItem(editingHere) : null}
        </>
      );
    }
    if (view === 'list') {
      return (
        <View>
          {group.map((i) =>
            i.id === openId || i.id === editingId ? (
              <View key={i.id} style={{ marginVertical: Spacing.two }}>
                {renderItem(i, { open: true })}
              </View>
            ) : (
              <CompactRow key={i.id} item={i} onPress={() => setOpenId(i.id)} onSchedule={schedule ? () => schedule(i) : undefined} />
            ),
          )}
        </View>
      );
    }
    return group.map((i) => renderItem(i));
  };
  const openItem = items.find((i) => i.id === (sheetId ?? (view === 'photos' ? openId : null)));
  const closeSheet = () => {
    setOpenId(null);
    setSheetId(null);
  };
  const markerRows = (markers: SpanMarker[]) =>
    markers.map((m) => <SpanMarkerRow key={`${m.kind}-${m.item.id}`} marker={m} onPress={() => setSheetId(m.item.id)} />);

  const titleValue = titleDraft ?? trip.title;
  const saveTitle = () =>
    run(async () => {
      const title = titleValue.trim();
      if (!title) throw new Error('Give your trip a name.');
      await updateTrip(trip.id, { title });
      setTitleDraft(null);
      setTitleSaved(true);
    });

  const onCopy = async () => {
    if (!user) return router.push('/sign-in');
    try {
      const copyId = await copyTrip(trip.id);
      router.replace(`/trips/${copyId}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError((e as Error).message);
    }
  };

  const peopleRow = (
    <>
      {!onTrip ? <TripAuthorBar trip={trip} owner={owner} onError={setError} onCopy={onCopy} /> : null}

      {onTrip ? (
        <View style={styles.plannersRow}>
          <Pressable onPress={() => setSharing(true)} style={styles.plannersLeft} accessibilityRole="button">
            <PlannerAvatars people={people} online={online} size={26} max={4} />
            <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
              {groupSummary(trip)}
              {online.length ? ` · ${online.join(', ')} here now` : ''}
            </ThemedText>
          </Pressable>
          <Pressable onPress={() => setSharing(true)} hitSlop={8} accessibilityRole="button">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {editable ? 'Invite' : "Who's going"}
            </ThemedText>
          </Pressable>
        </View>
      ) : null}
    </>
  );
  const overview = (compact: boolean) => (
    <TripOverview
      trip={trip}
      items={items}
      countdown={countdown}
      budget={budgetLabel}
      compact={compact}
      emptyText={editable ? 'Tap + to add flights, stays and things to do.' : 'Nothing planned yet.'}>
      {peopleRow}
      <PrintTrip trip={trip} items={items} people={people} planner={isPlanner} costs={money.costs} total={budgetLabel} attachments={attachments} />
    </TripOverview>
  );

  const openAdd = (day: string | null, time?: string) => {
    setAddDefaults({ day, time });
    setAdding(true);
  };
  const move = (item: ItineraryItem, dir: -1 | 1) => {
    const input = moveToDay(item, dir, days);
    if (input) run(() => updateItem(trip.id, item.id, input));
  };
  const startEditing = () => {
    setSnapshot({ items, costs: money.costs });
    setPendingDeletes([]);
    setEditingId(null);
    setEditMode(true);
  };
  const stopEditing = () => {
    setEditMode(false);
    setEditingId(null);
    setSnapshot(null);
    setPendingDeletes([]);
  };
  // Done: the deletes go through (everything else was saved as it happened).
  const finishEditing = () => {
    const doomed = pendingDeletes;
    stopEditing();
    if (doomed.length) run(async () => { for (const itemId of doomed) await deleteItem(trip.id, itemId); });
  };
  // Cancel: plans added while editing go, moved or edited ones go back, prices too, and nothing is deleted.
  const cancelEditing = () => {
    const before = snapshot;
    stopEditing();
    if (!before) return;
    const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
    run(async () => {
      for (const now of items) {
        const was = before.items.find((b) => b.id === now.id);
        if (!was) await deleteItem(trip.id, now.id);
        else if (!same(itemInput(was), itemInput(now))) await updateItem(trip.id, now.id, itemInput(was));
      }
      if (!isPlanner) return;
      for (const was of before.items) {
        const a = before.costs.find((c) => c.itemId === was.id);
        const b = money.costs.find((c) => c.itemId === was.id);
        if (same(a ?? null, b ?? null)) continue;
        await setItemCost(trip.id, was.id, a ? { amount: a.amount, currency: a.currency, perPerson: a.perPerson } : null);
      }
    });
  };
  const editToggle = !editable ? null : editMode ? (
    <View style={styles.editButtons}>
      <Pressable onPress={cancelEditing} hitSlop={6} accessibilityRole="button" style={[styles.editToggle, { borderColor: theme.backgroundSelected }]}>
        <ThemedText type="small" style={{ fontWeight: '600', color: theme.textSecondary }}>
          Cancel
        </ThemedText>
      </Pressable>
      <Pressable onPress={finishEditing} hitSlop={6} accessibilityRole="button" style={[styles.editToggle, { backgroundColor: Accent, borderColor: Accent }]}>
        <ThemedText type="small" style={{ fontWeight: '700', color: '#ffffff' }}>
          ✓ Done
        </ThemedText>
      </Pressable>
    </View>
  ) : (
    <Pressable onPress={startEditing} hitSlop={6} accessibilityRole="button" style={[styles.editToggle, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="small" style={{ fontWeight: '700', color: theme.text }}>
        ✎ Edit trip
      </ThemedText>
    </Pressable>
  );

  const tabs: { value: Tab; label: string }[] = [
    { value: 'itinerary', label: 'Itinerary' },
    { value: 'ideas', label: ideaCount + resources.length ? `Ideas (${ideaCount + resources.length})` : 'Ideas' },
    ...(onTrip ? [{ value: 'chat' as Tab, label: unreadMentions ? `Chat · @${unreadMentions}` : unread ? `Chat · ${unread}` : 'Chat' }] : []),
    ...(editable && user ? [{ value: 'assistant' as Tab, label: '✨ Assistant' }] : []),
    ...(editable
      ? [
          { value: 'files' as Tab, label: attachments.length ? `Files (${attachments.length})` : 'Files' },
          { value: 'budget' as Tab, label: 'Budget' },
          { value: 'settings' as Tab, label: 'Trip settings' },
        ]
      : []),
  ];

  // The note after moving an idea or copying a sample day, with Undo.
  const toast = copied
    ? { what: copied.what ?? `Copied ${copied.ids.length} ${copied.ids.length === 1 ? 'stop' : 'stops'} to`, day: copied.day, undo: undoCopy }
    : moved
      ? { what: 'Moved to', day: moved.day, undo: undoMove }
      : null;

  return (
    <Screen
      overlay={
        toast ? (
          <View style={styles.toastWrap} pointerEvents="box-none">
            <View style={[styles.toast, { backgroundColor: theme.text }]} accessibilityLiveRegion="polite">
              <ThemedText type="small" style={{ color: theme.background, flexShrink: 1 }} numberOfLines={2}>
                {toast.what} {days.includes(toast.day) ? `Day ${days.indexOf(toast.day) + 1} · ` : ''}
                {formatDay(toast.day)}
              </ThemedText>
              {tab !== 'itinerary' ? (
                <Pressable
                  onPress={() => {
                    setMoved(null);
                    setCopied(null);
                    setTab('itinerary');
                  }}
                  hitSlop={8}
                  accessibilityRole="button">
                  <ThemedText type="small" style={{ color: theme.background, fontWeight: '700' }}>
                    See it
                  </ThemedText>
                </Pressable>
              ) : null}
              <Pressable onPress={toast.undo} hitSlop={8} accessibilityRole="button">
                <ThemedText type="small" style={{ color: theme.background, fontWeight: '700' }}>
                  Undo
                </ThemedText>
              </Pressable>
            </View>
          </View>
        ) : undefined
      }>
      <TripPhotosProvider value={photos}>
      <TripCover trip={trip} height={320}>
        {isOwner && !trip.coverUrl ? (
          <View style={styles.heroTop}>
            <Pressable onPress={changeCover} style={styles.pill} accessibilityRole="button">
              <ThemedText type="small" style={styles.pillText}>
                {coverBusy ? 'Uploading...' : '📷 Add a cover photo'}
              </ThemedText>
            </Pressable>
          </View>
        ) : null}
        <View style={styles.heroBottom}>
          {trip.startDate && trip.endDate ? (
            <ThemedText style={styles.heroDates}>{formatRange(trip.startDate, trip.endDate)}</ThemedText>
          ) : null}
          <ThemedText style={styles.heroTitle}>{trip.title}</ThemedText>
        </View>
      </TripCover>

      <View style={wide ? styles.columns : { gap: Spacing.four }}>
        {wide ? null : overview(true)}
        <View style={wide ? styles.mainCol : { gap: Spacing.four }}>
      {onTrip && <ShareSheet trip={trip} people={people} online={online} visible={sharing} onClose={() => setSharing(false)} />}

      {myMembership && myMembership.rsvp === 'invited' ? (
        <View style={[styles.invite, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="smallBold" style={{ flex: 1, minWidth: 200 }}>
            {owner?.name.split(' ')[0] ?? 'Someone'} invited you{myMembership.role === 'viewer' ? ' to follow along' : ' to plan this trip'}. Are you coming?
          </ThemedText>
          <Row>
            {RSVP_CHOICES.map((c) => (
              <Chip key={c.value} label={c.label} selected={false} onPress={() => run(() => setRsvp(trip.id, c.value))} />
            ))}
          </Row>
        </View>
      ) : null}

      {emailInvite && user ? (
        <View style={[styles.invite, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" style={{ flex: 1, minWidth: 220 }}>
            ✉️ {emailInvite.emails.join(', ')} {emailInvite.emails.length === 1 ? "isn't" : "aren't"} on Getmethere yet. Send the invite: when
            they sign up they join this trip and become your travel friends.
          </ThemedText>
          <Row style={{ alignItems: 'center' }}>
            <Button
              label="Email the invite"
              onPress={() => {
                void openInviteEmail({ to: emailInvite.emails, fromName: user.name, code: emailInvite.code, tripTitle: trip.title });
                clearPendingEmailInvite(trip.id);
                setEmailInvite(undefined);
              }}
            />
            <Pressable
              onPress={() => {
                clearPendingEmailInvite(trip.id);
                setEmailInvite(undefined);
              }}
              hitSlop={8}>
              <ThemedText type="small" themeColor="textSecondary">
                Later
              </ThemedText>
            </Pressable>
          </Row>
        </View>
      ) : null}

      <ErrorText message={error} />

      <View style={{ gap: Spacing.two, zIndex: 10 }}>
        <Tabs tabs={tabs} value={tab} onChange={setTab} />
        {(tab === 'itinerary' || tab === 'ideas') && (
          <View style={styles.toolbar}>
            {editing ? (
              <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
                ↑ ↓ move a plan a day. Days stay in time order: ✎ to change a time.
              </ThemedText>
            ) : null}
            <View style={styles.toolbarRight}>
              {isGroup && hasSplitPlans && onTrip ? (
                <Pressable onPress={() => setMineOnly(!mineOnly)} hitSlop={8} accessibilityRole="switch" accessibilityState={{ checked: mineOnly }}>
                  <ThemedText type="small" style={{ color: mineOnly ? Accent : theme.textSecondary, fontWeight: mineOnly ? '700' : '400' }}>
                    {mineOnly ? '✓ Just my plans' : 'Just my plans'}
                  </ThemedText>
                </Pressable>
              ) : null}
              {editToggle}
              {!editing ? <ViewSwitch value={view} onChange={setView} dayLabel={dayLabel} datedOnly={tab === 'itinerary'} /> : null}
              {!editing && ((tab === 'itinerary' && !ownLayout) || tab === 'ideas') ? (
                <TypeFilter items={tab === 'ideas' ? items.filter((i) => !i.day) : items.filter((i) => i.day)} value={filter} onChange={setFilter} />
              ) : null}
            </View>
          </View>
        )}
      </View>

      {(tab === 'itinerary' || tab === 'ideas') && editable && user && !editing ? (
        <EmailImports
          imports={emailImports.imports}
          user={user}
          existing={items}
          onChange={(next, importId) =>
            emailImports.setImports((list) => (next ? list.map((i) => (i.id === importId ? next : i)) : list.filter((i) => i.id !== importId)))
          }
        />
      ) : null}
      {tab === 'itinerary' && view === 'day' && <TodayView trip={trip} items={items.filter(mine)} renderItem={renderItem} onOpen={(i) => setSheetId(i.id)} />}
      {tab === 'itinerary' && view === 'map' && <TripMap items={items.filter(mine)} onOpen={(i) => setSheetId(i.id)} />}
      {openItem ? (
        <ItemSheet onClose={closeSheet}>
          <ItemRow
            item={openItem}
            defaultOpen
            attachments={filesFor(openItem.id)}
            cost={costFor(openItem.id)}
            comments={commentsOn(openItem.id)}
            onComment={
              onTrip
                ? () => {
                    closeSheet();
                    commentOn(openItem.id);
                  }
                : undefined
            }
            onEdit={
              editable
                ? () => {
                    closeSheet();
                    setEditingId(openItem.id);
                  }
                : undefined
            }
            onDelete={
              editable
                ? () => {
                    closeSheet();
                    run(() => deleteItem(trip.id, openItem.id));
                  }
                : undefined
            }
            onSchedule={
              schedule && !openItem.day
                ? () => {
                    closeSheet();
                    schedule(openItem);
                  }
                : undefined
            }
          />
        </ItemSheet>
      ) : null}
      {copyingDay ? (
        <DayPicker
          idea={{ ...copyingDay.stops[0], id: 'copy', title: copyingDay.resource.name }}
          items={items}
          days={days}
          note={`Copying ${copyingDay.stops.length} stops from ${copyingDay.resource.name}, with their times.`}
          action="Copy to this date"
          onPick={copyDayTo}
          onClose={() => setCopyingDay(null)}
        />
      ) : null}
      {openResource && !copyingDay ? (
        <ResourceSheet
          resource={openResource}
          tripId={trip.id}
          items={items}
          days={days}
          editable={editable}
          by={people.find((p) => p.id === openResource.addedBy)?.name.split(' ')[0]}
          onClose={() => setOpenResource(null)}
          onAddWholeDay={() => {
            const r = openResource;
            setOpenResource(null);
            startCopyDay(r);
          }}
        />
      ) : null}
      {scheduling ? (
        <DayPicker idea={scheduling} items={items} days={days} onPick={(day) => moveIdea(scheduling, day)} onClose={() => setSchedulingId(null)} />
      ) : null}

      {tab === 'itinerary' && view === 'calendar' && <CalendarView trip={trip} items={shown} onOpen={(i) => setSheetId(i.id)} />}

      {tab === 'itinerary' && !ownLayout && view !== 'calendar' && (
        <View style={{ gap: Spacing.three }}>
          {days.length === 0 && (
            <ThemedText themeColor="textSecondary">
              {editable ? 'Nothing scheduled yet. Add your first flight, stay or activity.' : 'Nothing scheduled yet.'}
            </ThemedText>
          )}
          {editable && days.length === 0 ? <AddHere label="+ Add a plan" onPress={() => openAdd(null)} /> : null}
          {days.map((day, index) => {
            const dayItems = shown.filter((i) => i.day === day).sort(byTime);
            // Items that span days show up on every day they cover: stays each night and at check-out,
            // overnight travel on arrival, multi-day events each day until they end.
            const spans = spanMarkers(shown, day);
            const checkouts = spans.morning;
            const nights = spans.evening;
            const empty = dayItems.length === 0 && checkouts.length === 0 && nights.length === 0;
            if (filter !== 'all' && empty) return null;
            return (
              <View key={day} style={[styles.daySection, index > 0 && { borderTopWidth: 1, borderColor: theme.backgroundSelected }]}>
                <DayHeader
                  index={index}
                  day={day}
                  places={dayPlaces(dayItems, nights)}
                  night={nights[0]}
                  count={dayItems.length}
                  onOpenNight={nights[0] ? () => setSheetId(nights[0].item.id) : undefined}
                  action={editing ? <AddHere onPress={() => openAdd(day, nextFreeTime(dayItems))} /> : undefined}
                />
                {markerRows(checkouts)}
                {dayItems.length > 0 ? renderGroup(dayItems) : null}
                {markerRows(nights.slice(1))}
                {empty ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    Free day. Nothing planned yet.
                  </ThemedText>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      {tab === 'ideas' && (
        <View style={{ gap: Spacing.two }}>
          {onTrip ? (
            <View style={{ marginBottom: Spacing.three }}>
              <TripResources
                resources={resources}
                people={people}
                editable={editable && !editing}
                copying={copyLoading}
                onCopyDay={startCopyDay}
                onAddFlights={addFareFlights}
                onRemove={(r) => run(() => removeTripResource(r))}
                onOpen={setOpenResource}
              />
            </View>
          ) : null}
          {editing ? (
            <View style={{ alignSelf: 'flex-start' }}>
              <AddHere label="+ Add an idea" onPress={() => openAdd(null)} />
            </View>
          ) : null}
          {ideas.length === 0 ? (
            <ThemedText themeColor="textSecondary">
              No ideas yet. Anything you add without a date lands here until you schedule it.
            </ThemedText>
          ) : (
            renderGroup(ideas)
          )}
        </View>
      )}

      {tab === 'chat' && onTrip && (
        <TripChat trip={trip} items={items} people={people} aboutId={chatAbout} onClearAbout={() => setChatAbout(null)} onOpenItem={(i) => setSheetId(i.id)} />
      )}

      {tab === 'assistant' && editable && user && <TripAssistant trip={trip} items={items} user={user} people={people} />}

      {tab === 'files' && editable && <TripFiles trip={trip} items={items} days={days} attachments={attachments} onOpen={(i) => setSheetId(i.id)} />}

      {tab === 'budget' && editable && (
        <BudgetView
          trip={trip}
          items={items}
          costs={money.costs}
          budget={money.budget}
          planners={headcount(trip)}
          missingTables={money.missingTables}
          onOpen={(i) => setSheetId(i.id)}
          onError={setError}
        />
      )}

      {tab === 'settings' && editable && (
        <>
          <Card>
            <Field
              label="Trip name"
              value={titleValue}
              onChangeText={(t) => {
                setTitleDraft(t);
                setTitleSaved(false);
              }}
              onSubmitEditing={saveTitle}
              maxLength={LIMITS.tripTitle}
              placeholder="Summer in Japan"
            />
            <Row style={{ alignItems: 'center' }}>
              <Button label="Save name" onPress={saveTitle} />
              {titleSaved && titleDraft === null ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Saved
                </ThemedText>
              ) : null}
            </Row>
          </Card>
          {isOwner && (
            <Card>
              <ThemedText type="smallBold">Cover photo</ThemedText>
              <CoverPicker trip={trip} items={items} busy={coverBusy} onUpload={changeCover} onError={setError} />
            </Card>
          )}
          <Card>
            <ThemedText type="smallBold">People and sharing</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Add travel friends, see who&apos;s going, choose who can plan or just follow along, and who else can view the trip.
            </ThemedText>
            <View style={{ alignSelf: 'flex-start' }}>
              <Button label="Who's going" variant="secondary" onPress={() => setSharing(true)} />
            </View>
          </Card>
          {user ? <EmailInboxCard trip={trip} user={user} /> : null}
          {isOwner && (
            <Button
              label="Delete trip"
              variant="danger"
              onPress={() =>
                run(async () => {
                  await deleteTrip(trip.id);
                  router.replace('/trips');
                })
              }
            />
          )}
        </>
      )}

        </View>
        {wide ? <View style={styles.sideCol}>{overview(false)}</View> : null}
      </View>

      <Modal visible={adding} transparent animationType="fade" onRequestClose={() => setAdding(false)}>
        <Pressable style={styles.backdrop} onPress={() => setAdding(false)} />
        <View style={styles.sheetWrap} pointerEvents="box-none">
          <View style={styles.sheet}>
            <ItemForm
              sheet
              key={`${addDefaults.day}-${addDefaults.time}`}
              defaultDay={addDefaults.day}
              defaultTime={addDefaults.time}
              defaultCurrency={newPriceCurrency}
              group={people}
              tripId={isPlanner ? trip.id : undefined}
              onCancel={() => setAdding(false)}
              onSave={async (input, cost) => {
                const newId = await addItem(trip.id, input);
                if (cost) await saveCost(newId, cost);
                setAdding(false);
                if (tab !== 'budget') setTab(input.day ? 'itinerary' : 'ideas');
                return newId;
              }}
            />
          </View>
        </View>
      </Modal>
      </TripPhotosProvider>
    </Screen>
  );
}

function Tabs({ tabs, value, onChange }: { tabs: { value: Tab; label: string }[]; value: Tab; onChange: (t: Tab) => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.tabs, { borderColor: theme.backgroundSelected }]}>
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <Pressable key={t.value} onPress={() => onChange(t.value)} style={[styles.tab, active && { borderColor: Accent }]}>
            <ThemedText type="smallBold" style={{ color: active ? Accent : theme.textSecondary }}>
              {t.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Where a day happens: its plans' places in order, else where you sleep. */
function dayPlaces(dayItems: ItineraryItem[], nights: SpanMarker[]): string[] {
  const out: string[] = [];
  for (const i of dayItems) {
    const p = (i.category === 'travel' ? i.details.to : i.details.location)?.trim();
    if (p && !out.includes(p)) out.push(p);
  }
  if (!out.length) for (const n of nights) if (n.item.details.location && !out.includes(n.item.details.location)) out.push(n.item.details.location);
  return out.slice(0, 3);
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.five },
  mainCol: { flex: 1, minWidth: 0, gap: Spacing.four },
  sideCol: { width: 330, position: 'sticky' as 'relative', top: Spacing.three },
  daySection: { gap: Spacing.two, paddingTop: Spacing.two },
  plannersRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  invite: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three, borderRadius: 16, padding: Spacing.three },
  plannersLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexShrink: 1, minWidth: 0 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.three },
  heroBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: Spacing.one },
  heroDates: { color: '#ffffff', fontSize: 15, fontWeight: '600', opacity: 0.95 },
  heroTitle: { color: '#ffffff', fontSize: 34, lineHeight: 40, fontWeight: '800' },
  pill: { backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  pillText: { color: '#11181C', fontWeight: '600' },
  tabs: { flexDirection: 'row', gap: Spacing.four, borderBottomWidth: 1 },
  tab: { paddingVertical: Spacing.two, borderBottomWidth: 3, borderColor: 'transparent', marginBottom: -1 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three, zIndex: 10 },
  toolbarRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginLeft: 'auto', zIndex: 10 },
  editButtons: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  editToggle: { borderWidth: 1, borderRadius: 8, paddingHorizontal: Spacing.two + 2, paddingVertical: Spacing.one },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  toastWrap: { position: 'absolute', left: 0, right: 0, bottom: Spacing.four, alignItems: 'center', paddingHorizontal: Spacing.three },
  toast: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four, borderRadius: 14, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three, maxWidth: 520, boxShadow: '0 8px 24px rgba(0,0,0,0.2)' },
  sheetWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: MaxContentWidth - 100, maxHeight: '90%', flexShrink: 1 },
});
