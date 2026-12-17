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
export function nextMonths(n = 18): string[] {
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

/** The first and last day the trip's plans cover, when it has dated plans. */
export type PlanSpan = { start: string; end: string } | null;

/** Keeps exact dates around the plans: the start can't be after the first plan, the end can't be before the last. */
export function fitAroundPlans(w: TripWhen, plans: PlanSpan): TripWhen {
  if (!plans || w.mode !== 'dates') return w;
  const start = ISO_DAY.test(w.start) && w.start > plans.start ? plans.start : w.start;
  const floor = ISO_DAY.test(start) && start > plans.end ? start : plans.end;
  const end = ISO_DAY.test(w.end) && w.end < floor ? floor : w.end;
  return { ...w, start, end };
}

/**
 * Not sure yet / Rough month / Exact dates, then month chips or two date fields. Once the trip has dated plans,
 * "Not sure yet" becomes "Match itinerary" (the trip simply runs from its first plan to its last), a rough
 * month is no longer offered (unless it's the saved choice), and exact dates can't cut a plan off.
 */
export function TripWhenPicker({ value, onChange, plans = null }: { value: TripWhen; onChange: (w: TripWhen) => void; plans?: PlanSpan }) {
  const today = new Date().toISOString().slice(0, 10);
  const set = (w: TripWhen) => onChange(fitAroundPlans(w, plans));
  const options: { value: TripWhen['mode']; label: string }[] = plans
    ? [
        { value: 'none', label: 'Match itinerary' },
        { value: 'dates', label: 'Exact dates' },
        ...(value.mode === 'month' ? [{ value: 'month' as const, label: 'Rough month' }] : []),
      ]
    : [
        { value: 'none', label: 'Not sure yet' },
        { value: 'month', label: 'Rough month' },
        { value: 'dates', label: 'Exact dates' },
      ];
  const pickMode = (mode: TripWhen['mode']) =>
    // Exact dates start out as the plans' own days, ready to widen.
    set(mode === 'dates' && plans && !value.start ? { ...value, mode, start: plans.start, end: plans.end } : { ...value, mode });
  return (
    <View style={{ gap: Spacing.three }}>
      <View style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>
        <Segmented accessibilityLabel="When" value={value.mode} options={options} onChange={pickMode} />
      </View>
      {value.mode === 'none' && plans ? (
        <ThemedText type="small" themeColor="textSecondary">
          The trip runs {shortRange(plans.start, plans.end)}, from the first plan to the last, and moves when plans do.
        </ThemedText>
      ) : value.mode === 'month' ? (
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
              max={plans?.start}
              onChange={(start) => set({ ...value, start, end: !value.end || value.end < start ? start : value.end })}
            />
            <DateField label="End" value={value.end} min={plans ? (value.start > plans.end ? value.start : plans.end) : value.start || undefined} onChange={(end) => set({ ...value, end })} />
          </View>
          {plans ? (
            <ThemedText type="small" themeColor="textSecondary">
              Your plans run {shortRange(plans.start, plans.end)}, so start on or before {dayLabel(plans.start)} and end on or after {dayLabel(plans.end)}. Extra days stay free for later.
            </ThemedText>
          ) : null}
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

/** "Jan 16" */
function dayLabel(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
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
 * Trip settings: the dates picked on the trip itself, with Save. With dated plans the default is
 * "Match itinerary" (nothing picked, the trip follows its plans); exact dates can only widen the trip.
 */
export function TripDatesEditor({
  trip,
  plans,
  onSave,
}: {
  trip: { plannedStart?: string; plannedEnd?: string; roughMonth?: string; startDate: string | null; endDate: string | null };
  plans: PlanSpan;
  onSave: (fields: ReturnType<typeof whenFields>) => void;
}) {
  const saved = whenOf(trip);
  const [draft, setDraft] = useState<TripWhen>(saved);
  const changed = JSON.stringify(whenFields(draft)) !== JSON.stringify(whenFields(saved));
  // Exact dates saved before later plans landed outside them: the trip already stretches to the plans, so say so.
  const outside = !changed && plans && saved.mode === 'dates' && (saved.start > plans.start || saved.end < plans.end);
  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText type="small" themeColor="textSecondary">
        {plans
          ? 'Match itinerary keeps the trip to its plans. Pick exact dates to add free days before or after.'
          : 'Optional. Set dates before you have plans, or just a rough month. Plans you add can stretch the trip past them.'}
      </ThemedText>
      <TripWhenPicker value={draft} onChange={setDraft} plans={plans} />
      {outside ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="small" themeColor="textSecondary">
            Your plans now run {shortRange(plans.start, plans.end)}, past these dates, so the trip shows {shortRange(trip.startDate ?? plans.start, trip.endDate ?? plans.end)}.
          </ThemedText>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label="Match itinerary" variant="secondary" onPress={() => onSave(whenFields(NO_WHEN))} />
          </View>
        </View>
      ) : null}
      {changed ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Button label="Save dates" variant="secondary" onPress={() => onSave(whenFields(fitAroundPlans(draft, plans)))} />
        </View>
      ) : null}
    </View>
  );
}
