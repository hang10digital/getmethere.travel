import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { BudgetView } from '@/components/budget-view';
import { CalendarView } from '@/components/calendar-view';
import { type CostDraft, ItemForm } from '@/components/item-form';
import { ItemRow } from '@/components/item-row';
import { CompactRow, DayHeader, ItemSheet, PhotoDay, SpanMarkerRow, TypeFilter, type TypeFilterValue, useItineraryView, ViewSwitch } from '@/components/itinerary-views';
import { PlannerAvatars, ShareSheet } from '@/components/share-sheet';
import { isTripOngoing, TodayView } from '@/components/today-view';
import { ThemedText } from '@/components/themed-text';
import { TripCover } from '@/components/trip-cover';
import { TripAuthorBar } from '@/components/trip-author';
import { TripOverview } from '@/components/trip-overview';
import { TripMap } from '@/components/trip-map';
import { Button, Card, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Accent, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysBetween, daysUntil, formatRange } from '@/lib/dates';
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
import { itemTime } from '@/lib/item-types';
import { useTripAttachments } from '@/lib/attachments';
import { formatMoney, setItemCost, summarize, tripCurrency, useRates, useTripBudget } from '@/lib/budget';
import { TripPhotosProvider, useTripPhotos } from '@/lib/place-photos';
import { pickAndUploadPhoto } from '@/lib/photos';
import { groupSummary, headcount, isOnTrip, memberOf, RSVP_CHOICES } from '@/lib/group';
import { clearPendingEmailInvite, openInviteEmail, takePendingEmailInvite } from '@/lib/invite-email';
import { TripChat } from '@/components/trip-chat';
import { CoverPicker } from '@/components/cover-picker';
import { canEditTrip, selectComments, selectUnread, selectAuthReady, selectCurrentUser, selectItems, selectTrip, selectUser, useStore } from '@/lib/store';
import type { ItineraryItem, User } from '@/lib/types';

