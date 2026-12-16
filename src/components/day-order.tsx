import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  bestPath,
  dayRuns,
  durationText,
  estimateSeconds,
  inTimeOrder,
  lateMinutes,
  legLabel,
  legSeconds,
  PENALTY,
  reorderPatches,
  slotProblems,
  stopQuery,
  type Run,
  type SlotProblem,
} from '@/lib/day-route';
import type { LatLng } from '@/lib/geocode';
import { usePlaceCoords } from '@/lib/place-coords';
import { formatTime } from '@/lib/prefs';
import type { ItemPatch } from '@/lib/reorder';
import { roadTable, type RoadTable } from '@/lib/roads';
import type { ItineraryItem } from '@/lib/types';

import { TitledSheet } from './compare-sheet';
import { ThemedText } from './themed-text';
import { Button } from './ui';

/** Less than this saved isn't worth reshuffling a day for. */
const WORTH_IT = 5 * 60;

type Leg = { seconds: number; metres: number };
type RunPlan = {
  run: Run;
  /** Stops we could find on the map, in today's order and in the best order. */
  now: ItineraryItem[];
  best: ItineraryItem[];
  /** Travel between consecutive points (start, stops…, end), in each order. */
  nowLegs: (Leg | null)[];
  bestLegs: (Leg | null)[];
  nowTotal: number;
  bestTotal: number;
  /** Stops we couldn't find: they keep their place. */
  missing: ItineraryItem[];
  estimated: boolean;
  /** Where the run starts and ends, when found on the map. */
  start?: ItineraryItem;
  end?: ItineraryItem;
  /** What's wrong with each stop where it sits (closed then, wrong time of day, running late), in each order. */
  nowIssues: SlotProblem[][];
  bestIssues: SlotProblem[][];
  /** How many serious problems (closed, wrong time of day, late) each order has. */
  nowBad: number;
  bestBad: number;
};

/** Every point of a run (start, stops, end) with where it is, keyed by plan id. */
function runPoints(run: Run, at: Record<string, LatLng | undefined>) {
  const located = run.stops.filter((s) => at[s.id]);
  const start = run.start && at[run.start.id] ? run.start : undefined;
  const end = run.end && at[run.end.id] ? run.end : undefined;
  const points = [...(start ? [start] : []), ...located, ...(end ? [end] : [])];
  return { located, start, end, points };
}

function planRun(
  run: Run,
  day: string,
  at: Record<string, LatLng | undefined>,
  hours: Record<string, string | undefined>,
  table: RoadTable | null | undefined,
): RunPlan {
  const { located, start, end, points } = runPoints(run, at);
  const index = new Map(points.map((p, i) => [p.id, i]));
  const leg = (a: ItineraryItem, b: ItineraryItem): Leg => {
    const i = index.get(a.id)!;
    const j = index.get(b.id)!;
    const s = table?.seconds[i]?.[j];
    const m = table?.metres[i]?.[j];
    if (s != null && m != null) return { seconds: legSeconds(s, m), metres: m };
    return estimateSeconds(at[a.id]!, at[b.id]!);
  };
  const travel = (a: ItineraryItem, b: ItineraryItem) => leg(a, b).seconds;
  // The day's time slots stay put: the k-th stop of any order starts at the k-th slot's time.
  const slots = located.map((s) => s.time);
  const fmt = (t: string) => formatTime(t);
  const issuesOf = (seq: ItineraryItem[]): SlotProblem[][] =>
    seq.map((s, k) => {
      const list = slotProblems(s, day, slots[k], hours[s.id], fmt);
      const late = k ? lateMinutes(slots[k - 1], seq[k - 1], travel(seq[k - 1], s), slots[k]) : 0;
      if (late) list.push({ kind: 'late', serious: true, text: `You'd get here about ${durationText(late * 60)} late` });
      return list;
    });
  const penalty = (b: ItineraryItem, pos: number) =>
    slotProblems(b, day, slots[pos], hours[b.id], fmt).reduce((t, p) => t + (p.serious ? PENALTY.serious : PENALTY.mild), 0);
  const { order } = bestPath(
    located.length,
    (prev, b, pos) => {
      const to = located[b];
      if (prev == null) return (start ? travel(start, to) : 0) + penalty(to, pos);
      const from = located[prev];
      const t = travel(from, to);
      return t + lateMinutes(slots[pos - 1], from, t, slots[pos]) * PENALTY.latePerMinute + penalty(to, pos);
    },
    end ? (last) => travel(located[last], end) : undefined,
  );
  const best = order.map((k) => located[k]);
  const legsOf = (seq: ItineraryItem[]) => {
    const full = [...(start ? [start] : []), ...seq, ...(end ? [end] : [])];
    return full.slice(1).map((b, k) => leg(full[k], b));
  };
  const nowLegs = legsOf(located);
  const bestLegs = legsOf(best);
  const sum = (l: (Leg | null)[]) => l.reduce((t, x) => t + (x?.seconds ?? 0), 0);
  const nowIssues = issuesOf(located);
  const bestIssues = issuesOf(best);
  const bad = (l: SlotProblem[][]) => l.flat().filter((p) => p.serious).length;
  return {
    run,
    now: located,
    best,
    nowLegs,
    bestLegs,
    nowTotal: sum(nowLegs),
    bestTotal: sum(bestLegs),
    missing: run.stops.filter((s) => !at[s.id]),
    estimated: !table,
    start,
    end,
    nowIssues,
    bestIssues,
    nowBad: bad(nowIssues),
    bestBad: bad(bestIssues),
  };
}

