import { useState } from 'react';
import { View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { monthLabel } from '@/lib/dates';

import { DateField } from './date-field';
import { shortRange } from './trip-card';
import { HScroll } from './hscroll';
import { ThemedText } from './themed-text';
import { Button, Chip, Segmented } from './ui';

/** When a trip happens, as picked on the trip itself: not sure yet, a rough month, or exact dates. */
export type TripWhen = { mode: 'none' | 'month' | 'dates'; start: string; end: string; month: string };

export const NO_WHEN: TripWhen = { mode: 'none', start: '', end: '', month: '' };

/** The next 18 months as "YYYY-MM", starting with this one. */
function nextMonths(n = 18): string[] {
  const d = new Date();
  return Array.from({ length: n }, (_, i) => {
    const m = new Date(d.getFullYear(), d.getMonth() + i, 1);
    return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
  });
}

/** The trip's dates as the picker shows them. */
export function whenOf(t: { plannedStart?: string; plannedEnd?: string; roughMonth?: string }): TripWhen {
  if (t.plannedStart) return { mode: 'dates', start: t.plannedStart, end: t.plannedEnd ?? t.plannedStart, month: '' };
  if (t.roughMonth) return { mode: 'month', start: '', end: '', month: t.roughMonth };
  return NO_WHEN;
}

/** What to save from the picker: exact dates, or a rough month, or neither. Undefined clears a field. */
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function whenFields(w: TripWhen): { plannedStart?: string; plannedEnd?: string; roughMonth?: string } {
  if (w.mode === 'dates' && ISO_DAY.test(w.start)) {
    const end = ISO_DAY.test(w.end) && w.end >= w.start ? w.end : w.start;
    return { plannedStart: w.start, plannedEnd: end, roughMonth: undefined };
  }
  if (w.mode === 'month' && w.month) return { plannedStart: undefined, plannedEnd: undefined, roughMonth: w.month };
  return { plannedStart: undefined, plannedEnd: undefined, roughMonth: undefined };
}

/** Not sure yet / Rough month / Exact dates, then month chips or two date fields. */
export function TripWhenPicker({ value, onChange }: { value: TripWhen; onChange: (w: TripWhen) => void }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <View style={{ gap: Spacing.three }}>
      <View style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>
        <Segmented
          accessibilityLabel="When"
          value={value.mode}
          options={[
            { value: 'none', label: 'Not sure yet' },
            { value: 'month', label: 'Rough month' },
            { value: 'dates', label: 'Exact dates' },
          ]}
          onChange={(mode) => onChange({ ...value, mode })}
        />
      </View>
      {value.mode === 'month' ? (
        <HScroll contentContainerStyle={{ gap: Spacing.two, paddingVertical: 2 }}>
          {nextMonths().map((m) => (
            <Chip key={m} label={monthLabel(m)} selected={m === value.month} onPress={() => onChange({ ...value, month: m === value.month ? '' : m })} />
          ))}
        </HScroll>
      ) : value.mode === 'dates' ? (
        <View style={{ gap: Spacing.two }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
            <DateField
              label="Start"
              value={value.start}
              onChange={(start) => onChange({ ...value, start, end: !value.end || value.end < start ? start : value.end })}
            />
            <DateField label="End" value={value.end} onChange={(end) => onChange({ ...value, end })} />
          </View>
          {value.start && value.start < today ? (
            <ThemedText type="small" themeColor="textSecondary">
              That start date has already passed.
            </ThemedText>
          ) : value.start && value.end && value.end < value.start ? (
            <ThemedText type="small" themeColor="textSecondary">
              The end is before the start, so it will be a one-day trip.
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const SEASONS = ['Winter', 'Winter', 'Spring', 'Spring', 'Spring', 'Summer', 'Summer', 'Summer', 'Fall', 'Fall', 'Fall', 'Winter'];

/**
 * A name from where and when: "Portugal in June", "Summer in Portugal" (dates across months),
 * "Portugal trip" with no dates. Only the first part of "Lisbon, Portugal" is used.
 */
export function suggestTitle(destination: string, when: TripWhen): string {
  const place = destination.split(',')[0].trim();
  if (!place) return '';
  const f = whenFields(when);
  if (f.plannedStart) {
    const [s, e] = [f.plannedStart.slice(0, 7), (f.plannedEnd ?? f.plannedStart).slice(0, 7)];
    if (s === e) return `${place} in ${monthLabel(s, { long: true, year: false })}`;
    const [sm, em] = [Number(s.slice(5)) - 1, Number(e.slice(5)) - 1];
    return SEASONS[sm] === SEASONS[em] ? `${SEASONS[sm]} in ${place}` : `${place} trip`;
  }
  if (f.roughMonth) return `${place} in ${monthLabel(f.roughMonth, { long: true, year: false })}`;
  return `${place} trip`;
}

/**
 * Trip settings: the dates picked on the trip itself, with Save. Plans can still stretch the trip
 * beyond these; removing them goes back to the plans' own days.
 */
export function TripDatesEditor({
  trip,
  onSave,
}: {
  trip: { plannedStart?: string; plannedEnd?: string; roughMonth?: string; startDate: string | null; endDate: string | null };
  onSave: (fields: ReturnType<typeof whenFields>) => void;
}) {
  const saved = whenOf(trip);
  const [draft, setDraft] = useState<TripWhen>(saved);
  const changed = JSON.stringify(whenFields(draft)) !== JSON.stringify(whenFields(saved));
  const fromPlans = trip.startDate && (trip.startDate !== trip.plannedStart || trip.endDate !== trip.plannedEnd);
  return (
    <View style={{ gap: Spacing.three }}>
      {fromPlans ? (
        <ThemedText type="small" themeColor="textSecondary">
          With your plans the trip runs {shortRange(trip.startDate!, trip.endDate ?? trip.startDate!)}.
        </ThemedText>
      ) : null}
      <TripWhenPicker value={draft} onChange={setDraft} />
      {changed ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Button label="Save dates" variant="secondary" onPress={() => onSave(whenFields(draft))} />
        </View>
      ) : null}
    </View>
  );
}
