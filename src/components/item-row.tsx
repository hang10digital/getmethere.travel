import { Image } from '@/components/image';
import { Fragment, useState, type ReactNode } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { costLabel, type ItemCost } from '@/lib/budget';
import { ideaDateLabel } from '@/lib/idea-date';
import { journey } from '@/lib/flight-times';
import { useItemPhoto } from '@/lib/place-photos';
import { usePlanPhoto } from '@/lib/plan-photo';
import { accessTo, airportByCode, loungeDetails, loungeOfItem, loungeRules } from '@/lib/lounges';
import { selectMyWallet, selectUser, useStore } from '@/lib/store';
import type { Attachment } from '@/lib/attachments';
import { shortName } from '@/lib/profile';
import type { ItineraryItem, User } from '@/lib/types';

import { PlaceInfoSheet } from './place-info-sheet';
import { PriceWatchRow } from './price-watch';
import { watchStatus } from '@/lib/price-watch-rules';
import { localToday } from '@/lib/ai-trip';
import { BookLinks, BookNudge, itemBookLinks } from './book-links';
import { ConnectionHelp } from './connection-help';
import { FlightNote, FlightRoute, FlightTimeline } from './flight-card';
import { formatDuration } from '@/lib/duration';
import type { Connection } from '@/lib/connections';
import { SeatMealReminder } from './travel-docs-ui';
import { FlightLiveStatus } from './flight-status';
import { DriveStops, isDrive } from './drive-stops';
import { FlightLounges } from './flight-lounges';
import { PlanPointsOrCash } from './trip-cards';
import { ItemAttachments, useAttach } from './item-attachments';
import { ItemIcon, planLabel } from './item-icon';
import { customTitle, FlightLabel, planFacts, usePlanExtras } from './plan-line';
import { BookingRow, BookingTag, type BookingControls } from './trip-todos';
import { LineIcon } from './line-icon';
import { MoveToItinerary } from './move-to-itinerary';
import { TakeColumn, TakePlanButton } from './take-plan';
import { hasPlacePage } from './place-card';
import { AddressEditor, AddressRow, AddressSubline, CancellationEditor, cancelLabel, useNarrow, CONFIRMATION_LIMIT, EditableRow, IdeaDateEditor, type InlineEdit, moveEnd, moveStart, NOTE_LIMIT, payLabel, PriceEditor, TextEditor, TITLE_LIMIT, WhenEditor, WhoRow, withChanges } from './plan-inline-edit';

import { Avatar } from './avatar';
import { WhoFaces } from './who-faces';
import { ThemedText } from './themed-text';
import { formatTime } from '@/lib/prefs';
import type { RoutePlace } from '@/lib/api';
import { directionsUrl } from '@/lib/directions';
import { usePlanAddress } from '@/lib/plan-address';

/** Which part of a plan a detail row shows, for changing it in place. */
type RowKey = 'start' | 'end' | 'confirmation' | 'price';
const isBookedStay = (i: ItineraryItem) => !!i.details.confirmation || !!i.details.hasConfirmation || !!i.details.booked;
type DetailRow = { label: string; value: string; key?: RowKey };

/**
 * Label/value rows for the expanded card. Empty values are left out (unless `keepEmpty` names them, for
 * someone who can fill them in), and so is anything the card's header already says (the place, the
 * route, the number of nights).
 */
function detailRows(item: ItineraryItem, flight: boolean, cost?: ItemCost, extra: [string, string | undefined][] = [], keepEmpty: RowKey[] = []): DetailRow[] {
  const d = item.details;
  const when = (day?: string | null, time?: string | null) =>
    [day ? formatDay(day) : '', formatTime(time)].filter(Boolean).join(' at ');
  const rows: { label: string; value?: string; key?: RowKey }[] = extra.map(([label, value]) => ({ label, value }));
  const pair = (a: string, av: string, b: string, bv: string) =>
    rows.push({ label: a, value: av, key: 'start' }, { label: b, value: bv, key: 'end' });
  if (flight) {
    // The timeline above shows the route, times and flight numbers.
  } else if (item.category === 'travel') {
    pair('Departs', when(item.day, item.time), 'Arrives', when(d.endDay ?? item.day, d.endTime));
  } else if (item.category === 'other' && item.subtype === 'car-rental') {
    pair(
      'Pick up',
      [when(item.day, item.time), d.location].filter(Boolean).join(' · '),
      'Drop off',
      [d.endDay ? when(d.endDay, d.endTime) : formatTime(d.endTime), d.dropoff].filter(Boolean).join(' · '),
    );
  } else if (item.category === 'stay') {
    pair('Check in', when(item.day, item.time), 'Check out', d.endDay ? when(d.endDay, d.endTime) : '');
  } else {
    const multiDay = !!d.endDay && d.endDay !== item.day;
    pair(multiDay || d.endTime ? 'Starts' : 'When', when(item.day, item.time), 'Ends', multiDay ? when(d.endDay, d.endTime) : formatTime(d.endTime));
  }
  rows.push({ label: 'Confirmation #', value: d.confirmation, key: 'confirmation' });
  // Paid with points or a free night reads first: "60,000 miles + $5.60", "Free night".
  const pay = payLabel(item);
  rows.push({ label: 'Price', value: [pay, cost ? costLabel(cost) : ''].filter(Boolean).join(' + ') || undefined, key: 'price' });
  return rows
    .filter((r) => !!r.value || (!!r.key && keepEmpty.includes(r.key)))
    .map((r) => ({ label: r.label, value: r.value ?? '', key: r.key }));
}