/**
 * "Best order" for one day: today's order with the time between stops, the quickest order beside it,
 * and one tap to use it (with Undo on the page). Times and booked plans stay put.
 */
export function DayOrderSheet({
  day,
  index,
  dayItems,
  items,
  canEdit,
  onApply,
  onClose,
}: {
  day: string;
  index: number;
  dayItems: ItineraryItem[];
  items: ItineraryItem[];
  canEdit: boolean;
  onApply: (patches: ItemPatch[], what: string) => void;
  onClose: () => void;
}) {
  const runs = useMemo(() => dayRuns(day, inTimeOrder(dayItems), items), [day, dayItems, items]);
  const wanted = useMemo(() => {
    const seen = new Map<string, { key: string; name: string; town: string }>();
    for (const r of runs)
      for (const i of [r.start, ...r.stops, r.end]) {
        const q = i ? stopQuery(i) : null;
        if (i && q && !seen.has(i.id)) seen.set(i.id, { key: i.id, name: q, town: '' });
      }
    return [...seen.values()];
  }, [runs]);
  const coords = usePlaceCoords(wanted);
  // Lookups run one a second; past a while, whatever isn't found yet counts as not found.
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGaveUp(true), 15000);
    return () => clearTimeout(t);
  }, []);
  const pending = wanted.filter((w) => coords[w.key] === undefined).length;
  const located = pending === 0 || gaveUp;
  const at: Record<string, LatLng | undefined> = {};
  const hours: Record<string, string | undefined> = {};
  for (const w of wanted)
    if (coords[w.key]) {
      at[w.key] = coords[w.key]!.at;
      hours[w.key] = coords[w.key]!.hours;
    }
  const atKey = located ? wanted.map((w) => (at[w.key] ? `${at[w.key]!.lat.toFixed(4)},${at[w.key]!.lng.toFixed(4)}` : '-')).join('|') : '';

  // Road times for each run, from OpenStreetMap (straight-line estimates if that's not reachable).
  const [tables, setTables] = useState<{ key: string; list: (RoadTable | null)[] } | null>(null);
  useEffect(() => {
    if (!located) return;
    let live = true;
    void Promise.all(runs.map((r) => roadTable(runPoints(r, at).points.map((p) => at[p.id]!)))).then((list) => {
      if (live) setTables({ key: atKey, list });
    });
    return () => {
      live = false;
    };
    // atKey covers the coordinates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atKey, located, runs]);

  const ready = located && tables?.key === atKey;
  const plans = ready ? runs.map((r, k) => planRun(r, day, at, hours, tables!.list[k])) : [];
  const saves = plans.reduce((t, p) => t + p.nowTotal - p.bestTotal, 0);
  const changed = plans.some((p) => p.best.some((s, k) => s.id !== p.now[k]?.id));
  // Problems the new order fixes: closed when you'd arrive, the wrong time of day, running late.
  const nowBad = plans.reduce((t, p) => t + p.nowBad, 0);
  const fixes = nowBad - plans.reduce((t, p) => t + p.bestBad, 0);
  const worth = changed && (saves >= WORTH_IT || fixes > 0);
  const apply = () => {
    const patches = plans.flatMap((p) => {
      // Stops we couldn't place keep their slots; the rest share the others.
      const before = p.run.stops.filter((s) => at[s.id]);
      return reorderPatches(before, p.best);
    });
    onApply(patches, saves >= WORTH_IT ? `Quickest order (saves ${durationText(saves)}) on` : 'Reordered stops on');
  };

  return (
    <TitledSheet
      title={`Best order for Day ${index + 1}`}
      onClose={onClose}
      intro="The quickest way round your stops by road, checking opening hours, the right time of day, and time to get from one to the next. Times and booked plans stay where they are; the stops swap which slot they're in.">
      {!ready ? (
        <View style={styles.loading}>
          <ActivityIndicator color={Accent} />
          <ThemedText type="small" themeColor="textSecondary">
            Finding your stops on the map{pending > 1 ? ` (${pending} to go)` : ''}…
          </ThemedText>
        </View>
      ) : !plans.some((p) => p.now.length > 1 || (p.now.length && (p.start || p.end))) ? (
        <ThemedText type="small" themeColor="textSecondary">
          We couldn&apos;t find enough of this day&apos;s stops on the map to suggest an order. Adding a street address to each one helps.
        </ThemedText>
      ) : (
        <View style={{ gap: Spacing.three }}>
          <Summary worth={worth} saves={saves} fixes={fixes} nowBad={nowBad} now={plans.reduce((t, p) => t + p.nowTotal, 0)} best={plans.reduce((t, p) => t + p.bestTotal, 0)} />
          <View style={styles.columns}>
            <Column title="Your order" plans={plans} which="now" />
            {worth ? <Column title={saves >= WORTH_IT ? 'Quickest order' : 'Better order'} plans={plans} which="best" highlight /> : null}
          </View>
          {plans.some((p) => p.missing.length) ? (
            <ThemedText type="small" themeColor="textSecondary">
              Not found on the map, so they stay where they are: {plans.flatMap((p) => p.missing).map((m) => m.title.trim()).join(', ')}.
            </ThemedText>
          ) : null}
          {plans.some((p) => p.estimated) ? (
            <ThemedText type="small" themeColor="textSecondary">
              Road times weren&apos;t available just now, so these are estimates from straight-line distance.
            </ThemedText>
          ) : null}
          <View style={styles.buttons}>
            {worth && canEdit ? <Button label="Use this order" onPress={apply} /> : null}
            <Button label={worth && canEdit ? 'Keep mine' : 'Close'} variant="secondary" onPress={onClose} />
          </View>
        </View>
      )}
    </TitledSheet>
  );
}

function Summary({ worth, saves, fixes, nowBad, now, best }: { worth: boolean; saves: number; fixes: number; nowBad: number; now: number; best: number }) {
  const problems = (n: number) => (n === 1 ? '1 problem' : `${n} problems`);
  const title = !worth
    ? nowBad
      ? 'No better order found'
      : 'Your order is already about as quick as it gets'
    : saves >= WORTH_IT && fixes > 0
      ? `Saves about ${durationText(saves)} and fixes ${problems(fixes)}`
      : saves >= WORTH_IT
        ? `Saves about ${durationText(saves)} of getting around`
        : `Fixes ${problems(fixes)}`;
  const line = !worth
    ? nowBad
      ? `About ${durationText(now)} of travel. Moving a stop marked below to another day may help.`
      : `About ${durationText(now)} of travel between stops.`
    : `${durationText(now)} of travel now, ${durationText(best)} in this order.`;
  return (
    <View style={[styles.summary, { backgroundColor: worth ? AccentTint : 'transparent', borderColor: worth ? AccentTint : '#00000014' }]}>
      <ThemedText type="smallBold" style={worth ? { color: '#0B5F54' } : undefined}>
        {title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {line}
      </ThemedText>
    </View>
  );
}

function Column({ title, plans, which, highlight }: { title: string; plans: RunPlan[]; which: 'now' | 'best'; highlight?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.column, { borderColor: highlight ? Accent : theme.backgroundSelected }]}>
      <ThemedText style={[styles.heading, { color: highlight ? Accent : theme.textSecondary }]}>{title}</ThemedText>
      {plans.map((p, r) => {
        const seq = which === 'now' ? p.now : p.best;
        const legs = which === 'now' ? p.nowLegs : p.bestLegs;
        const issues = which === 'now' ? p.nowIssues : p.bestIssues;
        // The time each stop gets: the k-th slot of the run.
        const slots = p.run.stops.filter((s) => p.now.includes(s)).map((s) => s.time);
        const { start, end } = p;
        let li = 0;
        const legRow = (key: string) => {
          const l = legs[li++];
          return l ? <LegLine key={key} leg={l} /> : null;
        };
        return (
          <View key={r} style={{ gap: 2 }}>
            {plans.length > 1 && r > 0 ? <View style={[styles.split, { backgroundColor: theme.backgroundSelected }]} /> : null}
            {start ? <Point label={start.category === 'stay' ? 'From' : 'After'} title={start.title} time={start.category === 'stay' ? undefined : start.time} /> : null}
            {seq.map((s, k) => (
              <View key={s.id} style={{ gap: 2 }}>
                {k > 0 || start ? legRow(`l-${s.id}`) : null}
                <Point n={k + 1} title={s.title} time={slots[k]} highlight={highlight && p.now[k]?.id !== s.id} notes={issues[k]} />
              </View>
            ))}
            {end && seq.length ? (
              <>
                {legRow('l-end')}
                <Point label={end.category === 'stay' ? 'To' : 'Before'} title={end.title} time={end.category === 'stay' ? undefined : end.time} />
              </>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function Point({ n, label, title, time, highlight, notes }: { n?: number; label?: string; title: string; time?: string | null; highlight?: boolean; notes?: SlotProblem[] }) {
  const theme = useTheme();
  return (
    <View>
      <View style={styles.point}>
        {n ? (
          <View style={[styles.num, { backgroundColor: highlight ? Accent : theme.backgroundElement }]}>
            <ThemedText style={[styles.numText, { color: highlight ? '#fff' : theme.text }]}>{n}</ThemedText>
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary" style={styles.anchor}>
            {label}
          </ThemedText>
        )}
        <ThemedText type="small" style={{ flex: 1 }} numberOfLines={2}>
          {title.trim()}
        </ThemedText>
        {time ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {formatTime(time)}
          </ThemedText>
        ) : null}
      </View>
      {notes?.length ? (
        <View style={styles.notes}>
          {notes.map((x) => (
            <ThemedText key={x.kind} type="small" style={[styles.note, { color: x.serious ? Warn : theme.textSecondary }]}>
              {x.serious ? '⚠︎ ' : ''}
              {x.text}
            </ThemedText>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function LegLine({ leg }: { leg: Leg }) {
  const theme = useTheme();
  return (
    <View style={styles.leg}>
      <View style={[styles.legBar, { backgroundColor: theme.backgroundSelected }]} />
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        {legLabel(leg.seconds, leg.metres)}
      </ThemedText>
    </View>
  );
}

/** Amber for something that won't work as planned (readable on light and dark). */
const Warn = '#B26A00';

const styles = StyleSheet.create({
  notes: { paddingLeft: 30, gap: 1, marginTop: -2 },
  note: { fontSize: 12, lineHeight: 16 },
  loading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.three },
  summary: { borderRadius: 12, borderWidth: 1, padding: Spacing.three, gap: 2 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  column: { flexGrow: 1, flexBasis: 220, borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: 2 },
  heading: { fontWeight: '700', fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: Spacing.one },
  point: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 26 },
  num: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  numText: { fontSize: 12, fontWeight: '700', lineHeight: 16 },
  anchor: { width: 44, fontSize: 12 },
  leg: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingLeft: 10, minHeight: 20 },
  legBar: { width: 2, height: 18, borderRadius: 1, marginRight: 10 },
  split: { height: 1, marginVertical: Spacing.two },
  buttons: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
});
