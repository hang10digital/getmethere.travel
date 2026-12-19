import { Link } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airportHref, hasAirportPage } from '@/lib/airport-guide';
import { airlineHref, hasAirlinePage } from '@/lib/airline-guide';
import { airlineCodeOf } from '@/lib/airlines';
import { formatDay } from '@/lib/dates';
import {
  airportLabel,
  clockChangeLabel,
  dayShiftLabel,
  formatDuration,
  type Journey,
  stopsLabel,
} from '@/lib/flight-times';

import { ConnectionHelp } from './connection-help';
import { ThemedText } from './themed-text';
import { arrivesFromAbroad } from '@/lib/connections';
import { formatTime } from '@/lib/prefs';

/**
 * A flight at a glance, like a boarding pass:
 *
 *   17:35          11h 10m          13:45 +1
 *   SAN  ●━━━━━━━━━━━✈━━━━━━━━━━━●  MUC
 *   San Diego      Nonstop          Munich
 *
 * Layovers show as dots on the line, placed by when they happen.
 */
export function FlightRoute({ j, size = 'regular' }: { j: Journey; size?: 'regular' | 'small' }) {
  const theme = useTheme();
  const first = j.segments[0];
  const last = j.segments[j.segments.length - 1];
  const { width } = useWindowDimensions();
  const small = size === 'small' || width < 480;
  const shift = dayShiftLabel(j.dayShift);
  const total = first.departs !== null && last.arrives !== null ? last.arrives - first.departs : null;
  const stops = j.layovers.map((l, n) => {
    const at = j.segments[n].arrives;
    return total && at !== null && first.departs !== null ? (at - first.departs) / total : (n + 1) / (j.layovers.length + 1);
  });
  const timeStyle = [styles.time, small && styles.timeSmall];
  const codeStyle = [styles.code, small && styles.codeSmall];
  const line = (
    <View style={styles.lineWrap}>
      <View style={[styles.dot, { borderColor: Accent }]} />
      <View style={[styles.line, { backgroundColor: theme.backgroundSelected }]}>
        {stops.map((p, n) => (
          <View key={n} style={[styles.stop, { left: `${Math.min(92, Math.max(8, p * 100))}%`, backgroundColor: theme.background, borderColor: theme.textSecondary }]} />
        ))}
      </View>
      <ThemedText style={[styles.plane, { color: Accent, backgroundColor: theme.background }]}>✈</ThemedText>
      <View style={[styles.dot, { borderColor: Accent, backgroundColor: Accent }]} />
    </View>
  );
  // Phones (Mark, 2026-12-16): times and airports on one row, the route line on its own full-width row under
  // them with the length and stops, so nothing is squeezed between the times and no corner is left empty.
  if (width < 480) {
    const fromCode = first.fromAirport?.code ?? abbreviate(first.from);
    const toCode = last.toAirport?.code ?? abbreviate(last.to);
    const place = (code: string, city: string, terminal: string | undefined, right?: boolean) => (
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={[styles.city, right && { textAlign: 'right' }]}>
        {right ? null : <ThemedText style={[styles.code, styles.codeSmall, { color: theme.text }]}>{code} </ThemedText>}
        {[city, terminal ? terminalLabel(terminal).replace('Terminal ', 'T') : ''].filter(Boolean).join(' · ')}
        {right ? <ThemedText style={[styles.code, styles.codeSmall, { color: theme.text }]}> {code}</ThemedText> : null}
      </ThemedText>
    );
    return (
      <View style={{ gap: 4 }} accessible accessibilityLabel={routeA11y(j)}>
        <View style={styles.phoneEnds}>
          <View style={styles.phoneEnd}>
            <ThemedText style={timeStyle} numberOfLines={1}>{first.time ? formatTime(first.time) : '--:--'}</ThemedText>
            {place(fromCode, first.fromAirport?.city ?? first.from, first.fromTerminal)}
          </View>
          <View style={[styles.phoneEnd, styles.endRight]}>
            <View style={styles.arrivalTime}>
              <ThemedText style={timeStyle} numberOfLines={1}>{last.endTime ? formatTime(last.endTime) : '--:--'}</ThemedText>
              {shift ? <ThemedText style={[styles.shift, { color: Accent }]}>{shift}</ThemedText> : null}
            </View>
            {place(toCode, last.toAirport?.city ?? last.to, last.toTerminal, true)}
          </View>
        </View>
        {line}
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.stopsText}>
          {[formatDuration(j.minutes), stopsLabel(j)].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
    );
  }
  return (
    <View style={styles.route} accessible accessibilityLabel={routeA11y(j)}>
      <View style={styles.end}>
        <ThemedText style={timeStyle} numberOfLines={1}>{first.time ? formatTime(first.time) : '--:--'}</ThemedText>
        <ThemedText style={codeStyle}>{first.fromAirport?.code ?? abbreviate(first.from)}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.city}>
          {first.fromAirport?.city ?? first.from}
        </ThemedText>
        {first.fromTerminal ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.terminal}>
            {terminalLabel(first.fromTerminal)}
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.middle}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.duration}>
          {formatDuration(j.minutes) || ' '}
        </ThemedText>
        {line}
        <ThemedText type="small" themeColor={j.layovers.length ? 'text' : 'textSecondary'} numberOfLines={1} style={styles.stopsText}>
          {stopsLabel(j)}
        </ThemedText>
      </View>

      <View style={[styles.end, styles.endRight]}>
        <View style={styles.arrivalTime}>
          <ThemedText style={timeStyle} numberOfLines={1}>{last.endTime ? formatTime(last.endTime) : '--:--'}</ThemedText>
          {shift ? <ThemedText style={[styles.shift, { color: Accent }]}>{shift}</ThemedText> : null}
        </View>
        <ThemedText style={codeStyle}>{last.toAirport?.code ?? abbreviate(last.to)}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={[styles.city, { textAlign: 'right' }]}>
          {last.toAirport?.city ?? last.to}
        </ThemedText>
        {last.toTerminal ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={[styles.terminal, { textAlign: 'right' }]}>
            {terminalLabel(last.toTerminal)}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

/** One quiet line under the route: the day change and the time zone, e.g. "Lands Thu, Sep 23 · Munich is 9 hours ahead". */
export function FlightNote({ j }: { j: Journey }) {
  const last = j.segments[j.segments.length - 1];
  const parts = [
    j.tbd ? 'AI-planned times until you pick a flight' : '',
    j.dayShift && last.endDay ? `Lands ${formatDay(last.endDay)}` : '',
    clockChangeLabel(j),
  ].filter(Boolean);
  if (!parts.length) return null;
  return (
    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
      🕒 {parts.join(' · ')}
    </ThemedText>
  );
}

/**
 * Every flight of the journey top to bottom, for the open card:
 *
 *   ● 17:35  SAN  San Diego International      Wed, Sep 22
 *   │        Lufthansa LH467 · 11h 10m
 *   ● 13:45  MUC  Munich Airport               Thu, Sep 23  +1
 *   ┆        Layover 1h 45m in Munich
 */
export function FlightTimeline({ j }: { j: Journey }) {
  const theme = useTheme();
  const rows: React.ReactNode[] = [];
  j.segments.forEach((s, n) => {
    const flight = [s.airline, s.flightNumber].filter(Boolean).join(' ');
    rows.push(
      <Stop key={`d${n}`} time={s.time} code={s.fromAirport?.code} place={s.fromAirport ? airportLabel(s.fromAirport) : s.from} day={s.day} terminal={s.fromTerminal} first={n === 0} above={n > 0 ? 'dashed' : undefined} below="solid" />,
      <View key={`f${n}`} style={styles.legRow}>
        <View style={styles.rail}>
          <View style={[styles.railLine, { backgroundColor: Accent }]} />
        </View>
        <LegText flight={flight} code={airlineCodeOf(s.airline, s.flightNumber)} duration={formatDuration(s.minutes)} />
      </View>,
      <Stop
        key={`a${n}`}
        time={s.endTime}
        code={s.toAirport?.code}
        place={s.toAirport ? airportLabel(s.toAirport) : s.to}
        day={s.endDay}
        terminal={s.toTerminal}
        shift={s.dayShift}
        last={n === j.segments.length - 1}
        above="solid"
        below={n === j.segments.length - 1 ? undefined : 'dashed'}
      />,
    );
    const lay = j.layovers[n];
    if (lay) {
      rows.push(
        <View key={`l${n}`} style={styles.legRow}>
          <View style={styles.rail}>
            <View style={[styles.railDashed, { borderColor: theme.textSecondary }]} />
          </View>
          <View style={[styles.layover, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small">
              ⏱ {lay.minutes !== null ? `${formatDuration(lay.minutes)} layover` : 'Layover'} in {lay.at?.city ?? lay.place}
            </ThemedText>
            {lay.changeAirport ? (
              <ThemedText type="small" style={{ color: '#C2410C' }}>
                Change airports: {j.segments[n].toAirport?.code} → {j.segments[n + 1].fromAirport?.code}
              </ThemedText>
            ) : null}
            {lay.minutes !== null && lay.minutes < 60 && !lay.changeAirport ? (
              <ThemedText type="small" style={{ color: '#C2410C' }}>
                Tight connection
              </ThemedText>
            ) : null}
            {lay.at && !lay.changeAirport ? (
              <ConnectionHelp
                code={lay.at.code}
                inTerminal={j.segments[n].toTerminal}
                outTerminal={j.segments[n + 1].fromTerminal}
                fromAbroad={arrivesFromAbroad(j.segments[n].fromAirport, lay.at)}
              />
            ) : null}
          </View>
        </View>,
      );
    }
  });
  const totalNote = j.segments.length > 1 && j.minutes !== null ? `Total ${formatDuration(j.minutes)}` : '';
  const clock = clockChangeLabel(j);
  return (
    <View>
      {rows}
      {totalNote || clock ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: 6 }}>
          {[totalNote, clock ? `🕒 ${clock}` : ''].filter(Boolean).join(' · ')}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** "✈ Lufthansa LH467 · 11h 10m", with the airline linking to its page when we have one. */
function LegText({ flight, code, duration }: { flight: string; code: string | null; duration: string }) {
  const linked = code && hasAirlinePage(code);
  return (
    <ThemedText type="small" themeColor="textSecondary" style={styles.legText}>
      ✈{' '}
      {linked && flight ? (
        <Link href={airlineHref(code)} accessibilityLabel={`About ${flight}`}>
          <ThemedText type="small" style={{ color: Accent }}>
            {flight}
          </ThemedText>
        </Link>
      ) : (
        flight
      )}
      {flight ? (duration ? ` · ${duration}` : '') : duration || 'Flight'}
    </ThemedText>
  );
}

function Stop({
  time,
  code,
  place,
  day,
  terminal,
  shift = 0,
  first,
  last,
  above,
  below,
}: {
  time: string | null;
  code?: string;
  place: string;
  day: string | null;
  terminal?: string;
  shift?: number;
  first?: boolean;
  last?: boolean;
  /** The rail joining the stop above and below: the flight (solid) or a layover (dashed). */
  above?: 'solid' | 'dashed';
  below?: 'solid' | 'dashed';
}) {
  const theme = useTheme();
  const filled = last;
  return (
    <View style={styles.stopRow}>
      {/* The dot sits level with the time; the rail carries on above and below it to the next row. */}
      <View style={[styles.rail, { marginVertical: -STOP_PAD }]}>
        <RailBit kind={above} height={STOP_PAD + 4} />
        <View style={[styles.railDot, { borderColor: Accent, backgroundColor: filled ? Accent : first ? theme.background : theme.backgroundSelected }]} />
        <RailBit kind={below} grow />
      </View>
      {/* The time with its date under it, so the airport gets the rest of the line. */}
      <View style={styles.stopWhen}>
        <ThemedText style={styles.stopTime} numberOfLines={1}>
          {time ? formatTime(time) : '--:--'}
        </ThemedText>
        {day ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.stopDay}>
            {formatDay(day)}
            {shift ? <ThemedText style={[styles.shift, { color: Accent }]}>{` ${dayShiftLabel(shift)}`}</ThemedText> : null}
          </ThemedText>
        ) : null}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {code && hasAirportPage(code) ? (
            <Link href={airportHref(code)} accessibilityLabel={`About ${code} airport`}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                {code}
              </ThemedText>
            </Link>
          ) : (
            (code ?? '')
          )}
          {code ? '  ' : ''}
          <ThemedText type="small" themeColor="textSecondary">
            {place}
          </ThemedText>
        </ThemedText>
        {terminal ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.stopDay}>
            {terminalLabel(terminal)}
          </ThemedText>
        ) : day ? (
          // Keeps the airport level with the time when there's no terminal line.
          <ThemedText type="small" style={styles.stopDay}> </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const STOP_PAD = 5;

function RailBit({ kind, height, grow }: { kind?: 'solid' | 'dashed'; height?: number; grow?: boolean }) {
  const theme = useTheme();
  const size = grow ? { flex: 1 } : { flexGrow: 0, flexShrink: 0, flexBasis: height, height };
  if (!kind) return <View style={size} />;
  return kind === 'solid' ? (
    <View style={[styles.railLine, size, { backgroundColor: Accent }]} />
  ) : (
    <View style={[styles.railDashed, size, { borderColor: theme.textSecondary }]} />
  );
}

/** "2" → "Terminal 2"; "T2" / "Terminal 2" stay readable. */
export function terminalLabel(t: string | undefined): string {
  const v = (t ?? '').trim();
  if (!v) return '';
  return /^terminal/i.test(v) ? v : `Terminal ${v.replace(/^T(?=\d)/i, '')}`;
}

/** A stand-in code for a place with no known airport: "Tijuana" → "TIJ". */
const abbreviate = (place: string) => place.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || '—';

function routeA11y(j: Journey): string {
  const first = j.segments[0];
  const last = j.segments[j.segments.length - 1];
  return [
    `From ${first.fromAirport?.city ?? first.from} at ${first.time ? formatTime(first.time) : 'unknown time'}`,
    `to ${last.toAirport?.city ?? last.to} at ${last.endTime ? formatTime(last.endTime) : 'unknown time'}${j.dayShift ? `, ${j.dayShift > 0 ? 'next day' : 'previous day'}` : ''}`,
    formatDuration(j.minutes),
    stopsLabel(j),
  ]
    .filter(Boolean)
    .join(', ');
}

const styles = StyleSheet.create({
  route: { flexDirection: 'row', alignItems: 'stretch', gap: 10 },
  phoneEnds: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three },
  phoneEnd: { flexShrink: 1, minWidth: 0 },
  // Wide enough for "11:30 PM" plus a +1 badge on one line.
  end: { minWidth: 56, maxWidth: 150 },
  endRight: { alignItems: 'flex-end' },
  time: { fontSize: 22, lineHeight: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  timeSmall: { fontSize: 18, lineHeight: 23 },
  terminal: { fontSize: 12, lineHeight: 16 },
  code: { fontSize: 14, lineHeight: 18, fontWeight: '700', letterSpacing: 1 },
  codeSmall: { fontSize: 13 },
  city: { fontSize: 12, lineHeight: 16 },
  arrivalTime: { flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'nowrap' },
  shift: { fontSize: 11, lineHeight: 14, fontWeight: '800', marginLeft: 2 },
  middle: { flex: 1, justifyContent: 'center', alignItems: 'stretch', paddingTop: 2 },
  duration: { textAlign: 'center', fontSize: 12, lineHeight: 16, fontWeight: '600' },
  lineWrap: { flexDirection: 'row', alignItems: 'center', height: 18 },
  line: { flex: 1, height: 2, borderRadius: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 2 },
  stop: { position: 'absolute', top: -3, width: 8, height: 8, marginLeft: -4, borderRadius: 4, borderWidth: 2 },
  plane: { position: 'absolute', left: '50%', marginLeft: -8, fontSize: 14, lineHeight: 18, width: 16, textAlign: 'center' },
  stopsText: { textAlign: 'center', fontSize: 12, lineHeight: 16 },
  stopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: STOP_PAD },
  stopWhen: { width: 86 },
  stopTime: { fontSize: 15, lineHeight: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
  stopDay: { fontSize: 12, lineHeight: 16 },
  rail: { width: 14, alignItems: 'center', alignSelf: 'stretch' },
  railDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  railLine: { width: 2, flex: 1 },
  railDashed: { width: 0, flex: 1, borderLeftWidth: 2, borderStyle: 'dashed' },
  legRow: { flexDirection: 'row', gap: 10, minHeight: 32 },
  legText: { flex: 1, alignSelf: 'center', paddingVertical: 4 },
  layover: { flex: 1, marginVertical: 4, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
});