type AddressKey = 'address' | 'fromAddress' | 'toAddress';
type AddressLine = {
  key: AddressKey;
  label: string;
  placeholder: string;
  value: string;
  found?: boolean;
  directions: string;
  /** Shown as a small line under this time row (Departs → where from), when that row shows. */
  under?: RowKey;
  /** The town this end is in, to put places there first in the address search. */
  near?: string;
};

/**
 * The street addresses an opened plan can show: where it is (a stay, a dinner), or where an A-to-B plan
 * leaves from and gets to (a drive, a train, a transfer, a rental car's pick-up and drop-off). Each is
 * optional; an empty one is offered only to someone who can fill it in. Arrival directions start from the
 * departure address when there is one.
 */
function addressRows(item: ItineraryItem, place: { address: string; found: boolean } | null): AddressLine[] {
  const d = item.details;
  const line = (key: AddressKey, label: string, value: string | undefined, more: Partial<AddressLine> & { from?: string } = {}): AddressLine => ({
    key,
    label,
    placeholder: { Address: 'Add address', 'Departs from': 'Add departure address', 'Arrives at': 'Add arrival address' }[label] ?? `Add ${label.toLowerCase()}`,
    value: value?.trim() ?? '',
    found: more.found,
    under: more.under,
    near: more.near || undefined,
    directions: value ? directionsUrl(value.trim(), more.from?.trim() || undefined) : '',
  });
  if (item.category === 'travel')
    return [
      line('fromAddress', 'Departs from', d.fromAddress, { under: 'start', near: d.from }),
      line('toAddress', 'Arrives at', d.toAddress, { from: d.fromAddress, under: 'end', near: d.to }),
    ];
  if (item.subtype === 'car-rental')
    return [
      line('address', 'Pick-up address', d.address, { under: 'start', near: d.location }),
      line('toAddress', 'Drop-off address', d.toAddress, { from: d.address, under: 'end', near: d.dropoff || d.location }),
    ];
  if (d.loungeId) return [];
  return [line('address', 'Address', place?.address, { found: place?.found, near: d.location })];
}

/**
 * The top of a plan, the same closed or open and in every list: the kind's icon and type (a flight's airline
 * and number) with Booked and who's going on the right, the name, then one grey line of essentials. Flights
 * draw their route (and leave out a name that only repeats it). List rows (CompactRow) use it too, so opening a row
 * only adds the details under it.
 */
export function PlanHead({
  item,
  j,
  lounge,
  meta,
  right,
  faces = true,
  oneLine = false,
}: {
  item: ItineraryItem;
  j: ReturnType<typeof journey> | null;
  lounge?: boolean;
  meta?: string;
  /** Status tags at the right of the type line (Booked / To book, a booking nudge). */
  right?: ReactNode;
  /** Who's going, at the far right of the type line. */
  faces?: boolean;
  /** Closed list rows: the name in at most 2 lines, the essentials in 1. */
  oneLine?: boolean;
}) {
  return (
    <>
      {/* When the tags and faces don't fit beside the type (a phone card with a photo and Save/+), they wrap
          to their own line instead of running under the photo. */}
      <View style={[styles.flightHead, styles.headWrap]}>
        <View style={styles.headType}>
          <ItemIcon item={item} size={14} />
          <ThemedText type="small" themeColor="textSecondary" style={[styles.typeLabel, { flexShrink: 1 }]} numberOfLines={1}>
            {j ? <FlightLabel j={j} /> : lounge ? 'Lounge' : planLabel(item)}
          </ThemedText>
        </View>
        <View style={styles.flightHead}>
          {right}
          {faces ? <WhoFaces item={item} /> : null}
        </View>
      </View>
      {!j || customTitle(item.title, j) ? (
        <ThemedText type="smallBold" style={styles.title} numberOfLines={oneLine ? 2 : undefined}>
          {item.title}
        </ThemedText>
      ) : null}
      {j ? (
        <View style={styles.flight}>
          <FlightRoute j={j} />
          {/* The landing-day / time-difference note waits for the opened card in a list. */}
          {oneLine ? null : <FlightNote j={j} />}
        </View>
      ) : null}
      {meta ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={oneLine ? 1 : undefined}>
          {meta}
        </ThemedText>
      ) : null}
    </>
  );
}

