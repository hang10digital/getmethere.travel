import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { CABIN_LABELS, type Cabin } from '@/lib/flight-search';

import { PlaceField } from './place-field';
import { ThemedText } from './themed-text';

/**
 * The search box on Flights → Search. Trip type, travellers and cabin sit above as small quiet menus;
 * below, one row holds From ⇄ To, the dates and Search, and stacks on phones (From over To, swap at the
 * right, dates and button full width). Dates use our own calendar: tap Leave, pick a day, then the
 * return, with the days between shaded.
 */
export type SearchFormValue = {
  from: string;
  to: string;
  roundTrip: boolean;
  depart: string;
  ret: string;
  adults: number;
  cabin: Cabin;
};

export function FlightSearchForm({
  value,
  onChange,
  onSearch,
  problem,
}: {
  value: SearchFormValue;
  onChange: (patch: Partial<SearchFormValue>) => void;
  onSearch: () => void;
  problem?: string | null;
}) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const phone = width < 700;
  const v = value;

  return (
    <View style={{ gap: Spacing.two + 2, zIndex: 20 }}>
      <View style={[styles.options, { zIndex: 30 }]}>
        <QuietMenu
          label={v.roundTrip ? 'Round trip' : 'One way'}
          options={[
            { value: 'round', label: 'Round trip' },
            { value: 'one', label: 'One way' },
          ]}
          value={v.roundTrip ? 'round' : 'one'}
          onPick={(x) => onChange({ roundTrip: x === 'round' })}
        />
        <TravellersMenu adults={v.adults} onChange={(adults) => onChange({ adults })} />
        <QuietMenu
          label={CABIN_LABELS[v.cabin]}
          options={(Object.keys(CABIN_LABELS) as Cabin[]).map((c) => ({ value: c, label: CABIN_LABELS[c] }))}
          value={v.cabin}
          onPick={(cabin) => onChange({ cabin: cabin as Cabin })}
        />
      </View>

      <View style={[styles.bar, phone && styles.barPhone]}>
        {/* From and To with the swap button between them (on phones, at the right between the two). */}
        <View style={[styles.places, phone && styles.placesPhone, { zIndex: 25 }]}>
          <View style={[styles.place, { zIndex: 2 }]}>
            <PlaceField label="From" value={v.from} onChange={(from) => onChange({ from })} placeholder="City or airport" />
          </View>
          <Pressable
            onPress={() => onChange({ from: v.to, to: v.from })}
            accessibilityRole="button"
            accessibilityLabel="Swap From and To"
            hitSlop={6}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
              styles.swap,
              phone && styles.swapPhone,
              { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
              hovered ? { borderColor: theme.textSecondary } : null,
            ]}>
            <ThemedText style={{ fontSize: 16, lineHeight: 18, color: theme.textSecondary, transform: phone ? [{ rotate: '90deg' }] : undefined }}>⇄</ThemedText>
          </Pressable>
          <View style={[styles.place, { zIndex: 1 }]}>
            <PlaceField label="To" value={v.to} onChange={(to) => onChange({ to })} placeholder="City or airport" />
          </View>
        </View>
        <DateRange
          roundTrip={v.roundTrip}
          depart={v.depart}
          ret={v.ret}
          onChange={(depart, ret) => onChange({ depart, ret })}
          wide={!phone}
        />
        <Pressable
          onPress={onSearch}
          accessibilityRole="button"
          style={({ pressed }) => [styles.go, phone && styles.goPhone, { opacity: pressed ? 0.85 : 1 }]}>
          <ThemedText type="smallBold" style={{ color: '#ffffff', fontSize: 15 }}>
            Search
          </ThemedText>
        </Pressable>
      </View>
      {problem ? <ThemedText style={{ color: '#D93F3F' }}>{problem}</ThemedText> : null}
    </View>
  );
}