type Tab = 'itinerary' | 'ideas' | 'chat' | 'budget' | 'settings';
type Filter = TypeFilterValue;

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = useStore(selectTrip(id), id);
  const items = useStore(selectItems(id), id);
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const owner = useStore(selectUser(trip?.ownerId ?? ''), trip?.ownerId ?? '');
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [chosenTab, setTab] = useState<Tab | null>(null);
  const [sharing, setSharing] = useState(false);
  const [savedView, setView] = useItineraryView();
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
  const [chatAbout, setChatAbout] = useState<string | null>(null);
  // Tickets and files are private to planners: nothing is fetched for anyone else.
  const attachments = useTripAttachments(id, isPlanner);
  const filesFor = (itemId: string) => (isPlanner ? attachments.filter((a) => a.itemId === itemId) : undefined);
  // Prices are private to planners too.
  const money = useTripBudget(id, isPlanner);
  const costFor = (itemId: string) => (isPlanner ? money.costs.find((c) => c.itemId === itemId) : undefined);
  const currency = tripCurrency(money.budget, money.costs);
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
  const [coverBusy, setCoverBusy] = useState(false);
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
  const itineraryView = (savedView === 'day' && !hasDays ? null : savedView) ?? (isTripOngoing(trip) ? 'day' : 'photos');
  // Undated ideas can't be shown day by day.
  // Ideas have no dates, so they can't go day by day, on a calendar or on the route map.
  const view = tab === 'ideas' && ['day', 'calendar', 'map'].includes(itineraryView) ? 'photos' : itineraryView;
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
  const shown = items.filter((i) => (filter === 'all' || i.category === filter) && mine(i));
  const ideas = shown.filter((i) => !i.day);
  const ideaCount = items.filter((i) => !i.day).length;
  const byTime = (a: ItineraryItem, b: ItineraryItem) => itemTime(a).localeCompare(itemTime(b));

  const priced = isPlanner && money.costs.length ? summarize(items, money.costs, currency, travellers, rates) : null;
  const budgetLabel = priced?.total ? formatMoney(priced.total, currency) : null;

  const run = (action: () => Promise<unknown>) => action().catch((e: Error) => setError(e.message));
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
        defaultCurrency={currency}
        group={people}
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
      />
    );

  // One group of items (a day, or the ideas) in the chosen layout. Editing always uses the full form.
  const renderGroup = (group: ItineraryItem[]) => {
    const editingHere = group.find((i) => i.id === editingId);
    if (view === 'photos') {
      return (
        <>
          <PhotoDay items={group.filter((i) => i.id !== editingId)} onOpen={(i) => setOpenId(i.id)} />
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
              <CompactRow key={i.id} item={i} onPress={() => setOpenId(i.id)} />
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
            <PlannerAvatars people={people} online={online} size={26} />
            <ThemedText type="small" themeColor="textSecondary">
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
    </TripOverview>
  );

  const fab =
    editable && tab !== 'settings' && tab !== 'chat' && !adding ? (
      <Pressable accessibilityRole="button" accessibilityLabel="Add to your trip" onPress={() => setAdding(true)} style={styles.fab}>
        <ThemedText style={styles.fabPlus}>+</ThemedText>
      </Pressable>
    ) : null;

  const tabs: { value: Tab; label: string }[] = [
    { value: 'itinerary', label: 'Itinerary' },
    { value: 'ideas', label: ideaCount ? `Ideas (${ideaCount})` : 'Ideas' },
    ...(onTrip ? [{ value: 'chat' as Tab, label: unread ? `Chat · ${unread}` : 'Chat' }] : []),
    ...(editable ? [{ value: 'budget' as Tab, label: 'Budget' }, { value: 'settings' as Tab, label: 'Trip settings' }] : []),
  ];

  return (
    <Screen overlay={fab}>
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
            <ViewSwitch value={view} onChange={setView} dayLabel={dayLabel} datedOnly={tab === 'itinerary'} />
            {isGroup && hasSplitPlans && onTrip ? (
              <Pressable onPress={() => setMineOnly(!mineOnly)} hitSlop={8} accessibilityRole="switch" accessibilityState={{ checked: mineOnly }}>
                <ThemedText type="small" style={{ color: mineOnly ? Accent : theme.textSecondary, fontWeight: mineOnly ? '700' : '400' }}>
                  {mineOnly ? '✓ Just my plans' : 'Just my plans'}
                </ThemedText>
              </Pressable>
            ) : null}
            {(tab === 'itinerary' && !ownLayout) || tab === 'ideas' ? (
              <TypeFilter items={tab === 'ideas' ? items.filter((i) => !i.day) : items.filter((i) => i.day)} value={filter} onChange={setFilter} />
            ) : null}
          </View>
        )}
      </View>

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
          />
        </ItemSheet>
      ) : null}

      {tab === 'itinerary' && view === 'calendar' && <CalendarView trip={trip} items={shown} onOpen={(i) => setSheetId(i.id)} />}

      {tab === 'itinerary' && !ownLayout && view !== 'calendar' && (
        <View style={{ gap: Spacing.three }}>
          {days.length === 0 && (
            <ThemedText themeColor="textSecondary">
              {editable ? 'Nothing scheduled yet. Tap + to add your first flight, stay or activity.' : 'Nothing scheduled yet.'}
            </ThemedText>
          )}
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
        <TripChat trip={trip} items={items} aboutId={chatAbout} onClearAbout={() => setChatAbout(null)} onOpenItem={(i) => setSheetId(i.id)} />
      )}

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
              maxLength={120}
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
          <ScrollView style={styles.sheet} contentContainerStyle={{ padding: Spacing.three }}>
            <ItemForm
              defaultDay={tab === 'ideas' ? null : trip.endDate}
              defaultCurrency={currency}
              group={people}
              onCancel={() => setAdding(false)}
              onSave={async (input, cost) => {
                const newId = await addItem(trip.id, input);
                if (cost) await saveCost(newId, cost);
                setAdding(false);
                if (tab !== 'budget') setTab(input.day ? 'itinerary' : 'ideas');
              }}
            />
          </ScrollView>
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
  plannersRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  invite: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three, borderRadius: 16, padding: Spacing.three },
  plannersLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.three },
  heroBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: Spacing.one },
  heroDates: { color: '#ffffff', fontSize: 15, fontWeight: '600', opacity: 0.95 },
  heroTitle: { color: '#ffffff', fontSize: 34, lineHeight: 40, fontWeight: '800' },
  pill: { backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  pillText: { color: '#11181C', fontWeight: '600' },
  tabs: { flexDirection: 'row', gap: Spacing.four, borderBottomWidth: 1 },
  tab: { paddingVertical: Spacing.two, borderBottomWidth: 3, borderColor: 'transparent', marginBottom: -1 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three, zIndex: 10 },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Accent,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 16px rgba(0,0,0,0.25)',
  },
  fabPlus: { color: '#ffffff', fontSize: 34, lineHeight: 38, fontWeight: '400' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheetWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: MaxContentWidth - 100, maxHeight: '90%', flexGrow: 0 },
});