/** One itinerary item as a card: icon circle, title, place, time, optional photo. Tap it to see everything. */
export function ItemRow({
  item,
  connection,
  onEdit,
  onDelete,
  defaultOpen = false,
  locked = false,
  badge,
  attachments,
  cost,
  comments = 0,
  onComment,
  onSchedule,
  actions,
  manage,
  votes,
  onVote,
  edit,
  footer,
  expanded,
  onToggle,
  accent = false,
  hidePhoto = false,
  booking,
  addDriveStop,
}: {
  item: ItineraryItem;
  /** Long drives: adds one of the suggested stops along the way to the drive's day (planners). */
  addDriveStop?: (place: RoutePlace, time?: string) => void;
  /** The plan's To book line (people on the trip): who's booking it, ✓ Booked, and for planners the controls. */
  booking?: BookingControls;
  /**
   * Opened from outside (a photo tile, a list row, a map pin): with onToggle the card's open state is the
   * caller's, and tapping its top calls onToggle (to fold it away) instead of opening or closing itself.
   */
  expanded?: boolean;
  onToggle?: () => void;
  /** Outline the card in the accent colour, to tie it to the photo tile it opened from. */
  accent?: boolean;
  /** Leave out the big photo (the tile above already shows it). */
  hidePhoto?: boolean;
  /** Change dates, times, people, price, notes and confirmation # right on the opened plan (people who can edit it). */
  edit?: InlineEdit;
  /** A row at the bottom of the card, open or closed (a poll option's vote and pick). */
  footer?: ReactNode;
  /** Who on the trip gave this plan 👍 or 👎, and your own vote. Left out when votes aren't shown. */
  votes?: PlanVotes;
  /** Casts or takes back your vote (planners and contributors). Without it the votes are read-only. */
  onVote?: (vote: 1 | -1 | null) => void;
  /** A planner's controls for this plan (edit, move, delete), shown at the top once it's open. */
  actions?: ReactNode;
  /** Edit / Delete icon buttons, shown beside the pin, paperclip and info icons. */
  manage?: ReactNode;
  /** Opens the day picker to move an undated idea onto the itinerary (planners only). */
  onSchedule?: () => void;
  /** Trip chat messages about this plan, and opening the chat about it (people on the trip only). */
  comments?: number;
  onComment?: () => void;
  /** The item's price. Only passed for the trip's planners. */
  cost?: ItemCost;
  /** The item's tickets and files. Only passed for the trip's planners; leave it out for everyone else. */
  attachments?: Attachment[];
  onEdit?: () => void;
  onDelete?: () => void;
  defaultOpen?: boolean;
  /** Always open, with no collapse arrow: for the pop-up, which closes by tapping outside. */
  locked?: boolean;
  /** A highlighted label above the title, e.g. "Next up". */
  badge?: string;
  /** The earlier flight plan this flight connects from (flightConnections), for "Changing planes at X". */
  connection?: Connection;
}) {
  const theme = useTheme();
  const [openState, setOpen] = useState(defaultOpen);
  const open = locked || (onToggle ? !!expanded : openState);
  const addedBy = useStore(selectUser(item.createdBy), item.createdBy);
  const wallet = useStore(selectMyWallet);
  const lounge = loungeOfItem(item);
  const loungeRows: [string, string | undefined][] = lounge
    ? [
        ['Airport', airportByCode(lounge.airport) ? `${airportByCode(lounge.airport)!.name} (${lounge.airport})` : lounge.airport],
        ['Hours', loungeDetails(lounge).hours],
        wallet && accessTo(lounge, wallet).yours
          ? ['You get in with', [accessTo(lounge, wallet).yours, accessTo(lounge, wallet).condition].filter(Boolean).join(', ')]
          : ['Who gets in', loungeRules(lounge).join(' · ')],
      ]
    : [];
  // ⓘ: a short look at the place in a pop-up, only for plans that are a real place (not drives, flights or towns).
  const placeInfo = hasPlacePage(item);
  const [infoOpen, setInfoOpen] = useState(false);
  const attach = useAttach(item);
  const d = item.details;
  const found = useItemPhoto(item);
  // The same photo every view shows (own, trip-chosen, else stock of its kind), so an opened plan keeps it.
  const planPhoto = usePlanPhoto(item);
  const photo = planPhoto.url ?? undefined;
  // The plan's street address, or (for plans saved before addresses were) its place's, looked up once opened.
  const placeAddress = usePlanAddress(item, open);
  const mapPlace = item.category === 'travel' ? d.toAddress || d.to : placeAddress?.address || d.location;
  // A street address is the exact spot; otherwise search by name and town.
  const mapQuery = (item.category === 'travel' ? d.toAddress : placeAddress?.address) || [item.category === 'travel' ? '' : item.title, mapPlace].filter(Boolean).join(', ');
  const j = item.category === 'travel' && item.subtype === 'flight' ? journey(item) : null;
  const addresses = addressRows(item, placeAddress);
  const { width } = useWindowDimensions();
  // The one detail line being changed in place, if any.
  const [field, setField] = useState<RowKey | AddressKey | 'notes' | 'name' | 'ideaDay' | 'cancel' | null>(null);
  // The pencil shows every detail that can be filled in (empty ones too) right here; filled ones are
  // always tap-to-change.
  const [showAll, setShowAll] = useState(false);
  const narrow = useNarrow();
  const canWhen = !!edit?.when && !!item.day && !j;
  const editable = (key?: RowKey) =>
    !!edit && !!key && (key === 'confirmation' || (key === 'price' && !!edit.savePrice) || ((key === 'start' || key === 'end') && canWhen));
  // Lines worth offering even when empty, to someone who can fill them in.
  // A booked flight or stay with no price yet: offer the price line, so price watch can start.
  const watchNeedsPrice = !!edit?.savePrice && !cost && (watchStatus(item, false, localToday()) as { hint?: string } | null)?.hint === 'price';
  const keepEmpty: RowKey[] = !(edit && showAll) && watchNeedsPrice
    ? ['price']
    : edit && showAll
    ? [
        'confirmation' as const,
        ...(edit.savePrice ? (['price'] as const) : []),
        ...(canWhen && (item.category === 'stay' || item.category === 'travel' || item.time) ? (['end'] as const) : []),
      ]
    : [];
  const close = () => setField(null);
  const rows = detailRows(item, !!j, cost, loungeRows, keepEmpty);
  const rowKeys = new Set(rows.map((r) => r.key).filter(Boolean));
  // Empty addresses are offered only while filling the plan in (the pencil), never for lounges.
  const offerEmpty = !!edit && showAll && !lounge;
  // Searches as you type (our places, then Google's); typed text saves as it is.
  const addressEditor = (a: AddressLine) =>
    edit ? (
      <AddressEditor
        value={a.value}
        near={a.near}
        withName={item.category === 'travel' || item.subtype === 'car-rental'}
        commit={(v) =>
          v || a.value
            ? edit.save(withChanges(item, {}, { [a.key]: v || undefined }), v ? 'Address saved' : 'Address taken off')
            : undefined
        }
        close={close}
      />
    ) : null;
  const editorFor = (key: RowKey, label: string) => {
    if (!edit) return null;
    if (key === 'start')
      return (
        <WhenEditor
          day={item.day ?? ''}
          time={item.time ?? ''}
          dayLabel="Date"
          timeLabel="Time"
          showDay
          days={edit.days}
          commit={(day, t) => edit.save(moveStart(item, day, t), `${label === 'When' || label === 'Starts' ? (day === item.day ? 'Time' : 'Date') : label} changed`)}
          close={close}
        />
      );
    if (key === 'end') {
      const spans = item.category === 'stay' || item.category === 'travel' || item.subtype === 'car-rental' || (!!d.endDay && d.endDay !== item.day);
      return (
        <WhenEditor
          day={d.endDay ?? item.day ?? ''}
          time={d.endTime ?? ''}
          dayLabel="Date"
          timeLabel="Time"
          showDay={spans}
          days={edit.days}
          after={item.category === 'stay' ? (item.day ?? undefined) : undefined}
          commit={(day, t) => {
            const next = moveEnd(item, spans ? day : item.day ?? '', t);
            if (typeof next === 'string') return next;
            edit.save(next, `${label} changed`);
          }}
          close={close}
        />
      );
    }
    if (key === 'confirmation')
      return (
        <TextEditor
          value={d.confirmation ?? ''}
          maxLength={CONFIRMATION_LIMIT}
          placeholder="ABC123"
          commit={(v) => edit.save(withChanges(item, {}, { confirmation: v || undefined }), v ? 'Confirmation # saved' : 'Confirmation # taken off')}
          close={close}
        />
      );
    if (key === 'price' && edit.savePrice) {
      const savePrice = edit.savePrice;
      return (
        <PriceEditor
          cost={cost}
          currency={edit.currency}
          item={item}
          commit={(p, pay) =>
            savePrice(p, pay ? (pay.paidWith ? (pay.paidWith === 'free-night' ? 'Marked as a free night' : 'Points saved') : 'Marked as paid in cash') : p ? 'Price saved' : 'Price taken off', pay)
          }
          close={close}
        />
      );
    }
    return null;
  };
  const placeholderFor: Record<RowKey, string> = {
    start: 'Add a date',
    end: item.category === 'stay' ? 'Add check-out' : 'Add an end time',
    confirmation: 'Add one',
    price: watchNeedsPrice ? 'Add what you paid, and we’ll watch for a lower price' : 'Add a price',
  };
  // Flights give their width to the route; the destination photo shows once the card is open.
  const thumbUrl = photo;
  const showThumb = !!thumbUrl && !open && (!j || width >= 640);
  // One grey line of essentials, the same as every other view: when, where, price, booked, files, comments, votes.
  const toBook = usePlanExtras(item).toBook;
  // A closed card with no photo puts its time in a column on the right (big, easy to scan down a day) with
  // the faces under it, so the left side is just the type, the name and one quiet line.
  const timeCol = !j && !showThumb && !open && !!item.time && item.category !== 'stay';
  const meta = planFacts(
    item,
    { cost, files: attachments?.length, comments, up: votes?.up.length, down: votes?.down.length, toBook },
    // Booked / To book sit as a status tag on the type line instead (BookingTag).
    { flightDrawn: !!j, open, booked: false, when: !timeCol },
  ).join(' · ');
  const statusTag = <BookingTag item={item} toBook={toBook} />;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.background, borderColor: accent ? Accent : open ? theme.textSecondary : theme.backgroundSelected },
        accent && { borderWidth: 2 },
        !locked && { paddingBottom: 18 },
      ]}>
      <View style={styles.mainRow}>
      <Pressable
        onPress={locked ? undefined : onToggle ?? (() => setOpen(!open))}
        accessibilityRole={locked ? undefined : 'button'}
        accessibilityState={locked ? undefined : { expanded: open }}
        accessibilityLabel={locked ? undefined : `${item.title}, ${open ? 'hide' : 'show'} details`}
        style={styles.main}>
        <View style={styles.text}>
          {badge ? (
            <ThemedText type="small" style={[styles.typeLabel, { color: Accent }]}>
              {badge}
            </ThemedText>
          ) : null}
          <PlanHead item={item} j={j} lounge={!!lounge} meta={meta} faces={!timeCol} right={<>{statusTag}{open ? null : <BookNudge item={item} />}</>} />
        </View>
        {timeCol ? (
          <View style={styles.timeCol}>
            <ThemedText type="smallBold" style={styles.timeBig} numberOfLines={1}>
              {formatTime(item.time)}
            </ThemedText>
            {item.details.endTime ? (
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }} numberOfLines={1}>
                {`to ${formatTime(item.details.endTime)}`}
              </ThemedText>
            ) : null}
            <View style={{ marginTop: Spacing.one }}>
              <WhoFaces item={item} bare />
            </View>
          </View>
        ) : null}
        {showThumb ? <Image source={{ uri: thumbUrl }} style={styles.photo} contentFit="cover" transition={150} /> : null}
      </Pressable>
      {/* Someone else's trip: Save above + to take this one plan into a trip of yours (the opened plan says
          it in words). The booking link stays on the type line, so this column is one button wide. */}
      {open ? null : <TakeColumn item={item} />}
      </View>
      {onSchedule && !item.day ? <MoveToItinerary onPress={onSchedule} /> : null}

      {open && (
        <View style={[styles.details, { borderColor: theme.backgroundSelected }]}>
          {actions}
          {hidePhoto ? null : photo && placeInfo ? (
            // The place's photo opens the same place pop-up as ⓘ, so it never leaves the trip.
            <Pressable accessibilityLabel={`Photo of ${item.title.trim()}, more about it`} onPress={() => setInfoOpen(true)}>
              <Image source={{ uri: photo }} style={styles.bigPhoto} contentFit="cover" transition={150} />
            </Pressable>
          ) : photo ? (
            <Image source={{ uri: photo }} style={styles.bigPhoto} contentFit="cover" transition={150} />
          ) : null}
          {(() => {
            const credit = planPhoto.stock ? { text: `Stock photo · ${planPhoto.stock.credit}`, link: planPhoto.stock.link } : found?.auto && photo === found.url ? { text: `Photo from ${found.auto.credit}`, link: found.auto.link } : null;
            return credit && !hidePhoto ? (
              <Pressable onPress={() => (credit.link ? Linking.openURL(credit.link) : undefined)} hitSlop={6} style={{ marginTop: -Spacing.one }}>
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
                  {credit.text}
                </ThemedText>
              </Pressable>
            ) : null;
          })()}
          {connection && item.subtype === 'flight' ? (
            <View style={[styles.timeline, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small">
                ⏱ {formatDuration(connection.minutes)} after {connection.prev.title.trim()} lands
              </ThemedText>
              <ConnectionHelp code={connection.at.code} inTerminal={connection.inTerminal} outTerminal={connection.outTerminal} fromAbroad={connection.fromAbroad} />
            </View>
          ) : null}
          {/* The header already shows a nonstop flight's route and times; the timeline is for connections. */}
          {j && j.segments.length > 1 ? (
            <View style={[styles.timeline, { backgroundColor: theme.backgroundElement }]}>
              <FlightTimeline j={j} />
            </View>
          ) : null}
          {j && item.subtype === 'flight' ? <FlightLiveStatus item={item} rightsLink /> : null}
          {j ? <SeatMealReminder /> : null}
          {edit && showAll ? (
            <EditableRow label="Name" value={item.title} placeholder="Add a name" open={field === 'name'} onOpen={() => setField('name')}>
              <TextEditor
                value={item.title}
                maxLength={TITLE_LIMIT}
                placeholder="Name"
                // A name can't be emptied: clearing it keeps the old one.
                commit={(v) => (v ? edit.save(withChanges(item, { title: v }), 'Renamed') : undefined)}
                close={close}
              />
            </EditableRow>
          ) : null}
          {rows.map(({ label, value, key }) => {
            const sub = key ? addresses.find((a) => a.under === key) : undefined;
            return (
              <Fragment key={label}>
                {editable(key) ? (
                  <EditableRow label={label} value={value} placeholder={placeholderFor[key!]} open={field === key} onOpen={() => setField(key!)}>
                    {editorFor(key!, label)}
                  </EditableRow>
                ) : (
                  <View style={[styles.detailRow, narrow && { flexDirection: 'column', gap: 0 }]}>
                    <ThemedText type="small" themeColor="textSecondary" style={narrow ? { fontSize: 12, lineHeight: 16 } : styles.detailLabel}>
                      {label}
                    </ThemedText>
                    <ThemedText type="small" style={styles.detailValue} selectable>
                      {value}
                    </ThemedText>
                  </View>
                )}
                {sub && (sub.value || offerEmpty) ? (
                  <AddressSubline
                    label={sub.label}
                    value={sub.value}
                    placeholder={sub.placeholder}
                    found={sub.found}
                    directions={sub.directions}
                    open={field === sub.key}
                    onOpen={edit ? () => setField(sub.key) : undefined}>
                    {addressEditor(sub)}
                  </AddressSubline>
                ) : null}
              </Fragment>
            );
          })}
          {addresses.map((a) =>
            a.under && rowKeys.has(a.under) ? null : a.value ? (
              <AddressRow
                key={a.key}
                label={a.label}
                value={a.value}
                found={a.found}
                directions={a.directions}
                open={field === a.key}
                onOpen={edit ? () => setField(a.key) : undefined}>
                {addressEditor(a)}
              </AddressRow>
            ) : offerEmpty ? (
              <EditableRow key={a.key} label={a.label} placeholder={a.placeholder} open={field === a.key} onOpen={() => setField(a.key)}>
                {addressEditor(a)}
              </EditableRow>
            ) : null,
          )}
          {edit && !item.day && (showAll || d.ideaDay) ? (
            // Ideas can carry the date they're for without going on the itinerary.
            <EditableRow
              label={item.category === 'stay' ? 'Nights' : 'Date'}
              value={ideaDateLabel(item)}
              placeholder="Add a date (optional)"
              open={field === 'ideaDay'}
              onOpen={() => setField('ideaDay')}>
              <IdeaDateEditor
                day={d.ideaDay ?? ''}
                endDay={d.ideaEndDay ?? ''}
                endLabel={item.category === 'stay' ? 'Check-out' : null}
                days={edit.days}
                suggested={edit.suggested}
                commit={(day, end) =>
                  edit.save(
                    withChanges(item, { day: null }, { ideaDay: day || undefined, ideaEndDay: (day && end) || undefined }),
                    day ? 'Date saved' : 'Date taken off',
                  )
                }
                close={close}
              />
            </EditableRow>
          ) : null}
          {edit?.people && edit.people.length > 1 ? (
            <WhoRow item={item} people={edit.people} guests={edit.guests} save={edit.save} />
          ) : null}
          {booking ? <BookingRow item={item} controls={booking} showAll={showAll} /> : null}
          {item.category === 'stay' && item.day && (cancelLabel(d) || (edit && (showAll || isBookedStay(item)))) ? (
            edit ? (
              <EditableRow label="Cancellation" value={cancelLabel(d)} placeholder="Add the free cancellation date, and we’ll watch for a lower rate" open={field === 'cancel'} onOpen={() => setField('cancel')}>
                <CancellationEditor
                  value={d}
                  before={item.day ?? undefined}
                  commit={(v) =>
                    edit.save(
                      withChanges(item, {}, { freeCancelUntil: v.freeCancelUntil, refundable: v.refundable, nonRefundable: v.nonRefundable }),
                      cancelLabel(v) ? 'Cancellation saved' : 'Cancellation taken off',
                    )
                  }
                  close={close}
                />
              </EditableRow>
            ) : (
              <View style={[styles.detailRow, narrow && { flexDirection: 'column', gap: 0 }]}>
                <ThemedText type="small" themeColor="textSecondary" style={narrow ? { fontSize: 12, lineHeight: 16 } : styles.detailLabel}>
                  Cancellation
                </ThemedText>
                <ThemedText type="small" style={styles.detailValue}>
                  {cancelLabel(d)}
                </ThemedText>
              </View>
            )
          ) : null}
          {edit?.savePrice ? <PriceWatchRow item={item} cost={cost} /> : null}
          {edit && (showAll || d.notes) ? (
            <EditableRow label="Notes" value={d.notes} placeholder="Add notes" open={field === 'notes'} onOpen={() => setField('notes')}>
              <TextEditor
                value={d.notes ?? ''}
                multiline
                maxLength={NOTE_LIMIT}
                placeholder="Anything to remember"
                commit={(v) => edit.save(withChanges(item, {}, { notes: v || undefined }), v ? 'Notes saved' : 'Notes taken off')}
                close={close}
              />
            </EditableRow>
          ) : d.notes ? (
            <View style={[styles.notes, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" themeColor="textSecondary">
                Notes
              </ThemedText>
              <ThemedText type="small" selectable>
                {d.notes}
              </ThemedText>
            </View>
          ) : null}
          {edit?.full && showAll ? (
            <Pressable onPress={edit.full} accessibilityRole="button" hitSlop={6} style={{ alignSelf: 'flex-start', paddingVertical: 2 }}>
              <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
                {item.category === 'travel' ? 'Change the type or route…' : 'Change the type or place…'}
              </ThemedText>
            </Pressable>
          ) : null}
          {isDrive(item) ? <DriveStops item={item} onAdd={addDriveStop} /> : null}
          {attachments ? <ItemAttachments attachments={attachments} /> : null}
          <FlightLounges item={item} />
          <PlanPointsOrCash item={item} cost={cost} people={item.details.who?.length || edit?.people?.length || 1} />
          <BookLinks links={itemBookLinks(item)} source="trip" />
          <View style={styles.actions}>
            <TakePlanButton item={item} look="pill" />
            {/* With an address row showing, its own pin gives directions; this one is for plans without one. */}
            {mapPlace && !addresses.some((x) => x.value) ? (
              <IconButton
                icon="pin"
                label={`Open ${item.title} in Maps`}
                onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`)}
              />
            ) : null}
            {attachments ? (
              attach.busy ? (
                <ActivityIndicator size="small" color={theme.textSecondary} style={styles.iconButton} />
              ) : (
                <IconButton icon="clip" label="Add a ticket or booking (PDF or photo)" onPress={attach.add} />
              )
            ) : null}
            {placeInfo ? <IconButton icon="info" label={`About ${item.title.trim()}`} onPress={() => setInfoOpen(true)} /> : null}
            {infoOpen ? <PlaceInfoSheet item={item} photoUrl={photo} onClose={() => setInfoOpen(false)} /> : null}
            {edit ? (
              <IconButton
                icon="pencil"
                label={showAll ? 'Hide empty details' : `Edit ${item.title.trim()}`}
                on={showAll}
                onPress={() => {
                  setField(null);
                  setShowAll(!showAll);
                }}
              />
            ) : null}
            {manage}
            <View style={{ flex: 1 }} />
            {addedBy ? (
              <View style={styles.addedBy}>
                <Avatar user={addedBy} size={18} />
                <ThemedText type="small" themeColor="textSecondary">
                  Added by {shortName(addedBy)}
                </ThemedText>
              </View>
            ) : null}
            {votes && (onVote || votes.up.length || votes.down.length) ? <VoteButtons votes={votes} onVote={onVote} title={item.title} /> : null}
            {onComment && (
              <Pressable onPress={onComment} accessibilityLabel={`Comment on ${item.title}`} hitSlop={8} style={styles.comment}>
                <LineIcon name="chat" color={theme.textSecondary} size={15} />
                <ThemedText type="small" themeColor="textSecondary">
                  {comments ? comments : 'Comment'}
                </ThemedText>
              </Pressable>
            )}
            {onEdit && (
              <Pressable onPress={onEdit} accessibilityLabel={`Edit ${item.title}`} hitSlop={8}>
                <ThemedText type="small" themeColor="textSecondary">
                  Edit
                </ThemedText>
              </Pressable>
            )}
            {onDelete && (
              <Pressable onPress={onDelete} accessibilityLabel={`Remove ${item.title}`} hitSlop={8}>
                <ThemedText type="small" themeColor="textSecondary">
                  Remove
                </ThemedText>
              </Pressable>
            )}
          </View>
          {votes && (votes.up.length || votes.down.length) ? (
            <ThemedText type="small" themeColor="textSecondary">
              {[
                votes.up.length ? `👍 ${votes.up.map(shortName).join(', ')}` : '',
                votes.down.length ? `👎 ${votes.down.map(shortName).join(', ')}` : '',
              ]
                .filter(Boolean)
                .join('   ')}
            </ThemedText>
          ) : null}
          {attach.error ? (
            <ThemedText type="small" style={{ color: '#D93F3F' }}>
              {attach.error}
            </ThemedText>
          ) : null}
        </View>
      )}
      {footer}
      {/* Mark (2026-12-16): the open/close arrow sits at the bottom middle of the card, so the photo can sit
          flush right and the text gets the width. */}
      {locked ? null : (
        <Pressable
          onPress={onToggle ?? (() => setOpen(!open))}
          accessibilityLabel={`${item.title}, ${open ? 'hide' : 'show'} details`}
          hitSlop={{ top: 4, bottom: 6, left: 24, right: 24 }}
          style={styles.chevronWrap}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.chevron}>
            {open ? '▴' : '▾'}
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

/** Who on a trip voted which way on one plan. */
export type PlanVotes = { up: User[]; down: User[]; mine: 1 | -1 | 0 };


/** 👍 n and 👎 n. Tapping one votes; tapping your own again takes it back. Read-only without onVote. */
export function VoteButtons({ votes, onVote, title, label }: { votes: PlanVotes; onVote?: (vote: 1 | -1 | null) => void; title: string; label?: string | null }) {
  const theme = useTheme();
  const button = (v: 1 | -1) => {
    const on = votes.mine === v;
    const n = v === 1 ? votes.up.length : votes.down.length;
    const label = `${v === 1 ? 'Thumbs up' : 'Thumbs down'} for ${title}${n ? `, ${n}` : ''}`;
    return (
      <Pressable
        key={v}
        disabled={!onVote}
        onPress={() => onVote?.(on ? null : v)}
        hitSlop={6}
        // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
        title={v === 1 ? 'I like this plan' : "I'd rather not"}
        accessibilityRole="button"
        accessibilityState={{ selected: on, disabled: !onVote }}
        accessibilityLabel={on ? `Take back your ${label.charAt(0).toLowerCase()}${label.slice(1)}` : label}
        style={({ pressed }) => [
          styles.vote,
          { borderColor: on ? Accent : theme.backgroundSelected, backgroundColor: on ? AccentTint : 'transparent' },
          pressed && { backgroundColor: theme.backgroundElement },
        ]}>
        <ThemedText type="small" style={{ fontSize: 13 }}>
          {v === 1 ? '👍' : '👎'}
        </ThemedText>
        {n ? (
          <ThemedText type="small" style={{ fontWeight: '700', color: on ? Accent : theme.textSecondary }}>
            {n}
          </ThemedText>
        ) : null}
      </Pressable>
    );
  };
  return (
    <View style={styles.votes}>
      {/* The 👍 / 👎 speak for themselves: no label unless a caller asks for one. */}
      {label ? (
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
      ) : null}
      {[button(1), button(-1)]}
    </View>
  );
}

/** A quiet round icon button: map pin, paperclip, info. Its label is read out and shown as a tooltip on web. */
function IconButton({ icon, label, onPress, on }: { icon: 'pin' | 'clip' | 'info' | 'pencil'; label: string; onPress: () => void; on?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={on === undefined ? undefined : { expanded: on }}
      // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
      title={label}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        { borderColor: on ? theme.text : theme.backgroundSelected },
        on && { backgroundColor: theme.text },
        pressed && !on && { backgroundColor: theme.backgroundElement },
      ]}>
      <LineIcon name={icon} color={on ? theme.background : theme.textSecondary} size={16} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, gap: Spacing.two },
  mainRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  main: { flex: 1, flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 16, lineHeight: 22 },
  flightHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  headWrap: { flexWrap: 'wrap', rowGap: 4 },
  headType: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexGrow: 1, flexShrink: 1, minWidth: 0 },
  flight: { gap: 6, marginTop: 4, marginBottom: 2 },
  timeline: { borderRadius: 12, padding: Spacing.three },
  typeLabel: { fontSize: 11, lineHeight: 15, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.7 },
  photo: { width: 76, height: 76, borderRadius: 10, marginRight: -2 },
  timeCol: { alignItems: 'flex-end', gap: 1, paddingTop: 1, maxWidth: 110 },
  timeBig: { fontSize: 15, lineHeight: 20 },
  actions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: Spacing.two, marginTop: Spacing.one },
  iconButton: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginRight: -Spacing.one },
  comment: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addedBy: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  votes: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  vote: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  chevronWrap: { position: 'absolute', left: '50%', bottom: 1, width: 40, marginLeft: -20, alignItems: 'center' },
  chevron: { fontSize: 13, lineHeight: 16 },
  details: { borderTopWidth: 1, paddingTop: 12, gap: 6 },
  bigPhoto: { width: '100%', aspectRatio: 16 / 9, maxHeight: 260, borderRadius: 12, marginBottom: Spacing.one },
  detailRow: { flexDirection: 'row', gap: Spacing.three },
  detailLabel: { width: 112 },
  detailValue: { flex: 1 },
  notes: { borderRadius: 10, padding: Spacing.three, gap: 2 },
});