/** A small text menu: "Round trip ▾". */
function QuietMenu({ label, options, value, onPick }: { label: string; options: { value: string; label: string }[]; value: string; onPick: (v: string) => void }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ zIndex: open ? 50 : 1 }}>
      <MenuButton text={label} open={open} onPress={() => setOpen(!open)} />
      {open ? (
        <>
          <Pressable onPress={() => setOpen(false)} style={styles.backdrop} accessibilityLabel="Close menu" />
          <View style={[styles.menu, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            {options.map((o) => (
              <Pressable
                key={o.value}
                onPress={() => {
                  onPick(o.value);
                  setOpen(false);
                }}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.menuRow, (pressed || hovered) && { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small" style={o.value === value ? { color: Accent, fontWeight: '600' } : undefined}>
                  {o.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

function MenuButton({ text, open, onPress }: { text: string; open: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      hitSlop={4}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.menuButton, (hovered || open) && { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small">{text}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 9 }}>
        {open ? '▲' : '▼'}
      </ThemedText>
    </Pressable>
  );
}

/** "1 adult ▾", opening a − 2 + stepper. Up to 9, like the airlines. */
function TravellersMenu({ adults, onChange }: { adults: number; onChange: (n: number) => void }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ zIndex: open ? 50 : 1 }}>
      <MenuButton text={`${adults} ${adults === 1 ? 'adult' : 'adults'}`} open={open} onPress={() => setOpen(!open)} />
      {open ? (
        <>
          <Pressable onPress={() => setOpen(false)} style={styles.backdrop} accessibilityLabel="Close menu" />
          <View style={[styles.menu, styles.stepperMenu, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            <View style={{ flex: 1 }}>
              <ThemedText type="small">Adults</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                Prices are for everyone
              </ThemedText>
            </View>
            <StepButton label="−" disabled={adults <= 1} onPress={() => onChange(adults - 1)} />
            <ThemedText type="smallBold" style={{ width: 18, textAlign: 'center' }}>
              {adults}
            </ThemedText>
            <StepButton label="+" disabled={adults >= 9} onPress={() => onChange(adults + 1)} />
          </View>
        </>
      ) : null}
    </View>
  );
}

function StepButton({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label === '+' ? 'One more adult' : 'One fewer adult'}
      style={[styles.step, { borderColor: theme.backgroundSelected, opacity: disabled ? 0.35 : 1 }]}>
      <ThemedText style={{ fontSize: 16, lineHeight: 18, color: Accent }}>{label}</ThemedText>
    </Pressable>
  );
}

// ---------- Dates ----------

const DAY = 864e5;
const isoOf = (t: number) => new Date(t).toISOString().slice(0, 10);
const timeOf = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const todayIso = () => new Date().toISOString().slice(0, 10);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Leave and Return in one box; tapping either opens the calendar on that date. */
function DateRange({ roundTrip, depart, ret, onChange, wide }: { roundTrip: boolean; depart: string; ret: string; onChange: (depart: string, ret: string) => void; wide: boolean }) {
  const theme = useTheme();
  const [picking, setPicking] = useState<'depart' | 'return' | null>(null);
  const [month, setMonth] = useState(depart.slice(0, 7));
  const open = (which: 'depart' | 'return') => {
    setMonth((which === 'return' && ret ? ret : depart).slice(0, 7));
    setPicking(which);
  };
  const pick = (iso: string) => {
    if (picking === 'depart' || !roundTrip) {
      // A new departure after the return moves the return to keep the same trip length.
      const len = ret && depart ? Math.max(1, Math.round((timeOf(ret) - timeOf(depart)) / DAY)) : 7;
      const nextRet = roundTrip && (!ret || ret <= iso) ? isoOf(timeOf(iso) + len * DAY) : ret;
      onChange(iso, nextRet);
      if (roundTrip) setPicking('return');
      else setPicking(null);
    } else {
      if (iso < depart) {
        onChange(iso, '');
        setPicking('return');
        return;
      }
      onChange(depart, iso);
      setPicking(null);
    }
  };
  const segment = (which: 'depart' | 'return', label: string, iso: string) => {
    const on = picking === which;
    return (
      <Pressable
        onPress={() => (on ? setPicking(null) : open(which))}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${iso ? formatDay(iso) : 'pick a date'}`}
        style={[styles.dateHalf, on && { backgroundColor: theme.backgroundSelected }]}>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 14 }}>
          {label}
        </ThemedText>
        <ThemedText numberOfLines={1} style={{ fontSize: 15, lineHeight: 20 }} themeColor={iso ? 'text' : 'textSecondary'}>
          {iso ? formatDay(iso) : 'Add date'}
        </ThemedText>
      </Pressable>
    );
  };
  return (
    <View style={[styles.dates, !wide && styles.datesPhone, { zIndex: picking ? 40 : 5 }]}>
      <View style={[styles.dateBox, { borderColor: picking ? theme.textSecondary : theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>
        {segment('depart', 'Leave', depart)}
        {roundTrip ? (
          <>
            <View style={[styles.dateRule, { backgroundColor: theme.backgroundSelected }]} />
            {segment('return', 'Return', ret)}
          </>
        ) : null}
      </View>
      {picking ? (
        <>
          <Pressable onPress={() => setPicking(null)} style={styles.backdrop} accessibilityLabel="Close calendar" />
          <View style={[styles.calendar, wide ? styles.calendarWide : styles.calendarPhone, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            <ThemedText type="small" themeColor="textSecondary">
              {picking === 'depart' ? 'Pick the day you leave' : 'Pick the day you come back'}
            </ThemedText>
            <View style={styles.calRow}>
              <Month month={month} depart={depart} ret={roundTrip ? ret : ''} onPick={pick} onPrev={() => setMonth(addMonth(month, -1))} onNext={wide ? undefined : () => setMonth(addMonth(month, 1))} />
              {wide ? <Month month={addMonth(month, 1)} depart={depart} ret={roundTrip ? ret : ''} onPick={pick} onNext={() => setMonth(addMonth(month, 1))} /> : null}
            </View>
            <View style={styles.calFoot}>
              <Pressable onPress={() => setPicking(null)} hitSlop={8}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  Done
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </>
      ) : null}
    </View>
  );
}

const addMonth = (ym: string, n: number) => {
  const d = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};

/** One month of days, Monday first. Past days and days over a year out can't be picked. */
function Month({ month, depart, ret, onPick, onPrev, onNext }: { month: string; depart: string; ret: string; onPick: (iso: string) => void; onPrev?: () => void; onNext?: () => void }) {
  const theme = useTheme();
  const first = timeOf(`${month}-01`);
  const lead = (new Date(first).getUTCDay() + 6) % 7;
  const days = Math.round((timeOf(`${addMonth(month, 1)}-01`) - first) / DAY);
  const today = todayIso();
  const last = isoOf(timeOf(today) + 355 * DAY);
  const canPrev = month > today.slice(0, 7);
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => isoOf(first + i * DAY))];
  while (cells.length % 7) cells.push(null);
  return (
    <View style={styles.month}>
      <View style={styles.monthHead}>
        {onPrev ? (
          <Pressable onPress={onPrev} disabled={!canPrev} hitSlop={8} accessibilityLabel="Previous month" style={{ opacity: canPrev ? 1 : 0.25 }}>
            <ThemedText style={styles.arrow}>‹</ThemedText>
          </Pressable>
        ) : (
          <View style={{ width: 16 }} />
        )}
        <ThemedText type="smallBold">{`${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`}</ThemedText>
        {onNext ? (
          <Pressable onPress={onNext} hitSlop={8} accessibilityLabel="Next month">
            <ThemedText style={styles.arrow}>›</ThemedText>
          </Pressable>
        ) : (
          <View style={{ width: 16 }} />
        )}
      </View>
      <View style={styles.grid}>
        {WEEK.map((w, i) => (
          <View key={i} style={styles.cell}>
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              {w}
            </ThemedText>
          </View>
        ))}
        {cells.map((iso, i) => {
          if (!iso) return <View key={i} style={styles.cell} />;
          const off = iso < today || iso > last;
          const end = iso === depart || (!!ret && iso === ret);
          const between = !!ret && iso > depart && iso < ret;
          return (
            <View key={i} style={[styles.cell, between && { backgroundColor: AccentTint }]}>
              <Pressable
                onPress={() => onPick(iso)}
                disabled={off}
                accessibilityRole="button"
                accessibilityLabel={formatDay(iso)}
                accessibilityState={{ selected: end, disabled: off }}
                style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
                  styles.day,
                  end && { backgroundColor: Accent },
                  !end && hovered && !off && { backgroundColor: theme.backgroundSelected },
                ]}>
                <ThemedText type="small" style={{ color: end ? '#ffffff' : off ? theme.textSecondary : between ? '#0B5F54' : theme.text, opacity: off ? 0.4 : 1, fontWeight: end ? '700' : '400' }}>
                  {Number(iso.slice(8, 10))}
                </ThemedText>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.one, marginLeft: -Spacing.two },
  menuButton: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.two, paddingVertical: 6, borderRadius: 8 },
  backdrop: { position: 'fixed' as 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40, cursor: 'default' } as object,
  menu: { position: 'absolute', top: '100%', left: 0, marginTop: 4, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.one, zIndex: 60, minWidth: 190, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' } as object,
  menuRow: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  stepperMenu: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, minWidth: 260 },
  step: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: Spacing.two },
  barPhone: { flexDirection: 'column' },
  places: { flexDirection: 'row', alignItems: 'center', flexGrow: 2, flexBasis: 440, minWidth: 0 },
  placesPhone: { flexDirection: 'column', alignItems: 'stretch', gap: Spacing.two, flexBasis: 'auto' },
  place: { flex: 1, minWidth: 0 },
  swap: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginHorizontal: -10, zIndex: 3 },
  swapPhone: { position: 'absolute', right: 52, top: '50%', marginTop: -17, marginHorizontal: 0 },
  dates: { flexGrow: 1, flexBasis: 300, minWidth: 0 },
  datesPhone: { flexBasis: 'auto' },
  dateBox: { flexDirection: 'row', alignItems: 'stretch', borderWidth: 1, borderRadius: 999, overflow: 'hidden', height: '100%', minHeight: 48 },
  dateHalf: { flex: 1, justifyContent: 'center', paddingHorizontal: Spacing.four, paddingVertical: 4 },
  dateRule: { width: 1, marginVertical: 10 },
  calendar: { position: 'absolute', top: '100%', marginTop: 6, borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two, zIndex: 60, boxShadow: '0 12px 32px rgba(0,0,0,0.14)' } as object,
  calendarWide: { right: 0, width: 600 },
  calendarPhone: { left: 0, right: 0 },
  calRow: { flexDirection: 'row', gap: Spacing.four },
  calFoot: { flexDirection: 'row', justifyContent: 'flex-end' },
  month: { flex: 1, gap: Spacing.two },
  monthHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { fontSize: 22, lineHeight: 24, paddingHorizontal: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%` as `${number}%`, height: 38, alignItems: 'center', justifyContent: 'center' },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  go: { backgroundColor: Accent, borderRadius: 999, paddingHorizontal: Spacing.five ?? 28, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  goPhone: { alignSelf: 'stretch' },
});
