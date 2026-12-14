import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Accent, coverGradient, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { itemFacts, itemWhen, type SpanMarker } from '@/lib/essentials';
import { journey, routeLabel } from '@/lib/flight-times';
import { subtypeOf } from '@/lib/item-types';
import { useItemPhoto, useTripPhotoChoice } from '@/lib/place-photos';
import type { Category, ItineraryItem } from '@/lib/types';

import { FlightNote, FlightRoute } from './flight-card';
import { ItemIcon, otherTravelLabel } from './item-icon';
import { MoveToItinerary } from './move-to-itinerary';
import { WhoFaces } from './who-faces';
import { ThemedText } from './themed-text';
import { Grid } from './ui';
import { formatTime } from '@/lib/prefs';

export type ItineraryView = 'day' | 'photos' | 'calendar' | 'map' | 'cards' | 'list';

export const VIEWS: { value: ItineraryView; label: string }[] = [
  { value: 'photos', label: 'Photos' },
  { value: 'day', label: 'Day by day' },
  { value: 'cards', label: 'Cards' },
  { value: 'list', label: 'List' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'map', label: 'Map' },
];

/**
 * The itinerary layout picked on this visit. Null until they pick one: then the trip opens on the layout
 * from their Settings (Photos unless they changed it), or Today during the trip.
 */
export function useItineraryView(): [ItineraryView | null, (v: ItineraryView) => void] {
  const [view, setView] = useState<ItineraryView | null>(null);
  return [view, setView];
}

