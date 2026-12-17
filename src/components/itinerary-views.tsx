import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import { Children, Fragment, useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, coverGradient, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import type { SpanMarker } from '@/lib/essentials';
import { journey, routeLabel } from '@/lib/flight-times';
import { usePlanPhoto } from '@/lib/plan-photo';
import type { StockPhoto } from '@/lib/stock-photos';
import { bookingWords, isBooked } from '@/lib/trip-todos';
import type { Category, ItineraryItem } from '@/lib/types';

import { FlightNote, FlightRoute } from './flight-card';
import { ItemIcon, itemEmoji, planLabel } from './item-icon';
import { customTitle, FlightLabel, planExtraFacts, planFacts, toBookLabel, usePlanExtras } from './plan-line';
import { MoveToItinerary } from './move-to-itinerary';
import { BookingTag } from './trip-todos';
import { BookNudge, bookNudge } from './book-links';
import { WhoFaces } from './who-faces';
import { JustChanged } from '@/components/just-changed';
import { onPhotoText, PhotoScrim } from './photo-scrim';
import { ThemedText } from './themed-text';
import { LineIcon } from './line-icon';
import { SheetGrab, useSwipeDown } from './swipe-sheet';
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
  locked,
  onLocked,
}: {
  value: ItineraryView;
  onChange: (v: ItineraryView) => void;
  /** Label for the day-by-day view, or omit to hide it (e.g. for undated ideas). */
  dayLabel?: string;
  /** Views that only make sense for dated plans (calendar, map) are hidden for ideas. */
  datedOnly?: boolean;
  /** Views that need an account (signed-out visitors): shown with a lock, picking one calls onLocked. */
  locked?: ItineraryView[];
  onLocked?: (v: ItineraryView) => void;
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
                  setOpen(false);
                  if (locked?.includes(v.value) && onLocked) onLocked(v.value);
                  else onChange(v.value);
                }}
                accessibilityRole="menuitem"
                style={({ pressed }) => [styles.menuItem, pressed && { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small" style={{ flex: 1, fontWeight: v.value === value ? '700' : '400' }}>
                  {v.label}
                </ThemedText>
                {locked?.includes(v.value) ? <LineIcon name="lock" color={theme.textSecondary} size={13} /> : null}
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
export function CompactRow({
  item,
  onPress,
  onSchedule,
  selected,
}: {
  item: ItineraryItem;
  onPress: () => void;
  onSchedule?: () => void;
  /** Its plan is open elsewhere (under the map): the row is tinted, with a bar at its left. */
  selected?: boolean;
}) {
  const theme = useTheme();
  // Phones: the title gets two lines and the who column only shows when it's not everyone.
  const narrow = useWindowDimensions().width < 560;
  // The time has its own column; the type leads the facts, since a row has no type line.
  const facts = planFacts(item, usePlanExtras(item), { label: true, when: false });
  const when = item.category === 'stay' ? (item.time ? formatTime(item.time) : 'Stay') : formatTime(item.time);
  return (
    <View style={[styles.compact, { borderColor: theme.backgroundSelected }, selected && [styles.compactOn, { backgroundColor: theme.backgroundElement }]]}>
    <Pressable onPress={onPress} style={styles.compactMain} accessibilityRole="button" accessibilityState={selected === undefined ? undefined : { selected }}>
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
      <View style={styles.compactIcon}>
        <ItemIcon item={item} size={15} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText type="smallBold" numberOfLines={narrow ? 2 : 1}>
          {item.title}
        </ThemedText>
        {facts.length ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {facts.join(' · ')}
          </ThemedText>
        ) : null}
      </View>
      <WhoFaces item={item} column={!narrow} notEveryone={narrow} />
    </Pressable>
    {onSchedule && !item.day ? <MoveToItinerary onPress={onSchedule} label="Move" /> : null}
    </View>
  );
}

/** A stable pick from a list for an id, so a plan keeps the same stock photo between visits. */

/**
 * An activity as a big photo with its name over it: a photo of its own place, else a stock photo of
 * its kind (a ski lesson shows skiing, a brewery a taproom), marked "Stock photo" so it never passes
 * for the place. Never its town's photo. With neither, a compact card.
 */
export function PhotoTile({ item, onPress, onSchedule }: { item: ItineraryItem; onPress: () => void; onSchedule?: () => void }) {
  const pp = usePlanPhoto(item);
  if (!pp.url && !pp.loading) return <PlainTile item={item} onPress={onPress} onSchedule={onSchedule} />;
  return (
    <PhotoTileView
      item={item}
      photo={pp.stock ?? (pp.url ? { url: pp.url } : null)}
      stock={pp.stock}
      loading={pp.loading}
      onPress={onPress}
      onSchedule={onSchedule}
    />
  );
}

/** A stay or activity without a photo: icon, time, name and essentials on one quiet card. */
export function PlainTile({ item, onPress, onSchedule }: { item: ItineraryItem; onPress: () => void; onSchedule?: () => void }) {
  const theme = useTheme();
  const facts = planFacts(item, usePlanExtras(item), { idea: false, booked: false });
  return (
    <View style={[styles.plain, { backgroundColor: theme.backgroundElement }]}>
    <Pressable onPress={onPress} style={styles.plainMain} accessibilityRole="button" accessibilityLabel={item.title}>
      <View style={{ flex: 1, gap: 1 }}>
        <TypeLine item={item} />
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
      ) : null}
    </Pressable>
    {onSchedule && !item.day ? <MoveToItinerary onPress={onSchedule} /> : null}
    </View>
  );
}

