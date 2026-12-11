import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BudgetView } from '@/components/budget-view';
import { CalendarView } from '@/components/calendar-view';
import { type CostDraft, ItemForm } from '@/components/item-form';
import { ItemRow } from '@/components/item-row';
import { CompactRow, ItemSheet, PhotoDay, SpanMarkerRow, useItineraryView, ViewSwitch } from '@/components/itinerary-views';
import { PlannerAvatars, ShareSheet } from '@/components/share-sheet';
import { isTripOngoing, TodayView } from '@/components/today-view';
import { ThemedText } from '@/components/themed-text';
import { TripCover } from '@/components/trip-cover';
import { TripAuthorBar } from '@/components/trip-author';
import { TripMap } from '@/components/trip-map';
import { Button, Card, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Accent, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysBetween, daysUntil, formatDay, formatRange } from '@/lib/dates';
import { useLoad } from '@/hooks/use-load';
import {
  addItem,
  copyTrip,
  deleteItem,
  deleteTrip,
  loadTrip,
  PlanLimitError,
  updateItem,
  updateTrip,
  watchTrip,
} from '@/lib/api';
import { type SpanMarker, spanMarkers } from '@/lib/essentials';
import { itemTime, tripPlaces } from '@/lib/item-types';
import { useTripAttachments } from '@/lib/attachments';
import { setItemCost, tripCurrency, useTripBudget } from '@/lib/budget';
import { pickAndUploadPhoto } from '@/lib/photos';
import { canEditTrip, selectAuthReady, selectCurrentUser, selectItems, selectTrip, selectUser, useStore } from '@/lib/store';
import type { Category, ItineraryItem, User } from '@/lib/types';

type Tab = 'itinerary' | 'ideas' | 'budget' | 'settings';
type Filter = 'all' | Category;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'travel', label: 'Travel' },
  { value: 'stay', label: 'Stays' },
  { value: 'activity', label: 'Activities' },
  { value: 'other', label: 'Other' },
];