export function ViewSwitch({
  value,
  onChange,
  dayLabel,
  datedOnly = true,
}: {
  value: ItineraryView;
  onChange: (v: ItineraryView) => void;
  /** Label for the day-by-day view, or omit to hide it (e.g. for undated ideas). */
  dayLabel?: string;
  /** Views that only make sense for dated plans (calendar, map) are hidden for ideas. */
  datedOnly?: boolean;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const views = VIEWS.filter((v) => (v.value !== 'day' || dayLabel) && (datedOnly || (v.value !== 'calendar' && v.value !== 'map'))).map((v) =>
    v.value === 'day' && dayLabel ? { ...v, label: dayLabel } : v,
  );
  const current = views.find((v) => v.value === value) ?? views[0];
  // One quiet "Photos ▾" next to "All types ▾": the photos below are the point, not the controls.
  return (
    <View style={styles.filterWrap}>
      <Pressable
        onPress={() => setOpen(!open)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`View: ${current.label}`}
        style={styles.filterButton}>
        <ThemedText type="small" style={{ color: theme.text, fontWeight: '600' }}>
          {current.label} ▾
        </ThemedText>
      </Pressable>
      {open ? (
        <>
          {Platform.OS === 'web' ? <Pressable style={styles.menuCatcher} onPress={() => setOpen(false)} accessibilityLabel="Close" /> : null}
          <View style={[styles.menu, { backgroundColor: theme.background, borderColor: theme.backgroundSelected, minWidth: 150 }]}>
            {views.map((v) => (
              <Pressable
                key={v.value}
                onPress={() => {
                  onChange(v.value);
                  setOpen(false);
                }}
                accessibilityRole="menuitem"
                style={({ pressed }) => [styles.menuItem, pressed && { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small" style={{ flex: 1, fontWeight: v.value === value ? '700' : '400' }}>
                  {v.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

export type TypeFilterValue = 'all' | Category;

/**
 * Which kinds of plans to show, as one quiet "All types ▾" control instead of a row of chips.
 * The menu shows how many of each there are, so it doubles as the trip's breakdown.
 */
export function TypeFilter({ items, value, onChange }: { items: ItineraryItem[]; value: TypeFilterValue; onChange: (v: TypeFilterValue) => void }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const count = (c: Category) => items.filter((i) => i.category === c).length;
  const options: { value: TypeFilterValue; label: string; n: number }[] = [
    { value: 'all', label: 'All types', n: items.length },
    { value: 'travel', label: 'Travel', n: count('travel') },
    { value: 'stay', label: 'Stays', n: count('stay') },
    { value: 'activity', label: 'Activities', n: count('activity') },
    { value: 'other', label: 'Other', n: count('other') },
  ].filter((o) => o.value === 'all' || o.n > 0 || o.value === value) as { value: TypeFilterValue; label: string; n: number }[];
  const current = options.find((o) => o.value === value) ?? options[0];
  return (
    <View style={styles.filterWrap}>
      <Pressable
        onPress={() => setOpen(!open)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Show: ${current.label}`}
        style={styles.filterButton}>
        <ThemedText type="small" style={{ color: value === 'all' ? theme.textSecondary : Accent, fontWeight: value === 'all' ? '500' : '700' }}>
          {current.label} ▾
        </ThemedText>
      </Pressable>
      {open ? (
        <>
          {Platform.OS === 'web' ? <Pressable style={styles.menuCatcher} onPress={() => setOpen(false)} accessibilityLabel="Close" /> : null}
          <View style={[styles.menu, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            {options.map((o) => (
              <Pressable
                key={o.value}
                onPress={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                accessibilityRole="menuitem"
                style={({ pressed }) => [styles.menuItem, pressed && { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small" style={{ flex: 1, fontWeight: o.value === value ? '700' : '400' }}>
                  {o.label}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {o.n}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

/** One tight row per item: time, title, and the essentials underneath. */
export function CompactRow({ item, onPress, onSchedule }: { item: ItineraryItem; onPress: () => void; onSchedule?: () => void }) {
  const theme = useTheme();
  const sub = subtypeOf(item.category, item.subtype);
  const facts = item.category === 'travel' ? [sub.label, ...itemFacts(item)] : itemFacts(item);
  const when = item.category === 'stay' ? (item.time ? formatTime(item.time) : 'Stay') : formatTime(item.time);
  return (
    <View style={[styles.compact, { borderColor: theme.backgroundSelected }]}>
    <Pressable onPress={onPress} style={styles.compactMain} accessibilityRole="button">
      <View style={styles.compactTimes}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.compactTime}>
          {when ?? '—'}
        </ThemedText>
        {item.category === 'travel' && item.details.endTime ? (
          <ThemedText type="small" themeColor="textSecondary" style={[styles.compactTime, { fontSize: 12, opacity: 0.8 }]}>
            {`→ ${formatTime(item.details.endTime)}`}
          </ThemedText>
        ) : null}
      </View>
      <View style={{ flex: 1 }}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {item.title}
        </ThemedText>
        {facts.length ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {facts.join(' · ')}
          </ThemedText>
        ) : null}
      </View>
      <WhoFaces item={item} />
    </Pressable>
    {onSchedule && !item.day ? <MoveToItinerary onPress={onSchedule} label="Move" /> : null}
    </View>
  );
}

/** A stay or activity as a big photo with its name over it. Falls back to a colour wash with its icon. */
export function PhotoTile({ item, onPress, onSchedule }: { item: ItineraryItem; onPress: () => void; onSchedule?: () => void }) {
  const choice = useTripPhotoChoice(item);
  const photo = useItemPhoto(item);
  // No photo of its own left on this trip: a compact card rather than a repeat or a big empty tile.
  if (choice === null) return <PlainTile item={item} onPress={onPress} onSchedule={onSchedule} />;
  return <PhotoTileView item={item} photo={choice === 'loading' ? null : photo} loading={choice === 'loading'} onPress={onPress} onSchedule={onSchedule} />;
}

/** A stay or activity without a photo: icon, time, name and essentials on one quiet card. */
export function PlainTile({ item, onPress, onSchedule }: { item: ItineraryItem; onPress: () => void; onSchedule?: () => void }) {
  const theme = useTheme();
  const sub = subtypeOf(item.category, item.subtype);
  const time = itemWhen(item);
  const facts = itemFacts(item, { booked: false });
  return (
    <View style={[styles.plain, { backgroundColor: theme.backgroundElement }]}>
    <Pressable onPress={onPress} style={styles.plainMain} accessibilityRole="button" accessibilityLabel={item.title}>
      <View style={{ flex: 1, gap: 1 }}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.typeLabel} numberOfLines={1}>
          {[time, sub.label].filter(Boolean).join(' · ')}
        </ThemedText>
        <ThemedText type="smallBold" style={{ fontSize: 16, lineHeight: 21 }} numberOfLines={2}>
          {item.title}
        </ThemedText>
        {facts.length ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {facts.join(' · ')}
          </ThemedText>
        ) : null}
        <WhoFaces item={item} />
      </View>
      {onSchedule && !item.day ? null : !item.day ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          Idea
        </ThemedText>
      ) : item.details.confirmation ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          ✓ Booked
        </ThemedText>
      ) : null}
    </Pressable>
    {onSchedule && !item.day ? <MoveToItinerary onPress={onSchedule} /> : null}
    </View>
  );
}

function PhotoTileView({
  item,
  photo,
  loading,
  onPress,
  onSchedule,
}: {
  item: ItineraryItem;
  photo: { url: string } | null;
  loading: boolean;
  onPress: () => void;
  onSchedule?: () => void;
}) {
  const sub = subtypeOf(item.category, item.subtype);
  const time = itemWhen(item);
  const facts = itemFacts(item, { booked: false });
  return (
    <View style={styles.tile}>
    <Pressable onPress={onPress} style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={item.title}>
      <LinearGradient colors={coverGradient(item.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill}>
        {!photo && !loading && (
          <View style={styles.tileIconWrap}>
            <ThemedText style={styles.tileIcon}>{sub.icon}</ThemedText>
          </View>
        )}
      </LinearGradient>
      {photo ? <Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.7)']}
        locations={[0.35, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {/* The kind of plan sits with the time below; only Idea and Booked get a tag up top. */}
      <View style={styles.tileTop}>
        {onSchedule && !item.day ? null : !item.day ? (
          <View style={styles.tag}>
            <ThemedText type="small" style={styles.tagText}>
              Idea
            </ThemedText>
          </View>
        ) : null}
        <View style={{ flex: 1 }} />
        {item.details.confirmation ? (
          <View style={styles.tag}>
            <ThemedText type="small" style={styles.tagText}>
              ✓ Booked
            </ThemedText>
          </View>
        ) : null}
      </View>
      <View style={styles.tileText}>
        {/* Two lines at most on a photo: the title, then time, type and place on one line. */}
        <ThemedText style={styles.tileTitle} numberOfLines={1}>
          {item.title}
        </ThemedText>
        <ThemedText style={styles.tileTime} numberOfLines={1}>
          {[time, sub.label, ...facts].filter(Boolean).join('  ·  ')}
        </ThemedText>
        <WhoFaces item={item} light />
      </View>
    </Pressable>
    {onSchedule && !item.day ? (
      <View style={[styles.tileTop, { position: 'absolute', top: 0, left: 0 }]} pointerEvents="box-none">
        <MoveToItinerary onPress={onSchedule} light />
      </View>
    ) : null}
    </View>
  );
}

/** Travel between places as a slim connector, so the photos stay the focus. */
export function TransitStrip({ item, onPress }: { item: ItineraryItem; onPress: () => void }) {
  const theme = useTheme();
  const sub = subtypeOf(item.category, item.subtype);
  const d = item.details;
  const j = item.subtype === 'flight' ? journey(item) : null;
  if (j) {
    const numbers = j.segments.map((s) => [j.segments.length > 1 ? '' : s.airline, s.flightNumber].filter(Boolean).join(' ')).filter(Boolean);
    return (
      <Pressable
        onPress={onPress}
        style={[styles.strip, styles.flightStrip, { borderColor: theme.backgroundSelected }]}
        accessibilityRole="button">
        <View style={styles.flightHead}>
          <ItemIcon item={item} size={14} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.typeLabel} numberOfLines={1}>
            {['Flight', numbers.join(' + ')].filter(Boolean).join(' · ')}
          </ThemedText>
          <View style={{ flex: 1 }} />
          {d.confirmation ? (
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              ✓ Booked
            </ThemedText>
          ) : null}
        </View>
        <FlightRoute j={j} />
        <FlightNote j={j} />
      </Pressable>
    );
  }
  return (
    <Pressable onPress={onPress} style={[styles.strip, { borderColor: theme.backgroundSelected }]} accessibilityRole="button">
      <View style={{ flex: 1 }}>
        <View style={styles.flightHead}>
          <ItemIcon item={item} size={14} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.typeLabel}>
            {otherTravelLabel(item) ?? sub.label}
          </ThemedText>
        </View>
        <ThemedText type="smallBold">
          {[d.from, d.to].filter(Boolean).join('  →  ') || item.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {[itemWhen(item), ...itemFacts(item, { place: false })].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
    </Pressable>
  );
}

/** Lays out one day's items in the photo view: one photo per row, in time order, travel as slim strips. */
export function PhotoDay({
  items,
  onOpen,
  onSchedule,
  highlight,
}: {
  items: ItineraryItem[];
  onOpen: (item: ItineraryItem) => void;
  /** On the Ideas tab, for planners: each idea gets a "Move to itinerary" button. */
  onSchedule?: (item: ItineraryItem) => void;
  /** Item ids to outline (e.g. what the AI just changed). */
  highlight?: Set<string>;
}) {
  const ring = (i: ItineraryItem, node: ReactNode) =>
    highlight?.has(i.id) ? (
      <View key={i.id} style={styles.changed}>
        {node}
      </View>
    ) : (
      node
    );
  // Photo tiles sit side by side on wide screens; travel strips run full width between them, keeping the day's order.
  const runs: ItineraryItem[][] = [];
  for (const i of items) {
    const last = runs[runs.length - 1];
    if (i.category !== 'travel' && last && last[0].category !== 'travel') last.push(i);
    else runs.push([i]);
  }
  return (
    <View style={styles.grid}>
      {runs.map((run) =>
        run[0].category === 'travel' ? (
          ring(run[0], <TransitStrip key={run[0].id} item={run[0]} onPress={() => onOpen(run[0])} />)
        ) : (
          <Grid key={run[0].id} minWidth={320} max={3} rowGap={Spacing.three}>
            {run.map((i) => (
              ring(i, <PhotoTile key={i.id} item={i} onPress={() => onOpen(i)} onSchedule={onSchedule ? () => onSchedule(i) : undefined} />)
            ))}
          </Grid>
        ),
      )}
    </View>
  );
}

/** The text for an item on a later day of its span, e.g. "Night 2 of 4" or "Arrives 10:00". */
function markerText(marker: SpanMarker): [string, string] {
  const { item } = marker;
  const d = item.details;
  const at = d.endTime ? ` ${formatTime(d.endTime)}` : '';
  const j = item.subtype === 'flight' ? journey(item) : null;
  const route = j ? routeLabel(j) : [d.from, d.to].filter(Boolean).join(' → ');
  switch (marker.kind) {
    case 'night':
      return [`Night ${marker.night} of ${marker.total}`, [item.title, d.location].filter(Boolean).join(' · ')];
    case 'checkout':
      return [`Check out${at}`, [item.title, d.location].filter(Boolean).join(' · ')];
    case 'arrive': {
      const lastLeg = j ? j.segments[j.segments.length - 1] : null;
      const flight = lastLeg ? [lastLeg.airline, lastLeg.flightNumber] : [d.airline, d.flightNumber];
      return [`Arrives${at}`, [route || item.title, flight.filter(Boolean).join(' ')].filter(Boolean).join(' · ')];
    }
    case 'continues':
      return [`Day ${marker.dayNo} of ${marker.total}`, [item.title, d.location].filter(Boolean).join(' · ')];
    case 'ends':
      return [d.endTime ? `Ends${at}` : 'Last day', [item.title, d.location].filter(Boolean).join(' · ')];
  }
}

/** An item on a later day of its span: a stay's nights and check-out, an overnight arrival, a multi-day event. */
export function SpanMarkerRow({ marker, onPress }: { marker: SpanMarker; onPress: () => void }) {
  const theme = useTheme();
  const [label, detail] = markerText(marker);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${detail}`}
      style={[styles.marker, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
        {detail}
      </ThemedText>
    </Pressable>
  );
}

/**
 * The top of a day in the Photos, Cards and List views: a calendar tile, "Day 3 · Friday", and a line
 * with where you are and where you sleep (tap it for the stay), so days stand apart at a glance.
 */
export function DayHeader({
  index,
  day,
  places,
  night,
  count,
  onOpenNight,
  action,
}: {
  index: number;
  day: string;
  places: string[];
  /** The stay you sleep in that night, if it started on an earlier day. */
  night?: SpanMarker;
  count: number;
  onOpenNight?: () => void;
  /** Shown at the right of the header instead of the plan count, e.g. "+ Add" in edit mode. */
  action?: React.ReactNode;
}) {
  const theme = useTheme();
  const date = new Date(`${day}T12:00:00Z`);
  const month = date.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase();
  const weekday = date.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  const sleep = night && night.kind === 'night' ? `${night.item.title}, night ${night.night} of ${night.total}` : '';
  return (
    <View style={styles.dayHead}>
      <View style={[styles.dateTile, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
        <ThemedText style={styles.dateMonth}>{month}</ThemedText>
        <ThemedText style={styles.dateNum}>{date.getUTCDate()}</ThemedText>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two, flexWrap: 'wrap' }}>
          <ThemedText style={styles.dayTitle}>Day {index + 1}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {weekday}
          </ThemedText>
          <View style={{ flex: 1 }} />
          {action ?? (count ? (
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              {count === 1 ? '1 plan' : `${count} plans`}
            </ThemedText>
          ) : null)}
        </View>
        {places.length || sleep ? (
          <Pressable onPress={sleep ? onOpenNight : undefined} disabled={!sleep} accessibilityRole={sleep ? 'button' : undefined}>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {[places.join(', '), sleep].filter(Boolean).join('  ·  ')}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** A pop-up holding one item's full card, for views that only show a summary. */
/**
 * `panel`: the sheet is itself the rounded card (width and colour given), so its scroll and scrollbar
 * stay inside the card's edge. Without it, children bring their own card.
 */
export function ItemSheet({ children, onClose, panel }: { children: React.ReactNode; onClose: () => void; panel?: { maxWidth: number; backgroundColor: string } }) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={styles.sheetWrap} pointerEvents="box-none">
        <ScrollView style={[styles.sheet, panel && { ...panel, borderRadius: 18 }]} contentContainerStyle={{ padding: Spacing.three }}>
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  changed: { borderWidth: 2, borderColor: Accent, borderRadius: 16, padding: 2 },
  switch: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  switchItem: { paddingVertical: Spacing.one },
  filterWrap: { position: 'relative', zIndex: 20 },
  filterButton: { paddingVertical: Spacing.one },
  menuCatcher: { position: 'fixed' as 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1 },
  menu: { position: 'absolute', top: 30, right: 0, minWidth: 180, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.one, zIndex: 2, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  plainMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  plain: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 18, padding: Spacing.three },
  compactMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  compact: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two, borderBottomWidth: 1 },
  compactTimes: { width: 76 },
  compactTime: { fontVariant: ['tabular-nums'] },
  marker: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderLeftWidth: 3, paddingLeft: Spacing.three, paddingVertical: Spacing.one + 2 },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingTop: Spacing.two },
  dateTile: { width: 48, borderRadius: 12, overflow: 'hidden', alignItems: 'center', borderWidth: 1 },
  dateMonth: { width: '100%', textAlign: 'center', color: '#8A8F98', fontSize: 10, lineHeight: 14, fontWeight: '700', letterSpacing: 0.8, paddingTop: 3 },
  dateNum: { fontSize: 20, lineHeight: 26, fontWeight: '800', paddingBottom: 2 },
  dayTitle: { fontSize: 17, lineHeight: 22, fontWeight: '800' },
  typeLabel: { fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  compactIcon: { fontSize: 16, lineHeight: 20, width: 22, textAlign: 'center' },
  grid: { gap: Spacing.three },
  tile: { width: '100%', height: 240, borderRadius: 18, overflow: 'hidden', backgroundColor: '#1d2a30' },
  tileIconWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 50 },
  tileIcon: { fontSize: 64, lineHeight: 76, opacity: 0.9 },
  tileTop: { flexDirection: 'row', gap: Spacing.one, padding: Spacing.three },
  tag: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  tagText: { color: '#11181C', fontSize: 12, lineHeight: 18, fontWeight: '600' },
  tileText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  tileTime: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.95 },
  tileTitle: { color: '#ffffff', fontSize: 20, lineHeight: 25, fontWeight: '800' },
  strip: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: Spacing.three },
  flightStrip: { flexDirection: 'column', alignItems: 'stretch', gap: Spacing.two, borderStyle: 'solid' },
  flightHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheetWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: MaxContentWidth - 160, maxHeight: '90%', flexGrow: 0 },
});