function PhotoTileView({
  item,
  photo,
  stock,
  loading,
  onPress,
  onSchedule,
}: {
  item: ItineraryItem;
  photo: { url: string } | null;
  /** Set when the photo is a stock stand-in for the kind of plan, not the place. */
  stock?: StockPhoto | null;
  loading: boolean;
  onPress: () => void;
  onSchedule?: () => void;
}) {
  // Booked and Idea are tags on the photo; the type follows the time, since a photo has no type line.
  const extras = usePlanExtras(item);
  // Wide photos are short: the name and when/what/where sit at the left, who's going and the price at
  // the right, so the text doesn't pile up. Phones keep it stacked.
  const wide = useWindowDimensions().width >= 640;
  const facts = planFacts(item, extras, { label: true, booked: false, idea: false, extras: !wide });
  const side = wide ? planExtraFacts(item, extras, { booked: false }) : [];
  const moveButton = !!onSchedule && !item.day;
  const stockTag = stock ? (
    <View style={[styles.stockTag, moveButton && { maxWidth: '45%' }]} pointerEvents="none">
      <ThemedText style={styles.stockText} numberOfLines={1}>
        Stock photo · {stock.credit}
      </ThemedText>
    </View>
  ) : null;
  return (
    <View style={styles.tile}>
    <Pressable onPress={onPress} style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={item.title}>
      <LinearGradient colors={coverGradient(item.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill}>
        {!photo && !loading && (
          <View style={styles.tileIconWrap}>
            <ThemedText style={styles.tileIcon}>{itemEmoji(item)}</ThemedText>
          </View>
        )}
      </LinearGradient>
      {photo ? <Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
      <PhotoScrim strong reach={0.8} />
      {/* The kind of plan sits with the time below; only Idea and Booked get a tag up top. */}
      <View style={styles.tileTop}>
        {onSchedule && !item.day ? null : !item.day ? (
          <View style={styles.tag}>
            <ThemedText type="small" style={styles.tagText}>
              Idea
            </ThemedText>
          </View>
        ) : null}
        {stockTag && !moveButton ? stockTag : null}
        <View style={{ flex: 1 }} />
        {/* Ideas have Move to itinerary top left, so the credit goes top right. */}
        {stockTag && moveButton ? stockTag : null}
        {/* Not booked yet: one quiet booking link ("Get tickets ↗") in the same glass tag. */}
        {!isBooked(item) && bookNudge(item) ? (
          <View style={styles.tag}>
            <BookNudge item={item} light />
          </View>
        ) : null}
        {isBooked(item) || toBookLabel(item, extras) ? (
          <View style={styles.tag}>
            <ThemedText type="small" style={styles.tagText} numberOfLines={1}>
              {isBooked(item) ? bookingWords(item).done : toBookLabel(item, extras)}
            </ThemedText>
          </View>
        ) : null}
      </View>
      <View style={[styles.tileText, wide && styles.tileTextWide]}>
        {/* Time, type and place on one line, then the name (one line, cut with …) last, at the bottom left. */}
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          {wide ? null : <WhoFaces item={item} light bare />}
          <View style={styles.tileMeta}>
            <ThemedText style={styles.tileEmoji}>{itemEmoji(item)}</ThemedText>
            <ThemedText style={[styles.tileTime, { flex: 1 }]} numberOfLines={1}>
              {facts.join('  ·  ')}
            </ThemedText>
          </View>
          <ThemedText style={styles.tileTitle} numberOfLines={1}>
            {item.title}
          </ThemedText>
        </View>
        {wide ? (
          <View style={styles.tileSide}>
            <WhoFaces item={item} light bare />
            {side.length ? (
              <ThemedText style={[styles.tileTime, { textAlign: 'right' }]} numberOfLines={1}>
                {side.join('  ·  ')}
              </ThemedText>
            ) : null}
          </View>
        ) : null}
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

/** Travel between places as a slim connector, so the photos stay the focus. Same words as its card in Cards. */
export function TransitStrip({ item, onPress }: { item: ItineraryItem; onPress: () => void }) {
  const theme = useTheme();
  const j = item.subtype === 'flight' ? journey(item) : null;
  const facts = planFacts(item, usePlanExtras(item), { flightDrawn: !!j, booked: false });
  return (
    <Pressable
      onPress={onPress}
      style={[styles.strip, j && styles.flightStrip, { borderColor: theme.backgroundSelected }]}
      accessibilityRole="button"
      accessibilityLabel={item.title}>
      <View style={{ flex: 1, gap: 2 }}>
        <TypeLine item={item} label={j ? <FlightLabel j={j} /> : undefined} />
        {!j || customTitle(item.title, j) ? (
          <ThemedText type="smallBold" style={styles.rowTitle} numberOfLines={2}>
            {item.title}
          </ThemedText>
        ) : null}
        {j ? (
          <>
            <FlightRoute j={j} />
            <FlightNote j={j} />
          </>
        ) : null}
        {facts.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            {facts.join(' · ')}
          </ThemedText>
        ) : null}
        <WhoFaces item={item} />
      </View>
    </Pressable>
  );
}

/** The quiet type line atop a plan: its icon and "DRIVE", "HOTEL", "FLIGHT · ALASKA AS12", with ✓ Booked / To book at the right. */
export function TypeLine({ item, label }: { item: ItineraryItem; label?: ReactNode }) {
  const toBook = usePlanExtras(item).toBook;
  return (
    <View style={styles.flightHead}>
      <ItemIcon item={item} size={14} />
      <ThemedText type="small" themeColor="textSecondary" style={[styles.typeLabel, { flex: 1 }]} numberOfLines={1}>
        {label ?? planLabel(item)}
      </ThemedText>
      <BookingTag item={item} toBook={toBook} />
      <BookNudge item={item} />
    </View>
  );
}

/**
 * A stay (or a car rental, lounge, note) as a full-width row, like flights and drives: its icon and type,
 * the name, then check-in, nights and check-out. Only things to do get big photos, so where you sleep
 * never looks like one more activity. A hotel's own photo, when there is one, sits small at the right.
 */
export function PlanRow({ item, onPress, onSchedule }: { item: ItineraryItem; onPress: () => void; onSchedule?: () => void }) {
  const theme = useTheme();
  const thumb = usePlanPhoto(item).url;
  const facts = planFacts(item, usePlanExtras(item), { booked: false });
  return (
    <View style={[styles.strip, styles.planRow, { borderColor: theme.backgroundSelected }]}>
      <Pressable onPress={onPress} style={styles.planMain} accessibilityRole="button" accessibilityLabel={`${planLabel(item)}: ${item.title}`}>
        <View style={{ flex: 1, gap: 2 }}>
          <TypeLine item={item} />
          <ThemedText type="smallBold" style={styles.rowTitle} numberOfLines={2}>
            {item.title}
          </ThemedText>
          {facts.length ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              {facts.join(' · ')}
            </ThemedText>
          ) : null}
          <WhoFaces item={item} />
        </View>
        {thumb ? <Image source={{ uri: thumb }} style={styles.planThumb} contentFit="cover" transition={150} /> : null}
      </Pressable>
      {onSchedule && !item.day ? <MoveToItinerary onPress={onSchedule} label="Move" /> : null}
    </View>
  );
}

/**
 * A plan opened in place, under what was tapped (a photo tile, a Tonight band): a small notch at `pointAt`
 * (px from the left) points up at it, so with two photos side by side it's clear which one opened.
 */
export function Expander({ pointAt, children }: { pointAt: number; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.expander}>
      {children}
      <View pointerEvents="none" style={[styles.notch, { left: Math.max(14, pointAt - 8), backgroundColor: theme.background }]} />
    </View>
  );
}

/**
 * A run of photos, one full-width banner each, so the day reads top to bottom in time order. An opened
 * photo gets a ring and its card opens right under it, the notch pointing up at the photo's middle.
 */
function PhotoRun({ children, opened, renderOpen }: { children: ReactNode; opened?: number; renderOpen?: (x: number) => ReactNode }) {
  const [width, setWidth] = useState(0);
  return (
    <View style={styles.photoRun} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {Children.toArray(children).map((cell, n) => (
        <Fragment key={n}>
          <View style={n === opened && styles.photoOpened}>{cell}</View>
          {n === opened && renderOpen ? renderOpen(width ? width / 2 : 40) : null}
        </Fragment>
      ))}
    </View>
  );
}

/**
 * A stay on its check-in day: a full-width photo like a thing to do, so every stay reads the same: the
 * hotel's own picture, else a stock photo of the kind of stay (tagged "Stock photo"), else (no stock
 * library) its compact row. Later nights stay as Tonight bands. `open` gives the opened card: under the photo, or in place of the row.
 */
function StayEntry({
  item,
  onPress,
  onSchedule,
  open,
}: {
  item: ItineraryItem;
  onPress: () => void;
  onSchedule?: () => void;
  open?: (from: 'tile' | 'row') => ReactNode;
}) {
  const pp = usePlanPhoto(item);
  if (!pp.url) return <>{open ? open('row') : <PlanRow item={item} onPress={onPress} onSchedule={onSchedule} />}</>;
  return (
    <PhotoRun opened={open ? 0 : undefined} renderOpen={open ? (x) => <Expander pointAt={x}>{open('tile')}</Expander> : undefined}>
      <PhotoTileView item={item} photo={pp.stock ?? { url: pp.url }} stock={pp.stock} loading={false} onPress={onPress} onSchedule={onSchedule} />
    </PhotoRun>
  );
}

/** Lays out one day's items in the photo view: one full-width photo per row, in time order, travel as slim strips. */
export function PhotoDay({
  items,
  onOpen,
  onSchedule,
  highlight,
  openId,
  renderOpen,
}: {
  items: ItineraryItem[];
  onOpen: (item: ItineraryItem) => void;
  /** On the Ideas tab, for planners: each idea gets a "Move to itinerary" button. */
  onSchedule?: (item: ItineraryItem) => void;
  /** Item ids to outline (e.g. what the AI just changed). */
  highlight?: Set<string>;
  /**
   * The plan opened in place, and its full card. A row (travel, a stay) turns into the card, like Cards;
   * a photo keeps its place and the card opens under its row of photos, pointing up at it.
   */
  openId?: string | null;
  renderOpen?: (item: ItineraryItem, from: 'tile' | 'row') => ReactNode;
}) {
  const ring = (i: ItineraryItem, node: ReactNode) =>
    highlight?.has(i.id) ? (
      <JustChanged key={i.id} itemId={i.id} flashedId={i.id}>
        {node}
      </JustChanged>
    ) : (
      node
    );
  const opened = (i: ItineraryItem) => (renderOpen && openId === i.id ? renderOpen(i, 'row') : null);
  // Things to do sit side by side as photos on wide screens; travel, stays and the rest run full width
  // between them as rows, keeping the day's order.
  const photo = (i: ItineraryItem) => i.category === 'activity';
  const runs: ItineraryItem[][] = [];
  for (const i of items) {
    const last = runs[runs.length - 1];
    if (photo(i) && last && photo(last[0])) last.push(i);
    else runs.push([i]);
  }
  return (
    <View style={styles.grid}>
      {runs.map((run) => {
        const first = run[0];
        if (first.category === 'travel')
          return opened(first) ?? ring(first, <TransitStrip key={first.id} item={first} onPress={() => onOpen(first)} />);
        if (first.category === 'stay')
          return ring(
            first,
            <StayEntry
              key={first.id}
              item={first}
              onPress={() => onOpen(first)}
              onSchedule={onSchedule ? () => onSchedule(first) : undefined}
              open={renderOpen && openId === first.id ? (from) => renderOpen(first, from) : undefined}
            />,
          );
        if (!photo(first))
          return (
            opened(first) ??
            ring(first, <PlanRow key={first.id} item={first} onPress={() => onOpen(first)} onSchedule={onSchedule ? () => onSchedule(first) : undefined} />)
          );
        const at = renderOpen && openId ? run.findIndex((i) => i.id === openId) : -1;
        return (
          <PhotoRun
            key={first.id}
            opened={at >= 0 ? at : undefined}
            renderOpen={at >= 0 ? (x) => <Expander pointAt={x}>{renderOpen!(run[at], 'tile')}</Expander> : undefined}>
            {run.map((i) => ring(i, <PhotoTile key={i.id} item={i} onPress={() => onOpen(i)} onSchedule={onSchedule ? () => onSchedule(i) : undefined} />))}
          </PhotoRun>
        );
      })}
    </View>
  );
}

/** The words for an item on a later day of its span: a label ("Tonight", "Check out 11:00"), its name, and a note. */
function markerText(marker: SpanMarker): { label: string; title: string; note: string } {
  const { item } = marker;
  const d = item.details;
  const at = d.endTime ? ` ${formatTime(d.endTime)}` : '';
  const j = item.subtype === 'flight' ? journey(item) : null;
  const route = j ? routeLabel(j) : [d.from, d.to].filter(Boolean).join(' → ');
  switch (marker.kind) {
    case 'night':
      return { label: 'Tonight', title: item.title, note: `Night ${marker.night} of ${marker.total}` };
    case 'checkout':
      return { label: `Check out${at}`, title: item.title, note: d.location ?? '' };
    case 'arrive': {
      const lastLeg = j ? j.segments[j.segments.length - 1] : null;
      const flight = lastLeg ? [lastLeg.airline, lastLeg.flightNumber] : [d.airline, d.flightNumber];
      return { label: `Arrives${at}`, title: route || item.title, note: flight.filter(Boolean).join(' ') };
    }
    case 'continues':
      return { label: `Day ${marker.dayNo} of ${marker.total}`, title: item.title, note: d.location ?? '' };
    case 'ends':
      return { label: d.endTime ? `Ends${at}` : 'Last day', title: item.title, note: d.location ?? '' };
  }
}

/**
 * An item on a later day of its span, as a slim full-width band: where you sleep tonight (at the end of
 * the day), a check-out or an overnight arrival (at the start), a multi-day event. The icon says what kind.
 */
export function SpanMarkerRow({ marker, onPress, open }: { marker: SpanMarker; onPress: () => void; /** Its plan is open under it. */ open?: boolean }) {
  const theme = useTheme();
  const { label, title, note } = markerText(marker);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[label, title, note].filter(Boolean).join(', ')}
      accessibilityState={open === undefined ? undefined : { expanded: open }}
      style={({ pressed }) => [
        styles.band,
        { borderColor: open ? Accent : theme.backgroundSelected },
        pressed && { backgroundColor: theme.backgroundElement },
      ]}>
      {marker.kind === 'night' ? <ThemedText style={styles.bandEmoji}>🌙</ThemedText> : <ItemIcon item={marker.item} size={15} />}
      <ThemedText type="small" themeColor="textSecondary" style={styles.typeLabel} numberOfLines={1}>
        {label}
      </ThemedText>
      <ThemedText type="smallBold" numberOfLines={1} style={{ flex: 1 }}>
        {title}
      </ThemedText>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12, flexShrink: 1, maxWidth: '40%' }}>
          {note}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

