import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { bestPath, dayRuns, durationText, estimateSeconds, inTimeOrder, legLabel, legSeconds, reorderPatches, stopQuery, type Run } from '@/lib/day-route';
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
};

/** Every point of a run (start, stops, end) with where it is, keyed by plan id. */
function runPoints(run: Run, at: Record<string, LatLng | undefined>) {
  const located = run.stops.filter((s) => at[s.id]);
  const start = run.start && at[run.start.id] ? run.start : undefined;
  const end = run.end && at[run.end.id] ? run.end : undefined;
  const points = [...(start ? [start] : []), ...located, ...(end ? [end] : [])];
  return { located, start, end, points };
}

function planRun(run: Run, at: Record<string, LatLng | undefined>, table: RoadTable | null | undefined): RunPlan {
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
  const cost = (a: ItineraryItem, b: ItineraryItem) => leg(a, b).seconds;
  const { order } = bestPath(
    located.length,
    (a, b) => cost(located[a], located[b]),
    start ? (b) => cost(start, located[b]) : undefined,
    end ? (a) => cost(located[a], end) : undefined,
  );
  const best = order.map((k) => located[k]);
  const legsOf = (seq: ItineraryItem[]) => {
    const full = [...(start ? [start] : []), ...seq, ...(end ? [end] : [])];
    return full.slice(1).map((b, k) => leg(full[k], b));
  };
  const nowLegs = legsOf(located);
  const bestLegs = legsOf(best);
  const sum = (l: (Leg | null)[]) => l.reduce((t, x) => t + (x?.seconds ?? 0), 0);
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
  for (const w of wanted) if (coords[w.key]) at[w.key] = coords[w.key]!.at;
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
  const plans = ready ? runs.map((r, k) => planRun(r, at, tables!.list[k])) : [];
  const saves = plans.reduce((t, p) => t + p.nowTotal - p.bestTotal, 0);
  const changed = plans.some((p) => p.best.some((s, k) => s.id !== p.now[k]?.id));
  const worth = changed && saves >= WORTH_IT;
  const apply = () => {
    const patches = plans.flatMap((p) => {
      // Stops we couldn't place keep their slots; the rest share the others.
      const before = p.run.stops.filter((s) => at[s.id]);
      return reorderPatches(before, p.best);
    });
    onApply(patches, `Put in the quickest order, saves about ${durationText(saves)} on`);
  };

  return (
    <TitledSheet
      title={`Best order for Day ${index + 1}`}
      onClose={onClose}
      intro="The quickest way round your stops, by road (OpenStreetMap). Times and booked plans stay where they are; the stops swap which slot they're in.">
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
          <Summary worth={worth} saves={saves} now={plans.reduce((t, p) => t + p.nowTotal, 0)} best={plans.reduce((t, p) => t + p.bestTotal, 0)} />
          <View style={styles.columns}>
            <Column title="Your order" plans={plans} which="now" />
            {worth ? <Column title="Quickest order" plans={plans} which="best" highlight /> : null}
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

function Summary({ worth, saves, now, best }: { worth: boolean; saves: number; now: number; best: number }) {
  return (
    <View style={[styles.summary, { backgroundColor: worth ? AccentTint : 'transparent', borderColor: worth ? AccentTint : '#00000014' }]}>
      <ThemedText type="smallBold" style={worth ? { color: '#0B5F54' } : undefined}>
        {worth ? `Saves about ${durationText(saves)} of getting around` : 'Your order is already about as quick as it gets'}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {worth ? `${durationText(now)} of travel now, ${durationText(best)} in the quickest order.` : `About ${durationText(now)} of travel between stops.`}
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
                <Point n={k + 1} title={s.title} time={slots[k]} highlight={highlight && p.now[k]?.id !== s.id} />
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

function Point({ n, label, title, time, highlight }: { n?: number; label?: string; title: string; time?: string | null; highlight?: boolean }) {
  const theme = useTheme();
  return (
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

const styles = StyleSheet.create({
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
