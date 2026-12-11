import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isIsoDate } from '@/lib/dates';
import type { ItemCost } from '@/lib/budget';
import { findAirport, airportLabel } from '@/lib/flight-times';
import { lookupFlight } from '@/lib/flights';
import { pickAndUploadPhoto } from '@/lib/photos';
import { CATEGORIES, categoryOf, subtypeOf } from '@/lib/item-types';
import type { NewItem } from '@/lib/store';
import type { Category, FlightLeg, ItineraryItem, User } from '@/lib/types';

import { DateField } from './date-field';
import { getPrefs } from '@/lib/prefs';
import { PlaceNameField } from './place-name-field';
import { ThemedText } from './themed-text';
import { Button, Card, Chip, ErrorText, Field, Row } from './ui';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A connecting flight being typed in. */
type LegDraft = { from: string; to: string; day: string; time: string; endDay: string; endTime: string; flightNumber: string; airline: string };
const toDraft = (l: FlightLeg): LegDraft => ({
  from: l.from ?? '',
  to: l.to ?? '',
  day: l.day ?? '',
  time: l.time ?? '',
  endDay: l.endDay && l.endDay !== l.day ? l.endDay : '',
  endTime: l.endTime ?? '',
  flightNumber: l.flightNumber ?? '',
  airline: l.airline ?? '',
});

/** A price as typed into the form, ready to save. Null clears it. */
export type CostDraft = Omit<ItemCost, 'itemId' | 'tripId'> | null;

/**
 * Add or edit one itinerary item. Pick a category, then a subtype, then fill in what you know.
 * Everything except a name (or a destination, for travel) is optional, including the date.
 */