/** The places a day happens in, for its header: where plans are (or arrive), else where you sleep. Up to 3. */
export function dayPlaces(dayItems: ItineraryItem[], nights: SpanMarker[]): string[] {
  const out: string[] = [];
  // "mammoth" typed on one plan is the same place as "Mammoth Lakes" on another: list it once.
  const words = (p: string) => p.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const add = (raw?: string) => {
    const p = raw?.trim();
    if (!p) return;
    const w = words(p);
    const same = out.findIndex((o) => {
      const ow = words(o);
      return w.every((x) => ow.includes(x)) || ow.every((x) => w.includes(x));
    });
    if (same < 0) out.push(p);
    else if (words(out[same]).length < w.length) out[same] = p;
  };
  for (const i of dayItems) add(i.category === 'travel' ? i.details.to : i.details.location);
  if (!out.length) for (const n of nights) add(n.item.details.location);
  return out.slice(0, 3);
}

/**
 * The top of a day in the Photos, Cards and List views: a calendar tile, "Day 3 · Friday", and a line
 * with where you are, so days stand apart at a glance. Where you sleep is a "Tonight" band at the
 * day's end (SpanMarkerRow), not a line up here.
 */
export function DayHeader({
  index,
  day,
  places,
  count,
  action,
  folded,
  onToggle,
}: {
  index: number;
  day: string;
  places: string[];
  count: number;
  /** Photos, Cards and List: the day's plans are folded away. With onToggle, tapping the header folds or opens it. */
  folded?: boolean;
  onToggle?: () => void;
  /** Shown at the right of the header instead of the plan count, e.g. "+ Add" in edit mode. */
  action?: React.ReactNode;
}) {
  const theme = useTheme();
  const date = new Date(`${day}T12:00:00Z`);
  const month = date.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase();
  const weekday = date.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  return (
    // A tinted band with a dark date tile: the one solid shape on the page, so days stand apart when scanning.
    <Pressable
      onPress={onToggle}
      disabled={!onToggle}
      accessibilityRole={onToggle ? 'button' : undefined}
      accessibilityState={onToggle ? { expanded: !folded } : undefined}
      style={[styles.dayHead, { backgroundColor: theme.backgroundElement }]}>
      {/* A classic calendar page: blue band with the month, light body with the day. Fixed colours so it stays crisp in dark mode. */}
      <View style={styles.dateTile}>
        <ThemedText style={styles.dateMonth}>{month}</ThemedText>
        <ThemedText style={styles.dateNum}>{date.getUTCDate()}</ThemedText>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {/* Day and weekday may wrap; the count, + and arrow stay together on the right, so phones never drop the arrow onto its own line. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
          <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'baseline', columnGap: Spacing.two, flexWrap: 'wrap' }}>
            <ThemedText style={styles.dayTitle}>Day {index + 1}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {weekday}
            </ThemedText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexShrink: 0 }}>
            {action ?? (count ? (
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                {count === 1 ? '1 plan' : `${count} plans`}
              </ThemedText>
            ) : null)}
            {onToggle ? (
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                {folded ? '▸' : '▾'}
              </ThemedText>
            ) : null}
          </View>
        </View>
        {places.length ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {places.join(', ')}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

/** A pop-up holding one item's full card, for views that only show a summary. */
/**
 * `panel`: the sheet is itself the rounded card (width and colour given), so its scroll and scrollbar
 * stay inside the card's edge. Without it, children bring their own card.
 */
export function ItemSheet({
  children,
  onClose,
  panel,
  overlay,
}: {
  children: React.ReactNode;
  onClose: () => void;
  panel?: { maxWidth: number; backgroundColor: string };
  /** Floats above the sheet, e.g. an Undo toast (the page's own would sit under the pop-up). */
  overlay?: React.ReactNode;
}) {
  // Phones: a full-width sheet from the bottom with little padding, so the plan gets the whole width.
  const phone = useWindowDimensions().width < 560;
  const edge = usePopupEdge();
  // Phones: swipe down closes it (the grab bar sits on the card, or above the plan card over the backdrop).
  const swipe = useSwipeDown(onClose, phone);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheetWrap, phone && styles.sheetWrapPhone]} pointerEvents="box-none">
        <ScrollView
          ref={swipe}
          style={[styles.sheet, panel && { ...panel, borderRadius: 18 }, phone && styles.sheetPhone, phone && panel && { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }, panel && edge]}
          contentContainerStyle={{ padding: phone ? Spacing.two : Spacing.three, paddingBottom: phone ? Spacing.four : Spacing.three, paddingTop: phone ? 0 : Spacing.three }}>
          {phone ? <SheetGrab onClose={onClose} light={!panel} /> : null}
          {children}
        </ScrollView>
      </View>
      {overlay}
    </Modal>
  );
}