/** "3 Travel · 2 Stays · 8 Activities" */
function countsLine(items: ItineraryItem[]): string {
  const n = (c: Category) => items.filter((i) => i.category === c).length;
  const parts = [
    n('travel') ? `${n('travel')} Travel` : '',
    n('stay') ? `${n('stay')} ${n('stay') === 1 ? 'Stay' : 'Stays'}` : '',
    n('activity') ? `${n('activity')} ${n('activity') === 1 ? 'Activity' : 'Activities'}` : '',
    n('other') ? `${n('other')} Other` : '',
  ];
  return parts.filter(Boolean).join(' · ');
}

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
  const people = useStore(
    (s) =>
      trip
        ? [trip.ownerId, ...trip.memberIds].map((uid) => s.users.find((u) => u.id === uid)).filter((u): u is User => !!u)
        : [],
    trip ? [trip.ownerId, ...trip.memberIds].join(',') : '',
  );
  // Co-planners see each other's changes as they happen, and who else has the trip open.
  useEffect(() => (isPlanner ? watchTrip(id, setOnline) : undefined), [id, isPlanner]);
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
  const [filter, setFilter] = useState<Filter>('all');
  const [adding, setAdding] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);
  // Reload when the signed-in user changes: a private trip only becomes visible once its planner is signed in.
  const { loading } = useLoad(() => loadTrip(id), `${id}:${authReady}:${user?.id ?? ''}`);

  const canView = trip && (trip.visibility !== 'private' || canEditTrip(trip, user?.id ?? null));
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
  const places = tripPlaces(items);
  const shown = items.filter((i) => filter === 'all' || i.category === filter);
  const ideas = shown.filter((i) => !i.day);
  const ideaCount = items.filter((i) => !i.day).length;
  const byTime = (a: ItineraryItem, b: ItineraryItem) => itemTime(a).localeCompare(itemTime(b));

  const run = (action: () => Promise<unknown>) => action().catch((e: Error) => setError(e.message));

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

  const fab =
    editable && tab !== 'settings' && !adding ? (
      <Pressable accessibilityRole="button" accessibilityLabel="Add to your trip" onPress={() => setAdding(true)} style={styles.fab}>
        <ThemedText style={styles.fabPlus}>+</ThemedText>
      </Pressable>
    ) : null;

  const tabs: { value: Tab; label: string }[] = [
    { value: 'itinerary', label: 'Itinerary' },
    { value: 'ideas', label: ideaCount ? `Ideas (${ideaCount})` : 'Ideas' },
    ...(editable ? [{ value: 'budget' as Tab, label: 'Budget' }, { value: 'settings' as Tab, label: 'Trip settings' }] : []),
  ];

  return (
    <Screen overlay={fab}>
      <TripCover trip={trip} height={320}>
        <View style={styles.heroTop}>
          {isOwner ? (
            <Pressable onPress={changeCover} style={styles.pill} accessibilityRole="button">
              <ThemedText type="small" style={styles.pillText}>
                {coverBusy ? 'Uploading...' : trip.coverUrl ? '📷 Change cover' : '📷 Add a cover photo'}
              </ThemedText>
            </Pressable>
          ) : !editable ? (
            // Someone else's trip: a quiet way to start your own from it.
            <Pressable onPress={onCopy} style={styles.pill} accessibilityRole="button" accessibilityLabel="Copy this trip to my trips">
              <ThemedText type="small" style={styles.pillText}>
                ⧉ Copy to my trips
              </ThemedText>
            </Pressable>
          ) : (
            <View />
          )}
          {places.length > 0 && (
            <View style={styles.pill}>
              <ThemedText type="small" style={styles.pillText}>
                📍 {places[0]}
                {places.length > 1 ? ` +${places.length - 1}` : ''}
              </ThemedText>
            </View>
          )}
        </View>
        <View style={styles.heroBottom}>
          {trip.startDate && trip.endDate ? (
            <ThemedText style={styles.heroDates}>{formatRange(trip.startDate, trip.endDate)}</ThemedText>
          ) : null}
          <ThemedText style={styles.heroTitle}>{trip.title}</ThemedText>
        </View>
      </TripCover>

      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          {countsLine(items) || (editable ? 'Tap + to add flights, stays and things to do.' : 'Nothing planned yet.')}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {[
            owner && editable ? `by ${owner.name}` : '',
            places.length > 1 ? places.slice(0, 5).join(', ') + (places.length > 5 ? ` and ${places.length - 5} more` : '') : '',
            countdown !== null ? (countdown === 0 ? 'Leaving today!' : `${countdown} days to go`) : '',
          ]
            .filter(Boolean)
            .join(' · ')}
        </ThemedText>
      </View>

      {!editable ? <TripAuthorBar trip={trip} owner={owner} onError={setError} /> : null}

      {editable ? (
        <View style={styles.planners}>
          {editable ? (
            <Pressable onPress={() => setSharing(true)} style={styles.plannersLeft} accessibilityRole="button">
              <PlannerAvatars people={people} online={online} />
              <ThemedText type="small" themeColor="textSecondary">
                {people.length > 1 ? `${people.length} planning` : 'Just you so far'}
                {online.length ? ` · ${online.join(', ')} here now` : ''}
              </ThemedText>
            </Pressable>
          ) : (
            <View />
          )}
          {editable ? (
            <Pressable onPress={() => setSharing(true)} style={styles.shareButton} accessibilityRole="button">
              <ThemedText type="smallBold" style={{ color: Accent }}>
                👥 Invite & share
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {editable && <ShareSheet trip={trip} people={people} online={online} visible={sharing} onClose={() => setSharing(false)} />}

      <ErrorText message={error} />

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {(tab === 'itinerary' || tab === 'ideas') && <ViewSwitch value={view} onChange={setView} dayLabel={dayLabel} datedOnly={tab === 'itinerary'} />}

      {tab === 'itinerary' && view === 'day' && <TodayView trip={trip} items={items} renderItem={renderItem} onOpen={(i) => setSheetId(i.id)} />}
      {tab === 'itinerary' && view === 'map' && <TripMap items={items} onOpen={(i) => setSheetId(i.id)} />}
      {openItem ? (
        <ItemSheet onClose={closeSheet}>
          <ItemRow
            item={openItem}
            defaultOpen
            attachments={filesFor(openItem.id)}
            cost={costFor(openItem.id)}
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

      {((tab === 'itinerary' && !ownLayout) || tab === 'ideas') && (
        <View style={styles.filters}>
          {FILTERS.map((f) => (
            <FilterChip key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
          ))}
        </View>
      )}

      {tab === 'itinerary' && view === 'calendar' && <CalendarView trip={trip} items={shown} onOpen={(i) => setSheetId(i.id)} />}

      {tab === 'itinerary' && !ownLayout && view !== 'calendar' && (
        <View style={{ gap: Spacing.four }}>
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
              <View key={day} style={{ gap: Spacing.two }}>
                <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                  Day {index + 1}{' '}
                  <ThemedText type="small" themeColor="textSecondary">
                    {formatDay(day)}
                  </ThemedText>
                </ThemedText>
                {markerRows(checkouts)}
                {dayItems.length > 0 ? renderGroup(dayItems) : null}
                {markerRows(nights)}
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

      {tab === 'budget' && editable && (
        <BudgetView
          trip={trip}
          items={items}
          costs={money.costs}
          budget={money.budget}
          planners={people.length}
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
              <Row>
                <Button label={coverBusy ? 'Uploading...' : trip.coverUrl ? 'Change cover' : 'Add a cover photo'} onPress={changeCover} />
                {trip.coverUrl ? (
                  <Button label="Remove cover" variant="secondary" onPress={() => run(() => updateTrip(trip.id, { coverUrl: '' }))} />
                ) : null}
              </Row>
            </Card>
          )}
          <Card>
            <ThemedText type="smallBold">People and sharing</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Invite co-planners, see who&apos;s planning, and choose who can view the trip.
            </ThemedText>
            <Button label="Invite & share" variant="secondary" onPress={() => setSharing(true)} />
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

      <Modal visible={adding} transparent animationType="fade" onRequestClose={() => setAdding(false)}>
        <Pressable style={styles.backdrop} onPress={() => setAdding(false)} />
        <View style={styles.sheetWrap} pointerEvents="box-none">
          <ScrollView style={styles.sheet} contentContainerStyle={{ padding: Spacing.three }}>
            <ItemForm
              defaultDay={tab === 'ideas' ? null : trip.endDate}
              defaultCurrency={currency}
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

function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.filter, selected && { backgroundColor: Accent }]}>
      <ThemedText type="small" style={{ color: selected ? '#ffffff' : Accent, fontWeight: '600' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  planners: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  plannersLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  shareButton: { borderWidth: 1.5, borderColor: Accent, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', padding: Spacing.three },
  heroBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: Spacing.one },
  heroDates: { color: '#ffffff', fontSize: 15, fontWeight: '600', opacity: 0.95 },
  heroTitle: { color: '#ffffff', fontSize: 34, lineHeight: 40, fontWeight: '800' },
  pill: { backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  pillText: { color: '#11181C', fontWeight: '600' },
  tabs: { flexDirection: 'row', gap: Spacing.four, borderBottomWidth: 1 },
  tab: { paddingVertical: Spacing.two, borderBottomWidth: 3, borderColor: 'transparent', marginBottom: -1 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  filter: { borderWidth: 1.5, borderColor: Accent, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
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