export function ItemForm({
  initial,
  defaultDay,
  defaultTime,
  onSave,
  onCancel,
  cost,
  defaultCurrency = getPrefs().currency,
  group = [],
  sheet,
}: {
  initial?: ItineraryItem;
  defaultDay?: string | null;
  /** For a new item: a starting time, e.g. after the day's last plan. */
  defaultTime?: string;
  onSave: (item: NewItem, cost: CostDraft) => Promise<void>;
  onCancel?: () => void;
  /** The item's current price, if it has one. */
  cost?: ItemCost;
  /** Currency for a new price: usually the trip's. */
  defaultCurrency?: string;
  /** Everyone on a group trip, to say who's doing this when only some of them are. */
  group?: User[];
  /** In a pop-up: the fields scroll between a fixed title bar and a fixed Save bar. */
  sheet?: boolean;
}) {
  const theme = useTheme();
  const [category, setCategory] = useState<Category | null>(initial?.category ?? null);
  const [subtype, setSubtype] = useState(initial?.subtype ?? '');
  const d = initial?.details ?? {};
  // With connecting flights, the first flight is edited in the main fields and the rest below it.
  const firstLeg = d.legs && d.legs.length > 1 ? d.legs[0] : null;
  const [title, setTitle] = useState(initial?.title ?? '');
  const [from, setFrom] = useState(d.from ?? '');
  const [to, setTo] = useState((firstLeg ? firstLeg.to : d.to) ?? '');
  const [location, setLocation] = useState(d.location ?? '');
  const [googlePlaceId, setGooglePlaceId] = useState(d.googlePlaceId ?? '');
  const [day, setDay] = useState(initial?.day ?? defaultDay ?? '');
  const [time, setTime] = useState(initial?.time ?? defaultTime ?? '');
  const [endDay, setEndDay] = useState((firstLeg ? (firstLeg.endDay !== firstLeg.day ? firstLeg.endDay : '') : d.endDay) ?? '');
  const [endTime, setEndTime] = useState((firstLeg ? firstLeg.endTime : d.endTime) ?? '');
  const [flightNumber, setFlightNumber] = useState((firstLeg ? firstLeg.flightNumber : d.flightNumber) ?? '');
  const [airline, setAirline] = useState((firstLeg ? firstLeg.airline : d.airline) ?? '');
  const [connections, setConnections] = useState<LegDraft[]>(() => (d.legs && d.legs.length > 1 ? d.legs.slice(1).map(toDraft) : []));
  const [price, setPrice] = useState(cost ? String(cost.amount) : '');
  // Prices are in the traveller's own currency (profile preferences); one saved in another currency keeps it.
  const [currency] = useState(cost?.currency ?? defaultCurrency);
  const [perPerson, setPerPerson] = useState(cost?.perPerson ?? false);
  const [confirmation, setConfirmation] = useState(d.confirmation ?? '');
  const [notes, setNotes] = useState(d.notes ?? '');
  const [who, setWho] = useState<string[]>(d.who ?? []);
  const [photoUrl, setPhotoUrl] = useState(d.photoUrl ?? '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Only the essentials show at first; everything else sits behind "More options". It starts open when
  // editing something that already uses those fields, so nothing is hidden by surprise.
  const [more, setMore] = useState(
    () =>
      !!initial &&
      !!(
        (d.legs && d.legs.length > 1) ||
        d.confirmation ||
        d.notes ||
        d.who?.length ||
        cost ||
        d.photoUrl ||
        (initial.category === 'travel' && initial.title) ||
        (initial.category !== 'travel' && (initial.category === 'stay' ? initial.time || d.endTime : d.endDay || d.endTime))
      ),
  );

  const pickCategory = (c: Category) => {
    setCategory(c);
    setSubtype(categoryOf(c).subtypes[0].value);
    setError(null);
  };

  const lookUp = async () => {
    if (!flightNumber.trim()) return setError('Enter a flight number first.');
    if (!isIsoDate(day)) return setError('Pick the flight date first.');
    setError(null);
    const f = await lookupFlight(flightNumber, day);
    setAirline(f.airline);
    setFlightNumber(f.flightNumber);
    setFrom(f.from);
    setTo(f.to);
    setTime(f.departTime);
    setEndDay(f.endDay !== day ? f.endDay : '');
    setEndTime(f.endTime);
  };

  const addPhoto = async () => {
    setError(null);
    setUploading(true);
    try {
      const url = await pickAndUploadPhoto('items');
      if (url) setPhotoUrl(url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  // Travel times are local at each end, so crossing time zones can make an arrival look earlier than the
  // departure (Tokyo → Honolulu lands "yesterday"). Local clocks differ by at most 26 hours worldwide,
  // so anything inside that is allowed for travel, with a note; beyond it is a typo.
  const travelGap = category === 'travel' && isIsoDate(day) && TIME.test(time) && TIME.test(endTime) ? localMinutes(endDay || day, endTime) - localMinutes(day, time) : null;
  const landsEarlier = travelGap !== null && travelGap <= 0 && travelGap > -MAX_CLOCK_GAP;

  const save = async () => {
    if (!category) return;
    setError(null);
    if (day && !isIsoDate(day)) return setError('Pick a valid date.');
    if (endDay && !isIsoDate(endDay)) return setError('Pick a valid end date.');
    if (endDay && day && endDay < day && category !== 'travel') return setError('The end date is before the start date.');
    if (endDay && !day) return setError('Add a start date too.');
    if (time && !TIME.test(time)) return setError('Times look like 09:30.');
    if (endTime && !TIME.test(endTime)) return setError('Times look like 09:30.');
    // If there's an end, it must come after the start. Times are local at each end, as on a ticket.
    if (endTime && !day) return setError('Add a start date too.');
    if (category === 'travel') {
      if (travelGap !== null && travelGap <= -MAX_CLOCK_GAP) return setError('The arrival is more than a day before the departure. Check the dates.');
      if (endDay && day && !endTime && endDay < day) return setError('Add the arrival time too, so we can check it.');
    } else if (day && endTime && time && (endDay || day) === day && endTime <= time) {
      return setError(
        category === 'stay'
            ? 'Check-out is before check-in.'
            : 'It ends before it starts. If it runs past midnight, set the end date.',
      );
    }
    if (category === 'stay' && day && endDay && endDay === day) return setError('Check-out needs to be at least the next day.');

    const isFlight = category === 'travel' && subtype === 'flight';
    const extra = isFlight ? connections : [];
    for (const [n, c] of extra.entries()) {
      const which = `Flight ${n + 2}`;
      if (!c.to.trim()) return setError(`${which}: where does it land?`);
      if (c.day && !isIsoDate(c.day)) return setError(`${which}: pick a valid date.`);
      if (c.endDay && !isIsoDate(c.endDay)) return setError(`${which}: pick a valid arrival date.`);
      if ((c.time && !TIME.test(c.time)) || (c.endTime && !TIME.test(c.endTime))) return setError(`${which}: times look like 09:30.`);
    }
    const priceText = price.trim().replace(/[, ]/g, '');
    const amount = priceText ? Number(priceText.replace(/^[^0-9.]+/, '')) : null;
    if (amount !== null && (!Number.isFinite(amount) || amount < 0)) return setError('The price should be a number, like 120 or 89.50.');
    const cur = currency.trim().toUpperCase();
    if (amount !== null && !/^[A-Z]{3}$/.test(cur)) return setError('Currency is a three-letter code, like USD or EUR.');

    const sub = subtypeOf(category, subtype);
    let name = title.trim();
    if (category === 'travel') {
      const finalTo = (subtype === 'flight' && connections.length ? connections[connections.length - 1].to : to).trim();
      if (!finalTo && !name) return setError('Where are you going?');
      if (!name) name = `${sub.value === 'other' ? 'Travel' : sub.label} to ${finalTo}`;
    } else if (!name) {
      if (category === 'other' && sub.value !== 'other') name = sub.label;
      else return setError('Give it a name.');
    }

    const clean = (v: string) => v.trim() || undefined;
    const code = (v: string) => (isFlight ? findAirport(v)?.code : undefined);
    // All flights of the journey, first one from the main fields. Each lands on its own day or the day it left.
    const legs: FlightLeg[] = [
      { from, to, day, time, endDay, endTime, flightNumber, airline },
      ...extra,
    ].map((l, n, all) => {
      const legDay = l.day || (n > 0 ? all[n - 1].endDay || all[n - 1].day : '') || day;
      return {
        from: clean(l.from) ?? (n > 0 ? clean(all[n - 1].to) : undefined),
        to: clean(l.to),
        fromCode: code(l.from || (n > 0 ? all[n - 1].to : '')),
        toCode: code(l.to),
        day: legDay || undefined,
        time: clean(l.time),
        endDay: l.endDay || legDay || undefined,
        endTime: clean(l.endTime),
        airline: clean(l.airline),
        flightNumber: clean(l.flightNumber.toUpperCase()),
      };
    });
    const last = legs[legs.length - 1];
    const multi = legs.length > 1;
    // The item's own end is the journey's last landing, so every view reads it as one trip.
    const itemEndDay = multi ? (last.endDay !== day ? last.endDay : undefined) : endDay || undefined;
    setBusy(true);
    try {
      await onSave({
        category,
        subtype,
        title: name,
        day: day || null,
        time: time || null,
        details: {
          from: category === 'travel' ? clean(from) : undefined,
          to: category === 'travel' ? (multi ? last.to : clean(to)) : undefined,
          fromCode: isFlight ? legs[0].fromCode : undefined,
          toCode: isFlight ? last.toCode : undefined,
          legs: multi ? legs : undefined,
          location: category !== 'travel' ? clean(location) : undefined,
          airline: subtype === 'flight' ? clean(airline) : undefined,
          flightNumber: subtype === 'flight' ? clean(flightNumber.toUpperCase()) : undefined,
          endDay: category === 'travel' ? itemEndDay : endDay || undefined,
          endTime: category === 'travel' && multi ? last.endTime : endTime || undefined,
          // A hand-placed spot in the day survives edits until a real time is given.
          sortAt: time ? undefined : d.sortAt,
          confirmation: clean(confirmation),
          notes: clean(notes),
          photoUrl: photoUrl || undefined,
          googlePlaceId: (category === 'stay' || category === 'activity') && googlePlaceId ? googlePlaceId : undefined,
          who: who.length && group.length > 1 && who.length < group.length ? who : undefined,
        },
      }, amount === null ? null : { amount, currency: cur, perPerson });
      if (!initial) {
        // Ready for the next item in the same category.
        setTitle('');
        setFrom(to);
        setTo('');
        setLocation('');
        setGooglePlaceId('');
        setTime('');
        setEndDay('');
        setEndTime('');
        setFlightNumber('');
        setAirline('');
        setConnections([]);
        setPrice('');
        setPerPerson(false);
        setConfirmation('');
        setNotes('');
        setPhotoUrl('');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const heading = (
    <ThemedText type="smallBold" style={{ fontSize: 18 }}>
      {initial ? 'Edit' : 'Add to your trip'}
    </ThemedText>
  );

  const fields = (
    <>

      <View style={styles.categories}>
        {CATEGORIES.map((c) => {
          const selected = c.value === category;
          return (
            <Pressable
              key={c.value}
              onPress={() => pickCategory(c.value)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[
                styles.category,
                { borderColor: selected ? Accent : theme.backgroundSelected, backgroundColor: theme.background },
              ]}>
              <ThemedText style={styles.categoryIcon}>{c.icon}</ThemedText>
              <ThemedText type="smallBold">{c.label}</ThemedText>
            </Pressable>
          );
        })}
      </View>

      {category && (
        <>
          <Row>
            {categoryOf(category).subtypes.map((s) => (
              <Chip key={s.value} label={`${s.icon} ${s.label}`} selected={s.value === subtype} onPress={() => setSubtype(s.value)} />
            ))}
          </Row>

          {category === 'travel' && (
            <>
              {subtype === 'flight' && connections.length > 0 ? (
                <ThemedText type="smallBold" style={styles.legHeading}>
                  Flight 1
                </ThemedText>
              ) : null}
              {subtype === 'flight' && (
                <Row>
                  <Field label="Flight number" value={flightNumber} onChangeText={setFlightNumber} placeholder="NH105" autoCapitalize="characters" />
                  <Button label="Look up" variant="secondary" onPress={lookUp} />
                </Row>
              )}
              <Row>
                <Field label="From" value={from} onChangeText={setFrom} placeholder={subtype === 'flight' ? 'San Diego or SAN' : 'Los Angeles'} />
                <Field label="To" value={to} onChangeText={setTo} placeholder={subtype === 'flight' ? 'Tokyo or HND' : 'Tokyo'} />
              </Row>
              {subtype === 'flight' ? <AirportHint from={from} to={to} /> : null}
              <Row>
                <DateField label="Departure date" value={day} onChange={setDay} />
                <DateField label="Departs" value={time} onChange={setTime} mode="time" />
              </Row>
              <Row>
                <DateField label="Arrival date (if not the same day)" value={endDay} onChange={setEndDay} />
                <DateField label="Arrives" value={endTime} onChange={setEndTime} mode="time" />
              </Row>
              {landsEarlier ? (
                <ThemedText type="small" themeColor="textSecondary">
                  🕒 Lands before it takes off in local time. That&apos;s normal when you cross time zones or the date line. If it
                  actually lands the next day, set the arrival date.
                </ThemedText>
              ) : null}
              {subtype === 'flight' && airline ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {airline} {flightNumber} (sample data until a flight API is connected)
                </ThemedText>
              ) : null}
              {more && subtype === 'flight' &&
                connections.map((c, n) => {
                  const set = (patch: Partial<LegDraft>) => setConnections(connections.map((x, k) => (k === n ? { ...x, ...patch } : x)));
                  return (
                    <View key={n} style={[styles.leg, { borderColor: theme.backgroundSelected }]}>
                      <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
                        <ThemedText type="smallBold" style={styles.legHeading}>
                          Flight {n + 2}
                        </ThemedText>
                        <Pressable onPress={() => setConnections(connections.filter((_, k) => k !== n))} hitSlop={8}>
                          <ThemedText type="small" style={{ color: '#D93F3F' }}>
                            Remove
                          </ThemedText>
                        </Pressable>
                      </Row>
                      <Row>
                        <Field label="Flight number" value={c.flightNumber} onChangeText={(v) => set({ flightNumber: v })} placeholder="LH2034" autoCapitalize="characters" />
                        <Field label="Airline (optional)" value={c.airline} onChangeText={(v) => set({ airline: v })} placeholder="Lufthansa" />
                      </Row>
                      <Row>
                        <Field label="From" value={c.from} onChangeText={(v) => set({ from: v })} placeholder="Frankfurt or FRA" />
                        <Field label="To" value={c.to} onChangeText={(v) => set({ to: v })} placeholder="Lisbon or LIS" />
                      </Row>
                      <AirportHint from={c.from} to={c.to} />
                      <Row>
                        <DateField label="Departure date" value={c.day} onChange={(v) => set({ day: v })} />
                        <DateField label="Departs" value={c.time} onChange={(v) => set({ time: v })} mode="time" />
                      </Row>
                      <Row>
                        <DateField label="Arrival date (if not the same day)" value={c.endDay} onChange={(v) => set({ endDay: v })} />
                        <DateField label="Arrives" value={c.endTime} onChange={(v) => set({ endTime: v })} mode="time" />
                      </Row>
                    </View>
                  );
                })}
              {more && subtype === 'flight' ? (
                <Pressable
                  onPress={() => {
                    const prev = connections[connections.length - 1] ?? { to, endDay, day };
                    setConnections([
                      ...connections,
                      { from: prev.to, to: '', day: prev.endDay || prev.day || day, time: '', endDay: '', endTime: '', flightNumber: '', airline: '' },
                    ]);
                  }}
                  hitSlop={6}
                  style={{ alignSelf: 'flex-start' }}>
                  <ThemedText type="smallBold" style={{ color: Accent }}>
                    + Add a connecting flight
                  </ThemedText>
                </Pressable>
              ) : null}
            </>
          )}

          {category !== 'travel' && (
            <Row>
              {category === 'stay' || category === 'activity' ? (
                <PlaceNameField
                  value={title}
                  onChange={(v) => {
                    setTitle(v);
                    setGooglePlaceId('');
                  }}
                  onPick={(p) => {
                    setTitle(p.name);
                    setGooglePlaceId(p.googlePlaceId);
                    if (p.town) setLocation(p.town);
                  }}
                  placeholder={category === 'stay' ? 'Casa do Alfama' : 'Sunset hike to the lighthouse'}
                />
              ) : (
                <Field label="Name" value={title} onChangeText={setTitle} placeholder={subtypeOf(category, subtype).label} />
              )}
              <Field label="Where" value={location} onChangeText={setLocation} placeholder="Lisbon" />
            </Row>
          )}

          {category === 'stay' && (
            <>
              <Row>
                <DateField label="Check-in date" value={day} onChange={setDay} />
                <DateField label="Check-out date" value={endDay} onChange={setEndDay} />
              </Row>
              {more ? (
                <Row>
                  <DateField label="Check-in time" value={time} onChange={setTime} mode="time" />
                  <DateField label="Check-out time" value={endTime} onChange={setEndTime} mode="time" />
                </Row>
              ) : null}
            </>
          )}
          {(category === 'activity' || category === 'other') && (
            <>
              <Row>
                <DateField label="Date" value={day} onChange={setDay} />
                <DateField label="Starts" value={time} onChange={setTime} mode="time" />
              </Row>
              {more ? (
                <Row>
                  <DateField label="End date (if not the same day)" value={endDay} onChange={setEndDay} />
                  <DateField label="Ends" value={endTime} onChange={setEndTime} mode="time" />
                </Row>
              ) : null}
            </>
          )}

          <Pressable
            onPress={() => setMore(!more)}
            accessibilityRole="button"
            accessibilityState={{ expanded: more }}
            style={[styles.moreToggle, { borderColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold" style={{ color: Accent, flexShrink: 0 }} numberOfLines={1}>
              {more ? '− Fewer options' : '+ More options'}
            </ThemedText>
            {!more ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
                {[
                  category === 'travel' && subtype === 'flight' ? 'connecting flights' : '',
                  category === 'stay' ? 'times' : category === 'activity' || category === 'other' ? 'end time' : '',
                  category === 'travel' ? 'name' : '',
                  category !== 'activity' ? 'confirmation #' : '',
                  'notes',
                  group.length > 1 ? "who's going" : '',
                  'price',
                  'photo',
                ]
                  .filter(Boolean)
                  .join(', ')}
              </ThemedText>
            ) : null}
          </Pressable>
          {more ? (
            <>
          <Row>
            {category === 'travel' && (
              <Field label="Name (optional)" value={title} onChangeText={setTitle} placeholder="Leave blank to auto-fill" />
            )}
            {category !== 'activity' && (
              <Field label="Confirmation # (optional)" value={confirmation} onChangeText={setConfirmation} placeholder="ABC123" />
            )}
            <Field label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Anything to remember" />
          </Row>

          {group.length > 1 ? (
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="smallBold">Who&apos;s doing this</ThemedText>
              <Row>
                <Chip label="Everyone" selected={!who.length} onPress={() => setWho([])} />
                {group.map((p) => (
                  <Chip
                    key={p.id}
                    label={p.name.split(' ')[0]}
                    selected={who.includes(p.id)}
                    onPress={() => setWho(who.includes(p.id) ? who.filter((x) => x !== p.id) : [...who, p.id])}
                  />
                ))}
              </Row>
            </View>
          ) : null}

          <Row style={{ alignItems: 'flex-end' }}>
            <Field
              label={`Price (${currency})`}
              value={price}
              onChangeText={setPrice}
              placeholder="0"
              keyboardType="decimal-pad"
              style={{ minWidth: 120 }}
            />
            <Chip label={perPerson ? '✓ Per person' : 'Per person'} selected={perPerson} onPress={() => setPerPerson(!perPerson)} />
          </Row>

          <View style={styles.photoRow}>
            {photoUrl ? <Image source={{ uri: photoUrl }} style={styles.photo} contentFit="cover" /> : null}
            <Button
              label={uploading ? 'Uploading...' : photoUrl ? 'Change photo' : '📷 Add a photo'}
              variant="secondary"
              disabled={uploading}
              onPress={addPhoto}
            />
            {photoUrl ? <Button label="Remove photo" variant="secondary" onPress={() => setPhotoUrl('')} /> : null}
          </View>

            </>
          ) : null}

          <ThemedText type="small" themeColor="textSecondary">
            No date yet? Leave it blank and it goes under Ideas until you schedule it.
          </ThemedText>
        </>
      )}
    </>
  );

  const footer = category ? (
    <>
      <ErrorText message={error} />
      <Row>
        <Button label={busy ? 'Saving...' : initial ? 'Save' : 'Add'} disabled={busy || uploading} onPress={save} />
        {onCancel && <Button label="Cancel" variant="secondary" onPress={onCancel} />}
      </Row>
    </>
  ) : null;

  if (sheet) {
    return (
      <View style={[styles.sheet, { backgroundColor: theme.backgroundElement }]}>
        <View style={[styles.sheetHead, { borderColor: theme.backgroundSelected }]}>
          {heading}
          {onCancel ? (
            <Pressable onPress={onCancel} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
              <ThemedText style={{ fontSize: 20, lineHeight: 24 }} themeColor="textSecondary">
                ✕
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
        <ScrollView style={styles.sheetBody} contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
          {fields}
        </ScrollView>
        {footer ? <View style={[styles.sheetFoot, { borderColor: theme.backgroundSelected }]}>{footer}</View> : null}
      </View>
    );
  }
  return (
    <Card>
      {heading}
      {fields}
      {footer}
    </Card>
  );
}

/** Which airports the From and To fields were read as, e.g. "SAN San Diego International → MUC Munich Airport". */
function AirportHint({ from, to }: { from: string; to: string }) {
  const a = findAirport(from);
  const b = findAirport(to);
  if (!a && !b) return null;
  const label = (x: ReturnType<typeof findAirport>, typed: string) => (x ? `${x.code} · ${airportLabel(x)}` : typed.trim() ? `${typed.trim()} (airport not found)` : '…');
  return (
    <ThemedText type="small" themeColor="textSecondary">
      ✈ {label(a, from)} → {label(b, to)}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  moreToggle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderTopWidth: 1, paddingTop: Spacing.three },
  sheet: { borderRadius: 18, overflow: 'hidden', maxHeight: '100%', flexShrink: 1, width: '100%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.three, paddingVertical: Spacing.three, borderBottomWidth: 1 },
  sheetBody: { flexGrow: 0, flexShrink: 1 },
  sheetContent: { padding: Spacing.three, gap: Spacing.two },
  sheetFoot: { borderTopWidth: 1, paddingHorizontal: Spacing.three, paddingVertical: Spacing.three, gap: Spacing.two },
  legHeading: { fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.6 },
  leg: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.two },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  category: {
    flexGrow: 1,
    flexBasis: 70,
    alignItems: 'center',
    gap: 2,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    borderWidth: 2,
  },
  categoryIcon: { fontSize: 22, lineHeight: 28 },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  photo: { width: 72, height: 72, borderRadius: 12 },
});

/** Largest difference between two local clocks on Earth (UTC+14 vs UTC-12), in minutes. */
const MAX_CLOCK_GAP = 26 * 60;

/** Minutes since 1970 for a local date and time, ignoring time zones. */
function localMinutes(day: string, time: string): number {
  return Date.parse(`${day}T${time}:00Z`) / 60000;
}