const styles = StyleSheet.create({
  photoRun: { gap: Spacing.three },
  // An outline, so the ring adds no size and the row doesn't shift (web; ignored on the phone apps).
  photoOpened: { outlineWidth: 3, outlineStyle: 'solid', outlineColor: Accent, outlineOffset: 2, borderRadius: 18 } as object,
  rowTitle: { fontSize: 16, lineHeight: 21 },
  expander: { position: 'relative', paddingTop: 2 },
  // A square turned 45° sitting on the card's top edge: its two outlined sides make the point.
  notch: {
    position: 'absolute',
    top: -5,
    width: 16,
    height: 16,
    transform: [{ rotate: '45deg' }],
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderColor: Accent,
    borderTopLeftRadius: 3,
  },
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
  compactOn: { borderLeftWidth: 3, borderLeftColor: Accent, paddingLeft: Spacing.two, paddingRight: Spacing.two, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 },
  compactTimes: { width: 76 },
  compactTime: { fontVariant: ['tabular-nums'] },
  band: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderRadius: 12, borderWidth: 1, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  bandEmoji: { fontSize: 15, lineHeight: 20 },
  planRow: { borderStyle: 'solid', paddingVertical: Spacing.three },
  planMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  planThumb: { width: 64, height: 64, borderRadius: 10 },
  tileMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tileEmoji: { fontSize: 13, lineHeight: 18 },
  // The stock photo credit stays honest but quiet: small, dim, no heavy box.
  stockTag: { alignSelf: 'flex-start', maxWidth: '60%', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1 },
  stockText: { color: '#ffffff', fontSize: 9, lineHeight: 12, opacity: 0.7 },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 16, padding: Spacing.two, paddingRight: Spacing.three },
  dateTile: { width: 54, borderRadius: 12, overflow: 'hidden', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(17,24,28,0.18)', boxShadow: '0 1px 3px rgba(0,0,0,0.15)' },
  dateMonth: { width: '100%', textAlign: 'center', backgroundColor: '#2563EB', color: '#FFFFFF', fontSize: 11, lineHeight: 16, fontWeight: '800', letterSpacing: 1, paddingTop: 2, paddingBottom: 1 },
  dateNum: { color: '#11181C', fontSize: 24, lineHeight: 30, fontWeight: '800', paddingVertical: 2 },
  dayTitle: { fontSize: 17, lineHeight: 22, fontWeight: '800' },
  typeLabel: { fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  compactIcon: { width: 24, alignItems: 'center' },
  grid: { gap: Spacing.three },
  // Full width keeps the day in time order; 80% of the old height so each photo doesn't eat the screen.
  // Photos crop to fill, centred, so tall ones still look right.
  tile: { width: '100%', height: 192, borderRadius: 18, overflow: 'hidden', backgroundColor: '#1d2a30' },
  tileIconWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 50 },
  tileIcon: { fontSize: 64, lineHeight: 76, opacity: 0.9 },
  tileTop: { flexDirection: 'row', gap: Spacing.one, padding: Spacing.three },
  tag: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  tagText: { color: '#11181C', fontSize: 12, lineHeight: 18, fontWeight: '600' },
  tileText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  tileTextWide: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.four },
  tileSide: { alignItems: 'flex-end', gap: 4, maxWidth: '40%', flexShrink: 0 },
  tileTime: { color: '#ffffff', fontSize: 13, fontWeight: '600', ...onPhotoText },
  tileTitle: { color: '#ffffff', fontSize: 20, lineHeight: 25, fontWeight: '800', ...onPhotoText },
  strip: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: Spacing.three },
  flightStrip: { flexDirection: 'column', alignItems: 'stretch', gap: Spacing.two, borderStyle: 'solid' },
  flightHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheetWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: MaxContentWidth - 160, maxHeight: '90%', flexGrow: 0 },
  sheetWrapPhone: { justifyContent: 'flex-end', padding: 0 },
  sheetPhone: { maxHeight: '92%' },
});
