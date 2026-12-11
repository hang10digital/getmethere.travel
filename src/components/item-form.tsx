import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isIsoDate } from '@/lib/dates';
import { lookupFlight } from '@/lib/flights';
import { pickAndUploadPhoto } from '@/lib/photos';
import { CATEGORIES, categoryOf, subtypeOf } from '@/lib/item-types';
import type { NewItem } from '@/lib/store';
import type { Category, ItineraryItem } from '@/lib/types';

import { DateField } from './date-field';
import { ThemedText } from './themed-text';
import { Button, Card, Chip, ErrorText, Field, Row } from './ui';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Add or edit one itinerary item. Pick a category, then a subtype, then fill in what you know.
 * Everything except a name (or a destination, for travel) is optional, including the date.
 */
export function ItemForm({
  initial,
  defaultDay,
  onSave,
  onCancel,
}: {
  initial?: ItineraryItem;
  defaultDay?: string | null;
  onSave: (item: NewItem) => Promise<void>;
  onCancel?: () => void;
}) {
  const theme = useTheme();
  const [category, setCategory] = useState<Category | null>(initial?.category ?? null);
  const [subtype, setSubtype] = useState(initial?.subtype ?? '');
  const d = initial?.details ?? {};
  const [title, setTitle] = useState(initial?.title ?? '');
  const [from, setFrom] = useState(d.from ?? '');
  const [to, setTo] = useState(d.to ?? '');
  const [location, setLocation] = useState(d.location ?? '');
  const [day, setDay] = useState(initial?.day ?? defaultDay ?? '');
  const [time, setTime] = useState(initial?.time ?? '');
  const [endDay, setEndDay] = useState(d.endDay ?? '');
  const [endTime, setEndTime] = useState(d.endTime ?? '');
  const [flightNumber, setFlightNumber] = useState(d.flightNumber ?? '');
  const [airline, setAirline] = useState(d.airline ?? '');
  const [confirmation, setConfirmation] = useState(d.confirmation ?? '');
  const [notes, setNotes] = useState(d.notes ?? '');
  const [photoUrl, setPhotoUrl] = useState(d.photoUrl ?? '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

    const sub = subtypeOf(category, subtype);
    let name = title.trim();
    if (category === 'travel') {
      if (!to.trim() && !name) return setError('Where are you going?');
      if (!name) name = `${sub.value === 'other' ? 'Travel' : sub.label} to ${to.trim()}`;
    } else if (!name) {
      if (category === 'other' && sub.value !== 'other') name = sub.label;
      else return setError('Give it a name.');
    }

    const clean = (v: string) => v.trim() || undefined;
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
          to: category === 'travel' ? clean(to) : undefined,
          location: category !== 'travel' ? clean(location) : undefined,
          airline: subtype === 'flight' ? clean(airline) : undefined,
          flightNumber: subtype === 'flight' ? clean(flightNumber.toUpperCase()) : undefined,
          endDay: endDay || undefined,
          endTime: endTime || undefined,
          confirmation: clean(confirmation),
          notes: clean(notes),
          photoUrl: photoUrl || undefined,
        },
      });
      if (!initial) {
        // Ready for the next item in the same category.
        setTitle('');
        setFrom(to);
        setTo('');
        setLocation('');
        setTime('');
        setEndDay('');
        setEndTime('');
        setFlightNumber('');
        setAirline('');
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

  return (
    <Card>
      <ThemedText type="smallBold" style={{ fontSize: 18 }}>
        {initial ? 'Edit' : 'Add to your trip'}
      </ThemedText>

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
              {subtype === 'flight' && (
                <Row>
                  <Field label="Flight number" value={flightNumber} onChangeText={setFlightNumber} placeholder="NH105" autoCapitalize="characters" />
                  <Button label="Look up" variant="secondary" onPress={lookUp} />
                </Row>
              )}
              <Row>
                <Field label="From" value={from} onChangeText={setFrom} placeholder="Los Angeles" />
                <Field label="To" value={to} onChangeText={setTo} placeholder="Tokyo" />
              </Row>
              <Row>
                <DateField label="Date" value={day} onChange={setDay} />
                <DateField label="Departs" value={time} onChange={setTime} mode="time" />
              </Row>
              <Row>
                <DateField label="Arrival date (if another day)" value={endDay} onChange={setEndDay} />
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
            </>
          )}

          {category !== 'travel' && (
            <Row>
              <Field
                label="Name"
                value={title}
                onChangeText={setTitle}
                placeholder={
                  category === 'stay'
                    ? 'Casa do Alfama'
                    : category === 'activity'
                      ? 'Sunset hike to the lighthouse'
                      : subtypeOf(category, subtype).label
                }
              />
              <Field label="Where" value={location} onChangeText={setLocation} placeholder="Lisbon" />
            </Row>
          )}

          {category === 'stay' && (
            <>
              <Row>
                <DateField label="Check in" value={day} onChange={setDay} />
                <DateField label="Check-in time (optional)" value={time} onChange={setTime} mode="time" />
              </Row>
              <Row>
                <DateField label="Check out" value={endDay} onChange={setEndDay} />
                <DateField label="Check-out time (optional)" value={endTime} onChange={setEndTime} mode="time" />
              </Row>
            </>
          )}
          {(category === 'activity' || category === 'other') && (
            <>
              <Row>
                <DateField label="Date" value={day} onChange={setDay} />
                <DateField label="Starts" value={time} onChange={setTime} mode="time" />
              </Row>
              <Row>
                <DateField label="End date (if another day)" value={endDay} onChange={setEndDay} />
                <DateField label="Ends (optional)" value={endTime} onChange={setEndTime} mode="time" />
              </Row>
            </>
          )}

          <Row>
            {category === 'travel' && (
              <Field label="Name (optional)" value={title} onChangeText={setTitle} placeholder="Leave blank to auto-fill" />
            )}
            {category !== 'activity' && (
              <Field label="Confirmation # (optional)" value={confirmation} onChangeText={setConfirmation} placeholder="ABC123" />
            )}
            <Field label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Anything to remember" />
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

          <ThemedText type="small" themeColor="textSecondary">
            No date yet? Leave it blank and it goes under Ideas until you schedule it.
          </ThemedText>
          <ErrorText message={error} />
          <Row>
            <Button label={busy ? 'Saving...' : initial ? 'Save' : 'Add'} disabled={busy || uploading} onPress={save} />
            {onCancel && <Button label="Cancel" variant="secondary" onPress={onCancel} />}
          </Row>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  category: {
    flexGrow: 1,
    flexBasis: 120,
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 2,
  },
  categoryIcon: { fontSize: 28, lineHeight: 34 },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  photo: { width: 72, height: 72, borderRadius: 12 },
});

/** Largest difference between two local clocks on Earth (UTC+14 vs UTC-12), in minutes. */
const MAX_CLOCK_GAP = 26 * 60;

/** Minutes since 1970 for a local date and time, ignoring time zones. */
function localMinutes(day: string, time: string): number {
  return Date.parse(`${day}T${time}:00Z`) / 60000;
}
